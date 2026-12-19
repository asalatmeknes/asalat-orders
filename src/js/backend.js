/* =====================================================================
   Asalat Orders — backend layer (Supabase)
   The app code talks to `claude.use('db'|'assets'|'downloads')` (the interface it was
   written against). This file provides those three services on Supabase:
     db        → table public.docs  (one JSON document per path) + live changes (Realtime)
     assets    → Storage bucket "media" (photos, voice notes, videos, backups)
     downloads → share sheet on phones (WhatsApp, Files…) or a normal download
   and window.AUTH: real accounts (phone or e-mail + password, no SMS).
   Permissions are enforced by the database (supabase/schema.sql), not by this file.
   ===================================================================== */
(function () {
  'use strict';
  const CFG = window.ASALAT_CFG || {};
  const LIB = window.supabase && window.supabase.createClient;
  const ON = !!(CFG.url && CFG.key && LIB);
  const sb = ON ? window.supabase.createClient(CFG.url, CFG.key, {
    auth: { persistSession: true, autoRefreshToken: true, storageKey: 'asalat-auth', detectSessionInUrl: false },
    realtime: { params: { eventsPerSecond: 20 } }
  }) : null;
  const BUCKET = CFG.bucket || 'media';
  const clone = v => v == null ? v : JSON.parse(JSON.stringify(v));
  const err = (code, msg, cause) => Object.assign(new Error(msg || code), { code, cause });
  const pgErr = e => {
    if (!e) return null;
    const c = e.code === '42501' || /row-level security|permission denied/i.test(e.message || '') ? 'denied'
      : /Failed to fetch|NetworkError|network/i.test(e.message || '') ? 'offline' : (e.code || 'error');
    return err(c, e.message, e);
  };

  /* ------------------------------------------------------------------ accounts */
  const normPhone = p => { let d = String(p || '').replace(/\D/g, ''); if (d.startsWith('00')) d = d.slice(2); if (d.startsWith('0')) d = '971' + d.slice(1); return d; };
  const loginOf = phone => 'p' + normPhone(phone) + '@' + (CFG.phoneDomain || 'phone.asalat-orders.app');
  const AUTH = {
    on: ON, sb, user: null, profile: null, profiles: [], normPhone, loginOf,
    role: () => AUTH.profile && AUTH.profile.status === 'active' ? AUTH.profile.role : null,
    isManager: () => AUTH.role() === 'manager',
    active: () => !!(AUTH.profile && AUTH.profile.status === 'active'),
    _subs: new Set(),
    onChange(f) { this._subs.add(f); return () => this._subs.delete(f); },
    _emit(why) { this._subs.forEach(f => { try { f(why); } catch (e) { console.error(e); } }); }
  };
  let activeRes; const activeP = new Promise(r => { activeRes = r; });
  let readyRes0; AUTH.ready = new Promise(r => { readyRes0 = r; });
  const readyRes = v => { AUTH.isReady = true; readyRes0(v); };

  async function loadProfile() {
    if (!AUTH.user) { AUTH.profile = null; return null; }
    const { data, error } = await sb.from('profiles').select('*').eq('uid', AUTH.user.id).maybeSingle();
    if (error) throw pgErr(error);
    AUTH.profile = data || null;
    try { localStorage.setItem('asalat-profile', JSON.stringify(AUTH.profile)); } catch (e) {}
    return AUTH.profile;
  }
  async function loadProfiles() {
    if (!AUTH.isManager()) { AUTH.profiles = AUTH.profile ? [AUTH.profile] : []; return AUTH.profiles; }
    const { data, error } = await sb.from('profiles').select('*').order('created_at');
    if (!error) AUTH.profiles = data || [];
    return AUTH.profiles;
  }
  let profCh = null;
  function watchProfiles() {
    if (profCh || !sb) return;
    profCh = sb.channel('profiles-live').on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, async p => {
      const row = p.new && p.new.uid ? p.new : null;
      if (row && AUTH.user && row.uid === AUTH.user.id) {
        const was = AUTH.active();
        AUTH.profile = row;
        if (was && !AUTH.active()) { AUTH._emit('blocked'); return; }
      }
      await loadProfiles(); AUTH._emit('profiles');
    }).subscribe();
  }
  async function afterSignIn() {
    await loadProfile();
    if (!AUTH.profile) throw err('noprofile', 'لا يوجد ملف لهذا الحساب');
    if (AUTH.profile.status !== 'active') {
      const s = AUTH.profile.status;
      await sb.auth.signOut().catch(() => {});
      AUTH.user = null; AUTH.profile = null;
      throw err(s, s);
    }
    await loadProfiles(); watchProfiles();
    activeRes(true);
    AUTH._emit('signin');
    return AUTH.profile;
  }
  AUTH.login = async (kind, ident, pw) => {
    if (!ON) throw err('nobackend');
    let email;
    if (kind === 'email') {
      const { data, error } = await sb.rpc('login_identity', { p_email: String(ident || '').trim() });
      if (error) throw pgErr(error);
      if (!data) throw err('bad');
      email = data;
    } else {
      if (normPhone(ident).length < 8) throw err('bad');
      email = loginOf(ident);
    }
    const { data, error } = await sb.auth.signInWithPassword({ email, password: pw });
    if (error) throw err(/Invalid login/i.test(error.message) ? 'bad' : /fetch/i.test(error.message) ? 'offline' : 'error', error.message, error);
    AUTH.user = data.user;
    return afterSignIn();
  };
  /* self-registration: the first account becomes the manager, later accounts wait for approval */
  AUTH.register = async ({ name, phone, email, pw }) => {
    if (!ON) throw err('nobackend');
    if (normPhone(phone).length < 8) throw err('phone');
    if (String(pw || '').length < 6) throw err('short');
    if (email) { const { data } = await sb.rpc('login_identity', { p_email: email }); if (data) throw err('taken'); }
    const { data, error } = await sb.auth.signUp({ email: loginOf(phone), password: pw, options: { data: { name, phone, email: email || '' } } });
    if (error) throw err(/already registered|exists/i.test(error.message) ? 'taken' : /confirmation|sending|smtp|mail/i.test(error.message) ? 'confirm' : 'error', error.message, error);
    if (!data.session) throw err('confirm', 'email confirmation is on');
    AUTH.user = data.user;
    return afterSignIn();
  };
  /* manager creates a worker account with a temporary password (separate client: the manager stays signed in) */
  AUTH.createWorker = async ({ name, phone, email, pw, workerId, dept }) => {
    if (!AUTH.isManager()) throw err('denied');
    if (normPhone(phone).length < 8) throw err('phone');
    if (String(pw || '').length < 6) throw err('short');
    if (email) { const { data } = await sb.rpc('login_identity', { p_email: email }); if (data) throw err('taken'); }
    const tmp = window.supabase.createClient(CFG.url, CFG.key, { auth: { persistSession: false, autoRefreshToken: false, storageKey: 'asalat-tmp-' + Date.now() } });
    const { data, error } = await tmp.auth.signUp({ email: loginOf(phone), password: pw, options: { data: { name, phone, email: email || '', by: 'mgr' } } });
    if (error) throw err(/already registered|exists/i.test(error.message) ? 'taken' : 'error', error.message, error);
    const uid = data.user && data.user.id;
    if (!uid) throw err('error');
    await tmp.auth.signOut().catch(() => {});
    // the account and its worker, linked in one step on the server (accounts.sql)
    if (!dept) { await AUTH.setProfile(uid, { status: 'active', role: 'worker', name, worker_id: workerId || '' }); return uid; }   // scripts only: the app always gives the department
    const r = await sb.rpc('admin_link_worker', { p_uid: uid, p_dept: dept, p_name: name || '', p_wid: workerId || '' });
    if (r.error) throw pgErr(r.error);
    await loadProfiles(); AUTH._emit('profiles');
    return uid;
  };
  AUTH.setProfile = async (uid, f) => {
    const cur = AUTH.profiles.find(p => p.uid === uid) || {};
    const { error } = await sb.rpc('admin_set_profile', {
      p_uid: uid, p_status: f.status || cur.status || null, p_role: f.role || cur.role || null,
      p_name: f.name != null ? f.name : null, p_worker_id: f.worker_id != null ? f.worker_id : null
    });
    if (error) throw pgErr(error);
    await loadProfiles(); AUTH._emit('profiles');
  };
  const mgrRpc = async (fn, args) => { const { data, error } = await sb.rpc(fn, args); if (error) throw pgErr(error); await loadProfiles(); AUTH._emit('profiles'); return data; };
  AUTH.linkWorker = (uid, dept, name, wid) => mgrRpc('admin_link_worker', { p_uid: uid, p_dept: dept || '', p_name: name || '', p_wid: wid || '' });
  AUTH.removeWorker = (wid) => mgrRpc('admin_remove_worker', { p_wid: wid });
  AUTH.restoreAccount = (uid) => mgrRpc('admin_restore_account', { p_uid: uid });
  AUTH.purgeProfile = async (uid) => {     // permanent deletion of a deleted account (purge.sql)
    const { error } = await sb.rpc('admin_purge_account', { p_uid: uid });
    if (error) throw pgErr(error);
    await loadProfiles(); AUTH._emit('profiles');
  };
  AUTH.setPassword = async (uid, pw) => {
    const { error } = await sb.rpc('admin_set_password', { p_uid: uid, p_password: pw });
    if (error) throw pgErr(error);
  };
  AUTH.changeMyPassword = async (oldPw, newPw) => {
    const { error: e1 } = await sb.auth.signInWithPassword({ email: AUTH.user.email, password: oldPw });
    if (e1) throw err('bad');
    const { error } = await sb.auth.updateUser({ password: newPw });
    if (error) throw err('error', error.message, error);
  };
  AUTH.setMyContact = async ({ name, phone, email }) => {
    const p = AUTH.profile || {};
    if (phone && normPhone(phone) !== normPhone(p.phone)) {
      const { error } = await sb.auth.updateUser({ email: loginOf(phone) });
      if (error) throw err(/already|exists/i.test(error.message) ? 'taken' : 'error', error.message, error);
    }
    const { error } = await sb.rpc('set_my_contact', { p_name: name, p_phone: phone, p_email: email || '' });
    if (error) throw err(/email_taken/.test(error.message) ? 'taken' : 'error', error.message, error);
    await loadProfile(); await loadProfiles(); AUTH._emit('profiles');
  };
  AUTH.logout = async () => { try { await sb.auth.signOut(); } catch (e) {} try { localStorage.removeItem('asalat-profile'); } catch (e) {} location.reload(); };
  AUTH.loadProfiles = loadProfiles;

  /* ------------------------------------------------------------------ db */
  function mkDB() {
    const docL = new Map();   // path → Set(listener)
    const colL = new Map();   // col  → {rows: Map(path→data), cbs:Set, loaded}
    let ch = null, subscribedOnce = false;
    const parent = p => p.slice(0, p.lastIndexOf('/'));
    const snap = (path, data) => ({ id: path.slice(path.lastIndexOf('/') + 1), exists: data !== undefined && data !== null, ref: { path }, metadata: { fromCache: false }, data: () => data == null ? undefined : clone(data) });
    const colSnap = (rows) => { const docs = [...rows.entries()].map(([p, d]) => snap(p, d)); return { docs, size: docs.length, empty: !docs.length, metadata: { fromCache: false }, forEach: f => docs.forEach(f) }; };
    async function fetchCol(col) {
      const out = new Map(); let from = 0;
      for (;;) {
        const { data, error } = await sb.from('docs').select('path,data').eq('col', col).order('path').range(from, from + 999);
        if (error) throw pgErr(error);
        data.forEach(r => out.set(r.path, r.data));
        if (data.length < 1000) break; from += 1000;
      }
      return out;
    }
    async function fetchDoc(path) {
      const { data, error } = await sb.from('docs').select('data').eq('path', path).maybeSingle();
      if (error) throw pgErr(error);
      return data ? data.data : undefined;
    }
    function emitDoc(path, data) { const s = docL.get(path); if (s) s.forEach(l => l.cb(snap(path, data))); }
    function emitCol(col) { const c = colL.get(col); if (c && c.loaded) { const s = colSnap(c.rows); c.cbs.forEach(l => l.cb(s)); } }
    function apply(path, data) {
      const col = parent(path), c = colL.get(col);
      if (c && c.loaded) { if (data === undefined) c.rows.delete(path); else c.rows.set(path, data); emitCol(col); }
      emitDoc(path, data);
    }
    async function refetchAll() {
      for (const [col, c] of colL) { if (!c.cbs.size) continue; try { c.rows = await fetchCol(col); c.loaded = true; emitCol(col); } catch (e) { c.cbs.forEach(l => l.err && l.err(e)); } }
      for (const [path, s] of docL) { if (!s.size) continue; try { emitDoc(path, await fetchDoc(path)); } catch (e) {} }
    }
    function ensureChannel() {
      if (ch) return;
      ch = sb.channel('docs-live').on('postgres_changes', { event: '*', schema: 'public', table: 'docs' }, async p => {
        if (p.eventType === 'DELETE') { const path = p.old && p.old.path; if (path) apply(path, undefined); return; }
        const r = p.new || {};
        if (!r.path) return;
        if (r.data === undefined || (p.errors && p.errors.length)) { try { apply(r.path, await fetchDoc(r.path)); } catch (e) {} return; }
        apply(r.path, r.data);
      }).subscribe(st => {
        if (st === 'SUBSCRIBED') { if (subscribedOnce) refetchAll(); subscribedOnce = true; }
      });
    }
    let hiddenAt = 0;
    document.addEventListener('visibilitychange', () => { if (document.hidden) hiddenAt = Date.now(); else if (hiddenAt && Date.now() - hiddenAt > 20000) refetchAll(); });
    addEventListener('online', () => refetchAll());

    function docRef(path) {
      return {
        id: path.slice(path.lastIndexOf('/') + 1), path,
        async get() { return snap(path, await fetchDoc(path)); },
        async set(data) {
          const { error } = await sb.from('docs').upsert({ path, col: parent(path), data: clone(data) });
          if (error) throw pgErr(error);
          apply(path, clone(data));
        },
        async update(f) { const cur = await fetchDoc(path); if (cur === undefined) throw err('not_found'); return this.set(Object.assign({}, cur, f)); },
        async delete() { const { error } = await sb.from('docs').delete().eq('path', path); if (error) throw pgErr(error); apply(path, undefined); },
        async acquire({ holder, ttlMs }) {
          const { data, error } = await sb.rpc('acquire_lease', { p_path: path, p_holder: String(holder || ''), p_ttl_ms: Math.round(ttlMs || 3000) });
          if (error) throw pgErr(error);
          return { acquired: !!(data && data.acquired) };
        },
        onSnapshot(cb, onErr) {
          ensureChannel();
          const l = { cb, err: onErr };
          if (!docL.has(path)) docL.set(path, new Set());
          docL.get(path).add(l);
          fetchDoc(path).then(d => cb(snap(path, d)), e => onErr && onErr(e));
          return () => docL.get(path).delete(l);
        }
      };
    }
    function colRef(col) {
      return {
        id: col.slice(col.lastIndexOf('/') + 1), path: col,
        doc: id => docRef(col + '/' + id),
        async get() { return colSnap(await fetchCol(col)); },
        onSnapshot(cb, onErr) {
          ensureChannel();
          const l = { cb, err: onErr };
          let c = colL.get(col);
          if (!c) { c = { rows: new Map(), cbs: new Set(), loaded: false }; colL.set(col, c); }
          c.cbs.add(l);
          if (c.loaded) cb(colSnap(c.rows));
          else fetchCol(col).then(rows => { c.rows = rows; c.loaded = true; emitCol(col); }, e => onErr && onErr(e));
          return () => c.cbs.delete(l);
        }
      };
    }
    /* many documents in one request per 100 paths (emptying the bin) */
    async function deleteMany(paths) {
      for (let i = 0; i < paths.length; i += 100) {
        const part = paths.slice(i, i + 100);
        const { error } = await sb.from('docs').delete().in('path', part);
        if (error) throw pgErr(error);
        part.forEach(p => apply(p, undefined));
      }
    }
    return Object.freeze({ doc: docRef, collection: colRef, refresh: refetchAll, deleteMany });
  }

  /* ------------------------------------------------------------------ assets (Storage) */
  const rnd = n => { const a = crypto.getRandomValues(new Uint8Array(n)); return [...a].map(b => (b % 36).toString(36)).join(''); };
  const ASSETS = ON ? Object.freeze({
    async upload(blob, opt) {
      const d = new Date(), name = `${opt && opt.prefix === 'f' ? 'f' : opt && opt.prefix === 'id' ? 'id' : 'm'}/${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}/${Date.now().toString(36)}${rnd(14)}`;
      const { error } = await sb.storage.from(BUCKET).upload(name, blob, { contentType: (opt && opt.type) || blob.type || 'application/octet-stream', upsert: false, cacheControl: '31536000' });
      if (error) throw err(/exceeded|too large|maximum/i.test(error.message) ? 'quota_exceeded' : /security|denied|Unauthorized/i.test(error.message) ? 'denied' : 'error', error.message, error);
      return { id: name, url: null };
    },
    async delete(id) { const { error } = await sb.storage.from(BUCKET).remove([id]); if (error) throw err('error', error.message, error); }
  }) : null;
  /* read a stored file: returns a Response, like fetch() did in the prototype */
  window.assetFetch = async id => {
    if (!sb) throw err('nobackend');
    const { data, error } = await sb.storage.from(BUCKET).download(id);
    if (error) throw err('error', error.message, error);
    return new Response(data);
  };

  /* ------------------------------------------------------------------ downloads / sharing */
  const MIME = { pdf: 'application/pdf', zip: 'application/zip', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', csv: 'text/csv', json: 'application/json', txt: 'text/plain', png: 'image/png', jpg: 'image/jpeg' };
  const touch = () => matchMedia('(pointer:coarse)').matches || /Android|iPhone|iPad/i.test(navigator.userAgent);
  const DOWNLOADS = Object.freeze({
    async save({ filename, data, mime }) {
      const ext = String(filename || '').split('.').pop().toLowerCase(), type = mime || MIME[ext] || 'application/octet-stream';
      const blob = data instanceof Blob ? data : new Blob([data], { type });
      /* the phone's share sheet (WhatsApp, Files…): some apps refuse a file whose name is not plain Latin
         letters, so the shared copy gets a simple name; the file itself is unchanged */
      const ascii = String(filename).replace(/\.[^.]+$/, '').normalize('NFKD').replace(/[^A-Za-z0-9#_-]+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
      const shareName = 'Asalat-' + (ascii || new Date().toISOString().slice(0, 10)) + '-' + Date.now().toString(36).slice(-4) + (ext ? '.' + ext : '');
      let file = null; try { file = new File([blob], shareName, { type }); } catch (e) {}
      if (file && touch() && navigator.canShare && navigator.canShare({ files: [file] })) {
        try { await navigator.share({ files: [file] }); return { ok: true, shared: true }; }
        catch (e) { if (e && e.name === 'AbortError') throw err('declined'); }
      }
      const u = URL.createObjectURL(blob), a = document.createElement('a');
      a.href = u; a.download = filename; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(u), 60000);
      return { ok: true };
    }
  });

  /* ------------------------------------------------------------------ the interface the app uses */
  let DBI = null;
  window.claude = Object.freeze({
    use(name) {
      if (name === 'downloads') return Promise.resolve(DOWNLOADS);
      if (!ON) return Promise.resolve(null);
      if (name === 'db') return activeP.then(() => DBI || (DBI = mkDB()));
      if (name === 'assets') return activeP.then(() => ASSETS);
      return Promise.resolve(null);
    }
  });
  /* the worker share page (#w-…) reads shares without an account */
  window.claudeAnonDB = () => ON ? (DBI || (DBI = mkDB())) : null;
  window.AUTH = AUTH;

  /* restore a saved session on start */
  if (!ON) { readyRes(false); return; }
  sb.auth.getSession().then(async ({ data }) => {
    const s = data && data.session;
    if (s && s.user) {
      AUTH.user = s.user;
      try { await afterSignIn(); readyRes(true); return; }
      catch (e) {
        AUTH.lastError = e.code;
        /* no network: keep working with the last known account; it is checked again when the connection returns */
        let cached = null; try { cached = JSON.parse(localStorage.getItem('asalat-profile') || 'null'); } catch (x) {}
        if (e.code === 'offline' && cached && cached.uid === s.user.id && cached.status === 'active') {
          AUTH.profile = cached; AUTH.offline = true; readyRes(true);
          const retry = async () => { if (!navigator.onLine) return; try { AUTH.offline = false; await afterSignIn(); removeEventListener('online', retry); } catch (x) { if (x.code !== 'offline') { AUTH._emit('blocked'); removeEventListener('online', retry); } else AUTH.offline = true; } };
          addEventListener('online', retry); setTimeout(retry, 5000);
          return;
        }
      }
    }
    readyRes(false);
  }).catch(() => readyRes(false));
  sb.auth.onAuthStateChange((ev, s) => {
    if (ev === 'SIGNED_OUT') { AUTH.user = null; AUTH.profile = null; AUTH._emit('signout'); }
    else if (ev === 'TOKEN_REFRESHED' && s) AUTH.user = s.user;
  });
})();
