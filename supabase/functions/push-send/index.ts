// Asalat Orders — push-send: sends one notification (a new fnotes/<id> row) to the devices of its recipient.
// Called by the database (trigger fnote_push, with the shared secret) — and once by the app to create the VAPID keys.
// Deploy with "Verify JWT" OFF (the database calls it without a user token; the secret protects it).
// No library and no paid service: Web Push with VAPID, see webpush.js.
import { genVapid, sendPush } from './webpush.js';

const BASE = Deno.env.get('SUPABASE_URL')!, KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
async function rpc(fn: string, args: Record<string, unknown>) {
  const r = await fetch(`${BASE}/rest/v1/rpc/${fn}`, { method: 'POST', body: JSON.stringify(args),
    headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' } });
  if (!r.ok) throw new Error(`${fn}: ${r.status} ${await r.text()}`);
  const t = await r.text(); return t ? JSON.parse(t) : null;
}
// Lock-screen text: what happened and which order / follow-up — never money, never client details.
const TITLE: Record<string, string> = {
  oassign: 'طلبية جديدة مسندة إليك', osheet: 'تحديث ورقة التصنيع', oedit: 'تعديل على طلبية مسندة إليك', orec: 'تعليمات أو تسجيل جديد',
  opause: 'إيقاف طلبية', oresume: 'استئناف طلبية', ocancel: 'إلغاء طلبية',
  assign: 'متابعة جديدة مسندة إليك', edit: 'تعديل متابعة', reply: 'رد المدير على متابعة', note: 'رد العامل على متابعة',
  problem: 'إبلاغ عن مشكلة', postpone: 'طلب تأجيل متابعة', done: 'اكتمال تنفيذ متابعة', ready: 'متابعة جاهزة للتوصيل',
  delivered: 'تم تسليم متابعة', proposed: 'متابعة جديدة سجّلها عامل', reopen: 'إعادة فتح متابعة', late: 'متابعة متأخرة عن موعدها',
  collect: 'مبلغ للتحصيل قبل التسليم', collected: 'تم تحصيل مبلغ متابعة', payok: 'يمكن تسليم المتابعة', debt: 'مبلغ متابعة لم يُحصَّل بعد',
  irep: 'قسم أنهى عمله على منتج', istep: 'مرحلة منجزة في منتج', newacc: 'عامل جديد ينتظر الموافقة', istepx: 'عامل ألغى مرحلة', iready: 'منتج جاهز للاعتماد', irepx: 'ألغى المدير مرحلة أبلغت بها',
  cview: 'الزبون فتح رابط المتابعة', creq: 'طلب خدمة ما بعد البيع من زبون', cask: 'استفسار جديد من زبون', cfee: 'الزبون وافق على الرسوم', cfeex: 'الزبون لم يوافق على الرسوم', backup: 'فشل النسخ الاحتياطي', test: 'إشعار تجريبي', pushoff: 'عامل أوقف الإشعارات'
};
const pad = (n: unknown) => String(n ?? '').padStart(3, '0');
function message(n: Record<string, any>, id: string) {
  if (n.k === 'chat') {   // one notification per order, replaced (and ringing) at each new message; never the text
    const c = Number(n.cnt) || 1;
    return JSON.stringify({ title: String(n.from || 'رسالة جديدة').slice(0, 40), body: `رسالة جديدة في محادثة طلبية${c > 1 ? ` (${c})` : ''}`, tag: 'chat-' + n.oid, renotify: true, url: '#c-' + n.oid });
  }
  const what = n.fid ? `م-${pad(n.no)}${n.title ? ' · ' + String(n.title).slice(0, 60) : ''}`
    : n.oid ? `طلبية #${pad(n.ono)}${n.crid && n.title ? ' · ' + String(n.title).slice(0, 40) : ''}${n.dept ? ' · ' + String(n.dept).slice(0, 30) + (n.step ? ': ' + String(n.step).slice(0, 40) : '') : ''}` : n.k === 'pushoff' ? String(n.from || 'عامل').slice(0, 40) : n.k === 'test' ? 'الإشعارات تعمل على هذا الجهاز' : 'افتح التطبيق للتفاصيل';
  return JSON.stringify({ title: TITLE[n.k] || 'أصالة مكناس', body: what, tag: id, url: n.crid ? '#r-' + n.crid : n.fid ? '#f-' + n.fid : n.oid ? '#o-' + n.oid : '#n' });
}
Deno.serve(async (req) => {
  try {
    const body = await req.json().catch(() => ({}));
    if (body.setup) {   // the app asks for the public key the first time a device turns notifications on
      if (!(await rpc('push_has_keys', {}))) { const k = await genVapid(); await rpc('push_set_keys', { p_public: k.public, p_private: k.private }); }
      return Response.json({ ok: true });
    }
    const t = await rpc('push_targets', { p_secret: req.headers.get('x-push-secret') || '', p_path: String(body.path || '') });
    if (!t.subs?.length || !t.vapid?.public) return Response.json({ sent: 0 });
    const text = message(t.note, t.id), ok: string[] = [], gone: string[] = [];
    await Promise.all(t.subs.map(async (s: any) => {
      try { const st = await sendPush(s, text, t.vapid, { topic: String(t.id).slice(-30) });
        if (st === 404 || st === 410) gone.push(s.endpoint); else if (st < 300) ok.push(s.endpoint); } catch (_) { /* try again with the next notification */ }
    }));
    await rpc('push_done', { p_secret: req.headers.get('x-push-secret') || '', p_ok: ok, p_gone: gone });
    return Response.json({ sent: ok.length, gone: gone.length });
  } catch (e) {
    return Response.json({ error: String(e) }, { status: e instanceof Error && e.message.includes('forbidden') ? 403 : 500 });
  }
});
