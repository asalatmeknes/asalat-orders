// Runs the real Edge Function (supabase/functions/push-send/index.ts) in Node, for tests:
// its calls to the database go to the local PostgreSQL as service_role, its calls to push services are recorded.
// usage: node --experimental-strip-types edge_run.mjs '<json body>' '<secret>' <out.json>
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
const [, , body, secret, out] = process.argv;
let handler; const sent = [];
globalThis.Deno = { env: { get: k => ({ SUPABASE_URL: 'https://p.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'service' })[k] }, serve: h => { handler = h; } };
const lit = v => "'" + JSON.stringify(v).replace(/'/g, "''") + "'";
globalThis.fetch = async (url, o) => {
  const m = String(url).match(/\/rest\/v1\/rpc\/(\w+)$/);
  if (m) {
    const a = JSON.parse(o.body), args = Object.entries(a).map(([k, v]) => `${k} => ${typeof v === 'string' ? lit(v).replace(/^'"|"'$/g, "'") : lit(v) + '::jsonb'}`).join(',');
    const sql = `set role service_role; select coalesce(to_jsonb(public.${m[1]}(${args}))::text,'null');`;
    try { const r = execFileSync('psql', ['-h', '/tmp/pg', '-p', '5499', '-U', 'postgres', '-d', process.env.ASL_DB || 't', '-X', '-q', '-A', '-t', '-v', 'ON_ERROR_STOP=1', '-c', sql], { encoding: 'utf8' }).trim().split('\n').pop();
      return new Response(r === 'null' ? '' : r, { status: 200 }); }
    catch (e) { return new Response(String(e.stderr || e), { status: 400 }); }
  }
  sent.push({ url, headers: o.headers, body: Buffer.from(o.body).toString('base64') });
  return new Response('', { status: String(url).includes('gone') ? 410 : 201 });
};
await import('../../supabase/functions/push-send/index.ts');
const res = await handler(new Request('https://p.supabase.co/functions/v1/push-send', { method: 'POST', headers: { 'x-push-secret': secret, 'Content-Type': 'application/json' }, body }));
fs.writeFileSync(out, JSON.stringify({ status: res.status, reply: await res.json().catch(() => null), sent }));
