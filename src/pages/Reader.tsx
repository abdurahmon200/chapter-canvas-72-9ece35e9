import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight, ArrowLeft } from 'lucide-react';
import { useEffect, useCallback } from 'react';
import PdfViewer from '@/components/PdfViewer';

export default function Reader() {
  const { manhwaId, chapterId } = useParams<{ manhwaId: string; chapterId: string }>();
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();

  const { data: chapter } = useQuery({
    queryKey: ['chapter', chapterId],
    queryFn: async () => {
      const { data } = await supabase.from('chapters').select('*').eq('id', chapterId!).single();
      return data;
    },
    enabled: !!chapterId,
  });

  const { data: pages } = useQuery({
    queryKey: ['chapter-pages', chapterId],
    queryFn: async () => {
      const { data } = await supabase.from('chapter_pages').select('*').eq('chapter_id', chapterId!).order('page_number', { ascending: true });
      return data || [];
    },
    enabled: !!chapterId,
  });

  const { data: allChapters } = useQuery({
    queryKey: ['all-chapters', manhwaId],
    queryFn: async () => {
      const { data } = await supabase.from('chapters').select('id, chapter_number').eq('manhwa_id', manhwaId!).order('chapter_number', { ascending: true });
      return data || [];
    },
    enabled: !!manhwaId,
  });

  // Content protection: disable right-click, drag, keyboard shortcuts, mobile long-press
  useEffect(() => {
    const preventContext = (e: Event) => e.preventDefault();
    const preventDrag = (e: DragEvent) => e.preventDefault();
    const preventKeys = (e: KeyboardEvent) => {
      if (
        e.key === 'PrintScreen' ||
        (e.ctrlKey && (e.key === 's' || e.key === 'S' || e.key === 'p' || e.key === 'P')) ||
        (e.ctrlKey && e.shiftKey && (e.key === 'i' || e.key === 'I' || e.key === 'j' || e.key === 'J')) ||
        e.key === 'F12'
      ) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    // Prevent long-press context menu on mobile Chrome
    let longPressTimer: ReturnType<typeof setTimeout>;
    const preventTouchStart = (e: TouchEvent) => {
      if (e.touches.length > 1) e.preventDefault(); // block pinch-to-save
      longPressTimer = setTimeout(() => {
        e.preventDefault();
      }, 500);
    };
    const preventTouchEnd = () => {
      clearTimeout(longPressTimer);
    };
    const preventTouchMove = () => {
      clearTimeout(longPressTimer);
    };

    // Hide content when tab loses focus (screen recording deterrent)
    const handleVisibility = () => {
      const contentEl = document.getElementById('reader-content');
      if (contentEl) {
        contentEl.style.visibility = document.hidden ? 'hidden' : 'visible';
      }
    };

    // Prevent copy/cut/paste
    const preventCopy = (e: Event) => e.preventDefault();

    // Add CSS to prevent image saving on mobile
    const style = document.createElement('style');
    style.id = 'reader-protection-style';
    style.textContent = `
      #reader-content img {
        -webkit-touch-callout: none !important;
        -webkit-user-select: none !important;
        -khtml-user-select: none !important;
        -moz-user-select: none !important;
        -ms-user-select: none !important;
        user-select: none !important;
        pointer-events: none !important;
      }
      #reader-content {
        -webkit-touch-callout: none !important;
        -webkit-user-select: none !important;
        user-select: none !important;
      }
      /* Overlay to block direct image interaction on mobile */
      #reader-content::after {
        content: '';
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        z-index: 10;
        background: transparent;
      }
    `;
    document.head.appendChild(style);

    document.addEventListener('contextmenu', preventContext);
    document.addEventListener('dragstart', preventDrag);
    document.addEventListener('keydown', preventKeys);
    document.addEventListener('visibilitychange', handleVisibility);
    document.addEventListener('copy', preventCopy);
    document.addEventListener('cut', preventCopy);
    document.addEventListener('touchstart', preventTouchStart, { passive: false });
    document.addEventListener('touchend', preventTouchEnd);
    document.addEventListener('touchmove', preventTouchMove);

    return () => {
      document.removeEventListener('contextmenu', preventContext);
      document.removeEventListener('dragstart', preventDrag);
      document.removeEventListener('keydown', preventKeys);
      document.removeEventListener('visibilitychange', handleVisibility);
      document.removeEventListener('copy', preventCopy);
      document.removeEventListener('cut', preventCopy);
      document.removeEventListener('touchstart', preventTouchStart);
      document.removeEventListener('touchend', preventTouchEnd);
      document.removeEventListener('touchmove', preventTouchMove);
      clearTimeout(longPressTimer);
      document.getElementById('reader-protection-style')?.remove();
    };
  }, []);

  // Save reading history
  useEffect(() => {
    if (user && manhwaId && chapterId) {
      supabase.from('reading_history').upsert(
        { user_id: user.id, manhwa_id: manhwaId, chapter_id: chapterId, page_number: 1, updated_at: new Date().toISOString() },
        { onConflict: 'user_id,manhwa_id' }
      );
    }
  }, [user, manhwaId, chapterId]);

  // Increment view count
  useEffect(() => {
    if (manhwaId && chapter?.chapter_number === 1) {
      supabase.from('manhwas').select('view_count').eq('id', manhwaId).single().then(({ data }) => {
        if (data) {
          supabase.from('manhwas').update({ view_count: (data.view_count || 0) + 1 }).eq('id', manhwaId);
        }
      });
    }
  }, [manhwaId, chapter]);

  const currentIndex = allChapters?.findIndex((c) => c.id === chapterId) ?? -1;
  const prevChapter = currentIndex > 0 ? allChapters?.[currentIndex - 1] : null;
  const nextChapter = currentIndex >= 0 && allChapters && currentIndex < allChapters.length - 1 ? allChapters[currentIndex + 1] : null;

  // Check if this chapter is a PDF (page_number = 0)
  const isPdf = pages && pages.length === 1 && pages[0].page_number === 0;

  return (
    <div className="min-h-screen bg-background">
      {/* Top bar */}
      <div className="sticky top-0 z-50 glass-card border-b border-border">
        <div className="container mx-auto px-4 flex items-center justify-between h-12">
          <Button variant="ghost" size="sm" asChild>
            <Link to={`/manhwa/${manhwaId}`}><ArrowLeft className="h-4 w-4 mr-1" /> Orqaga</Link>
          </Button>
          <span className="text-sm font-medium text-foreground">
            Bob {chapter?.chapter_number} {chapter?.title && `- ${chapter.title}`}
          </span>
          <div className="w-20" />
        </div>
      </div>

      {/* Pages - protected content */}
      <div
        id="reader-content"
        className="max-w-3xl mx-auto relative"
        style={{
          userSelect: 'none',
          WebkitUserSelect: 'none',
          WebkitTouchCallout: 'none',
          pointerEvents: 'auto',
        }}
        onCopy={(e) => e.preventDefault()}
        onCut={(e) => e.preventDefault()}
      >
        {isPdf ? (
          <PdfViewer url={pages[0].image_url} />
        ) : pages && pages.length > 0 ? (
          pages.map((page) => (
            <img
              key={page.id}
              src={page.image_url}
              alt={`Sahifa ${page.page_number}`}
              className="w-full block pointer-events-none"
              loading="lazy"
              draggable={false}
              style={{ imageRendering: 'auto', WebkitTouchCallout: 'none' }}
            />
          ))
        ) : (
          <div className="text-center py-20 text-muted-foreground">Bu bobda sahifalar yo'q.</div>
        )}
      </div>

      {/* Navigation */}
      <div className="container mx-auto px-4 py-6 flex items-center justify-between">
        {prevChapter ? (
          <Button variant="outline" onClick={() => navigate(`/read/${manhwaId}/${prevChapter.id}`)}>
            <ChevronLeft className="h-4 w-4 mr-1" /> Oldingi
          </Button>
        ) : <div />}
        {nextChapter ? (
          <Button className="gradient-primary text-primary-foreground" onClick={() => navigate(`/read/${manhwaId}/${nextChapter.id}`)}>
            Keyingi <ChevronRight className="h-4 w-4 ml-1" />
          </Button>
        ) : (
          <Button variant="outline" asChild>
            <Link to={`/manhwa/${manhwaId}`}>Tafsilotlarga qaytish</Link>
          </Button>
        )}
      </div>
    </div>
  );
}
