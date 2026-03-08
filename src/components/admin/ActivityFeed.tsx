import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { BookOpen, MessageSquare, User, Clock } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface ActivityItem {
  id: string;
  type: 'manhwa' | 'comment' | 'user';
  text: string;
  time: string;
}

export default function ActivityFeed() {
  const queryClient = useQueryClient();

  const { data: activities } = useQuery({
    queryKey: ['admin-activity'],
    queryFn: async () => {
      const [manhwas, comments, profiles] = await Promise.all([
        supabase.from('manhwas').select('id, title, created_at').order('created_at', { ascending: false }).limit(5),
        supabase.from('comments').select('id, content, created_at, profiles(username)').order('created_at', { ascending: false }).limit(5),
        supabase.from('profiles').select('id, username, created_at').order('created_at', { ascending: false }).limit(5),
      ]);

      const items: ActivityItem[] = [];

      (manhwas.data || []).forEach(m => {
        items.push({ id: `m-${m.id}`, type: 'manhwa', text: `"${m.title}" manhwa qo'shildi`, time: m.created_at! });
      });

      (comments.data || []).forEach((c: any) => {
        items.push({ id: `c-${c.id}`, type: 'comment', text: `${c.profiles?.username || 'Anonim'}: "${c.content?.slice(0, 50)}${c.content?.length > 50 ? '...' : ''}"`, time: c.created_at! });
      });

      (profiles.data || []).forEach(p => {
        items.push({ id: `u-${p.id}`, type: 'user', text: `${p.username || 'Yangi foydalanuvchi'} ro'yxatdan o'tdi`, time: p.created_at! });
      });

      return items.sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime()).slice(0, 15);
    },
  });

  useEffect(() => {
    const channel = supabase
      .channel('admin-activity-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'manhwas' }, () => {
        queryClient.invalidateQueries({ queryKey: ['admin-activity'] });
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'comments' }, () => {
        queryClient.invalidateQueries({ queryKey: ['admin-activity'] });
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, () => {
        queryClient.invalidateQueries({ queryKey: ['admin-activity'] });
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [queryClient]);

  const iconMap = {
    manhwa: <BookOpen className="h-3.5 w-3.5 text-primary" />,
    comment: <MessageSquare className="h-3.5 w-3.5 text-cyan-400" />,
    user: <User className="h-3.5 w-3.5 text-green-400" />,
  };

  return (
    <div>
      <div className="flex items-center gap-2 mb-4">
        <Clock className="h-5 w-5 text-primary" />
        <h2 className="font-heading text-lg font-semibold text-foreground">So'nggi faoliyat</h2>
      </div>
      <div className="space-y-2">
        {activities?.map((a) => (
          <div key={a.id} className="flex items-start gap-3 p-3 rounded-lg border border-border bg-card">
            <div className="mt-0.5">{iconMap[a.type]}</div>
            <div className="flex-1 min-w-0">
              <p className="text-sm text-foreground truncate">{a.text}</p>
              <p className="text-xs text-muted-foreground">
                {formatDistanceToNow(new Date(a.time), { addSuffix: true })}
              </p>
            </div>
          </div>
        ))}
        {(!activities || activities.length === 0) && (
          <p className="text-sm text-muted-foreground">Hali faoliyat yo'q.</p>
        )}
      </div>
    </div>
  );
}
