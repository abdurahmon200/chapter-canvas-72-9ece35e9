import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { BookOpen, Search, User, Shield, LogOut, Menu, X, Coins } from 'lucide-react';
import { useState } from 'react';
import CoinPurchaseDialog from '@/components/CoinPurchaseDialog';

export default function Navbar() {
  const { user, isAdmin, isModerator, profile, signOut } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [coinShopOpen, setCoinShopOpen] = useState(false);

  const { data: userProfile } = useQuery({
    queryKey: ['navbar-coins', user?.id],
    queryFn: async () => {
      const { data } = await supabase.from('profiles').select('coins').eq('user_id', user!.id).single();
      return data;
    },
    enabled: !!user,
  });

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  return (
    <nav className="sticky top-0 z-50 glass-card border-b border-border">
      <div className="container mx-auto flex items-center justify-between h-16 px-4">
        <Link to="/" className="flex items-center gap-2">
          <BookOpen className="h-6 w-6 text-primary" />
          <span className="font-heading text-xl font-bold text-foreground">ManhwaVerse</span>
        </Link>

        <div className="hidden md:flex items-center gap-6">
          <Link to="/browse" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Browse</Link>
          <Link to="/browse?sort=popular" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Popular</Link>
        </div>

        <div className="hidden md:flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate('/browse')}>
            <Search className="h-4 w-4" />
          </Button>
          {user ? (
            <>
              {/* Coin balance */}
              <div className="flex items-center gap-1 text-sm font-semibold text-amber-500 mr-1">
                <Coins className="h-4 w-4" />
                {(userProfile as any)?.coins ?? 0}
              </div>
              <a
                href="https://t.me/axibro_admin"
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-medium px-2.5 py-1 rounded-md bg-amber-500/10 text-amber-500 hover:bg-amber-500/20 transition-colors"
              >
                Tanga sotib olish
              </a>
              {(isAdmin || isModerator) && (
                <Button variant="ghost" size="sm" onClick={() => navigate('/admin')} className="text-primary">
                  <Shield className="h-4 w-4 mr-1" /> {isAdmin ? 'Admin' : 'Panel'}
                </Button>
              )}
              <Button variant="ghost" size="sm" onClick={() => navigate('/profile')}>
                <User className="h-4 w-4 mr-1" />
                {profile?.username || 'Profile'}
              </Button>
              <Button variant="ghost" size="icon" onClick={handleSignOut}>
                <LogOut className="h-4 w-4" />
              </Button>
            </>
          ) : (
            <>
              <Button variant="ghost" size="sm" onClick={() => navigate('/login')}>Log In</Button>
              <Button size="sm" onClick={() => navigate('/register')} className="gradient-primary text-primary-foreground font-semibold">Sign Up</Button>
            </>
          )}
        </div>

        <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setMenuOpen(!menuOpen)}>
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </Button>
      </div>

      {menuOpen && (
        <div className="md:hidden border-t border-border bg-card px-4 py-4 flex flex-col gap-3">
          <Link to="/browse" className="text-sm text-muted-foreground" onClick={() => setMenuOpen(false)}>Browse</Link>
          {user ? (
            <>
              <div className="flex items-center gap-1 text-sm font-semibold text-amber-500">
                <Coins className="h-4 w-4" /> {(userProfile as any)?.coins ?? 0} tanga
              </div>
              <a
                href="https://t.me/axibro_admin"
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-amber-500 font-medium"
                onClick={() => setMenuOpen(false)}
              >
                Tanga sotib olish
              </a>
              {(isAdmin || isModerator) && <Link to="/admin" className="text-sm text-primary" onClick={() => setMenuOpen(false)}>Admin Panel</Link>}
              <Link to="/profile" className="text-sm text-muted-foreground" onClick={() => setMenuOpen(false)}>Profile</Link>
              <button onClick={() => { handleSignOut(); setMenuOpen(false); }} className="text-sm text-destructive text-left">Sign Out</button>
            </>
          ) : (
            <>
              <Link to="/login" className="text-sm text-muted-foreground" onClick={() => setMenuOpen(false)}>Log In</Link>
              <Link to="/register" className="text-sm text-primary" onClick={() => setMenuOpen(false)}>Sign Up</Link>
            </>
          )}
        </div>
      )}
    </nav>
  );
}
