import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import ManhwaCard from '@/components/ManhwaCard';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ArrowRight, TrendingUp, Clock, BookOpen, Star, Eye, ChevronLeft, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { motion, useScroll, useTransform, AnimatePresence } from 'framer-motion';
import { useRef, useState, useEffect, useCallback } from 'react';

function FeaturedSlider({ manhwas }: { manhwas: any[] }) {
  const [current, setCurrent] = useState(0);
  const [direction, setDirection] = useState(0);
  const featured = manhwas.slice(0, 5);

  const next = useCallback(() => {
    setDirection(1);
    setCurrent((c) => (c + 1) % featured.length);
  }, [featured.length]);

  const prev = useCallback(() => {
    setDirection(-1);
    setCurrent((c) => (c - 1 + featured.length) % featured.length);
  }, [featured.length]);

  // Auto-advance
  useEffect(() => {
    if (featured.length <= 1) return;
    const timer = setInterval(next, 5000);
    return () => clearInterval(timer);
  }, [next, featured.length]);

  if (featured.length === 0) return null;
  const m = featured[current];

  const variants = {
    enter: (d: number) => ({ x: d > 0 ? 300 : -300, opacity: 0, scale: 0.95 }),
    center: { x: 0, opacity: 1, scale: 1 },
    exit: (d: number) => ({ x: d > 0 ? -300 : 300, opacity: 0, scale: 0.95 }),
  };

  return (
    <div className="relative w-full overflow-hidden rounded-xl border border-border bg-card">
      <AnimatePresence mode="wait" custom={direction}>
        <motion.div
          key={m.id}
          custom={direction}
          variants={variants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ duration: 0.4, ease: 'easeInOut' }}
        >
          <Link to={`/manhwa/${m.id}`} className="flex flex-col sm:flex-row gap-0 group">
            {/* Cover */}
            <div className="relative w-full sm:w-56 md:w-64 shrink-0 aspect-[3/4] sm:aspect-auto sm:h-72 overflow-hidden">
              {m.cover_url ? (
                <img
                  src={m.cover_url}
                  alt={m.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  loading="eager"
                />
              ) : (
                <div className="w-full h-full bg-secondary flex items-center justify-center text-muted-foreground">
                  <BookOpen className="h-12 w-12 opacity-30" />
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-r from-transparent to-card/80 hidden sm:block" />
              <div className="absolute inset-0 bg-gradient-to-t from-card via-transparent to-transparent sm:hidden" />
            </div>

            {/* Info */}
            <div className="flex-1 p-5 sm:p-6 flex flex-col justify-center">
              <Badge className="w-fit mb-2 gradient-primary text-primary-foreground border-0 text-[10px]">
                ⭐ Tavsiya etiladi
              </Badge>
              <h3 className="font-heading text-xl sm:text-2xl font-bold text-foreground mb-2 line-clamp-2 group-hover:text-primary transition-colors">
                {m.title}
              </h3>
              {m.author && (
                <p className="text-sm text-muted-foreground mb-2">{m.author}</p>
              )}
              {m.description && (
                <p className="text-sm text-muted-foreground line-clamp-2 mb-3">{m.description}</p>
              )}
              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                {m.rating != null && m.rating > 0 && (
                  <span className="flex items-center gap-1 text-amber-400">
                    <Star className="h-3.5 w-3.5 fill-amber-400" /> {Number(m.rating).toFixed(1)}
                  </span>
                )}
                {m.view_count != null && m.view_count > 0 && (
                  <span className="flex items-center gap-1">
                    <Eye className="h-3.5 w-3.5" /> {m.view_count > 1000 ? `${(m.view_count / 1000).toFixed(1)}k` : m.view_count}
                  </span>
                )}
                {m.status && <Badge variant="outline" className="text-[10px] py-0">{m.status}</Badge>}
              </div>
              {m.genres && m.genres.length > 0 && (
                <div className="flex gap-1.5 flex-wrap mt-3">
                  {m.genres.slice(0, 4).map((g: string) => (
                    <span key={g} className="text-[10px] px-2 py-0.5 rounded-full bg-secondary text-muted-foreground">{g}</span>
                  ))}
                </div>
              )}
            </div>
          </Link>
        </motion.div>
      </AnimatePresence>

      {/* Controls */}
      {featured.length > 1 && (
        <>
          <button
            onClick={(e) => { e.preventDefault(); prev(); }}
            className="absolute left-2 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-background/70 backdrop-blur flex items-center justify-center text-foreground hover:bg-background transition-colors"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            onClick={(e) => { e.preventDefault(); next(); }}
            className="absolute right-2 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-background/70 backdrop-blur flex items-center justify-center text-foreground hover:bg-background transition-colors"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5 z-10">
            {featured.map((_, i) => (
              <button
                key={i}
                onClick={(e) => { e.preventDefault(); setDirection(i > current ? 1 : -1); setCurrent(i); }}
                className={`w-2 h-2 rounded-full transition-all ${i === current ? 'bg-primary w-5' : 'bg-foreground/20'}`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default function Index() {
  const { user } = useAuth();
  const heroRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ['start start', 'end start'] });
  const heroY = useTransform(scrollYProgress, [0, 1], [0, 150]);
  const heroOpacity = useTransform(scrollYProgress, [0, 0.8], [1, 0]);
  const orbScale = useTransform(scrollYProgress, [0, 1], [1, 1.5]);
  const orbY2 = useTransform(scrollYProgress, [0, 1], [0, 80]);
  const orbY3 = useTransform(scrollYProgress, [0, 1], [0, 200]);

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

  const { data: featured } = useQuery({
    queryKey: ['manhwas-featured'],
    queryFn: async () => {
      const { data } = await supabase.from('manhwas').select('*').order('rating', { ascending: false }).limit(5);
      return data || [];
    },
  });

  return (
    <div className="min-h-screen">
      {/* Hero with Parallax */}
      <section ref={heroRef} className="relative py-20 md:py-32 overflow-hidden">
        <div className="absolute inset-0 gradient-dark" />

        {/* Parallax orbs */}
        <motion.div
          style={{ y: heroY, scale: orbScale }}
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-primary/5 blur-3xl"
        />
        <motion.div
          style={{ y: useTransform(scrollYProgress, [0, 1], [0, 80]) }}
          className="absolute top-1/4 right-1/4 w-[300px] h-[300px] rounded-full bg-accent/5 blur-3xl"
        />
        <motion.div
          style={{ y: useTransform(scrollYProgress, [0, 1], [0, 200]) }}
          className="absolute bottom-0 left-1/4 w-[400px] h-[400px] rounded-full bg-primary/3 blur-3xl"
        />

        <div className="container mx-auto px-4 relative z-10">
          <div className="flex flex-col lg:flex-row gap-10 items-center">
            {/* Text */}
            <motion.div
              style={{ y: heroY, opacity: heroOpacity }}
              className="max-w-xl flex-1"
            >
              <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
              >
                <div className="flex items-center gap-2 mb-4">
                  <div className="p-1.5 rounded-md gradient-primary">
                    <BookOpen className="h-4 w-4 text-primary-foreground" />
                  </div>
                  <span className="text-sm font-semibold text-primary tracking-wide">MANHWAVERSE</span>
                </div>
                <h1 className="font-heading text-4xl md:text-5xl lg:text-6xl font-bold text-foreground leading-[1.1] mb-5">
                  Manhwa olamiga{' '}
                  <span className="text-gradient-primary">sho'ng'ing</span>
                </h1>
                <p className="text-base md:text-lg text-muted-foreground mb-8 max-w-md leading-relaxed">
                  Sevimli koreyscha komikslarni onlayn o'qing. Minglab boblar, har kuni yangilanadi.
                </p>
                <div className="flex gap-3 flex-wrap">
                  <Button asChild size="lg" className="gradient-primary text-primary-foreground font-semibold shadow-lg shadow-primary/20">
                    <Link to="/browse">O'qishni boshlash <ArrowRight className="ml-2 h-4 w-4" /></Link>
                  </Button>
                  {!user && (
                    <Button asChild variant="outline" size="lg" className="border-border">
                      <Link to="/register">Ro'yxatdan o'tish</Link>
                    </Button>
                  )}
                </div>
              </motion.div>
            </motion.div>

            {/* Featured Slider */}
            {featured && featured.length > 0 && (
              <motion.div
                initial={{ opacity: 0, x: 40 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.7, delay: 0.2 }}
                className="w-full lg:w-[480px] xl:w-[540px] shrink-0"
              >
                <FeaturedSlider manhwas={featured} />
              </motion.div>
            )}
          </div>
        </div>
      </section>

      {/* Popular */}
      <section className="container mx-auto px-4 py-12">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-primary" />
            <h2 className="font-heading text-2xl font-bold text-foreground">Ommabop</h2>
          </div>
          <Button asChild variant="ghost" size="sm" className="text-muted-foreground">
            <Link to="/browse?sort=popular">Barchasi <ArrowRight className="ml-1 h-3 w-3" /></Link>
          </Button>
        </div>
        {popular && popular.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {popular.map((m) => <ManhwaCard key={m.id} manhwa={m} />)}
          </div>
        ) : (
          <div className="text-center py-16 text-muted-foreground">
            <BookOpen className="h-12 w-12 mx-auto mb-3 opacity-30" />
            <p>Hali manhwa mavjud emas.</p>
          </div>
        )}
      </section>

      {/* Latest */}
      <section className="container mx-auto px-4 py-12">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-primary" />
            <h2 className="font-heading text-2xl font-bold text-foreground">So'nggi yangilanishlar</h2>
          </div>
          <Button asChild variant="ghost" size="sm" className="text-muted-foreground">
            <Link to="/browse?sort=latest">Barchasi <ArrowRight className="ml-1 h-3 w-3" /></Link>
          </Button>
        </div>
        {latest && latest.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {latest.map((m) => <ManhwaCard key={m.id} manhwa={m} />)}
          </div>
        ) : (
          <div className="text-center py-16 text-muted-foreground">
            <Clock className="h-12 w-12 mx-auto mb-3 opacity-30" />
            <p>Hali yangilanishlar yo'q.</p>
          </div>
        )}
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-8 mt-12">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          <p>© 2026 ManhwaVerse. Barcha huquqlar himoyalangan.</p>
        </div>
      </footer>
    </div>
  );
}
