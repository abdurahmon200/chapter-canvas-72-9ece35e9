import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Star, Eye, BookOpen, Trash2, Coins, Lock } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

export default function ManhwaDetail() {
  const { id } = useParams<{ id: string }>();
  const { user, isAdmin } = useAuth();
  const [comment, setComment] = useState('');
  const [purchaseDialog, setPurchaseDialog] = useState<{ open: boolean; chapter: any | null }>({ open: false, chapter: null });
  const queryClient = useQueryClient();
  const navigate = useNavigate();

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

  const { data: profile } = useQuery({
    queryKey: ['user-profile-coins', user?.id],
    queryFn: async () => {
      const { data } = await supabase.from('profiles').select('coins').eq('user_id', user!.id).single();
      return data;
    },
    enabled: !!user,
  });

  // Check which paid chapters user already purchased
  const { data: purchasedChapters } = useQuery({
    queryKey: ['purchased-chapters', user?.id, id],
    queryFn: async () => {
      const { data } = await supabase
        .from('coin_transactions')
        .select('description')
        .eq('user_id', user!.id)
        .eq('type', 'chapter_purchase');
      return data?.map(t => t.description) || [];
    },
    enabled: !!user,
  });

  const { data: comments } = useQuery({
    queryKey: ['comments', id],
    queryFn: async () => {
      const { data } = await supabase.from('comments').select('*, profiles(username, avatar_url)').eq('manhwa_id', id!).order('created_at', { ascending: false });
      return data || [];
    },
    enabled: !!id,
  });

  const purchaseChapter = useMutation({
    mutationFn: async (chapterId: string) => {
      if (!user) throw new Error('Tizimga kiring');
      const { data, error } = await supabase.rpc('purchase_chapter', { p_user_id: user.id, p_chapter_id: chapterId });
      if (error) throw error;
      if (!data) throw new Error('Tangalar yetarli emas! Tanga sotib oling.');
      return chapterId;
    },
    onSuccess: (chapterId) => {
      queryClient.invalidateQueries({ queryKey: ['purchased-chapters'] });
      queryClient.invalidateQueries({ queryKey: ['user-profile-coins'] });
      navigate(`/read/${manhwa!.id}/${chapterId}`);
    },
    onError: (e: Error) => toast.error(e.message),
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

  const handleChapterClick = (ch: any) => {
    if (!ch.is_paid) {
      navigate(`/read/${manhwa!.id}/${ch.id}`);
      return;
    }
    if (purchasedChapters?.includes(ch.id)) {
      navigate(`/read/${manhwa!.id}/${ch.id}`);
      return;
    }
    if (isAdmin) {
      navigate(`/read/${manhwa!.id}/${ch.id}`);
      return;
    }
    if (!user) {
      toast.error('Tangalik bobni o\'qish uchun tizimga kiring!');
      navigate('/login');
      return;
    }
    // Show confirmation dialog
    setPurchaseDialog({ open: true, chapter: ch });
  };

  const confirmPurchase = () => {
    if (purchaseDialog.chapter) {
      purchaseChapter.mutate(purchaseDialog.chapter.id);
    }
    setPurchaseDialog({ open: false, chapter: null });
  };

  if (!manhwa) return <div className="container mx-auto px-4 py-20 text-center text-muted-foreground">Loading...</div>;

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
              <span className="flex items-center gap-1 text-accent"><Star className="h-4 w-4 fill-accent" />{Number(manhwa.rating).toFixed(1)}</span>
            )}
            {manhwa.view_count != null && (
              <span className="flex items-center gap-1 text-muted-foreground"><Eye className="h-4 w-4" />{manhwa.view_count} views</span>
            )}
            <Badge variant="outline">{manhwa.status}</Badge>
          </div>
          {user && (
            <div className="flex items-center gap-1.5 text-sm font-semibold text-amber-500">
              <Coins className="h-4 w-4" /> {(profile as any)?.coins ?? 0} tanga
            </div>
          )}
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
            {chapters.map((ch: any) => {
              const isPaid = ch.is_paid;
              const isPurchased = purchasedChapters?.includes(ch.id);
              return (
                <button
                  key={ch.id}
                  onClick={() => handleChapterClick(ch)}
                  className="w-full flex items-center justify-between p-3 rounded-lg border border-border transition-colors hover:bg-secondary text-left"
                >
                  <span className="flex items-center gap-2 text-sm">
                    <span className="text-foreground font-medium">Chapter {ch.chapter_number}</span>
                    {ch.title && <span className="text-muted-foreground">- {ch.title}</span>}
                  </span>
                  {isPaid && !isPurchased && !isAdmin && (
                    <span className="flex items-center gap-1 text-amber-500 text-xs font-semibold">
                      <Lock className="h-3 w-3" /> {ch.coin_cost ?? 3} <Coins className="h-3 w-3" />
                    </span>
                  )}
                  {isPaid && isPurchased && (
                    <span className="text-xs text-green-500 font-medium">Sotib olingan ✓</span>
                  )}
                </button>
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

      {/* Purchase Confirmation Dialog */}
      <AlertDialog open={purchaseDialog.open} onOpenChange={(open) => { if (!open) setPurchaseDialog({ open: false, chapter: null }); }}>
        <AlertDialogContent className="bg-card border-border">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-foreground">
              <Coins className="h-5 w-5 text-amber-500" /> Tangalik bob
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2">
                <p className="text-muted-foreground">
                  <strong className="text-foreground">&quot;{manhwa?.title}&quot; - Bob {purchaseDialog.chapter?.chapter_number}</strong> ni o&apos;qish uchun <strong className="text-amber-500">{purchaseDialog.chapter?.coin_cost ?? 3} tanga</strong> sarflanadi.
                </p>
                <p className="text-muted-foreground">
                  Hozirgi balansingiz: <strong className="text-amber-500">{(profile as any)?.coins ?? 0} tanga</strong>
                </p>
                {((profile as any)?.coins ?? 0) < (purchaseDialog.chapter?.coin_cost ?? 3) && (
                  <p className="text-destructive font-medium">⚠️ Tangalaringiz yetarli emas! Tanga sotib oling.</p>
                )}
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-border">Bekor qilish</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmPurchase}
              disabled={((profile as any)?.coins ?? 0) < (purchaseDialog.chapter?.coin_cost ?? 3) || purchaseChapter.isPending}
              className="bg-amber-500 hover:bg-amber-600 text-white"
            >
              {purchaseChapter.isPending ? 'Kutiling...' : `${purchaseDialog.chapter?.coin_cost ?? 3} tanga sarflab o'qish`}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
