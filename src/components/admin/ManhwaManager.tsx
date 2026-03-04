import { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Plus, Trash2, Upload, Edit2 } from 'lucide-react';
import { toast } from 'sonner';
import ChapterManager from './ChapterManager';

export default function AdminManhwaManager() {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState({ title: '', description: '', author: '', genres: '', status: 'ongoing' });
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [expandedManhwa, setExpandedManhwa] = useState<string | null>(null);

  const { data: manhwas } = useQuery({
    queryKey: ['admin-manhwas'],
    queryFn: async () => {
      const { data } = await supabase.from('manhwas').select('*').order('created_at', { ascending: false });
      return data || [];
    },
  });

  useEffect(() => {
    const channel = supabase
      .channel('admin-live-manhwa')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'manhwas' }, () => {
        queryClient.invalidateQueries({ queryKey: ['admin-manhwas'] });
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'chapters' }, () => {
        queryClient.invalidateQueries({ queryKey: ['admin-manhwas'] });
        queryClient.invalidateQueries({ queryKey: ['admin-chapters'] });
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'chapter_pages' }, () => {
        queryClient.invalidateQueries({ queryKey: ['admin-chapters'] });
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  const saveManhwa = useMutation({
    mutationFn: async () => {
      let cover_url: string | undefined;
      if (coverFile) {
        const ext = coverFile.name.split('.').pop();
        const path = `${Date.now()}.${ext}`;
        const { error: uploadError } = await supabase.storage.from('covers').upload(path, coverFile);
        if (uploadError) throw uploadError;
        const { data: urlData } = supabase.storage.from('covers').getPublicUrl(path);
        cover_url = urlData.publicUrl;
      }

      const payload = {
        title: form.title,
        description: form.description || null,
        author: form.author || null,
        genres: form.genres ? form.genres.split(',').map((g) => g.trim()) : [],
        status: form.status,
        ...(cover_url ? { cover_url } : {}),
      };

      if (editId) {
        const { error } = await supabase.from('manhwas').update(payload).eq('id', editId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('manhwas').insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-manhwas'] });
      toast.success(editId ? 'Manhwa updated!' : 'Manhwa created!');
      setOpen(false);
      resetForm();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteManhwa = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('manhwas').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-manhwas'] });
      toast.success('Manhwa deleted');
    },
  });

  const resetForm = () => {
    setForm({ title: '', description: '', author: '', genres: '', status: 'ongoing' });
    setCoverFile(null);
    setEditId(null);
  };

  const openEdit = (m: any) => {
    setForm({ title: m.title, description: m.description || '', author: m.author || '', genres: (m.genres || []).join(', '), status: m.status || 'ongoing' });
    setEditId(m.id);
    setOpen(true);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-heading text-lg font-semibold text-foreground">Manhwa Management</h2>
        <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) resetForm(); }}>
          <DialogTrigger asChild>
            <Button size="sm" className="gradient-primary text-primary-foreground">
              <Plus className="h-4 w-4 mr-1" /> Add Manhwa
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-card border-border">
            <DialogHeader>
              <DialogTitle className="font-heading">{editId ? 'Edit' : 'Add'} Manhwa</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div><Label>Title</Label><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="bg-secondary border-border" /></div>
              <div><Label>Author</Label><Input value={form.author} onChange={(e) => setForm({ ...form, author: e.target.value })} className="bg-secondary border-border" /></div>
              <div><Label>Description</Label><Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="bg-secondary border-border" rows={3} /></div>
              <div><Label>Genres (comma separated)</Label><Input value={form.genres} onChange={(e) => setForm({ ...form, genres: e.target.value })} placeholder="Action, Fantasy, Romance" className="bg-secondary border-border" /></div>
              <div><Label>Status</Label><Input value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="bg-secondary border-border" /></div>
              <div>
                <Label>Cover Image</Label>
                <Input type="file" accept="image/*" onChange={(e) => setCoverFile(e.target.files?.[0] || null)} className="bg-secondary border-border" />
              </div>
              <Button onClick={() => saveManhwa.mutate()} disabled={!form.title} className="w-full gradient-primary text-primary-foreground">
                {editId ? 'Update' : 'Create'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="space-y-3">
        {manhwas?.map((m) => (
          <div key={m.id}>
            <div className="flex items-center gap-3 p-3 rounded-lg border border-border bg-card">
              <div className="w-10 h-14 rounded bg-secondary overflow-hidden shrink-0">
                {m.cover_url && <img src={m.cover_url} alt="" className="w-full h-full object-cover" />}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground truncate">{m.title}</p>
                <p className="text-xs text-muted-foreground">{m.author || 'No author'} · {(m.genres || []).join(', ') || 'No genres'}</p>
              </div>
              <div className="flex gap-1 shrink-0">
                <Button variant="ghost" size="icon" onClick={() => setExpandedManhwa(expandedManhwa === m.id ? null : m.id)}>
                  <Upload className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" onClick={() => openEdit(m)}>
                  <Edit2 className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" onClick={() => deleteManhwa.mutate(m.id)} className="text-destructive">
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
            {expandedManhwa === m.id && (
              <div className="ml-4 mt-2 p-4 border-l-2 border-primary/30">
                <ChapterManager manhwaId={m.id} />
              </div>
            )}
          </div>
        ))}
        {(!manhwas || manhwas.length === 0) && <p className="text-sm text-muted-foreground">No manhwa yet.</p>}
      </div>
    </div>
  );
}
