import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('authorization');
    if (!authHeader) throw new Error('No authorization header');

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabaseAnon = Deno.env.get('SUPABASE_ANON_KEY')!;

    // Verify user is admin
    const userClient = createClient(supabaseUrl, supabaseAnon, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user } } = await userClient.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const adminClient = createClient(supabaseUrl, supabaseServiceKey);
    const { data: isAdmin } = await adminClient.rpc('has_role', { _user_id: user.id, _role: 'admin' });
    const { data: isMod } = await adminClient.rpc('has_role', { _user_id: user.id, _role: 'moderator' });
    if (!isAdmin && !isMod) throw new Error('Not authorized');

    const formData = await req.formData();
    const pdfFile = formData.get('pdf') as File;
    const chapterId = formData.get('chapter_id') as string;
    const manhwaId = formData.get('manhwa_id') as string;

    if (!pdfFile || !chapterId || !manhwaId) {
      throw new Error('Missing pdf, chapter_id, or manhwa_id');
    }

    // Upload the PDF directly and store each page reference
    // Since we can't render PDF to images in Deno easily, 
    // we'll store the PDF itself and create a single page entry pointing to it
    const pdfBytes = new Uint8Array(await pdfFile.arrayBuffer());
    const path = `${manhwaId}/${chapterId}/chapter.pdf`;
    
    // Upload PDF to storage
    const { error: uploadError } = await adminClient.storage
      .from('pages')
      .upload(path, pdfBytes, { contentType: 'application/pdf', upsert: true });
    if (uploadError) throw uploadError;

    const { data: urlData } = adminClient.storage.from('pages').getPublicUrl(path);

    // For PDF chapters, we store the PDF URL as a single "page" with page_number = 0 (special marker)
    // First delete existing pages for this chapter
    await adminClient.from('chapter_pages').delete().eq('chapter_id', chapterId);

    const { error: insertError } = await adminClient.from('chapter_pages').insert({
      chapter_id: chapterId,
      page_number: 0,
      image_url: urlData.publicUrl,
    });
    if (insertError) throw insertError;

    return new Response(JSON.stringify({ success: true, url: urlData.publicUrl }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
