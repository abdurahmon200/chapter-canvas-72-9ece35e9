import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { BookOpen, Users, MessageSquare, Crown, Layers, Eye, ShieldCheck } from 'lucide-react';

export default function StatsOverview() {
  const { data: stats } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: async () => {
      const [manhwas, chapters, profiles, comments, userRoles] = await Promise.all([
        supabase.from('manhwas').select('id, view_count', { count: 'exact' }),
        supabase.from('chapters').select('id', { count: 'exact' }),
        supabase.from('profiles').select('id, is_vip', { count: 'exact' }),
        supabase.from('comments').select('id', { count: 'exact' }),
        supabase.from('user_roles').select('*'),
      ]);

      const totalViews = (manhwas.data || []).reduce((s, m) => s + (m.view_count || 0), 0);
      const vipUsers = (profiles.data || []).filter(p => p.is_vip).length;
      const moderators = (userRoles.data || []).filter(r => r.role === 'moderator').length;
      const admins = (userRoles.data || []).filter(r => r.role === 'admin').length;

      return {
        manhwas: manhwas.count || 0,
        chapters: chapters.count || 0,
        users: profiles.count || 0,
        comments: comments.count || 0,
        totalViews,
        vipUsers,
        moderators,
        admins,
      };
    },
    refetchInterval: 30000,
  });

  const cards = [
    { label: 'Manhwalar', value: stats?.manhwas ?? 0, icon: BookOpen, color: 'text-primary' },
    { label: 'Boblar', value: stats?.chapters ?? 0, icon: Layers, color: 'text-blue-400' },
    { label: 'Foydalanuvchilar', value: stats?.users ?? 0, icon: Users, color: 'text-green-400' },
    { label: 'VIP foydalanuvchilar', value: stats?.vipUsers ?? 0, icon: Crown, color: 'text-yellow-400' },
    { label: 'Moderatorlar', value: stats?.moderators ?? 0, icon: ShieldCheck, color: 'text-purple-400' },
    { label: 'Adminlar', value: stats?.admins ?? 0, icon: ShieldCheck, color: 'text-red-400' },
    { label: 'Izohlar', value: stats?.comments ?? 0, icon: MessageSquare, color: 'text-cyan-400' },
    { label: 'Umumiy ko\'rishlar', value: stats?.totalViews ?? 0, icon: Eye, color: 'text-orange-400' },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
      {cards.map((card) => (
        <div key={card.label} className="p-4 rounded-xl border border-border bg-card hover:border-primary/30 transition-colors">
          <div className="flex items-center gap-2 mb-2">
            <card.icon className={`h-4 w-4 ${card.color}`} />
            <span className="text-xs text-muted-foreground">{card.label}</span>
          </div>
          <p className="text-2xl font-bold text-foreground font-heading">{card.value.toLocaleString()}</p>
        </div>
      ))}
    </div>
  );
}
