import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

// User-scoped restore. It upserts the selected snapshot's records and media; it does not delete newer records.
const corsHeaders = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: corsHeaders });
  const url = Deno.env.get('SUPABASE_URL')!;
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const auth = req.headers.get('authorization') || '';
  const token = auth.replace(/^Bearer\s+/i, '');
  if (!token) return new Response('Unauthorized', { status: 401, headers: corsHeaders });

  const supabase = createClient(url, serviceKey, { auth: { persistSession: false } });
  const { data: authData, error: authError } = await supabase.auth.getUser(token);
  if (authError || !authData.user) return new Response('Unauthorized', { status: 401, headers: corsHeaders });
  const userId = authData.user.id;
  const body = await req.json().catch(() => ({}));
  const date = String(body.date || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return json({ error: 'A valid backup date is required.' }, 400);

  const backupPath = `${userId}/backup-${date}.json`;
  const { data: file, error: downloadError } = await supabase.storage.from('lip-backups').download(backupPath);
  if (downloadError) return json({ error: 'Backup not found for that date.' }, 404);
  const backup = await file.json();
  if (backup.format !== 'life-in-progress-backup' || backup.userId !== userId || !Array.isArray(backup.userData)) {
    return json({ error: 'Backup file is invalid or belongs to another account.' }, 400);
  }

  const rows = [...(backup.userData || []), ...(backup.sharedData || [])];
  for (let offset = 0; offset < rows.length; offset += 500) {
    const { error } = await supabase.from('docs').upsert(rows.slice(offset, offset + 500), { onConflict: 'path' });
    if (error) return json({ error: error.message }, 500);
  }

  let mediaRestored = 0;
  const restoreFolder = async (folder: string): Promise<void> => {
    const { data: entries, error: listError } = await supabase.storage.from('lip-backups').list(folder, { limit: 1000 });
    if (listError) throw listError;
    for (const entry of entries || []) {
      const sourcePath = `${folder}/${entry.name}`;
      if (entry.id === null) { await restoreFolder(sourcePath); continue; }
      const { data: object, error: objectError } = await supabase.storage.from('lip-backups').download(sourcePath);
      if (objectError) throw objectError;
      const relative = sourcePath.slice(`${userId}/media/`.length);
      const destination = `${userId}/${relative}`;
      const { error: uploadError } = await supabase.storage.from('lip-media').upload(destination, object, { upsert: true, contentType: object.type || 'application/octet-stream' });
      if (uploadError) throw uploadError;
      mediaRestored++;
    }
  };
  try { await restoreFolder(`${userId}/media`); }
  catch (error) { return json({ error: String(error), recordsRestored: rows.length, mediaRestored }, 500); }

  return json({ ok: true, recordsRestored: rows.length, mediaRestored, date });
});
