import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Heart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

interface BookmarkButtonProps {
  manhwaId: string;
  size?: 'sm' | 'default' | 'icon';
  className?: string;
}

export default function BookmarkButton({ manhwaId, size = 'sm', className }: BookmarkButtonProps) {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: isBookmarked } = useQuery({
    queryKey: ['bookmark', user?.id, manhwaId],
    queryFn: async () => {
      const { data } = await supabase
        .from('bookmarks')
        .select('id')
        .eq('user_id', user!.id)
        .eq('manhwa_id', manhwaId)
        .maybeSingle();
      return !!data;
    },
    enabled: !!user,
  });

  const toggle = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error('Tizimga kiring');
      if (isBookmarked) {
        await supabase.from('bookmarks').delete().eq('user_id', user.id).eq('manhwa_id', manhwaId);
      } else {
        await supabase.from('bookmarks').insert({ user_id: user.id, manhwa_id: manhwaId });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookmark', user?.id, manhwaId] });
      queryClient.invalidateQueries({ queryKey: ['bookmarks', user?.id] });
      toast.success(isBookmarked ? 'Sevimlilardan olib tashlandi' : 'Sevimlilarga qo\'shildi');
    },
    onError: () => toast.error('Xatolik yuz berdi'),
  });

  if (!user) return null;

  return (
    <Button
      variant="ghost"
      size={size}
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggle.mutate(); }}
      className={cn('gap-1.5', className)}
      disabled={toggle.isPending}
    >
      <Heart className={cn('h-4 w-4 transition-colors', isBookmarked ? 'fill-destructive text-destructive' : 'text-muted-foreground')} />
      {size !== 'icon' && (isBookmarked ? 'Saqlangan' : 'Saqlash')}
    </Button>
  );
}
