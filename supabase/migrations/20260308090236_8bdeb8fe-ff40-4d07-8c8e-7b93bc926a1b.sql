
-- Add coins column to profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS coins integer NOT NULL DEFAULT 0;

-- Add is_paid column to chapters
ALTER TABLE public.chapters ADD COLUMN IF NOT EXISTS is_paid boolean NOT NULL DEFAULT false;

-- Create coin transactions table
CREATE TABLE public.coin_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  amount integer NOT NULL,
  type text NOT NULL, -- 'admin_topup', 'chapter_purchase'
  description text,
  created_at timestamp with time zone DEFAULT now()
);

ALTER TABLE public.coin_transactions ENABLE ROW LEVEL SECURITY;

-- Users can view own transactions
CREATE POLICY "Users can view own transactions" ON public.coin_transactions
  FOR SELECT USING (auth.uid() = user_id);

-- Admins can view all transactions
CREATE POLICY "Admins can view all transactions" ON public.coin_transactions
  FOR SELECT USING (has_role(auth.uid(), 'admin'::app_role));

-- Admins can insert transactions
CREATE POLICY "Admins can insert transactions" ON public.coin_transactions
  FOR INSERT WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- Users can insert own purchase transactions
CREATE POLICY "Users can insert own purchase transactions" ON public.coin_transactions
  FOR INSERT WITH CHECK (auth.uid() = user_id AND type = 'chapter_purchase');

-- Create function to deduct coins for chapter purchase
CREATE OR REPLACE FUNCTION public.purchase_chapter(p_user_id uuid, p_chapter_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_cost integer := 3;
  v_current_coins integer;
  v_chapter_paid boolean;
  v_already_purchased boolean;
BEGIN
  -- Check if chapter is paid
  SELECT is_paid INTO v_chapter_paid FROM chapters WHERE id = p_chapter_id;
  IF NOT v_chapter_paid THEN
    RETURN true; -- free chapter
  END IF;

  -- Check if already purchased
  SELECT EXISTS(
    SELECT 1 FROM coin_transactions 
    WHERE user_id = p_user_id AND type = 'chapter_purchase' AND description = p_chapter_id::text
  ) INTO v_already_purchased;
  
  IF v_already_purchased THEN
    RETURN true;
  END IF;

  -- Check balance
  SELECT coins INTO v_current_coins FROM profiles WHERE user_id = p_user_id FOR UPDATE;
  IF v_current_coins < v_cost THEN
    RETURN false;
  END IF;

  -- Deduct coins
  UPDATE profiles SET coins = coins - v_cost WHERE user_id = p_user_id;
  
  -- Record transaction
  INSERT INTO coin_transactions (user_id, amount, type, description)
  VALUES (p_user_id, -v_cost, 'chapter_purchase', p_chapter_id::text);

  RETURN true;
END;
$$;

-- Create function to add coins (admin only)
CREATE OR REPLACE FUNCTION public.add_coins(p_user_id uuid, p_amount integer)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT has_role(auth.uid(), 'admin'::app_role) THEN
    RETURN false;
  END IF;

  UPDATE profiles SET coins = coins + p_amount WHERE user_id = p_user_id;
  
  INSERT INTO coin_transactions (user_id, amount, type, description)
  VALUES (p_user_id, p_amount, 'admin_topup', 'Admin tomonidan qo''shildi');

  RETURN true;
END;
$$;
