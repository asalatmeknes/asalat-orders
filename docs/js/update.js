/* =====================================================================
   "New version available" notice. Each build writes version.json; the app compares it with the
   version it is running (on start, when it comes back to the screen, and every 20 minutes).
   If they differ, a small bar offers «تحديث الآن», which reloads the app (data is not affected).
   ===================================================================== */
(function () {
  'use strict';
  const MINE = window.ASALAT_BUILD || '';
  let shown = false, last = 0;
  function bar() {
    if (shown || document.getElementById('updbar')) return; shown = true;
    const b = document.createElement('div');
    b.id = 'updbar'; b.setAttribute('role', 'status');
    b.style.cssText = 'position:fixed;top:calc(8px + env(safe-area-inset-top));inset-inline:10px;z-index:40;max-width:520px;margin:auto;display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:14px;background:#0A4040;color:#fff;box-shadow:0 8px 24px rgba(0,0,0,.25);font:inherit;direction:rtl';
    b.innerHTML = '<span style="flex:1">يوجد تحديث جديد للتطبيق</span>' +
      '<button type="button" data-upd style="border:0;border-radius:10px;padding:8px 14px;background:#D1AF82;color:#0A4040;font:inherit;font-weight:700">تحديث الآن</button>' +
      '<button type="button" data-updx aria-label="لاحقاً" style="border:0;background:transparent;color:#fff;font:inherit;padding:6px">✕</button>';
    document.body.appendChild(b);
    b.querySelector('[data-upd]').onclick = async () => {
      b.querySelector('[data-upd]').textContent = 'جارٍ التحديث…';
      try { const r = await navigator.serviceWorker?.getRegistration(); await r?.update(); } catch (e) {}
      location.reload();
    };
    b.querySelector('[data-updx]').onclick = () => b.remove();
  }
  async function check() {
    if (!MINE || shown || !navigator.onLine || Date.now() - last < 15000) return; last = Date.now();
    try {
      const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' });
      if (!r.ok) return;
      const v = (await r.json()).build;
      if (v && v !== MINE) bar();
    } catch (e) {}
  }
  addEventListener('load', () => setTimeout(check, 4000));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
  addEventListener('online', check);
  setInterval(check, 20 * 60 * 1000);
})();
