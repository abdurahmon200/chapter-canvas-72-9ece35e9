import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Star, Eye, Crown, BookOpen, Lock, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

export default function ManhwaDetail() {
  const { id } = useParams<{ id: string }>();
  const { user, isAdmin, profile } = useAuth();
  const [comment, setComment] = useState('');
  const queryClient = useQueryClient();

  const { data: manhwa } = useQuery({
    queryKey: ['manhwa', id],
    queryFn: async () => {
      const { data } = await supabase.from('manhwas').select('*').eq('id', id!).single();
      return data;
    },
    enabled: !!id,
  });

  const { data: chapters } = useQuery({
    queryKey: ['chapters', id],
    queryFn: async () => {
      const { data } = await supabase.from('chapters').select('*').eq('manhwa_id', id!).order('chapter_number', { ascending: true });
      return data || [];
    },
    enabled: !!id,
  });

  const { data: comments } = useQuery({
    queryKey: ['comments', id],
    queryFn: async () => {
      const { data } = await supabase.from('comments').select('*, profiles(username, avatar_url)').eq('manhwa_id', id!).order('created_at', { ascending: false });
      return data || [];
    },
    enabled: !!id,
  });

  const addComment = useMutation({
    mutationFn: async () => {
      if (!user || !comment.trim()) return;
      const { error } = await supabase.from('comments').insert({ user_id: user.id, manhwa_id: id!, content: comment.trim() });
      if (error) throw error;
    },
    onSuccess: () => {
      setComment('');
      queryClient.invalidateQueries({ queryKey: ['comments', id] });
      toast.success('Comment added!');
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteComment = useMutation({
    mutationFn: async (commentId: string) => {
      const { error } = await supabase.from('comments').delete().eq('id', commentId);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['comments', id] }),
  });

  if (!manhwa) return <div className="container mx-auto px-4 py-20 text-center text-muted-foreground">Loading...</div>;

  const canReadVip = profile?.is_vip || isAdmin;

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row gap-8 mb-10">
        <div className="w-48 md:w-64 shrink-0 mx-auto md:mx-0">
          <div className="aspect-[3/4] rounded-lg overflow-hidden bg-secondary">
            {manhwa.cover_url ? (
              <img src={manhwa.cover_url} alt={manhwa.title} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-muted-foreground">No Cover</div>
            )}
          </div>
        </div>
        <div className="flex-1 space-y-4">
          <h1 className="font-heading text-3xl md:text-4xl font-bold text-foreground">{manhwa.title}</h1>
          {manhwa.author && <p className="text-muted-foreground">by <span className="text-foreground">{manhwa.author}</span></p>}
          <div className="flex items-center gap-4 text-sm">
            {manhwa.rating != null && manhwa.rating > 0 && (
              <span className="flex items-center gap-1 text-vip"><Star className="h-4 w-4 fill-vip" />{Number(manhwa.rating).toFixed(1)}</span>
            )}
            {manhwa.view_count != null && (
              <span className="flex items-center gap-1 text-muted-foreground"><Eye className="h-4 w-4" />{manhwa.view_count} views</span>
            )}
            <Badge variant="outline">{manhwa.status}</Badge>
          </div>
          {manhwa.genres && manhwa.genres.length > 0 && (
            <div className="flex gap-2 flex-wrap">
              {manhwa.genres.map((g) => (
                <Badge key={g} variant="secondary">{g}</Badge>
              ))}
            </div>
          )}
          {manhwa.description && <p className="text-muted-foreground leading-relaxed">{manhwa.description}</p>}
        </div>
      </div>

      {/* Chapters */}
      <section className="mb-10">
        <h2 className="font-heading text-xl font-bold text-foreground mb-4 flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-primary" /> Chapters
        </h2>
        {chapters && chapters.length > 0 ? (
          <div className="space-y-2">
            {chapters.map((ch) => {
              const locked = ch.is_vip && !canReadVip;
              return (
                <Link
                  key={ch.id}
                  to={locked ? '#' : `/read/${manhwa.id}/${ch.id}`}
                  className={`flex items-center justify-between p-3 rounded-lg border border-border transition-colors ${locked ? 'opacity-50 cursor-not-allowed' : 'hover:bg-secondary'}`}
                  onClick={(e) => locked && e.preventDefault()}
                >
                  <span className="flex items-center gap-2 text-sm">
                    <span className="text-foreground font-medium">Chapter {ch.chapter_number}</span>
                    {ch.title && <span className="text-muted-foreground">- {ch.title}</span>}
                    {ch.is_vip && (
                      <Badge className="gradient-vip text-vip-foreground border-0 text-[10px]">
                        <Crown className="h-3 w-3 mr-0.5" /> VIP
                      </Badge>
                    )}
                  </span>
                  {locked && <Lock className="h-4 w-4 text-muted-foreground" />}
                </Link>
              );
            })}
          </div>
        ) : (
          <p className="text-muted-foreground text-sm">No chapters yet.</p>
        )}
      </section>

      {/* Comments */}
      <section>
        <h2 className="font-heading text-xl font-bold text-foreground mb-4">Comments</h2>
        {user && (
          <div className="mb-6 space-y-2">
            <Textarea value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Write a comment..." className="bg-secondary border-border resize-none" rows={3} />
            <Button size="sm" onClick={() => addComment.mutate()} disabled={!comment.trim()} className="gradient-primary text-primary-foreground">
              Post Comment
            </Button>
          </div>
        )}
        <div className="space-y-4">
          {comments && comments.length > 0 ? comments.map((c: any) => (
            <div key={c.id} className="p-4 rounded-lg bg-card border border-border">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-foreground">{c.profiles?.username || 'Anonymous'}</span>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">{new Date(c.created_at).toLocaleDateString()}</span>
                  {(user?.id === c.user_id || isAdmin) && (
                    <button onClick={() => deleteComment.mutate(c.id)} className="text-destructive hover:text-destructive/80">
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )}
                </div>
              </div>
              <p className="text-sm text-muted-foreground">{c.content}</p>
            </div>
          )) : <p className="text-sm text-muted-foreground">No comments yet. Be the first!</p>}
        </div>
      </section>
    </div>
  );
}
