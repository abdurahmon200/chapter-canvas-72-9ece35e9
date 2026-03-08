import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Save, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';

export default function SettingsManager() {
  const queryClient = useQueryClient();
  const [telegramUrl, setTelegramUrl] = useState('');

  const { isLoading } = useQuery({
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

  const saveSetting = useMutation({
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

  if (isLoading) return <p className="text-sm text-muted-foreground">Yuklanmoqda...</p>;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-heading text-lg font-semibold text-foreground mb-4">Sayt sozlamalari</h2>
      </div>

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
          onClick={() => saveSetting.mutate()}
          disabled={saveSetting.isPending}
          className="gradient-primary text-primary-foreground"
          size="sm"
        >
          <Save className="h-4 w-4 mr-1.5" />
          {saveSetting.isPending ? 'Saqlanmoqda...' : 'Saqlash'}
        </Button>
      </div>
    </div>
  );
}
