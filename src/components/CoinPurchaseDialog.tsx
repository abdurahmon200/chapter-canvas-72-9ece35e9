import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Coins, X, ExternalLink } from 'lucide-react';

interface CoinPackage {
  coins: number;
  price: string;
}

interface CoinPurchaseDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function CoinPurchaseDialog({ open, onOpenChange }: CoinPurchaseDialogProps) {
  const { data: telegramUrl } = useQuery({
    queryKey: ['site-setting', 'telegram_url'],
    queryFn: async () => {
      const { data } = await supabase
        .from('site_settings')
        .select('value')
        .eq('key', 'telegram_url')
        .single();
      return data?.value || 'https://t.me/axibro_admin';
    },
    staleTime: 1000 * 60 * 5,
  });

  const { data: packages } = useQuery({
    queryKey: ['site-setting', 'coin_packages'],
    queryFn: async () => {
      const { data } = await supabase
        .from('site_settings')
        .select('value')
        .eq('key', 'coin_packages')
        .single();
      try {
        return JSON.parse(data?.value || '[]') as CoinPackage[];
      } catch {
        return [] as CoinPackage[];
      }
    },
    staleTime: 1000 * 60 * 5,
  });

  const telegramHandle = telegramUrl
    ? '@' + telegramUrl.replace(/^https?:\/\/t\.me\//, '')
    : '@admin';

  const coinPackages = packages && packages.length > 0 ? packages : [
    { coins: 100, price: "10 000 so'm" },
    { coins: 500, price: "50 000 so'm" },
    { coins: 1000, price: "100 000 so'm" },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-card border-border max-w-sm sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-heading text-xl text-foreground">
            <Coins className="h-6 w-6 text-amber-500" />
            Tangalar sotib olish
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Tangalarni sotib olish uchun Telegram orqali bog'laning:{' '}
            <a
              href={telegramUrl || '#'}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary font-semibold hover:underline inline-flex items-center gap-1"
            >
              {telegramHandle}
              <ExternalLink className="h-3 w-3" />
            </a>
          </p>

          <div className="rounded-lg border border-border overflow-hidden">
            {coinPackages.map((pkg, i) => (
              <div
                key={i}
                className={`flex items-center justify-between px-4 py-3 ${
                  i < coinPackages.length - 1 ? 'border-b border-border' : ''
                }`}
              >
                <span className="flex items-center gap-2 text-sm text-foreground font-medium">
                  <Coins className="h-4 w-4 text-amber-500" />
                  {pkg.coins} ta tanga
                </span>
                <span className="text-sm font-bold text-amber-500">{pkg.price}</span>
              </div>
            ))}
          </div>

          <Button
            variant="outline"
            className="w-full border-border"
            onClick={() => onOpenChange(false)}
          >
            <X className="h-4 w-4 mr-1.5" />
            Yopish
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
