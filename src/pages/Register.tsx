import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { BookOpen, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

export default function Register() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [loading, setLoading] = useState(false);
  const { signUp, signIn } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) {
      toast.error('Parol kamida 6 ta belgidan iborat bo\'lishi kerak');
      return;
    }
    setLoading(true);
    const { error } = await signUp(email, password, username);
    if (error) {
      setLoading(false);
      toast.error(error.message);
      return;
    }
    // Auto-login after registration
    const { error: signInError } = await signIn(email, password);
    setLoading(false);
    if (signInError) {
      toast.error(signInError.message);
      navigate('/login');
      return;
    }
    toast.success('Hisob yaratildi! Xush kelibsiz!');
    navigate('/profile');
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="w-full max-w-sm space-y-8">
        <div className="text-center">
          <BookOpen className="h-10 w-10 text-primary mx-auto mb-3" />
          <h1 className="font-heading text-2xl font-bold text-foreground">Hisob yaratish</h1>
          <p className="text-sm text-muted-foreground mt-1">ManhwaVerse ga qo'shiling</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="username">Foydalanuvchi nomi</Label>
            <Input id="username" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Ismingiz" required className="bg-secondary border-border" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@email.com" required className="bg-secondary border-border" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Parol</Label>
            <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" required className="bg-secondary border-border" />
          </div>
          <Button type="submit" className="w-full gradient-primary text-primary-foreground font-semibold" disabled={loading}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Hisob yaratish'}
          </Button>
        </form>
        <p className="text-center text-sm text-muted-foreground">
          Hisobingiz bormi? <Link to="/login" className="text-primary hover:underline">Kirish</Link>
        </p>
      </div>
    </div>
  );
}
