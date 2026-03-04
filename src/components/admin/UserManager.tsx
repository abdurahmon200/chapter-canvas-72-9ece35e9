import { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Crown, CrownIcon } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';

export default function AdminUserManager() {
  const queryClient = useQueryClient();
  const [vipDates, setVipDates] = useState<Record<string, string>>({});

  const { data: profiles } = useQuery({
    queryKey: ['admin-profiles'],
    queryFn: async () => {
      const { data } = await supabase.from('profiles').select('*').order('created_at', { ascending: false });
      return data || [];
    },
  });

  useEffect(() => {
    const channel = supabase
      .channel('admin-live-users')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, () => {
        queryClient.invalidateQueries({ queryKey: ['admin-profiles'] });
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  const toggleVip = useMutation({
    mutationFn: async ({ userId, isVip, expiresAt }: { userId: string; isVip: boolean; expiresAt?: string }) => {
      const { error } = await supabase.from('profiles').update({
        is_vip: isVip,
        vip_expires_at: isVip && expiresAt ? expiresAt : null,
      }).eq('user_id', userId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-profiles'] });
      toast.success('VIP status updated');
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div>
      <h2 className="font-heading text-lg font-semibold text-foreground mb-4">User Management</h2>
      <div className="space-y-3">
        {profiles?.map((p) => (
          <div key={p.id} className="flex items-center gap-3 p-3 rounded-lg border border-border bg-card">
            <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center text-xs font-bold text-primary">
              {(p.username || '?')[0].toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-foreground flex items-center gap-2">
                {p.username || 'Anonymous'}
                {p.is_vip && <Badge className="gradient-vip text-vip-foreground border-0 text-[10px]"><Crown className="h-2 w-2 mr-0.5" /> VIP</Badge>}
              </p>
              <p className="text-xs text-muted-foreground">{p.user_id}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {!p.is_vip && (
                <>
                  <Input
                    type="date"
                    value={vipDates[p.user_id] || ''}
                    onChange={(e) => setVipDates({ ...vipDates, [p.user_id]: e.target.value })}
                    className="bg-secondary border-border h-8 text-xs w-36"
                  />
                  <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => toggleVip.mutate({ userId: p.user_id, isVip: true, expiresAt: vipDates[p.user_id] })}>
                    <CrownIcon className="h-3 w-3 mr-1" /> Grant VIP
                  </Button>
                </>
              )}
              {p.is_vip && (
                <Button size="sm" variant="destructive" className="h-8 text-xs" onClick={() => toggleVip.mutate({ userId: p.user_id, isVip: false })}>
                  Remove VIP
                </Button>
              )}
            </div>
          </div>
        ))}
        {(!profiles || profiles.length === 0) && <p className="text-sm text-muted-foreground">No users yet.</p>}
      </div>
    </div>
  );
}
