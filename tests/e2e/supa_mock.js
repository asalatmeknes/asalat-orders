/* supabase-js look-alike for local tests: every call goes to the Python harness (window.__sb),
   which runs it on a local PostgreSQL with the real schema and permissions. */
(() => {
  const call = async o => JSON.parse(await window.__sb(JSON.stringify(o)));
  const KEY = 'fake-sb-session';
  const b64 = blob => new Promise(r => { const fr = new FileReader(); fr.onload = () => r(String(fr.result).split(',')[1] || ''); fr.readAsDataURL(blob); });
  function createClient(url, key, opts) {
    const persist = !(opts && opts.auth && opts.auth.persistSession === false);
    let session = null; try { if (persist) session = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
    const subs = new Set();
    const setS = (s, ev) => { session = s; if (persist) { if (s) localStorage.setItem(KEY, JSON.stringify(s)); else localStorage.removeItem(KEY); } subs.forEach(f => f(ev, s)); };
    const tok = () => session && session.access_token;
    const auth = {
      async getSession() { return { data: { session } }; },
      async signInWithPassword({ email, password }) { const r = await call({ op: 'signin', email, password }); if (r.error) return { data: {}, error: r.error }; setS(r.data.session, 'SIGNED_IN'); return { data: r.data, error: null }; },
      async signUp({ email, password, options }) { const r = await call({ op: 'signup', email, password, data: options && options.data }); if (r.error) return { data: {}, error: r.error }; setS(r.data.session, 'SIGNED_IN'); return { data: r.data, error: null }; },
      async signOut() { setS(null, 'SIGNED_OUT'); return { error: null }; },
      async updateUser(f) { const r = await call(Object.assign({ op: 'updateuser', token: tok() }, f)); if (r.error) return { data: {}, error: r.error }; if (f.email && session) { session.user.email = f.email; setS(session, 'USER_UPDATED'); } return { data: r.data, error: null }; },
      onAuthStateChange(f) { subs.add(f); return { data: { subscription: { unsubscribe: () => subs.delete(f) } } }; }
    };
    function from(table) {
      const q = { op: 'query', table, filters: [] };
      const run = () => call(Object.assign({ token: tok() }, q)).then(r => ({ data: r.data, error: r.error || null }));
      const b = {
        select(c) { q.action = q.action || 'select'; q.cols = c; return b; },
        eq(c, v) { q.filters.push([c, v]); return b; },
        in(c, v) { q.filters.push([c, v, 'in']); return b; },
        is(c, v) { q.filters.push([c, v, 'is']); return b; },
        not(c, op, v) { q.filters.push([c, v, 'not']); return b; },
        order(c) { q.order = c; return b; },
        range(a, z) { q.range = [a, z]; return b; },
        maybeSingle() { q.single = true; return b; },
        upsert(v) { q.action = 'upsert'; q.values = v; return b; },
        delete() { q.action = 'delete'; return b; },
        then(res, rej) { return run().then(res, rej); }
      };
      return b;
    }
    const chans = [];
    function channel(name) {
      const hs = [];
      const ch = {
        on(type, f, cb) { hs.push({ table: f.table, cb }); return ch; },
        subscribe(st) {
          let since = Date.now() / 1000;
          const tick = async () => { if (!ch.alive) return; try { const r = await call({ op: 'poll', since, token: tok() }); since = r.now || since; (r.data || []).forEach(ev => hs.filter(h => h.table === ev.table).forEach(h => h.cb(ev))); } catch (e) {} setTimeout(tick, 400); };
          ch.alive = true; setTimeout(() => { st && st('SUBSCRIBED'); tick(); }, 50); return ch;
        },
        unsubscribe() { ch.alive = false; }
      };
      chans.push(ch); return ch;
    }
    const storage = {
      from(bucket) {
        return {
          async upload(name, blob, o) { const r = await call({ op: 'upload', token: tok(), bucket, name, type: (o && o.contentType) || blob.type, b64: await b64(blob) }); return { data: r.data, error: r.error || null }; },
          async remove(names) { const r = await call({ op: 'remove', token: tok(), bucket, names }); return { data: r.data, error: r.error || null }; },
          async download(name) { const r = await call({ op: 'download', token: tok(), bucket, name }); if (r.error) return { data: null, error: r.error }; const bin = atob(r.data.b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return { data: new Blob([u], { type: r.data.type }), error: null }; }
        };
      }
    };
    return { auth, from, channel, storage, async rpc(fn, args) { const r = await call({ op: 'rpc', fn, args, token: tok() }); return { data: r.data, error: r.error || null }; } };
  }
  Object.defineProperty(window, 'supabase', { value: { createClient }, writable: false, configurable: false });
})();
