import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import ManhwaCard from '@/components/ManhwaCard';
import { Button } from '@/components/ui/button';
import { ArrowRight, TrendingUp, Clock, BookOpen } from 'lucide-react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';

export default function Index() {
  const { data: popular } = useQuery({
    queryKey: ['manhwas-popular'],
    queryFn: async () => {
      const { data } = await supabase.from('manhwas').select('*').order('view_count', { ascending: false }).limit(8);
      return data || [];
    },
  });

  const { data: latest } = useQuery({
    queryKey: ['manhwas-latest'],
    queryFn: async () => {
      const { data } = await supabase.from('manhwas').select('*').order('created_at', { ascending: false }).limit(8);
      return data || [];
    },
  });

  return (
    <div className="min-h-screen">
      {/* Hero */}
      <section className="relative py-20 md:py-32 overflow-hidden">
        <div className="absolute inset-0 gradient-dark" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-primary/5 blur-3xl" />
        <div className="container mx-auto px-4 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="max-w-2xl"
          >
            <div className="flex items-center gap-2 mb-4">
              <BookOpen className="h-5 w-5 text-primary" />
              <span className="text-sm font-medium text-primary">ManhwaVerse</span>
            </div>
            <h1 className="font-heading text-4xl md:text-6xl font-bold text-foreground leading-tight mb-4">
              Dive into the World of <span className="text-gradient-primary">Manhwa</span>
            </h1>
            <p className="text-lg text-muted-foreground mb-8 max-w-lg">
              Read your favorite Korean comics online. Thousands of chapters, updated daily, always free to start.
            </p>
            <div className="flex gap-3">
              <Button asChild size="lg" className="gradient-primary text-primary-foreground font-semibold">
                <Link to="/browse">Start Reading <ArrowRight className="ml-2 h-4 w-4" /></Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link to="/register">Create Account</Link>
              </Button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Popular */}
      <section className="container mx-auto px-4 py-12">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-primary" />
            <h2 className="font-heading text-2xl font-bold text-foreground">Popular</h2>
          </div>
          <Button asChild variant="ghost" size="sm" className="text-muted-foreground">
            <Link to="/browse?sort=popular">View All <ArrowRight className="ml-1 h-3 w-3" /></Link>
          </Button>
        </div>
        {popular && popular.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {popular.map((m) => <ManhwaCard key={m.id} manhwa={m} />)}
          </div>
        ) : (
          <div className="text-center py-16 text-muted-foreground">
            <BookOpen className="h-12 w-12 mx-auto mb-3 opacity-30" />
            <p>No manhwa available yet. Check back soon!</p>
          </div>
        )}
      </section>

      {/* Latest */}
      <section className="container mx-auto px-4 py-12">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-primary" />
            <h2 className="font-heading text-2xl font-bold text-foreground">Latest Updates</h2>
          </div>
          <Button asChild variant="ghost" size="sm" className="text-muted-foreground">
            <Link to="/browse?sort=latest">View All <ArrowRight className="ml-1 h-3 w-3" /></Link>
          </Button>
        </div>
        {latest && latest.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {latest.map((m) => <ManhwaCard key={m.id} manhwa={m} />)}
          </div>
        ) : (
          <div className="text-center py-16 text-muted-foreground">
            <Clock className="h-12 w-12 mx-auto mb-3 opacity-30" />
            <p>No updates yet.</p>
          </div>
        )}
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-8 mt-12">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          <p>© 2026 ManhwaVerse. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
