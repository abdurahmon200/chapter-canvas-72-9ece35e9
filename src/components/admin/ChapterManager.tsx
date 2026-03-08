import { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Plus, Trash2, ImagePlus, FileText, Crown, CrownIcon } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';

interface ChapterManagerProps {
  manhwaId: string;
}

export default function ChapterManager({ manhwaId }: ChapterManagerProps) {
  const queryClient = useQueryClient();
  const [chapterNum, setChapterNum] = useState('');
  const [chapterTitle, setChapterTitle] = useState('');
  const [isVip, setIsVip] = useState(false);
  const [pageFiles, setPageFiles] = useState<FileList | null>(null);
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [uploadingChapter, setUploadingChapter] = useState<string | null>(null);
  const [uploadMode, setUploadMode] = useState<'images' | 'pdf'>('images');
  const [uploading, setUploading] = useState(false);

  const { data: chapters } = useQuery({
    queryKey: ['admin-chapters', manhwaId],
    queryFn: async () => {
      const { data } = await supabase.from('chapters').select('*, chapter_pages(count)').eq('manhwa_id', manhwaId).order('chapter_number', { ascending: true });
      return data || [];
    },
  });

  useEffect(() => {
    const channel = supabase
      .channel(`admin-live-chapters-${manhwaId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'chapters', filter: `manhwa_id=eq.${manhwaId}` }, () => {
        queryClient.invalidateQueries({ queryKey: ['admin-chapters', manhwaId] });
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'chapter_pages' }, () => {
        queryClient.invalidateQueries({ queryKey: ['admin-chapters', manhwaId] });
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [manhwaId, queryClient]);

  const addChapter = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from('chapters').insert({
        manhwa_id: manhwaId,
        chapter_number: parseInt(chapterNum),
        title: chapterTitle || null,
        is_vip: isVip,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-chapters', manhwaId] });
      setChapterNum('');
      setChapterTitle('');
      setIsVip(false);
      toast.success('Bob qo\'shildi!');
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteChapter = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('chapters').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-chapters', manhwaId] });
      toast.success('Bob o\'chirildi');
    },
  });

  const toggleChapterVip = useMutation({
    mutationFn: async ({ chapterId, newVip }: { chapterId: string; newVip: boolean }) => {
      const { error } = await supabase.from('chapters').update({ is_vip: newVip }).eq('id', chapterId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-chapters', manhwaId] });
      toast.success('VIP holati yangilandi');
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const uploadPages = async (chapterId: string) => {
    if (!pageFiles || pageFiles.length === 0) return;
    setUploading(true);
    try {
      const sorted = Array.from(pageFiles).sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
      for (let i = 0; i < sorted.length; i++) {
        const file = sorted[i];
        const ext = file.name.split('.').pop()?.toLowerCase();
        const mimeMap: Record<string, string> = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', avif: 'image/avif' };
        const contentType = mimeMap[ext || ''] || file.type || 'image/jpeg';
        const path = `${manhwaId}/${chapterId}/${i + 1}.${ext}`;
        const { error: uploadError } = await supabase.storage.from('pages').upload(path, file, { contentType, upsert: true });
        if (uploadError) throw uploadError;
        const { data: urlData } = supabase.storage.from('pages').getPublicUrl(path);
        const { error: insertError } = await supabase.from('chapter_pages').insert({
          chapter_id: chapterId,
          page_number: i + 1,
          image_url: urlData.publicUrl,
        });
        if (insertError) throw insertError;
      }
      toast.success(`${sorted.length} ta sahifa yuklandi!`);
      setPageFiles(null);
      setUploadingChapter(null);
      queryClient.invalidateQueries({ queryKey: ['admin-chapters', manhwaId] });
    } catch (e: any) {
      toast.error(e.message);
    }
    setUploading(false);
  };

  const uploadPdf = async (chapterId: string) => {
    if (!pdfFile) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('pdf', pdfFile);
      formData.append('chapter_id', chapterId);
      formData.append('manhwa_id', manhwaId);

      const { data: { session } } = await supabase.auth.getSession();
      const projectId = import.meta.env.VITE_SUPABASE_PROJECT_ID;
      
      const res = await fetch(`https://${projectId}.supabase.co/functions/v1/process-pdf`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session?.access_token}`,
        },
        body: formData,
      });
      
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || 'PDF yuklashda xatolik');
      
      toast.success('PDF muvaffaqiyatli yuklandi!');
      setPdfFile(null);
      setUploadingChapter(null);
      queryClient.invalidateQueries({ queryKey: ['admin-chapters', manhwaId] });
    } catch (e: any) {
      toast.error(e.message);
    }
    setUploading(false);
  };

  return (
    <div className="space-y-4">
      <h3 className="font-heading text-sm font-semibold text-foreground">Boblar</h3>

      {/* Add chapter */}
      <div className="flex flex-wrap gap-2 items-end">
        <div className="w-20"><Label className="text-xs">Raqam</Label><Input type="number" value={chapterNum} onChange={(e) => setChapterNum(e.target.value)} className="bg-secondary border-border h-8 text-xs" /></div>
        <div className="flex-1 min-w-[120px]"><Label className="text-xs">Sarlavha</Label><Input value={chapterTitle} onChange={(e) => setChapterTitle(e.target.value)} placeholder="Ixtiyoriy" className="bg-secondary border-border h-8 text-xs" /></div>
        <div className="flex items-center gap-2">
          <Label className="text-xs">VIP</Label>
          <Switch checked={isVip} onCheckedChange={setIsVip} />
        </div>
        <Button size="sm" onClick={() => addChapter.mutate()} disabled={!chapterNum} className="h-8 text-xs gradient-primary text-primary-foreground">
          <Plus className="h-3 w-3 mr-1" /> Qo'shish
        </Button>
      </div>

      {/* Chapter list */}
      <div className="space-y-2">
        {chapters?.map((ch: any) => (
          <div key={ch.id} className="p-2 rounded border border-border bg-secondary/50 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs text-foreground flex items-center gap-1">
                Bob {ch.chapter_number} {ch.title && `- ${ch.title}`}
                {ch.is_vip && (
                  <Badge className="gradient-vip text-vip-foreground border-0 text-[10px] ml-1">
                    <Crown className="h-2 w-2 mr-0.5" /> VIP
                  </Badge>
                )}
                <span className="ml-2 text-muted-foreground">({ch.chapter_pages?.[0]?.count || 0} sahifa)</span>
              </span>
              <div className="flex gap-1 items-center">
                {/* VIP Toggle */}
                <Button
                  variant="ghost"
                  size="icon"
                  className={`h-6 w-6 ${ch.is_vip ? 'text-vip' : 'text-muted-foreground'}`}
                  onClick={() => toggleChapterVip.mutate({ chapterId: ch.id, newVip: !ch.is_vip })}
                  title={ch.is_vip ? 'Bepul qilish' : 'VIP qilish'}
                >
                  <CrownIcon className="h-3 w-3" />
                </Button>
                <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setUploadingChapter(uploadingChapter === ch.id ? null : ch.id)}>
                  <ImagePlus className="h-3 w-3" />
                </Button>
                <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive" onClick={() => deleteChapter.mutate(ch.id)}>
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>
            </div>
            {uploadingChapter === ch.id && (
              <div className="space-y-2">
                {/* Upload mode toggle */}
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant={uploadMode === 'images' ? 'default' : 'outline'}
                    className={`h-7 text-xs ${uploadMode === 'images' ? 'gradient-primary text-primary-foreground' : ''}`}
                    onClick={() => setUploadMode('images')}
                  >
                    <ImagePlus className="h-3 w-3 mr-1" /> Rasmlar
                  </Button>
                  <Button
                    size="sm"
                    variant={uploadMode === 'pdf' ? 'default' : 'outline'}
                    className={`h-7 text-xs ${uploadMode === 'pdf' ? 'gradient-primary text-primary-foreground' : ''}`}
                    onClick={() => setUploadMode('pdf')}
                  >
                    <FileText className="h-3 w-3 mr-1" /> PDF
                  </Button>
                </div>
                
                {uploadMode === 'images' ? (
                  <div className="flex gap-2 items-center">
                    <Input type="file" accept="image/*" multiple onChange={(e) => setPageFiles(e.target.files)} className="bg-secondary border-border h-8 text-xs flex-1" />
                    <Button size="sm" className="h-8 text-xs" onClick={() => uploadPages(ch.id)} disabled={uploading || !pageFiles}>
                      {uploading ? 'Yuklanmoqda...' : 'Yuklash'}
                    </Button>
                  </div>
                ) : (
                  <div className="flex gap-2 items-center">
                    <Input type="file" accept="application/pdf" onChange={(e) => setPdfFile(e.target.files?.[0] || null)} className="bg-secondary border-border h-8 text-xs flex-1" />
                    <Button size="sm" className="h-8 text-xs" onClick={() => uploadPdf(ch.id)} disabled={uploading || !pdfFile}>
                      {uploading ? 'Yuklanmoqda...' : 'PDF Yuklash'}
                    </Button>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
