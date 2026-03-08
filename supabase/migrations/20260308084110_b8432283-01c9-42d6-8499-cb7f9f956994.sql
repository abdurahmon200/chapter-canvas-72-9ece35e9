
-- Drop the policy that depends on is_vip first
DROP POLICY IF EXISTS "Free chapters viewable by everyone" ON public.chapters;

-- Now create a simple open SELECT policy for chapters
CREATE POLICY "Chapters viewable by everyone" ON public.chapters FOR SELECT USING (true);

-- Now safely drop VIP columns
ALTER TABLE public.profiles DROP COLUMN IF EXISTS is_vip;
ALTER TABLE public.profiles DROP COLUMN IF EXISTS vip_expires_at;
ALTER TABLE public.chapters DROP COLUMN IF EXISTS is_vip;
