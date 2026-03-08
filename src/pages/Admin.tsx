import { Navigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Shield, LayoutDashboard, BookOpen, Users, MessageSquare, Settings } from 'lucide-react';
import AdminManhwaManager from '@/components/admin/ManhwaManager';
import AdminUserManager from '@/components/admin/UserManager';
import AdminCommentManager from '@/components/admin/CommentManager';
import StatsOverview from '@/components/admin/StatsOverview';
import ActivityFeed from '@/components/admin/ActivityFeed';
import SettingsManager from '@/components/admin/SettingsManager';

export default function Admin() {
  const { user, loading, isAdmin, isModerator } = useAuth();

  if (loading) return null;
  if (!user || (!isAdmin && !isModerator)) return <Navigate to="/" />;

  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl">
      {/* Header */}
      <div className="flex items-center gap-3 mb-8">
        <div className="p-2 rounded-lg bg-primary/10">
          <Shield className="h-6 w-6 text-primary" />
        </div>
        <div>
          <h1 className="font-heading text-2xl font-bold text-foreground">Admin Panel</h1>
          <p className="text-sm text-muted-foreground">
            {isAdmin ? 'To\'liq boshqaruv huquqi' : 'Moderator huquqlari'}
          </p>
        </div>
      </div>

      <Tabs defaultValue="dashboard">
        <TabsList className="bg-secondary mb-6 flex-wrap h-auto gap-1 p-1">
          <TabsTrigger value="dashboard" className="gap-1.5 text-xs sm:text-sm">
            <LayoutDashboard className="h-3.5 w-3.5" /> Dashboard
          </TabsTrigger>
          <TabsTrigger value="manhwas" className="gap-1.5 text-xs sm:text-sm">
            <BookOpen className="h-3.5 w-3.5" /> Manhwa
          </TabsTrigger>
          {isAdmin && (
            <TabsTrigger value="users" className="gap-1.5 text-xs sm:text-sm">
              <Users className="h-3.5 w-3.5" /> Foydalanuvchilar
            </TabsTrigger>
          )}
          <TabsTrigger value="comments" className="gap-1.5 text-xs sm:text-sm">
            <MessageSquare className="h-3.5 w-3.5" /> Izohlar
          </TabsTrigger>
          {isAdmin && (
            <TabsTrigger value="settings" className="gap-1.5 text-xs sm:text-sm">
              <Settings className="h-3.5 w-3.5" /> Sozlamalar
            </TabsTrigger>
          )}
        </TabsList>

        <TabsContent value="dashboard">
          <div className="space-y-8">
            <StatsOverview />
            <ActivityFeed />
          </div>
        </TabsContent>

        <TabsContent value="manhwas">
          <AdminManhwaManager />
        </TabsContent>

        {isAdmin && (
          <TabsContent value="users">
            <AdminUserManager />
          </TabsContent>
        )}

        <TabsContent value="comments">
          <AdminCommentManager />
        </TabsContent>

        {isAdmin && (
          <TabsContent value="settings">
            <SettingsManager />
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}
