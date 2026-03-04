import { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Plus, Trash2, ImagePlus } from 'lucide-react';
import { toast } from 'sonner';

interface ChapterManagerProps {
  manhwaId: string;
}

export default function ChapterManager({ manhwaId }: ChapterManagerProps) {
  const queryClient = useQueryClient();
  const [chapterNum, setChapterNum] = useState('');
  const [chapterTitle, setChapterTitle] = useState('');
  const [isVip, setIsVip] = useState(false);
  const [pageFiles, setPageFiles] = useState<FileList | null>(null);
  const [uploadingChapter, setUploadingChapter] = useState<string | null>(null);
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
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'chapters', filter: `manhwa_id=eq.${manhwaId}` },
        () => {
          queryClient.invalidateQueries({ queryKey: ['admin-chapters', manhwaId] });
        }
      )
      .on('postgres_changes', { event: '*', schema: 'public', table: 'chapter_pages' }, () => {
        queryClient.invalidateQueries({ queryKey: ['admin-chapters', manhwaId] });
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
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
      toast.success('Chapter added!');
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
      toast.success('Chapter deleted');
    },
  });

  const uploadPages = async (chapterId: string) => {
    if (!pageFiles || pageFiles.length === 0) return;
    setUploading(true);
    try {
      const sorted = Array.from(pageFiles).sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
      for (let i = 0; i < sorted.length; i++) {
        const file = sorted[i];
        const ext = file.name.split('.').pop();
        const path = `${manhwaId}/${chapterId}/${i + 1}.${ext}`;
        const { error: uploadError } = await supabase.storage.from('pages').upload(path, file);
        if (uploadError) throw uploadError;
        const { data: urlData } = supabase.storage.from('pages').getPublicUrl(path);
        const { error: insertError } = await supabase.from('chapter_pages').insert({
          chapter_id: chapterId,
          page_number: i + 1,
          image_url: urlData.publicUrl,
        });
        if (insertError) throw insertError;
      }
      toast.success(`${sorted.length} pages uploaded!`);
      setPageFiles(null);
      setUploadingChapter(null);
      queryClient.invalidateQueries({ queryKey: ['admin-chapters', manhwaId] });
    } catch (e: any) {
      toast.error(e.message);
    }
    setUploading(false);
  };

  return (
    <div className="space-y-4">
      <h3 className="font-heading text-sm font-semibold text-foreground">Chapters</h3>

      {/* Add chapter */}
      <div className="flex flex-wrap gap-2 items-end">
        <div className="w-20"><Label className="text-xs">Number</Label><Input type="number" value={chapterNum} onChange={(e) => setChapterNum(e.target.value)} className="bg-secondary border-border h-8 text-xs" /></div>
        <div className="flex-1 min-w-[120px]"><Label className="text-xs">Title</Label><Input value={chapterTitle} onChange={(e) => setChapterTitle(e.target.value)} placeholder="Optional" className="bg-secondary border-border h-8 text-xs" /></div>
        <div className="flex items-center gap-2">
          <Label className="text-xs">VIP</Label>
          <Switch checked={isVip} onCheckedChange={setIsVip} />
        </div>
        <Button size="sm" onClick={() => addChapter.mutate()} disabled={!chapterNum} className="h-8 text-xs gradient-primary text-primary-foreground">
          <Plus className="h-3 w-3 mr-1" /> Add
        </Button>
      </div>

      {/* Chapter list */}
      <div className="space-y-2">
        {chapters?.map((ch: any) => (
          <div key={ch.id} className="p-2 rounded border border-border bg-secondary/50 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs text-foreground">
                Ch. {ch.chapter_number} {ch.title && `- ${ch.title}`}
                {ch.is_vip && <span className="ml-1 text-vip">(VIP)</span>}
                <span className="ml-2 text-muted-foreground">({ch.chapter_pages?.[0]?.count || 0} pages)</span>
              </span>
              <div className="flex gap-1">
                <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setUploadingChapter(uploadingChapter === ch.id ? null : ch.id)}>
                  <ImagePlus className="h-3 w-3" />
                </Button>
                <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive" onClick={() => deleteChapter.mutate(ch.id)}>
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>
            </div>
            {uploadingChapter === ch.id && (
              <div className="flex gap-2 items-center">
                <Input type="file" accept="image/*" multiple onChange={(e) => setPageFiles(e.target.files)} className="bg-secondary border-border h-8 text-xs flex-1" />
                <Button size="sm" className="h-8 text-xs" onClick={() => uploadPages(ch.id)} disabled={uploading || !pageFiles}>
                  {uploading ? 'Uploading...' : 'Upload'}
                </Button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
