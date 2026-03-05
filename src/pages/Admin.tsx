import { Navigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Shield } from 'lucide-react';
import AdminManhwaManager from '@/components/admin/ManhwaManager';
import AdminUserManager from '@/components/admin/UserManager';
import AdminCommentManager from '@/components/admin/CommentManager';

export default function Admin() {
  const { user, loading, isAdmin, isModerator } = useAuth();

  if (loading) return null;
  if (!user || (!isAdmin && !isModerator)) return <Navigate to="/" />;

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex items-center gap-2 mb-6">
        <Shield className="h-6 w-6 text-primary" />
        <h1 className="font-heading text-2xl font-bold text-foreground">Admin Dashboard</h1>
      </div>

      <Tabs defaultValue="manhwas">
        <TabsList className="bg-secondary mb-6">
          <TabsTrigger value="manhwas">Manhwa</TabsTrigger>
          {isAdmin && <TabsTrigger value="users">Foydalanuvchilar</TabsTrigger>}
          <TabsTrigger value="comments">Izohlar</TabsTrigger>
        </TabsList>

        <TabsContent value="manhwas"><AdminManhwaManager /></TabsContent>
        {isAdmin && <TabsContent value="users"><AdminUserManager /></TabsContent>}
        <TabsContent value="comments"><AdminCommentManager /></TabsContent>
      </Tabs>
    </div>
  );
}
