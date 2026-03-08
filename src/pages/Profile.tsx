import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Link, Navigate } from 'react-router-dom';
import { BookOpen, Clock, Coins, Heart } from 'lucide-react';
import { motion } from 'framer-motion';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import CoinPurchaseDialog from '@/components/CoinPurchaseDialog';

export default function Profile() {
  const { user, loading, profile } = useAuth();
  const [coinShopOpen, setCoinShopOpen] = useState(false);

  const { data: userProfile } = useQuery({
    queryKey: ['profile-coins', user?.id],
    queryFn: async () => {
      const { data } = await supabase.from('profiles').select('coins').eq('user_id', user!.id).single();
      return data;
    },
    enabled: !!user,
  });

  const { data: history } = useQuery({
    queryKey: ['reading-history', user?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from('reading_history')
        .select('*, manhwas(id, title, cover_url), chapters(chapter_number, title)')
        .eq('user_id', user!.id)
        .order('updated_at', { ascending: false });
      return data || [];
    },
    enabled: !!user,
  });

  const { data: bookmarks } = useQuery({
    queryKey: ['bookmarks', user?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from('bookmarks')
        .select('*, manhwas(id, title, cover_url, status, rating)')
        .eq('user_id', user!.id)
        .order('created_at', { ascending: false });
      return data || [];
    },
    enabled: !!user,
  });

  const { data: transactions } = useQuery({
    queryKey: ['coin-transactions', user?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from('coin_transactions')
        .select('*')
        .eq('user_id', user!.id)
        .order('created_at', { ascending: false })
        .limit(20);
      if (!data) return [];

      const chapterIds = data
        .filter(t => t.type === 'chapter_purchase' && t.description)
        .map(t => t.description!);

      let chapterMap: Record<string, { chapter_number: number; manhwa_title: string }> = {};
      if (chapterIds.length > 0) {
        const { data: chapters } = await supabase
          .from('chapters')
          .select('id, chapter_number, manhwas(title)')
          .in('id', chapterIds);
        if (chapters) {
          for (const ch of chapters) {
            chapterMap[ch.id] = {
              chapter_number: ch.chapter_number,
              manhwa_title: (ch as any).manhwas?.title || 'Noma\'lum',
            };
          }
        }
      }

      return data.map(t => ({
        ...t,
        _chapterInfo: t.type === 'chapter_purchase' && t.description ? chapterMap[t.description] : null,
      }));
    },
    enabled: !!user,
  });

  if (loading) return null;
  if (!user) return <Navigate to="/login" />;

  return (
    <div className="container mx-auto px-4 py-8 max-w-2xl">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card rounded-xl p-6 mb-8"
      >
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-secondary flex items-center justify-center text-2xl font-heading font-bold text-primary">
            {(profile?.username || user.email || '?')[0].toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="font-heading text-xl font-bold text-foreground truncate">
              {profile?.username || 'User'}
            </h1>
            <p className="text-sm text-muted-foreground truncate">{user.email}</p>
          </div>
          <div className="text-right shrink-0">
            <div className="flex items-center gap-1.5 text-lg font-bold text-amber-500">
              <Coins className="h-5 w-5" /> {(userProfile as any)?.coins ?? 0}
            </div>
            <p className="text-xs text-muted-foreground">tanga</p>
            <button
              onClick={() => setCoinShopOpen(true)}
              className="inline-block mt-1 text-xs font-medium px-2 py-0.5 rounded bg-amber-500/10 text-amber-500 hover:bg-amber-500/20 transition-colors"
            >
              Tanga sotib olish
            </button>
          </div>
        </div>
      </motion.div>

      <Tabs defaultValue="bookmarks">
        <TabsList className="bg-secondary mb-6 w-full">
          <TabsTrigger value="bookmarks" className="flex-1 gap-1.5 text-xs sm:text-sm">
            <Heart className="h-3.5 w-3.5" /> Sevimlilar
          </TabsTrigger>
          <TabsTrigger value="history" className="flex-1 gap-1.5 text-xs sm:text-sm">
            <Clock className="h-3.5 w-3.5" /> Tarix
          </TabsTrigger>
          <TabsTrigger value="transactions" className="flex-1 gap-1.5 text-xs sm:text-sm">
            <Coins className="h-3.5 w-3.5" /> Tanga
          </TabsTrigger>
        </TabsList>

        {/* Bookmarks */}
        <TabsContent value="bookmarks">
          {bookmarks && bookmarks.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {bookmarks.map((b: any) => (
                <Link key={b.id} to={`/manhwa/${b.manhwa_id}`} className="group block">
                  <div className="aspect-[3/4] rounded-lg overflow-hidden bg-secondary mb-1.5">
                    {b.manhwas?.cover_url && (
                      <img src={b.manhwas.cover_url} alt={b.manhwas.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform" loading="lazy" />
                    )}
                  </div>
                  <p className="text-sm font-medium text-foreground line-clamp-2 group-hover:text-primary transition-colors">{b.manhwas?.title}</p>
                </Link>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              <Heart className="h-10 w-10 mx-auto mb-2 opacity-30" />
              <p className="text-sm">Sevimlilar ro'yxati bo'sh</p>
            </div>
          )}
        </TabsContent>

        {/* Reading History */}
        <TabsContent value="history">
          {history && history.length > 0 ? (
            <div className="space-y-3">
              {history.map((h: any) => (
                <Link
                  key={h.id}
                  to={`/read/${h.manhwa_id}/${h.chapter_id}`}
                  className="flex items-center gap-4 p-3 rounded-lg border border-border hover:bg-secondary transition-colors"
                >
                  <div className="w-12 h-16 rounded bg-secondary overflow-hidden shrink-0">
                    {h.manhwas?.cover_url && <img src={h.manhwas.cover_url} alt="" className="w-full h-full object-cover" loading="lazy" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{h.manhwas?.title}</p>
                    <p className="text-xs text-muted-foreground">Bob {h.chapters?.chapter_number}</p>
                  </div>
                  <BookOpen className="h-4 w-4 text-primary shrink-0" />
                </Link>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              <Clock className="h-10 w-10 mx-auto mb-2 opacity-30" />
              <p className="text-sm">O'qish tarixi bo'sh</p>
            </div>
          )}
        </TabsContent>

        {/* Coin Transactions */}
        <TabsContent value="transactions">
          {transactions && transactions.length > 0 ? (
            <div className="space-y-2">
              {transactions.map((t: any) => (
                <div key={t.id} className="flex items-center justify-between p-3 rounded-lg border border-border bg-card">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-foreground truncate">
                      {t.type === 'admin_topup' ? 'Admin tomonidan qo\'shildi' : t.type === 'chapter_purchase' ? (
                        t._chapterInfo
                          ? `${t._chapterInfo.manhwa_title} — ${t._chapterInfo.chapter_number}-bob`
                          : 'Bob sotib olindi'
                      ) : t.type}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(t.created_at).toLocaleString('uz-UZ', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                  <span className={`text-sm font-bold shrink-0 ml-2 ${t.amount > 0 ? 'text-green-500' : 'text-destructive'}`}>
                    {t.amount > 0 ? '+' : ''}{t.amount} tanga
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              <Coins className="h-10 w-10 mx-auto mb-2 opacity-30" />
              <p className="text-sm">Hali tranzaksiyalar yo'q</p>
            </div>
          )}
        </TabsContent>
      </Tabs>

      <CoinPurchaseDialog open={coinShopOpen} onOpenChange={setCoinShopOpen} />
    </div>
  );
}
