// Asalat Orders — push-send: sends one notification (a new fnotes/<id> row) to the devices of its recipient.
// Called by the database (trigger fnote_push, with the shared secret) — and once by the app to create the VAPID keys.
// Deploy with "Verify JWT" OFF (the database calls it without a user token; the secret protects it).
// No library and no paid service: Web Push with VAPID, see webpush.js.
import { genVapid, sendPush } from './webpush.js';
import { TITLE, LG, TR as TR0, CT as CT0 } from './titles.js';
const TR: Record<string, string[]> = TR0, CT: Record<string, string[]> = CT0;

const BASE = Deno.env.get('SUPABASE_URL')!, KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
async function rpc(fn: string, args: Record<string, unknown>) {
  const r = await fetch(`${BASE}/rest/v1/rpc/${fn}`, { method: 'POST', body: JSON.stringify(args),
    headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' } });
  if (!r.ok) throw new Error(`${fn}: ${r.status} ${await r.text()}`);
  const t = await r.text(); return t ? JSON.parse(t) : null;
}
const AR: Record<string, string> = { ...TITLE, w_order: 'طلبية', w_follow: 'متابعة', w_chat: 'رسالة جديدة في محادثة طلبية', w_works: 'الإشعارات تعمل على هذا الجهاز', w_open: 'افتح التطبيق للتفاصيل', w_worker: 'عامل' };
function tx(k: string, L: string) { const r = TR[k] || [], i = LG.indexOf(L); return (i >= 0 && r[i]) || (L === 'am' || L === 'fr' ? r[3] : '') || AR[k] || 'أصالة مكناس'; }
const pad = (n: unknown) => String(n ?? '').padStart(3, '0');
function message(n: Record<string, any>, id: string, L = 'ar', a: unknown = null) {
  const ltr = L === 'am' || L === 'en' || L === 'fr', t = (k: string) => tx(k, L);
  const pack = (m: Record<string, unknown>) => JSON.stringify({ ...m, ...(a ? { a } : {}), dir: ltr ? 'ltr' : 'rtl', lang: ['am', 'en', 'fr'].includes(L) ? L : 'ar' });
  if (n.k === 'chat') {   // one notification per order, replaced (and ringing) at each new message; never the text
    const c = Number(n.cnt) || 1;
    return pack({ title: String(n.from || t('w_chat')).slice(0, 40), body: `${t('w_chat')}${n.ono ? ` · #${pad(n.ono)}` : ''}${c > 1 ? ` (${c})` : ''}`, tag: 'chat-' + n.oid, renotify: true, url: '#c-' + n.oid });
  }
  if (n.k === 'ann' || n.k === 'wx') {    // 25/12: the manager's announcement to all: his words, in the reader's language when they were translated
    const x = n.tr?.[L] || (L === 'fr' && n.tr?.en) || n.title;
    return pack({ title: t(n.k === 'wx' && n.lv ? 'wx' + n.lv : n.k), body: String(x || '').slice(0, 400), tag: id, url: n.k === 'wx' ? '#w' : '#n' });
  }
  if (n.k === 'brs' || n.k === 'bre') return pack({ title: t(n.k), body: '\u2066' + String(n.title || '').slice(0, 40) + '\u2069', tag: 'break', renotify: true, url: '#n' });   // 29/12: one minute before a break starts / ends
  const what = n.fid ? `${ltr ? t('w_follow') + ' ' : 'م-'}${pad(n.no)}${n.title ? ' · ' + String(n.title).slice(0, 60) : ''}`
    : n.oid ? `${t('w_order')} #${pad(n.ono)}${n.crid && n.title ? ' · ' + String(n.title).slice(0, 40) : ''}${n.dept ? ' · ' + String(n.dept).slice(0, 30) + (n.step ? ': ' + String(n.step).slice(0, 40) : '') : ''}` : ['pushoff', 'pmiss', 'pgone'].includes(n.k) ? String(n.from || t('w_worker')).slice(0, 40) : n.k === 'test' ? t('w_works') : t('w_open');
  return pack({ title: t(n.k), body: what, tag: id, url: n.aid ? '#a-' + n.aid : n.vid ? '#v-' + n.vid : n.deal ? '#d-' + n.oid : n.crid ? '#r-' + n.crid : n.fid ? '#f-' + n.fid : n.oid ? '#o-' + n.oid : '#n' });
}
// 23/12: a reminder on the client's own phone; it opens his page (client_push.sql)
function clientMessage(n: Record<string, any>, id: string, url: string, a: unknown) {
  const W = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'], d = String(n.d || ''), c = CT[n.k] || ['أصالة مكناس', 'افتح صفحتك للتفاصيل'];
  const w = /^\d{4}-\d\d-\d\d$/.test(d) ? `${W[new Date(d + 'T12:00:00Z').getUTCDay()]} ${+d.slice(8)}/${+d.slice(5, 7)}${n.t ? ` الساعة ${n.t}` : ''}` : '';
  return JSON.stringify({ title: c[0], body: c[1].replace('{w}', w), tag: id, url, a });
}
Deno.serve(async (req) => {
  try {
    const body = await req.json().catch(() => ({}));
    if (body.ack) {     // a worker's phone received a notification (reach.sql checks the token)
      await rpc('push_ack', { p_id: String(body.ack).slice(0, 60), p_t: String(body.t || ''), p_e: String(body.e || '') });
      return new Response(null, { status: 204 });
    }
    if (body.cack) {    // a client's phone received its reminder
      await rpc('cpush_ack', { p_id: String(body.cack).slice(0, 60), p_t: String(body.t || ''), p_e: String(body.e || '') });
      return new Response(null, { status: 204 });
    }
    if (body.setup) {   // the app asks for the public key the first time a device turns notifications on
      if (!(await rpc('push_has_keys', {}))) { const k = await genVapid(); await rpc('push_set_keys', { p_public: k.public, p_private: k.private }); }
      return Response.json({ ok: true });
    }
    const cl = String(body.path || '').startsWith('cpush/');
    const t = await rpc(cl ? 'cpush_targets' : 'push_targets', { p_secret: req.headers.get('x-push-secret') || '', p_path: String(body.path || '') });
    if (!t.subs?.length || !t.vapid?.public) return Response.json({ sent: 0 });
    const ok: string[] = [], gone: string[] = [];
    await Promise.all(t.subs.map(async (s: any) => {
      try { const st = await sendPush(s, cl ? clientMessage(t.note, t.id, t.url, s.a) : message(t.note, t.id, s.lang || 'ar', s.a), t.vapid, { topic: String(t.id).slice(-30), ...(t.note?.k === 'brs' || t.note?.k === 'bre' ? { ttl: 90 } : {}) });
        if (st === 404 || st === 410) gone.push(s.endpoint); else if (st < 300) ok.push(s.endpoint); } catch (_) { /* try again with the next notification */ }
    }));
    await rpc(cl ? 'cpush_done' : 'push_done', { p_secret: req.headers.get('x-push-secret') || '', p_ok: ok, p_gone: gone });
    return Response.json({ sent: ok.length, gone: gone.length });
  } catch (e) {
    return Response.json({ error: String(e) }, { status: e instanceof Error && e.message.includes('forbidden') ? 403 : 500 });
  }
});
