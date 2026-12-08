/* Web Push without any library: VAPID (RFC 8292) + aes128gcm encryption (RFC 8291).
   Uses only the Web Crypto API, so it runs in Supabase Edge Functions (Deno) and in Node. */
const te = new TextEncoder();
export const b64u = u => btoa(String.fromCharCode(...new Uint8Array(u))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const ub64 = s => { s = String(s).replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return Uint8Array.from(atob(s), c => c.charCodeAt(0)); };
const cat = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
const C = globalThis.crypto.subtle;
async function hmac(key, data) { const k = await C.importKey('raw', key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']); return new Uint8Array(await C.sign('HMAC', k, data)); }
const hkdf = async (salt, ikm, info, len) => (await hmac(await hmac(salt, ikm), cat(info, new Uint8Array([1])))).slice(0, len);

/* a new VAPID key pair: public = uncompressed point, private = d, both base64url */
export async function genVapid() {
  const k = await C.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const j = await C.exportKey('jwk', k.privateKey);
  return { public: b64u(cat(new Uint8Array([4]), ub64(j.x), ub64(j.y))), private: j.d };
}
async function vapidHeader(endpoint, v) {
  const pub = ub64(v.public), jwk = { kty: 'EC', crv: 'P-256', d: v.private, x: b64u(pub.slice(1, 33)), y: b64u(pub.slice(33, 65)), ext: true };
  const key = await C.importKey('jwk', jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const enc = o => b64u(te.encode(JSON.stringify(o)));
  const body = enc({ typ: 'JWT', alg: 'ES256' }) + '.' + enc({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: v.subject });
  const sig = new Uint8Array(await C.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, te.encode(body)));   // r||s, as JWT wants
  return `vapid t=${body}.${b64u(sig)}, k=${v.public}`;
}
/* encrypt one message for one subscription (aes128gcm, one record) */
export async function encrypt(sub, text) {
  const uaPub = ub64(sub.p256dh), auth = ub64(sub.auth);
  const eph = await C.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const asPub = new Uint8Array(await C.exportKey('raw', eph.publicKey));
  const uaKey = await C.importKey('raw', uaPub, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const secret = new Uint8Array(await C.deriveBits({ name: 'ECDH', public: uaKey }, eph.privateKey, 256));
  const ikm = await hkdf(auth, secret, cat(te.encode('WebPush: info\0'), uaPub, asPub), 32);
  const salt = globalThis.crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, te.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, ikm, te.encode('Content-Encoding: nonce\0'), 12);
  const k = await C.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const ct = new Uint8Array(await C.encrypt({ name: 'AES-GCM', iv: nonce }, k, cat(te.encode(text), new Uint8Array([2]))));
  const rs = new Uint8Array([0, 0, 16, 0]);   // record size 4096
  return cat(salt, rs, new Uint8Array([asPub.length]), asPub, ct);
}
/* send; returns the push service's HTTP status (201 = accepted, 404/410 = device gone) */
export async function sendPush(sub, text, vapid, opt = {}) {
  const body = await encrypt(sub, text);
  const r = await (opt.fetch || fetch)(sub.endpoint, { method: 'POST', body, headers: {
    Authorization: await vapidHeader(sub.endpoint, vapid), 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream',
    TTL: String(opt.ttl || 86400), Urgency: opt.urgency || 'high', ...(opt.topic ? { Topic: opt.topic } : {}) } });
  return r.status;
}
