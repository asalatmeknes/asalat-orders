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
  cview: 'الزبون فتح رابط المتابعة', vsnew: 'موعد قياس جديد لك', vsx: 'أُلغي موعد قياس', vssent: 'المندوب أرسل المقاسات', dqwait: 'الزبون لم يرد على عرض السعر', dprem: 'ذكّر الزبون بالدفعة', dpday: 'اليوم موعد دفعة', dplate: 'دفعة متأخرة', dqyes: 'الزبون وافق على عرض السعر', dqno: 'الزبون يريد تعديل عرض السعر', dcsign: 'الزبون وقّع العقد', creq: 'طلب خدمة ما بعد البيع من زبون', cask: 'استفسار جديد من زبون', cfee: 'الزبون وافق على الرسوم', cfeex: 'الزبون لم يوافق على الرسوم', atreq: 'ساعات إضافية للموافقة', atlv: 'طلب إجازة', atabw: 'عامل سجّل غيابه', atobj: 'اعتراض عامل على قرار', atyes: 'تمت الموافقة على طلبك', atfix: 'عدّل المدير سجلاً في حضورك', atno: 'رُفض طلبك', atfin: 'حُسم اعتراضك', atabs: 'سجّل المدير غياباً أو تأخيراً لك', atwrn: 'إنذار: غياب لم تسجّله', atded: 'سجّل المدير خصماً عليك', atadd: 'سجّل المدير ساعات أو إجازة لك', atdel: 'ألغى المدير سجلاً في حضورك', atask: 'قرار ينتظر ردك',
  backup: 'فشل النسخ الاحتياطي', test: 'إشعار تجريبي', pushoff: 'عامل أوقف الإشعارات'
};
/* 22/12: each user is told in the language of his own interface (users/<uid>.prefs.lang, given by push_targets).
   [Amharic, Moroccan Darija, Egyptian, English, French]; Arabic = TITLE. An empty or missing text: English for Amharic and French, Arabic for
   the two dialects (the same rule as in the app, 04b-langs.js). Names, numbers and what people wrote are never translated. */
const LG = ['am', 'ar-MA', 'ar-EG', 'en', 'fr'];
const TR: Record<string, string[]> = {
  oassign: ['አዲስ ትዕዛዝ ተሰጥቶሃል', 'عندك طلبية جديدة', 'طلبية جديدة ليك', 'New order assigned to you', 'Nouvelle commande pour vous'],
  osheet: ['የምርት ወረቀት ታድሷል', 'تبدلات ورقة التصنيع', 'ورقة التصنيع اتحدثت', 'Production sheet updated', 'Fiche de fabrication mise à jour'],
  oedit: ['በተሰጠህ ትዕዛዝ ላይ ለውጥ', 'تبدلات طلبية عندك', 'تعديل في طلبية معاك', 'Change to an order assigned to you', 'Commande modifiée'],
  orec: ['አዲስ መመሪያ ወይም ቅጂ', 'تعليمات ولا تسجيل جديد', 'تعليمات أو تسجيل جديد', 'New instruction or recording', 'Nouvelle consigne ou enregistrement'],
  opause: ['ትዕዛዝ ቆሟል', 'توقفات طلبية', 'الطلبية وقفت', 'Order paused', 'Commande suspendue'],
  oresume: ['ትዕዛዝ ቀጥሏል', 'رجعات الطلبية للخدمة', 'الطلبية رجعت تشتغل', 'Order resumed', 'Commande reprise'],
  ocancel: ['ትዕዛዝ ተሰርዟል', 'تلغات طلبية', 'الطلبية اتلغت', 'Order cancelled', 'Commande annulée'],
  assign: ['አዲስ ክትትል ተሰጥቶሃል', 'عندك متابعة جديدة', 'متابعة جديدة ليك', 'New follow-up assigned to you', 'Nouveau suivi pour vous'],
  edit: ['የክትትል ለውጥ', 'تبدلات متابعة', 'المتابعة اتعدلت', 'Follow-up changed', 'Suivi modifié'],
  reply: ['ሥራ አስኪያጁ ለክትትሉ መልስ ሰጥቷል', 'المدير جاوب على المتابعة', 'المدير رد على المتابعة', 'The manager replied to a follow-up', 'Le gérant a répondu à un suivi'],
  note: ['ሠራተኛው ለክትትሉ መልስ ሰጥቷል', 'العامل جاوب على المتابعة', 'العامل رد على المتابعة', 'A worker replied to a follow-up', 'Un ouvrier a répondu à un suivi'],
  problem: ['ችግር ሪፖርት ተደርጓል', 'كاين مشكل', 'فيه مشكلة', 'Problem reported', 'Problème signalé'],
  postpone: ['ክትትሉ እንዲዘገይ ተጠይቋል', 'طلب تأجيل متابعة', 'طلب تأجيل متابعة', 'Request to postpone a follow-up', 'Demande de report d’un suivi'],
  done: ['የክትትል ሥራ ተጠናቋል', 'المتابعة سالات', 'المتابعة خلصت', 'Follow-up work finished', 'Suivi terminé'],
  ready: ['ክትትሉ ለማድረስ ዝግጁ ነው', 'المتابعة واجدة للتوصيل', 'المتابعة جاهزة للتوصيل', 'Follow-up ready for delivery', 'Suivi prêt à livrer'],
  delivered: ['ክትትሉ ደርሷል', 'المتابعة توصلات', 'المتابعة اتسلمت', 'Follow-up delivered', 'Suivi livré'],
  proposed: ['ሠራተኛ የመዘገበው አዲስ ክትትል', 'متابعة جديدة سجلها عامل', 'متابعة جديدة سجلها عامل', 'New follow-up recorded by a worker', 'Nouveau suivi saisi par un ouvrier'],
  reopen: ['ክትትሉ እንደገና ተከፍቷል', 'تعاودات تفتحات المتابعة', 'المتابعة اتفتحت تاني', 'Follow-up reopened', 'Suivi rouvert'],
  late: ['ከጊዜው የዘገየ ክትትል', 'متابعة تعطلات على وقتها', 'متابعة اتأخرت عن ميعادها', 'Follow-up is late', 'Suivi en retard'],
  collect: ['ከማድረስ በፊት የሚሰበሰብ ገንዘብ', 'فلوس خاصهم يتخلصو قبل التسليم', 'فلوس لازم تتحصل قبل التسليم', 'Amount to collect before delivery', 'Montant à encaisser avant la livraison'],
  collected: ['የክትትል ገንዘብ ተሰብስቧል', 'تخلصو فلوس المتابعة', 'فلوس المتابعة اتحصلت', 'Follow-up amount collected', 'Montant du suivi encaissé'],
  payok: ['ክትትሉን ማድረስ ይቻላል', 'تقدر تسلم المتابعة', 'ممكن تسلم المتابعة', 'The follow-up can be delivered', 'Le suivi peut être livré'],
  debt: ['ያልተሰበሰበ የክትትል ገንዘብ', 'فلوس المتابعة مازال ما تخلصو', 'فلوس المتابعة لسه ما اتحصلتش', 'Follow-up amount not collected yet', 'Montant du suivi non encaissé'],
  irep: ['አንድ ክፍል ሥራውን ጨርሷል', 'قسم سالا خدمتو على منتج', 'قسم خلص شغله على منتج', 'A department finished its work on a product', 'Un atelier a terminé un produit'],
  istep: ['የምርት ደረጃ ተጠናቋል', 'مرحلة سالات فمنتج', 'مرحلة خلصت في منتج', 'A step is done on a product', 'Étape terminée sur un produit'],
  newacc: ['አዲስ ሠራተኛ ማጽደቅ ይጠብቃል', 'عامل جديد كيتسنى الموافقة', 'عامل جديد مستني الموافقة', 'New worker waiting for approval', 'Nouvel ouvrier à approuver'],
  istepx: ['ሠራተኛ ደረጃ ሰርዟል', 'عامل لغا مرحلة', 'عامل لغى مرحلة', 'A worker cancelled a step', 'Un ouvrier a annulé une étape'],
  iready: ['ምርቱ ለማጽደቅ ዝግጁ ነው', 'منتج واجد للاعتماد', 'منتج جاهز للاعتماد', 'Product ready for approval', 'Produit prêt à valider'],
  irepx: ['ሥራ አስኪያጁ ያሳወቅከውን ደረጃ ሰርዟል', 'المدير لغا مرحلة درتيها', 'المدير لغى مرحلة عملتها', 'The manager cancelled a step you reported', 'Le gérant a annulé une étape signalée'],
  cview: ['ደንበኛው የክትትል ሊንኩን ከፍቷል', 'الكليان فتح رابط المتابعة', 'الزبون فتح رابط المتابعة', 'The client opened the tracking link', 'Le client a ouvert le lien de suivi'],
  creq: ['የደንበኛ የድኅረ ሽያጭ ጥያቄ', 'طلب خدمة بعد البيع من كليان', 'طلب خدمة بعد البيع من زبون', 'After-sales request from a client', 'Demande après-vente d’un client'],
  vsnew: ['አዲስ የልኬት ቀጠሮ አለህ', 'عندك موعد جديد ديال القياس', 'عندك معاد جديد للمقاسات', 'New measuring appointment for you', 'Nouveau rendez-vous de mesures'],
  vsx: ['የልኬት ቀጠሮ ተሰርዟል', 'تلغا موعد ديال القياس', 'معاد المقاسات اتلغى', 'A measuring appointment was cancelled', 'Rendez-vous de mesures annulé'],
  vssent: ['ተወካዩ ልኬቶቹን ልኳል', 'المندوب صيفط القياسات', 'المندوب بعت المقاسات', 'The measurements were sent', 'Les mesures ont été envoyées'],
  dqwait: ['ደንበኛው ለዋጋው መልስ አልሰጠም', 'الكليان ما جاوبش على عرض الثمن', 'الزبون ما ردش على عرض السعر', 'No answer to the price offer', 'Pas de réponse au devis'],
  dprem: ['ደንበኛውን ስለ ክፍያው አስታውስ', 'فكّر الكليان فالدفعة', 'فكّر الزبون بالدفعة', 'Remind the client of a payment', 'Rappeler un paiement au client'],
  dpday: ['ዛሬ የክፍያ ቀን ነው', 'اليوم موعد الدفعة', 'النهارده معاد دفعة', 'A payment is due today', 'Un paiement est dû aujourd’hui'],
  dplate: ['የዘገየ ክፍያ', 'دفعة تعطلات', 'دفعة اتأخرت', 'A payment is late', 'Un paiement est en retard'],
  dqyes: ['ደንበኛው በዋጋው ተስማምቷል', 'الكليان وافق على عرض الثمن', 'الزبون وافق على عرض السعر', 'The client accepted the price offer', 'Le client a accepté le devis'],
  dqno: ['ደንበኛው በዋጋው ላይ ለውጥ ይፈልጋል', 'الكليان بغا تعديل فعرض الثمن', 'الزبون عايز تعديل في عرض السعر', 'The client wants a change to the offer', 'Le client demande une modification du devis'],
  dcsign: ['ደንበኛው ውሉን ፈርሟል', 'الكليان وقّع العقد', 'الزبون وقّع العقد', 'The client signed the contract', 'Le client a signé le contrat'],
  cask: ['አዲስ የደንበኛ ጥያቄ', 'سؤال جديد من كليان', 'استفسار جديد من زبون', 'New question from a client', 'Nouvelle question d’un client'],
  cfee: ['ደንበኛው በክፍያው ተስማምቷል', 'الكليان وافق على الرسوم', 'الزبون وافق على الرسوم', 'The client accepted the fee', 'Le client a accepté les frais'],
  cfeex: ['ደንበኛው በክፍያው አልተስማማም', 'الكليان ما وافقش على الرسوم', 'الزبون ما وافقش على الرسوم', 'The client refused the fee', 'Le client a refusé les frais'],
  backup: ['ምትኬ አልተሳካም', 'النسخ الاحتياطي ما نجحش', 'النسخ الاحتياطي فشل', 'Backup failed', 'Échec de la sauvegarde'],
  atreq: ['የሚጸድቅ ተጨማሪ ሰዓት', 'ساعات زايدة كيتسناو الموافقة', 'ساعات إضافية مستنية الموافقة', 'Overtime to approve', 'Heures supplémentaires à valider'],
  atlv: ['የእረፍት ጥያቄ', 'طلب كونجي', 'طلب إجازة', 'Leave request', 'Demande de congé'],
  atabw: ['ሠራተኛ መቅረቱን መዝግቧል', 'عامل سجل الغياب ديالو', 'عامل سجل غيابه', 'A worker recorded his absence', 'Un ouvrier a noté son absence'],
  atobj: ['ሠራተኛ ውሳኔን ተቃውሟል', 'عامل ما موافقش على القرار', 'عامل معترض على القرار', 'A worker objects to a decision', 'Un ouvrier conteste une décision'],
  atyes: ['ጥያቄህ ጸድቋል', 'توافق على الطلب ديالك', 'طلبك اتوافق عليه', 'Your request was approved', 'Votre demande est acceptée'],
  atfix: ['ሥራ አስኪያጁ አንድ መዝገብህን ቀይሯል', 'المدير بدل تسجيل فالحضور ديالك', 'المدير عدل تسجيل في حضورك', 'The manager changed one of your records', 'Le gérant a modifié un de vos relevés'],
  atno: ['ጥያቄህ ውድቅ ሆኗል', 'ترفض الطلب ديالك', 'طلبك اترفض', 'Your request was refused', 'Votre demande est refusée'],
  atfin: ['ተቃውሞህ ውሳኔ አግኝቷል', 'تحسم الاعتراض ديالك', 'اعتراضك اتحسم', 'Your objection was decided', 'Votre contestation est tranchée'],
  atabs: ['ሥራ አስኪያጁ መቅረትህን ወይም መዘግየትህን መዝግቧል', 'المدير سجل عليك غياب ولا تأخير', 'المدير سجل عليك غياب أو تأخير', 'The manager recorded an absence or lateness for you', 'Le gérant a noté une absence ou un retard'],
  atwrn: ['ማስጠንቀቂያ፦ ያልመዘገብከው መቅረት', 'إنذار: غياب ما سجلتيهش', 'إنذار: غياب ما سجلتوش', 'Warning: an absence you did not record', 'Avertissement : absence non signalée'],
  atded: ['ሥራ አስኪያጁ ቅነሳ መዝግቦብሃል', 'المدير سجل عليك خصم', 'المدير سجل عليك خصم', 'The manager recorded a deduction for you', 'Le gérant a noté une retenue'],
  atadd: ['ሥራ አስኪያጁ ሰዓት ወይም እረፍት መዝግቦልሃል', 'المدير سجل ليك ساعات ولا كونجي', 'المدير سجل لك ساعات أو إجازة', 'The manager recorded hours or leave for you', 'Le gérant a saisi des heures ou un congé'],
  atdel: ['ሥራ አስኪያጁ አንድ የሰዓት መዝገብህን ሰርዟል', 'المدير لغا تسجيل فالساعات ديالك', 'المدير لغى تسجيل من ساعاتك', 'The manager cancelled one of your records', 'Le gérant a annulé un de vos relevés'],
  atask: ['መልስህን የሚጠብቅ ውሳኔ', 'قرار كيتسنى الجواب ديالك', 'قرار مستني ردك', 'A decision is waiting for your answer', 'Une décision attend votre réponse'],
  test: ['የሙከራ ማሳወቂያ', 'إشعار تجريبي', 'إشعار تجريبي', 'Test notification', 'Notification de test'],
  pushoff: ['ሠራተኛ ማሳወቂያዎችን አጥፍቷል', 'عامل طفا الإشعارات', 'عامل قفل الإشعارات', 'A worker turned notifications off', 'Un ouvrier a désactivé les notifications'],
  // words of the second line
  w_order: ['ትዕዛዝ', '', '', 'Order', 'Commande'],
  w_follow: ['ክትትል', '', '', 'Follow-up', 'Suivi'],
  w_chat: ['አዲስ መልእክት', 'ميساج جديد على الطلبية', 'رسالة جديدة على الطلبية', 'New message in order chat', 'Nouveau message sur la commande'],
  w_works: ['ማሳወቂያዎች በዚህ መሣሪያ ላይ ይሠራሉ', 'الإشعارات خدامة فهاد التيليفون', 'الإشعارات شغالة على الجهاز ده', 'Notifications work on this device', 'Les notifications fonctionnent sur cet appareil'],
  w_open: ['ለዝርዝሩ መተግበሪያውን ክፈት', 'حل التطبيق باش تشوف التفاصيل', 'افتح التطبيق للتفاصيل', 'Open the app for details', 'Ouvrez l’application pour les détails'],
  w_worker: ['ሠራተኛ', '', '', 'Worker', 'Ouvrier']
};
const AR: Record<string, string> = { ...TITLE, w_order: 'طلبية', w_follow: 'متابعة', w_chat: 'رسالة جديدة في محادثة طلبية', w_works: 'الإشعارات تعمل على هذا الجهاز', w_open: 'افتح التطبيق للتفاصيل', w_worker: 'عامل' };
function tx(k: string, L: string) { const r = TR[k] || [], i = LG.indexOf(L); return (i >= 0 && r[i]) || (L === 'am' || L === 'fr' ? r[3] : '') || AR[k] || 'أصالة مكناس'; }
const pad = (n: unknown) => String(n ?? '').padStart(3, '0');
function message(n: Record<string, any>, id: string, L = 'ar') {
  const ltr = L === 'am' || L === 'en' || L === 'fr', t = (k: string) => tx(k, L);
  const pack = (m: Record<string, unknown>) => JSON.stringify({ ...m, dir: ltr ? 'ltr' : 'rtl', lang: ['am', 'en', 'fr'].includes(L) ? L : 'ar' });
  if (n.k === 'chat') {   // one notification per order, replaced (and ringing) at each new message; never the text
    const c = Number(n.cnt) || 1;
    return pack({ title: String(n.from || t('w_chat')).slice(0, 40), body: `${t('w_chat')}${n.ono ? ` · #${pad(n.ono)}` : ''}${c > 1 ? ` (${c})` : ''}`, tag: 'chat-' + n.oid, renotify: true, url: '#c-' + n.oid });
  }
  const what = n.fid ? `${ltr ? t('w_follow') + ' ' : 'م-'}${pad(n.no)}${n.title ? ' · ' + String(n.title).slice(0, 60) : ''}`
    : n.oid ? `${t('w_order')} #${pad(n.ono)}${n.crid && n.title ? ' · ' + String(n.title).slice(0, 40) : ''}${n.dept ? ' · ' + String(n.dept).slice(0, 30) + (n.step ? ': ' + String(n.step).slice(0, 40) : '') : ''}` : n.k === 'pushoff' ? String(n.from || t('w_worker')).slice(0, 40) : n.k === 'test' ? t('w_works') : t('w_open');
  return pack({ title: t(n.k), body: what, tag: id, url: n.aid ? '#a-' + n.aid : n.vid ? '#v-' + n.vid : n.deal ? '#d-' + n.oid : n.crid ? '#r-' + n.crid : n.fid ? '#f-' + n.fid : n.oid ? '#o-' + n.oid : '#n' });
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
    const ok: string[] = [], gone: string[] = [];
    await Promise.all(t.subs.map(async (s: any) => {
      try { const st = await sendPush(s, message(t.note, t.id, s.lang || 'ar'), t.vapid, { topic: String(t.id).slice(-30) });
        if (st === 404 || st === 410) gone.push(s.endpoint); else if (st < 300) ok.push(s.endpoint); } catch (_) { /* try again with the next notification */ }
    }));
    await rpc('push_done', { p_secret: req.headers.get('x-push-secret') || '', p_ok: ok, p_gone: gone });
    return Response.json({ sent: ok.length, gone: gone.length });
  } catch (e) {
    return Response.json({ error: String(e) }, { status: e instanceof Error && e.message.includes('forbidden') ? 403 : 500 });
  }
});
