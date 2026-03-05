
-- Allow moderators to insert manhwas
CREATE POLICY "Moderators can insert manhwas"
ON public.manhwas
FOR INSERT
TO authenticated
WITH CHECK (has_role(auth.uid(), 'moderator'));

-- Allow moderators to update manhwas
CREATE POLICY "Moderators can update manhwas"
ON public.manhwas
FOR UPDATE
TO authenticated
USING (has_role(auth.uid(), 'moderator'));

-- Allow moderators to insert chapters
CREATE POLICY "Moderators can insert chapters"
ON public.chapters
FOR INSERT
TO authenticated
WITH CHECK (has_role(auth.uid(), 'moderator'));

-- Allow moderators to update chapters
CREATE POLICY "Moderators can update chapters"
ON public.chapters
FOR UPDATE
TO authenticated
USING (has_role(auth.uid(), 'moderator'));

-- Allow moderators to delete chapters
CREATE POLICY "Moderators can delete chapters"
ON public.chapters
FOR DELETE
TO authenticated
USING (has_role(auth.uid(), 'moderator'));

-- Allow moderators to insert pages
CREATE POLICY "Moderators can insert pages"
ON public.chapter_pages
FOR INSERT
TO authenticated
WITH CHECK (has_role(auth.uid(), 'moderator'));

-- Allow moderators to delete pages
CREATE POLICY "Moderators can delete pages"
ON public.chapter_pages
FOR DELETE
TO authenticated
USING (has_role(auth.uid(), 'moderator'));

-- Allow moderators to delete comments
CREATE POLICY "Moderators can delete any comment"
ON public.comments
FOR DELETE
TO authenticated
USING (has_role(auth.uid(), 'moderator'));
