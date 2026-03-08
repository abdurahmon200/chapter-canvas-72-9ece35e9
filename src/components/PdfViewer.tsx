import { useEffect, useState, useRef, useCallback } from 'react';
import * as pdfjsLib from 'pdfjs-dist';

pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;

interface PdfViewerProps {
  url: string;
}

export default function PdfViewer({ url }: PdfViewerProps) {
  const [pageImages, setPageImages] = useState<(string | null)[]>([]);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const pdfRef = useRef<pdfjsLib.PDFDocumentProxy | null>(null);
  const renderingRef = useRef<Set<number>>(new Set());
  const observerRef = useRef<IntersectionObserver | null>(null);
  const placeholderRefs = useRef<Map<number, HTMLDivElement>>(new Map());

  const renderPage = useCallback(async (pageNum: number) => {
    if (!pdfRef.current || renderingRef.current.has(pageNum)) return;
    renderingRef.current.add(pageNum);

    try {
      const page = await pdfRef.current.getPage(pageNum);
      const scale = 3;
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement('canvas');
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      const ctx = canvas.getContext('2d')!;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      await page.render({ canvasContext: ctx, viewport }).promise;

      setPageImages(prev => {
        const updated = [...prev];
        updated[pageNum - 1] = canvas.toDataURL('image/png', 1.0);
        return updated;
      });
    } catch (err) {
      console.error(`PDF page ${pageNum} render error:`, err);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadPdf() {
      try {
        setLoading(true);
        setError(null);
        const pdf = await pdfjsLib.getDocument(url).promise;
        if (cancelled) return;

        pdfRef.current = pdf;
        setTotalPages(pdf.numPages);
        setPageImages(new Array(pdf.numPages).fill(null));
        setLoading(false);

        // Render first 3 pages immediately
        for (let i = 1; i <= Math.min(3, pdf.numPages); i++) {
          if (cancelled) return;
          await renderPage(i);
        }
      } catch (err: any) {
        console.error('PDF load error:', err);
        if (!cancelled) {
          setError(err.message || 'PDF yuklanmadi');
          setLoading(false);
        }
      }
    }

    loadPdf();
    return () => {
      cancelled = true;
      pdfRef.current = null;
      renderingRef.current.clear();
    };
  }, [url, renderPage]);

  useEffect(() => {
    if (totalPages === 0) return;

    observerRef.current = new IntersectionObserver(
      (entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            const pageNum = Number(entry.target.getAttribute('data-page'));
            if (pageNum && !renderingRef.current.has(pageNum)) {
              renderPage(pageNum);
            }
          }
        });
      },
      { rootMargin: '800px 0px' }
    );

    placeholderRefs.current.forEach((el) => {
      observerRef.current?.observe(el);
    });

    return () => { observerRef.current?.disconnect(); };
  }, [totalPages, renderPage]);

  const setPlaceholderRef = useCallback((pageNum: number, el: HTMLDivElement | null) => {
    if (el) {
      placeholderRefs.current.set(pageNum, el);
      observerRef.current?.observe(el);
    } else {
      placeholderRefs.current.delete(pageNum);
    }
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-center space-y-3">
          <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full mx-auto" />
          <p className="text-muted-foreground text-sm">PDF yuklanmoqda...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-20 text-destructive">
        <p>Xatolik: {error}</p>
      </div>
    );
  }

  return (
    <div style={{ userSelect: 'none', WebkitUserSelect: 'none', WebkitTouchCallout: 'none' }}>
      {pageImages.map((src, i) => (
        <div key={i} ref={(el) => setPlaceholderRef(i + 1, el)} data-page={i + 1}>
          {src ? (
            <img
              src={src}
              alt={`Sahifa ${i + 1}`}
              className="w-full block pointer-events-none"
              draggable={false}
              style={{ imageRendering: 'auto', WebkitTouchCallout: 'none' }}
            />
          ) : (
            <div className="w-full flex items-center justify-center bg-muted/30" style={{ aspectRatio: '0.707' }}>
              <div className="animate-spin h-6 w-6 border-3 border-primary border-t-transparent rounded-full" />
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
