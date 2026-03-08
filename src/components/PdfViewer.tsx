import { useEffect, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';

// Use worker from unpkg CDN matching installed version
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;

interface PdfViewerProps {
  url: string;
}

export default function PdfViewer({ url }: PdfViewerProps) {
  const [pageImages, setPageImages] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function renderPdf() {
      try {
        setLoading(true);
        setError(null);

        const pdf = await pdfjsLib.getDocument(url).promise;
        const images: string[] = [];

        for (let i = 1; i <= pdf.numPages; i++) {
          if (cancelled) return;
          const page = await pdf.getPage(i);
          // Use scale 2 for high quality rendering
          // Use scale 3 for crisp high-quality rendering (no quality loss)
          const scale = 3;
          const viewport = page.getViewport({ scale });

          const canvas = document.createElement('canvas');
          canvas.width = viewport.width;
          canvas.height = viewport.height;
          const ctx = canvas.getContext('2d')!;
          // Enable high-quality image rendering
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';

          await page.render({ canvasContext: ctx, viewport }).promise;
          images.push(canvas.toDataURL('image/png', 1.0));
        }

        if (!cancelled) {
          setPageImages(images);
          setLoading(false);
        }
      } catch (err: any) {
        console.error('PDF render error:', err);
        if (!cancelled) {
          setError(err.message || 'PDF yuklanmadi');
          setLoading(false);
        }
      }
    }

    renderPdf();
    return () => { cancelled = true; };
  }, [url]);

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
        <img
          key={i}
          src={src}
          alt={`Sahifa ${i + 1}`}
          className="w-full block pointer-events-none"
          loading="lazy"
          draggable={false}
          style={{ imageRendering: 'auto', WebkitTouchCallout: 'none' }}
        />
      ))}
    </div>
  );
}
