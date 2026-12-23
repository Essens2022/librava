// Librava files on Cloudflare R2 (covers, samples, book files).
// Bound in the Cloudflare dashboard: R2 bucket binding  BUCKET  ->  bucket "librava".
// The Supabase address and PUBLIC key below are the same ones the site already shows in assets/js/config.js (not secrets).
// No secret keys here: who may read a book or change files is decided by Supabase itself, from the visitor's own sign-in.
//
//   GET    /covers/<path>  /samples/<path>        public, anyone (like the old public Supabase buckets)
//   GET    /books/<path>?t=<sign-in token>        only a buyer of that book or the shop admin
//   PUT    /<bucket>/<path>   (Authorization: Bearer <token>)   admin only: upload / replace a file
//   DELETE /<bucket>/<path>   (Authorization: Bearer <token>)   admin only
//   GET    /_list/<bucket>/<folder>  (Bearer)                    admin only: names in a folder (cleanup of old files)
//   POST   /_copy/<bucket>/<path>    (Bearer)                    admin only: copies one file from Supabase Storage (the move)
//   GET    /_head/<bucket>/<path>    (Bearer)                    admin only: size and checksum (to verify the move)
const SUPABASE_URL = 'https://pgyprsklpewfsqtkljha.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBneXByc2tscGV3ZnNxdGtsamhhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTI0MjMyMTUsImV4cCI6MjEwNzk5OTIxNX0.n7FHB6BDYJFx_mq-av7wReXykZmSzQw4zrX6q5Dk7uM';
const BUCKETS = ['covers', 'samples', 'books', 'originals'];
const PUBLIC = ['covers', 'samples'];

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const cors = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, HEAD, PUT, DELETE, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Authorization, Content-Type, Cache-Control, x-upsert',
      'Access-Control-Max-Age': '86400',
    };
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    const send = (body, status = 200, h = {}) => new Response(body, { status, headers: { ...cors, ...h } });
    const json = (o, status = 200) => send(JSON.stringify(o), status, { 'Content-Type': 'application/json' });
    try {
      const parts = url.pathname.split('/').filter(Boolean).map(decodeURIComponent);
      let action = 'file';
      if (parts[0] && parts[0].startsWith('_')) action = parts.shift().slice(1);
      const bucket = parts.shift();
      const path = parts.join('/');
      if (!BUCKETS.includes(bucket)) return json({ error: 'bucket' }, 404);
      const key = `${bucket}/${path}`;
      const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '') || url.searchParams.get('t') || '';

      // ---- reading a file ----
      if (action === 'file' && (req.method === 'GET' || req.method === 'HEAD')) {
        if (!path) return json({ error: 'path' }, 400);
        if (!PUBLIC.includes(bucket)) {
          if (!token || !(await rpc(env, token, 'can_read_file', { p_bucket: bucket, p_path: path }))) return json({ error: 'not-owned' }, 403);
        }
        const range = req.headers.get('Range');
        const obj = await env.BUCKET.get(key, range ? { range: req.headers } : undefined);
        if (!obj) return json({ error: 'not-found' }, 404);
        const h = new Headers(cors);
        obj.writeHttpMetadata(h);
        h.set('ETag', obj.httpEtag);
        h.set('Accept-Ranges', 'bytes');
        // a versioned public file (?v=…) never changes under that address: browsers keep it a year; others a week
        h.set('Cache-Control', !PUBLIC.includes(bucket) ? 'private, no-store' : url.searchParams.get('v') ? 'public, max-age=31536000, immutable' : 'public, max-age=604800');
        if (url.searchParams.get('download')) h.set('Content-Disposition', `attachment; filename="${url.searchParams.get('download').replace(/[^\w.\- ]/g, '')}"`);
        let status = 200;
        if (range && obj.range) { status = 206; const r = obj.range; const end = r.offset + r.length - 1; h.set('Content-Range', `bytes ${r.offset}-${end}/${obj.size}`); h.set('Content-Length', String(r.length)); }
        else h.set('Content-Length', String(obj.size));
        return new Response(req.method === 'HEAD' ? null : obj.body, { status, headers: h });
      }

      // ---- everything else is for the shop admin only ----
      if (!token || !(await rpc(env, token, 'is_admin', {}))) return json({ error: 'admin.notAdmin' }, 403);

      if (action === 'file' && req.method === 'PUT') {
        if (!path) return json({ error: 'path' }, 400);
        const put = await env.BUCKET.put(key, req.body, { httpMetadata: { contentType: req.headers.get('Content-Type') || undefined, cacheControl: 'public, max-age=86400' } });
        return json({ ok: true, key, size: put.size, etag: put.etag });
      }
      if (action === 'file' && req.method === 'DELETE') {
        await env.BUCKET.delete(key);
        return json({ ok: true });
      }
      if (action === 'list' && req.method === 'GET') {
        const prefix = path ? `${key}/` : `${bucket}/`;
        const out = []; let cursor;
        do { const l = await env.BUCKET.list({ prefix, cursor, delimiter: '/' }); l.objects.forEach(o => out.push({ name: o.key.slice(prefix.length), size: o.size })); cursor = l.truncated ? l.cursor : null; } while (cursor);
        return json(out);
      }
      if (action === 'head' && req.method === 'GET') {
        const o = await env.BUCKET.head(key);
        return json(o ? { size: o.size, etag: o.etag, md5: o.checksums?.md5 ? [...new Uint8Array(o.checksums.md5)].map(b => b.toString(16).padStart(2, '0')).join('') : null } : null);
      }
      if (action === 'copy' && req.method === 'POST') {
        // the move: read the file from Supabase Storage with the admin's own sign-in, store it here unchanged
        const src = `${SUPABASE_URL}/storage/v1/object/${PUBLIC.includes(bucket) ? 'public/' : 'authenticated/'}${bucket}/${path.split('/').map(encodeURIComponent).join('/')}`;
        const r = await fetch(src, { headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${token}` } });
        if (!r.ok) return json({ error: 'source ' + r.status }, 502);
        const buf = await r.arrayBuffer();
        const md5 = [...new Uint8Array(await crypto.subtle.digest('MD5', buf))].map(b => b.toString(16).padStart(2, '0')).join('');
        await env.BUCKET.put(key, buf, { md5, httpMetadata: { contentType: r.headers.get('Content-Type') || undefined, cacheControl: 'public, max-age=86400' } });
        return json({ ok: true, size: buf.byteLength, md5 });
      }
      return json({ error: 'method' }, 405);
    } catch (e) {
      return json({ error: String(e && e.message || e) }, 500);
    }
  },
};

// asks Supabase, as the signed-in visitor, a yes/no question (the database rules decide)
async function rpc(env, token, fn, args) {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
  });
  if (!r.ok) return false;
  return (await r.json()) === true;
}
