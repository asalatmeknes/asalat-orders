/* =====================================================================
   Read-only accounts (workers): the interface hides and blocks every action that changes data.
   This only keeps the screens clean — the database itself refuses any change from a worker.
   Loaded before the app, so its click guard runs first.
   ===================================================================== */
(function () {
  'use strict';
  const ro = () => !!(window.AUTH && AUTH.active() && AUTH.role() !== 'manager' && !window.VSEDIT);   // 23/12: VSEDIT = his own copy of the measurements of a visit is open (13h-visits.js), never an order
  /* buttons that change data */
  const BLOCK = ('add addclient addmid approve askdel askdelc asok bknow bkrestore bkverify bkpin canceledit cancelo cdraft ' +
    'cfadd cfdel clarch clarchive clmerge colorx corner cpn cs cset cshape cstat ctype cunit cush delclient delitem delmid delorder ' +
    'additem cl3d dtadd dtdel dtedit dtfix dtidel dtmenu edit editclient editorder end fab gvar idel istset layers logo logox mdel mount mto mtitle mv ' +
    'nc ncnew ncsave neworder om omenu ost pedit pick pimg pimgdel pnew psadd psave psdel purge rec restore resume saveclient savedraft ' +
    'set shape shnew shrev stadd stdel stf stsave stto stx tpok tpreset tpdemo trall trq unlink unlock untrash ' +
    'ximp xapply xupd ccli notif opt over wood acwork tbadd tbdel tbq tbshape tbimg tbimgx eshape tbdims tmadd tmdel tmtype').split(/\s+/);
  const VIEWS = new Set(['new', 'trash', 'backup', 'settings', 'staff', 'xport', 'product', 'products', 'stats']);
  /* fields a worker may still type in: searches, filters, sign-in and his own account */
  const FREE = '[data-oq],[data-hsearch],#hq,[data-csearch],[data-clsearch],[data-pq],[data-ofrom],[data-ofto],[data-offrom],[data-ofto],[data-sfrom],[data-sto],[data-xfrom],[data-xto],#aid,#apw,#rn,#rp,#re,#rw,[data-acf],input[type=search],[data-ffree]';
  const say = () => { const t = document.getElementById('toast'); if (t) { t.textContent = 'حسابك للقراءة فقط'; t.classList.add('show'); clearTimeout(say.t); say.t = setTimeout(() => t.classList.remove('show'), 1800); } };
  function guard(e) {
    if (!ro()) return;
    const b = e.target.closest && e.target.closest('button,[data-view],[data-csel],label');
    if (!b || b.closest('#srv,#srvdg')) return;   // 26/12: «أرقام الخدمات» decides by itself (a worker in charge makes his own request)
    const d = b.dataset || {};
    if (b.classList.contains('fab') && document.body.classList.contains('wfab')) return;   // 26/12: his own + (attendance, follow-ups), 06b-home-tabs.js
    if ((d.view && VIEWS.has(d.view)) || BLOCK.some(k => d[k] != null)) { e.preventDefault(); e.stopImmediatePropagation(); say(); }
  }
  window.addEventListener('click', guard, true);
  window.addEventListener('pointerdown', e => { if (ro()) { const b = e.target.closest && e.target.closest('button'); if (b && b.dataset && b.dataset.rec != null) { e.preventDefault(); e.stopImmediatePropagation(); } } }, true);
  function lock(root) {
    if (!ro()) return;
    root.querySelectorAll('#app input, #app textarea, #app select').forEach(el => {
      if (el.matches(FREE) || el.closest('.login,#srv')) return;
      if (el.type === 'checkbox' || el.type === 'radio' || el.tagName === 'SELECT') el.disabled = true; else el.readOnly = true;
    });
  }
  function sync() { document.body.classList.toggle('ro', ro()); document.body.classList.toggle('vsed', !!window.VSEDIT); lock(document); }
  const mo = new MutationObserver(() => { if (ro()) { clearTimeout(mo.t); mo.t = setTimeout(sync, 0); } });
  document.addEventListener('DOMContentLoaded', () => { const app = document.getElementById('app'); if (app) mo.observe(app, { childList: true, subtree: true }); sync(); });
  if (window.AUTH) AUTH.onChange(sync);
})();
