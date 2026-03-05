import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { BookOpen, Search, User, Shield, LogOut, Crown, Menu, X } from 'lucide-react';
import { useState } from 'react';

export default function Navbar() {
  const { user, isAdmin, isModerator, profile, signOut } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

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

        {/* Desktop nav */}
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
              {(isAdmin || isModerator) && (
                <Button variant="ghost" size="sm" onClick={() => navigate('/admin')} className="text-primary">
                  <Shield className="h-4 w-4 mr-1" /> {isAdmin ? 'Admin' : 'Panel'}
                </Button>
              )}
              <Button variant="ghost" size="sm" onClick={() => navigate('/profile')}>
                <User className="h-4 w-4 mr-1" />
                {profile?.username || 'Profile'}
                {profile?.is_vip && <Crown className="h-3 w-3 ml-1 text-vip" />}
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

        {/* Mobile menu toggle */}
        <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setMenuOpen(!menuOpen)}>
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </Button>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="md:hidden border-t border-border bg-card px-4 py-4 flex flex-col gap-3">
          <Link to="/browse" className="text-sm text-muted-foreground" onClick={() => setMenuOpen(false)}>Browse</Link>
          {user ? (
            <>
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
