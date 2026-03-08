import { Link } from 'react-router-dom';
import { Star, Eye } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Tables } from '@/integrations/supabase/types';
import { motion } from 'framer-motion';

interface ManhwaCardProps {
  manhwa: Tables<'manhwas'>;
}

export default function ManhwaCard({ manhwa }: ManhwaCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -4 }}
      transition={{ duration: 0.3 }}
    >
      <Link to={`/manhwa/${manhwa.id}`} className="group block">
        <div className="relative aspect-[3/4] rounded-lg overflow-hidden bg-secondary">
          {manhwa.cover_url ? (
            <img
              src={manhwa.cover_url}
              alt={manhwa.title}
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
              loading="lazy"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-muted-foreground">
              No Cover
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-background/90 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
          {manhwa.status && (
            <Badge className="absolute top-2 left-2 text-xs gradient-primary text-primary-foreground border-0">
              {manhwa.status}
            </Badge>
          )}
        </div>
        <div className="mt-2 space-y-1">
          <h3 className="font-heading font-semibold text-sm text-foreground line-clamp-2 group-hover:text-primary transition-colors">
            {manhwa.title}
          </h3>
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            {manhwa.rating != null && manhwa.rating > 0 && (
              <span className="flex items-center gap-1">
                <Star className="h-3 w-3 text-accent fill-accent" />
                {Number(manhwa.rating).toFixed(1)}
              </span>
            )}
            {manhwa.view_count != null && manhwa.view_count > 0 && (
              <span className="flex items-center gap-1">
                <Eye className="h-3 w-3" />
                {manhwa.view_count > 1000 ? `${(manhwa.view_count / 1000).toFixed(1)}k` : manhwa.view_count}
              </span>
            )}
          </div>
          {manhwa.genres && manhwa.genres.length > 0 && (
            <div className="flex gap-1 flex-wrap">
              {manhwa.genres.slice(0, 2).map((g) => (
                <span key={g} className="text-[10px] px-1.5 py-0.5 rounded-sm bg-secondary text-muted-foreground">{g}</span>
              ))}
            </div>
          )}
        </div>
      </Link>
    </motion.div>
  );
}
