import { useAuth } from '@/hooks/useAuth';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Link, Navigate } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Crown, BookOpen, Clock } from 'lucide-react';

export default function Profile() {
  const { user, loading, profile } = useAuth();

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

  if (loading) return null;
  if (!user) return <Navigate to="/login" />;

  return (
    <div className="container mx-auto px-4 py-8 max-w-2xl">
      {/* Profile header */}
      <div className="glass-card rounded-xl p-6 mb-8">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-secondary flex items-center justify-center text-2xl font-heading font-bold text-primary">
            {(profile?.username || user.email || '?')[0].toUpperCase()}
          </div>
          <div>
            <h1 className="font-heading text-xl font-bold text-foreground flex items-center gap-2">
              {profile?.username || 'User'}
              {profile?.is_vip && (
                <Badge className="gradient-vip text-vip-foreground border-0">
                  <Crown className="h-3 w-3 mr-0.5" /> VIP
                </Badge>
              )}
            </h1>
            <p className="text-sm text-muted-foreground">{user.email}</p>
            {profile?.is_vip && profile.vip_expires_at && (
              <p className="text-xs text-vip mt-1">VIP until {new Date(profile.vip_expires_at).toLocaleDateString()}</p>
            )}
          </div>
        </div>
      </div>

      {/* Reading History */}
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
