import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Star } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

interface StarRatingProps {
  manhwaId: string;
  currentRating?: number | null;
}

export default function StarRating({ manhwaId, currentRating }: StarRatingProps) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [hover, setHover] = useState(0);

  const { data: userRating } = useQuery({
    queryKey: ['user-rating', user?.id, manhwaId],
    queryFn: async () => {
      const { data } = await supabase
        .from('ratings')
        .select('score')
        .eq('user_id', user!.id)
        .eq('manhwa_id', manhwaId)
        .maybeSingle();
      return data?.score ?? 0;
    },
    enabled: !!user,
  });

  const { data: ratingStats } = useQuery({
    queryKey: ['rating-stats', manhwaId],
    queryFn: async () => {
      const { data, count } = await supabase
        .from('ratings')
        .select('score', { count: 'exact' })
        .eq('manhwa_id', manhwaId);
      const total = data?.reduce((s, r) => s + r.score, 0) ?? 0;
      return { count: count ?? 0, avg: count ? (total / count) : 0 };
    },
  });

  const rateMutation = useMutation({
    mutationFn: async (score: number) => {
      if (!user) throw new Error('Tizimga kiring');
      const { error } = await supabase
        .from('ratings')
        .upsert({ user_id: user.id, manhwa_id: manhwaId, score }, { onConflict: 'user_id,manhwa_id' });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-rating', user?.id, manhwaId] });
      queryClient.invalidateQueries({ queryKey: ['rating-stats', manhwaId] });
      queryClient.invalidateQueries({ queryKey: ['manhwa', manhwaId] });
      toast.success('Baho qo\'yildi!');
    },
    onError: () => toast.error('Xatolik yuz berdi'),
  });

  const displayScore = hover || userRating || 0;

  return (
    <div className="space-y-1">
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-0.5">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              onClick={() => user && rateMutation.mutate(star)}
              onMouseEnter={() => setHover(star)}
              onMouseLeave={() => setHover(0)}
              disabled={!user || rateMutation.isPending}
              className="p-0.5 transition-transform hover:scale-110 disabled:cursor-default"
            >
              <Star
                className={cn(
                  'h-5 w-5 transition-colors',
                  star <= displayScore ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground/30'
                )}
              />
            </button>
          ))}
        </div>
        {ratingStats && ratingStats.count > 0 && (
          <span className="text-xs text-muted-foreground">
            {ratingStats.avg.toFixed(1)} ({ratingStats.count})
          </span>
        )}
      </div>
      {!user && <p className="text-xs text-muted-foreground">Baho berish uchun tizimga kiring</p>}
    </div>
  );
}
