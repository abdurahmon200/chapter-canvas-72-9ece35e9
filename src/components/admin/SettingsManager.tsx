import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Save, ExternalLink, Plus, Trash2, Coins } from 'lucide-react';
import { toast } from 'sonner';

interface CoinPackage {
  coins: number;
  price: string;
}

export default function SettingsManager() {
  const queryClient = useQueryClient();
  const [telegramUrl, setTelegramUrl] = useState('');
  const [packages, setPackages] = useState<CoinPackage[]>([]);

  const { isLoading: loadingTelegram } = useQuery({
    queryKey: ['site-setting', 'telegram_url'],
    queryFn: async () => {
      const { data } = await supabase
        .from('site_settings')
        .select('value')
        .eq('key', 'telegram_url')
        .single();
      const val = data?.value || '';
      setTelegramUrl(val);
      return val;
    },
  });

  const { isLoading: loadingPackages } = useQuery({
    queryKey: ['site-setting', 'coin_packages'],
    queryFn: async () => {
      const { data } = await supabase
        .from('site_settings')
        .select('value')
        .eq('key', 'coin_packages')
        .single();
      try {
        const parsed = JSON.parse(data?.value || '[]') as CoinPackage[];
        setPackages(parsed);
        return parsed;
      } catch {
        return [];
      }
    },
  });

  const saveTelegram = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from('site_settings')
        .update({ value: telegramUrl, updated_at: new Date().toISOString() })
        .eq('key', 'telegram_url');
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['site-setting', 'telegram_url'] });
      toast.success('Telegram havolasi saqlandi!');
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const savePackages = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from('site_settings')
        .update({ value: JSON.stringify(packages), updated_at: new Date().toISOString() })
        .eq('key', 'coin_packages');
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['site-setting', 'coin_packages'] });
      toast.success('Tanga paketlari saqlandi!');
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const addPackage = () => {
    setPackages([...packages, { coins: 0, price: '' }]);
  };

  const updatePackage = (index: number, field: keyof CoinPackage, value: string | number) => {
    const updated = [...packages];
    if (field === 'coins') {
      updated[index].coins = Number(value) || 0;
    } else {
      updated[index].price = value as string;
    }
    setPackages(updated);
  };

  const removePackage = (index: number) => {
    setPackages(packages.filter((_, i) => i !== index));
  };

  if (loadingTelegram || loadingPackages) {
    return <p className="text-sm text-muted-foreground">Yuklanmoqda...</p>;
  }

  return (
    <div className="space-y-8">
      <h2 className="font-heading text-lg font-semibold text-foreground">Sayt sozlamalari</h2>

      {/* Telegram URL */}
      <div className="p-4 rounded-lg border border-border bg-card space-y-4">
        <div className="space-y-2">
          <Label className="text-foreground font-medium">Telegram havolasi (tanga sotib olish uchun)</Label>
          <div className="flex gap-2">
            <Input
              value={telegramUrl}
              onChange={(e) => setTelegramUrl(e.target.value)}
              placeholder="https://t.me/username"
              className="bg-secondary border-border flex-1"
            />
            {telegramUrl && (
              <a href={telegramUrl} target="_blank" rel="noopener noreferrer">
                <Button variant="outline" size="icon" className="border-border shrink-0">
                  <ExternalLink className="h-4 w-4" />
                </Button>
              </a>
            )}
          </div>
          <p className="text-xs text-muted-foreground">
            Foydalanuvchilar tanga sotib olishda shu havolaga yo'naltiriladi
          </p>
        </div>
        <Button
          onClick={() => saveTelegram.mutate()}
          disabled={saveTelegram.isPending}
          className="gradient-primary text-primary-foreground"
          size="sm"
        >
          <Save className="h-4 w-4 mr-1.5" />
          {saveTelegram.isPending ? 'Saqlanmoqda...' : 'Saqlash'}
        </Button>
      </div>

      {/* Coin Packages */}
      <div className="p-4 rounded-lg border border-border bg-card space-y-4">
        <div className="flex items-center justify-between">
          <Label className="text-foreground font-medium flex items-center gap-2">
            <Coins className="h-4 w-4 text-amber-500" />
            Tanga paketlari (narx va miqdor)
          </Label>
          <Button variant="outline" size="sm" onClick={addPackage} className="border-border gap-1.5">
            <Plus className="h-3.5 w-3.5" /> Qo'shish
          </Button>
        </div>

        {packages.length === 0 ? (
          <p className="text-sm text-muted-foreground">Hali paketlar yo'q. Yangi paket qo'shing.</p>
        ) : (
          <div className="space-y-3">
            {packages.map((pkg, i) => (
              <div key={i} className="flex items-center gap-2">
                <div className="flex-1 min-w-0">
                  <Input
                    type="number"
                    value={pkg.coins || ''}
                    onChange={(e) => updatePackage(i, 'coins', e.target.value)}
                    placeholder="Tanga soni"
                    className="bg-secondary border-border"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <Input
                    value={pkg.price}
                    onChange={(e) => updatePackage(i, 'price', e.target.value)}
                    placeholder="Narxi (masalan: 10 000 so'm)"
                    className="bg-secondary border-border"
                  />
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => removePackage(i)}
                  className="text-destructive shrink-0"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        )}

        <Button
          onClick={() => savePackages.mutate()}
          disabled={savePackages.isPending}
          className="gradient-primary text-primary-foreground"
          size="sm"
        >
          <Save className="h-4 w-4 mr-1.5" />
          {savePackages.isPending ? 'Saqlanmoqda...' : 'Paketlarni saqlash'}
        </Button>
      </div>
    </div>
  );
}
