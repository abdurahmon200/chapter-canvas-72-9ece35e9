import { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Shield, ShieldCheck, Coins } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';

export default function AdminUserManager() {
  const queryClient = useQueryClient();
  const [searchId, setSearchId] = useState('');
  const [coinAmounts, setCoinAmounts] = useState<Record<string, string>>({});

  const { data: profiles } = useQuery({
    queryKey: ['admin-profiles'],
    queryFn: async () => {
      const { data } = await supabase.from('profiles').select('*').order('created_at', { ascending: false });
      return data || [];
    },
  });

  const { data: userRoles } = useQuery({
    queryKey: ['admin-user-roles'],
    queryFn: async () => {
      const { data } = await supabase.from('user_roles').select('*');
      return data || [];
    },
  });

  useEffect(() => {
    const channel = supabase
      .channel('admin-live-users')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, () => {
        queryClient.invalidateQueries({ queryKey: ['admin-profiles'] });
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'user_roles' }, () => {
        queryClient.invalidateQueries({ queryKey: ['admin-user-roles'] });
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [queryClient]);

  const toggleModerator = useMutation({
    mutationFn: async ({ userId, isMod }: { userId: string; isMod: boolean }) => {
      if (isMod) {
        const { error } = await supabase.from('user_roles').delete().eq('user_id', userId).eq('role', 'moderator');
        if (error) throw error;
      } else {
        const { error } = await supabase.from('user_roles').insert({ user_id: userId, role: 'moderator' });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-user-roles'] });
      toast.success('Moderator holati yangilandi');
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const addCoins = useMutation({
    mutationFn: async ({ userId, amount }: { userId: string; amount: number }) => {
      const { data, error } = await supabase.rpc('add_coins', { p_user_id: userId, p_amount: amount });
      if (error) throw error;
      if (!data) throw new Error('Tanga qo\'shishda xatolik');
    },
    onSuccess: (_, { userId }) => {
      queryClient.invalidateQueries({ queryKey: ['admin-profiles'] });
      setCoinAmounts(prev => ({ ...prev, [userId]: '' }));
      toast.success('Tanga muvaffaqiyatli qo\'shildi!');
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const getUserRoles = (userId: string) => {
    return userRoles?.filter(r => r.user_id === userId).map(r => r.role) || [];
  };

  const filteredProfiles = profiles?.filter((p) => {
    if (!searchId.trim()) return true;
    const q = searchId.trim().toLowerCase();
    return p.user_id.toLowerCase().includes(q) || (p.username || '').toLowerCase().includes(q);
  });

  return (
    <div>
      <h2 className="font-heading text-lg font-semibold text-foreground mb-4">Foydalanuvchilar boshqaruvi</h2>
      <div className="mb-4">
        <Input
          placeholder="Foydalanuvchi ID yoki username bo'yicha qidirish..."
          value={searchId}
          onChange={(e) => setSearchId(e.target.value)}
          className="bg-secondary border-border max-w-md"
        />
      </div>
      <div className="space-y-3">
        {filteredProfiles?.map((p) => {
          const roles = getUserRoles(p.user_id);
          const isAdmin = roles.includes('admin');
          const isMod = roles.includes('moderator');
          const coinAmount = coinAmounts[p.user_id] || '';
          
          return (
            <div key={p.id} className="flex flex-col gap-2 p-3 rounded-lg border border-border bg-card">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center text-xs font-bold text-primary">
                  {(p.username || '?')[0].toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground flex items-center gap-2 flex-wrap">
                    {p.username || 'Anonim'}
                    {isAdmin && <Badge className="bg-primary text-primary-foreground border-0 text-[10px]"><Shield className="h-2 w-2 mr-0.5" /> Admin</Badge>}
                    {isMod && <Badge className="bg-accent text-accent-foreground border-0 text-[10px]"><ShieldCheck className="h-2 w-2 mr-0.5" /> Moderator</Badge>}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">{p.user_id}</p>
                </div>
                <div className="flex items-center gap-1 text-sm font-semibold text-amber-500">
                  <Coins className="h-4 w-4" />
                  {(p as any).coins ?? 0}
                </div>
              </div>

              {/* Coin top-up */}
              <div className="flex items-center gap-2 ml-11">
                <Input
                  type="number"
                  placeholder="Tanga soni"
                  value={coinAmount}
                  onChange={(e) => setCoinAmounts(prev => ({ ...prev, [p.user_id]: e.target.value }))}
                  className="bg-secondary border-border h-8 text-xs w-24"
                  min={1}
                />
                <Button
                  size="sm"
                  className="h-8 text-xs bg-amber-500 hover:bg-amber-600 text-white"
                  disabled={!coinAmount || parseInt(coinAmount) <= 0}
                  onClick={() => addCoins.mutate({ userId: p.user_id, amount: parseInt(coinAmount) })}
                >
                  <Coins className="h-3 w-3 mr-1" /> Tanga qo'shish
                </Button>
              </div>
              
              <div className="flex items-center gap-2 flex-wrap ml-11">
                {!isAdmin && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-8 text-xs border-primary text-primary"
                    onClick={() => {
                      supabase.from('user_roles').insert({ user_id: p.user_id, role: 'admin' as any }).then(({ error }) => {
                        if (error) toast.error(error.message);
                        else { queryClient.invalidateQueries({ queryKey: ['admin-user-roles'] }); toast.success('Admin roli berildi'); }
                      });
                    }}
                  >
                    <Shield className="h-3 w-3 mr-1" /> Admin qilish
                  </Button>
                )}
                {isAdmin && (
                  <Button
                    size="sm"
                    variant="destructive"
                    className="h-8 text-xs"
                    onClick={() => {
                      supabase.from('user_roles').delete().eq('user_id', p.user_id).eq('role', 'admin' as any).then(({ error }) => {
                        if (error) toast.error(error.message);
                        else { queryClient.invalidateQueries({ queryKey: ['admin-user-roles'] }); toast.success('Admin roli olib tashlandi'); }
                      });
                    }}
                  >
                    <Shield className="h-3 w-3 mr-1" /> Adminlikni olib tashlash
                  </Button>
                )}

                {!isAdmin && (
                  <Button
                    size="sm"
                    variant={isMod ? 'destructive' : 'outline'}
                    className="h-8 text-xs"
                    onClick={() => toggleModerator.mutate({ userId: p.user_id, isMod })}
                  >
                    <ShieldCheck className="h-3 w-3 mr-1" />
                    {isMod ? 'Moderatorlikni olib tashlash' : 'Moderator qilish'}
                  </Button>
                )}
              </div>
            </div>
          );
        })}
        {(!filteredProfiles || filteredProfiles.length === 0) && <p className="text-sm text-muted-foreground">{searchId ? 'Foydalanuvchi topilmadi.' : 'Hali foydalanuvchilar yo\'q.'}</p>}
      </div>
    </div>
  );
}
