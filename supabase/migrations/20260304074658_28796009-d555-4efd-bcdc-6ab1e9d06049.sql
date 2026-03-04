
-- Fix: Drop all RESTRICTIVE policies and recreate as PERMISSIVE

-- ============ manhwas ============
DROP POLICY IF EXISTS "Manhwas viewable by everyone" ON public.manhwas;
DROP POLICY IF EXISTS "Admins can insert manhwas" ON public.manhwas;
DROP POLICY IF EXISTS "Admins can update manhwas" ON public.manhwas;
DROP POLICY IF EXISTS "Admins can delete manhwas" ON public.manhwas;

CREATE POLICY "Manhwas viewable by everyone" ON public.manhwas FOR SELECT USING (true);
CREATE POLICY "Admins can insert manhwas" ON public.manhwas FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update manhwas" ON public.manhwas FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can delete manhwas" ON public.manhwas FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- ============ chapters ============
DROP POLICY IF EXISTS "Free chapters viewable by everyone" ON public.chapters;
DROP POLICY IF EXISTS "Admins can insert chapters" ON public.chapters;
DROP POLICY IF EXISTS "Admins can update chapters" ON public.chapters;
DROP POLICY IF EXISTS "Admins can delete chapters" ON public.chapters;

CREATE POLICY "Free chapters viewable by everyone" ON public.chapters FOR SELECT USING (
  (NOT is_vip)
  OR (EXISTS (SELECT 1 FROM profiles WHERE profiles.user_id = auth.uid() AND profiles.is_vip = true AND (profiles.vip_expires_at IS NULL OR profiles.vip_expires_at > now())))
  OR public.has_role(auth.uid(), 'admin')
);
CREATE POLICY "Admins can insert chapters" ON public.chapters FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update chapters" ON public.chapters FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can delete chapters" ON public.chapters FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- ============ chapter_pages ============
DROP POLICY IF EXISTS "Pages viewable if chapter is viewable" ON public.chapter_pages;
DROP POLICY IF EXISTS "Admins can insert pages" ON public.chapter_pages;
DROP POLICY IF EXISTS "Admins can delete pages" ON public.chapter_pages;

CREATE POLICY "Pages viewable if chapter is viewable" ON public.chapter_pages FOR SELECT USING (
  EXISTS (SELECT 1 FROM chapters WHERE chapters.id = chapter_pages.chapter_id)
);
CREATE POLICY "Admins can insert pages" ON public.chapter_pages FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can delete pages" ON public.chapter_pages FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- ============ comments ============
DROP POLICY IF EXISTS "Comments viewable by everyone" ON public.comments;
DROP POLICY IF EXISTS "Auth users can insert comments" ON public.comments;
DROP POLICY IF EXISTS "Users can delete own comments" ON public.comments;
DROP POLICY IF EXISTS "Admins can delete any comment" ON public.comments;

CREATE POLICY "Comments viewable by everyone" ON public.comments FOR SELECT USING (true);
CREATE POLICY "Auth users can insert comments" ON public.comments FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own comments" ON public.comments FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Admins can delete any comment" ON public.comments FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- ============ profiles ============
DROP POLICY IF EXISTS "Profiles viewable by everyone" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;

CREATE POLICY "Profiles viewable by everyone" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = user_id);
-- Allow admin to update any profile (for VIP management)
CREATE POLICY "Admins can update any profile" ON public.profiles FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- ============ reading_history ============
DROP POLICY IF EXISTS "Users can view own history" ON public.reading_history;
DROP POLICY IF EXISTS "Users can insert own history" ON public.reading_history;
DROP POLICY IF EXISTS "Users can update own history" ON public.reading_history;

CREATE POLICY "Users can view own history" ON public.reading_history FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own history" ON public.reading_history FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own history" ON public.reading_history FOR UPDATE TO authenticated USING (auth.uid() = user_id);

-- ============ user_roles ============
DROP POLICY IF EXISTS "Users can view own roles" ON public.user_roles;
CREATE POLICY "Users can view own roles" ON public.user_roles FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- ============ Create missing trigger ============
CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============ Grant admin role to user ============
INSERT INTO public.user_roles (user_id, role)
VALUES ('bd14f7f0-7435-4258-ac87-cdfc8166e327', 'admin')
ON CONFLICT (user_id, role) DO NOTHING;
