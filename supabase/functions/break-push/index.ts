// Asalat Orders - 29/12: the alerts of the short breaks (breaks.sql), apart from push-send: they are worth one minute only (TTL 90 seconds).
// Called by the database only (trigger fnote_push, shared secret). Deploy with "Verify JWT" OFF. webpush.js = the one of push-send.
import { sendPush } from './webpush.js';
const LG = ['ar', 'am', 'ar-MA', 'ar-EG', 'en', 'fr'];
const TX: Record<string, string[]> = {
  brs: ['الاستراحة تبدأ بعد دقيقة', 'እረፍቱ ከአንድ ደቂቃ በኋላ ይጀምራል', 'الاستراحة غادي تبدا من دبا دقيقة', 'الاستراحة هتبدأ بعد دقيقة', 'The break starts in one minute', 'La pause commence dans une minute'],
  bre: ['الاستراحة تنتهي بعد دقيقة', 'እረፍቱ ከአንድ ደቂቃ በኋላ ያበቃል', 'الاستراحة غادي تسالي من دبا دقيقة', 'الاستراحة هتخلص بعد دقيقة', 'The break ends in one minute', 'La pause se termine dans une minute'],
};
const BASE = Deno.env.get('SUPABASE_URL')!, KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
async function rpc(fn: string, args: Record<string, unknown>) {
  const r = await fetch(`${BASE}/rest/v1/rpc/${fn}`, { method: 'POST', body: JSON.stringify(args), headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' } });
  if (!r.ok) throw new Error(`${fn}: ${r.status} ${await r.text()}`);
  const t = await r.text(); return t ? JSON.parse(t) : null;
}
Deno.serve(async (req) => {
  try {
    const body = await req.json().catch(() => ({})), sec = req.headers.get('x-push-secret') || '';
    const t = await rpc('push_targets', { p_secret: sec, p_path: String(body.path || '') }), w = TX[t.note?.k];
    if (!w || !t.subs?.length || !t.vapid?.public) return Response.json({ sent: 0 });
    const ok: string[] = [], gone: string[] = [];
    // deno-lint-ignore no-explicit-any
    await Promise.all(t.subs.map(async (s: any) => {
      const L = LG.includes(s.lang) ? s.lang : 'ar', ltr = ['am', 'en', 'fr'].includes(L);
      const m = JSON.stringify({ title: w[LG.indexOf(L)], body: '\u2066' + String(t.note.title || '').slice(0, 40) + '\u2069', tag: 'break', renotify: true, url: '#n', ...(s.a ? { a: s.a } : {}), dir: ltr ? 'ltr' : 'rtl', lang: ltr ? L : 'ar' });
      try { const st = await sendPush(s, m, t.vapid, { topic: String(t.id).slice(-30), ttl: 90 }); if (st === 404 || st === 410) gone.push(s.endpoint); else if (st < 300) ok.push(s.endpoint); } catch (_) { /* the next one */ }
    }));
    await rpc('push_done', { p_secret: sec, p_ok: ok, p_gone: gone });
    return Response.json({ sent: ok.length, gone: gone.length });
  } catch (e) {
    return Response.json({ error: 'failed' }, { status: e instanceof Error && e.message.includes('forbidden') ? 403 : 500 });
  }
});
