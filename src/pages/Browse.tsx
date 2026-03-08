import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import ManhwaCard from '@/components/ManhwaCard';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Search, BookOpen, SlidersHorizontal, X } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { motion, AnimatePresence } from 'framer-motion';

const GENRES = ['Action', 'Romance', 'Fantasy', 'Drama', 'Comedy', 'Horror', 'Sci-Fi', 'Slice of Life', 'Adventure', 'Mystery'];
const STATUSES = ['ongoing', 'completed', 'hiatus'];
const SORT_OPTIONS = [
  { value: 'latest', label: 'Eng yangi' },
  { value: 'popular', label: 'Ommabop' },
  { value: 'rating', label: 'Reyting bo\'yicha' },
  { value: 'az', label: 'A-Z' },
];

export default function Browse() {
  const [search, setSearch] = useState('');
  const [selectedGenre, setSelectedGenre] = useState<string | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [sortBy, setSortBy] = useState('latest');
  const [showFilters, setShowFilters] = useState(false);

  const { data: manhwas, isLoading } = useQuery({
    queryKey: ['manhwas-browse', search, selectedGenre, selectedStatus, sortBy],
    queryFn: async () => {
      let query = supabase.from('manhwas').select('*');
      if (search) query = query.ilike('title', `%${search}%`);
      if (selectedGenre) query = query.contains('genres', [selectedGenre]);
      if (selectedStatus && selectedStatus !== 'all') query = query.eq('status', selectedStatus);

      switch (sortBy) {
        case 'popular': query = query.order('view_count', { ascending: false }); break;
        case 'rating': query = query.order('rating', { ascending: false }); break;
        case 'az': query = query.order('title', { ascending: true }); break;
        default: query = query.order('created_at', { ascending: false });
      }

      const { data } = await query;
      return data || [];
    },
  });

  const activeFilters = (selectedGenre ? 1 : 0) + (selectedStatus !== 'all' ? 1 : 0);

  const clearFilters = () => {
    setSelectedGenre(null);
    setSelectedStatus('all');
    setSearch('');
    setSortBy('latest');
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="font-heading text-3xl font-bold text-foreground mb-6">Manhwalar</h1>

      {/* Search + Filter Toggle */}
      <div className="flex gap-2 mb-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Manhwa qidirish..."
            className="pl-10 bg-secondary border-border"
          />
        </div>
        <Button
          variant={showFilters ? 'default' : 'outline'}
          size="icon"
          onClick={() => setShowFilters(!showFilters)}
          className="relative shrink-0"
        >
          <SlidersHorizontal className="h-4 w-4" />
          {activeFilters > 0 && (
            <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-primary text-primary-foreground text-[10px] flex items-center justify-center">
              {activeFilters}
            </span>
          )}
        </Button>
      </div>

      {/* Expanded Filters */}
      <AnimatePresence>
        {showFilters && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden mb-4"
          >
            <div className="p-4 rounded-lg border border-border bg-card space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-foreground">Filtrlar</span>
                {activeFilters > 0 && (
                  <Button variant="ghost" size="sm" onClick={clearFilters} className="text-xs text-muted-foreground gap-1">
                    <X className="h-3 w-3" /> Tozalash
                  </Button>
                )}
              </div>

              <div className="flex gap-3 flex-wrap">
                <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                  <SelectTrigger className="w-[140px] bg-secondary border-border">
                    <SelectValue placeholder="Holat" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Barchasi</SelectItem>
                    {STATUSES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                  </SelectContent>
                </Select>

                <Select value={sortBy} onValueChange={setSortBy}>
                  <SelectTrigger className="w-[160px] bg-secondary border-border">
                    <SelectValue placeholder="Saralash" />
                  </SelectTrigger>
                  <SelectContent>
                    {SORT_OPTIONS.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Genre filter */}
      <div className="flex gap-2 flex-wrap mb-8">
        <Button
          variant={selectedGenre === null ? 'default' : 'outline'}
          size="sm"
          onClick={() => setSelectedGenre(null)}
          className={selectedGenre === null ? 'gradient-primary text-primary-foreground border-0' : ''}
        >
          Barchasi
        </Button>
        {GENRES.map((g) => (
          <Button
            key={g}
            variant={selectedGenre === g ? 'default' : 'outline'}
            size="sm"
            onClick={() => setSelectedGenre(g === selectedGenre ? null : g)}
            className={selectedGenre === g ? 'gradient-primary text-primary-foreground border-0' : ''}
          >
            {g}
          </Button>
        ))}
      </div>

      {/* Results count */}
      {manhwas && <p className="text-xs text-muted-foreground mb-4">{manhwas.length} ta manhwa topildi</p>}

      {isLoading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="aspect-[3/4] rounded-lg bg-secondary animate-pulse" />
          ))}
        </div>
      ) : manhwas && manhwas.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          {manhwas.map((m) => <ManhwaCard key={m.id} manhwa={m} />)}
        </div>
      ) : (
        <div className="text-center py-20 text-muted-foreground">
          <BookOpen className="h-12 w-12 mx-auto mb-3 opacity-30" />
          <p>Manhwa topilmadi.</p>
          {activeFilters > 0 && (
            <Button variant="ghost" size="sm" onClick={clearFilters} className="mt-2">Filtrlarni tozalash</Button>
          )}
        </div>
      )}
    </div>
  );
}
