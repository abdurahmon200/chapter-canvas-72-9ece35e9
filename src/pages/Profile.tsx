import { useAuth } from '@/hooks/useAuth';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Link, Navigate } from 'react-router-dom';
import { BookOpen, Clock, Coins } from 'lucide-react';

export default function Profile() {
  const { user, loading, profile } = useAuth();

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

      // For chapter_purchase transactions, fetch chapter & manhwa info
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
      <div className="glass-card rounded-xl p-6 mb-8">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-secondary flex items-center justify-center text-2xl font-heading font-bold text-primary">
            {(profile?.username || user.email || '?')[0].toUpperCase()}
          </div>
          <div className="flex-1">
            <h1 className="font-heading text-xl font-bold text-foreground">
              {profile?.username || 'User'}
            </h1>
            <p className="text-sm text-muted-foreground">{user.email}</p>
          </div>
          <div className="text-right">
            <div className="flex items-center gap-1.5 text-lg font-bold text-amber-500">
              <Coins className="h-5 w-5" /> {(userProfile as any)?.coins ?? 0}
            </div>
            <p className="text-xs text-muted-foreground">tanga</p>
            <a
              href="https://t.me/axibro_admin"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block mt-1 text-xs font-medium px-2 py-0.5 rounded bg-amber-500/10 text-amber-500 hover:bg-amber-500/20 transition-colors"
            >
              Tanga sotib olish
            </a>
          </div>
        </div>
      </div>

      {/* Coin transactions */}
      <section className="mb-8">
        <h2 className="font-heading text-lg font-bold text-foreground mb-4 flex items-center gap-2">
          <Coins className="h-5 w-5 text-amber-500" /> Tanga tarixi
        </h2>
        {transactions && transactions.length > 0 ? (
          <div className="space-y-2">
            {transactions.map((t: any) => (
              <div key={t.id} className="flex items-center justify-between p-3 rounded-lg border border-border bg-card">
                <div>
                  <p className="text-sm text-foreground">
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
                <span className={`text-sm font-bold ${t.amount > 0 ? 'text-green-500' : 'text-destructive'}`}>
                  {t.amount > 0 ? '+' : ''}{t.amount} tanga
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Hali tranzaksiyalar yo'q.</p>
        )}
      </section>

      <section>
        <h2 className="font-heading text-lg font-bold text-foreground mb-4 flex items-center gap-2">
          <Clock className="h-5 w-5 text-primary" /> Reading History
        </h2>
        {history && history.length > 0 ? (
          <div className="space-y-3">
            {history.map((h: any) => (
              <Link
                key={h.id}
                to={`/read/${h.manhwa_id}/${h.chapter_id}`}
                className="flex items-center gap-4 p-3 rounded-lg border border-border hover:bg-secondary transition-colors"
              >
                <div className="w-12 h-16 rounded bg-secondary overflow-hidden shrink-0">
                  {h.manhwas?.cover_url && <img src={h.manhwas.cover_url} alt="" className="w-full h-full object-cover" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">{h.manhwas?.title}</p>
                  <p className="text-xs text-muted-foreground">Chapter {h.chapters?.chapter_number}</p>
                </div>
                <BookOpen className="h-4 w-4 text-primary shrink-0" />
              </Link>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">No reading history yet. Start reading!</p>
        )}
      </section>
    </div>
  );
}
