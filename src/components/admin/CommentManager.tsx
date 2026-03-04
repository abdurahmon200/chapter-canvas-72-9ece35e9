import { useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Trash2 } from 'lucide-react';
import { toast } from 'sonner';

export default function AdminCommentManager() {
  const queryClient = useQueryClient();

  const { data: comments } = useQuery({
    queryKey: ['admin-comments'],
    queryFn: async () => {
      const { data } = await supabase.from('comments').select('*, profiles(username), manhwas(title)').order('created_at', { ascending: false }).limit(50);
      return data || [];
    },
  });

  useEffect(() => {
    const channel = supabase
      .channel('admin-live-comments')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'comments' }, () => {
        queryClient.invalidateQueries({ queryKey: ['admin-comments'] });
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  const deleteComment = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('comments').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-comments'] });
      toast.success('Comment deleted');
    },
  });

  return (
    <div>
      <h2 className="font-heading text-lg font-semibold text-foreground mb-4">Comment Moderation</h2>
      <div className="space-y-3">
        {comments?.map((c: any) => (
          <div key={c.id} className="p-3 rounded-lg border border-border bg-card">
            <div className="flex items-center justify-between mb-1">
              <div className="text-xs text-muted-foreground">
                <span className="text-foreground font-medium">{c.profiles?.username || 'Anonymous'}</span> on <span className="text-foreground">{c.manhwas?.title || 'Unknown'}</span>
              </div>
              <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive" onClick={() => deleteComment.mutate(c.id)}>
                <Trash2 className="h-3 w-3" />
              </Button>
            </div>
            <p className="text-sm text-muted-foreground">{c.content}</p>
          </div>
        ))}
        {(!comments || comments.length === 0) && <p className="text-sm text-muted-foreground">No comments yet.</p>}
      </div>
    </div>
  );
}
