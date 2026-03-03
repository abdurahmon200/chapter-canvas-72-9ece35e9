import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import ManhwaCard from '@/components/ManhwaCard';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Search, BookOpen } from 'lucide-react';

const GENRES = ['Action', 'Romance', 'Fantasy', 'Drama', 'Comedy', 'Horror', 'Sci-Fi', 'Slice of Life', 'Adventure', 'Mystery'];

export default function Browse() {
  const [search, setSearch] = useState('');
  const [selectedGenre, setSelectedGenre] = useState<string | null>(null);

  const { data: manhwas, isLoading } = useQuery({
    queryKey: ['manhwas-browse', search, selectedGenre],
    queryFn: async () => {
      let query = supabase.from('manhwas').select('*').order('created_at', { ascending: false });
      if (search) query = query.ilike('title', `%${search}%`);
      if (selectedGenre) query = query.contains('genres', [selectedGenre]);
      const { data } = await query;
      return data || [];
    },
  });

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="font-heading text-3xl font-bold text-foreground mb-6">Browse Manhwa</h1>

      {/* Search */}
      <div className="relative mb-6">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search manhwa..."
          className="pl-10 bg-secondary border-border"
        />
      </div>

      {/* Genre filter */}
      <div className="flex gap-2 flex-wrap mb-8">
        <Button
          variant={selectedGenre === null ? 'default' : 'outline'}
          size="sm"
          onClick={() => setSelectedGenre(null)}
          className={selectedGenre === null ? 'gradient-primary text-primary-foreground border-0' : ''}
        >
          All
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
          <p>No manhwa found.</p>
        </div>
      )}
    </div>
  );
}
