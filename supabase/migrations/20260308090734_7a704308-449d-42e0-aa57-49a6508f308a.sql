
-- Add coin_cost column to chapters (default 3)
ALTER TABLE public.chapters ADD COLUMN IF NOT EXISTS coin_cost integer NOT NULL DEFAULT 3;

-- Update purchase_chapter function to use per-chapter cost
CREATE OR REPLACE FUNCTION public.purchase_chapter(p_user_id uuid, p_chapter_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_cost integer;
  v_current_coins integer;
  v_chapter_paid boolean;
  v_already_purchased boolean;
BEGIN
  SELECT is_paid, coin_cost INTO v_chapter_paid, v_cost FROM chapters WHERE id = p_chapter_id;
  IF NOT v_chapter_paid THEN RETURN true; END IF;

  SELECT EXISTS(
    SELECT 1 FROM coin_transactions 
    WHERE user_id = p_user_id AND type = 'chapter_purchase' AND description = p_chapter_id::text
  ) INTO v_already_purchased;
  IF v_already_purchased THEN RETURN true; END IF;

  SELECT coins INTO v_current_coins FROM profiles WHERE user_id = p_user_id FOR UPDATE;
  IF v_current_coins < v_cost THEN RETURN false; END IF;

  UPDATE profiles SET coins = coins - v_cost WHERE user_id = p_user_id;
  INSERT INTO coin_transactions (user_id, amount, type, description)
  VALUES (p_user_id, -v_cost, 'chapter_purchase', p_chapter_id::text);
  RETURN true;
END;
$$;
