// Asalat Orders - one approved WhatsApp card through YCloud (30/12/2026).
// The app never calls it. Only the database can (shared secret in push_cfg). To whom a card may go is decided by wa_cfg in the database, never here.
import { createClient } from "npm:@supabase/supabase-js@2";
import { build } from "./cards.js";
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { "Content-Type": "application/json" } });
Deno.serve(async (req) => {
  const sec = req.headers.get("x-push-secret");
  if (!sec) return json({ error: "forbidden" }, 403);
  const srv = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: c } = await srv.from("push_cfg").select("secret").eq("id", 1).single();
  if (!c?.secret || c.secret !== sec) return json({ error: "forbidden" }, 403);
  const q = await req.json().catch(() => ({})), key = (Deno.env.get("YCLOUD_API_KEY") || "").trim(), from = (Deno.env.get("YCLOUD_FROM") || "").trim();
  // {do:'hook'}: once, tells YCloud where to report the presses; its signing word goes straight into wa_cfg and is never shown
  if (q.do === "hook") {
    const { data: h, error } = await srv.from("wa_cfg").select("hook_id").eq("id", 1).single();
    if (error || h.hook_id || !key) return json({ error: error ? "db" : h?.hook_id ? "exists" : "not_ready" }, 409);
    const r = await fetch("https://api.ycloud.com/v2/webhookEndpoints", { method: "POST", headers: { "Content-Type": "application/json", "X-API-Key": key }, body: JSON.stringify({ url: Deno.env.get("SUPABASE_URL") + "/functions/v1/whatsapp-in", enabledEvents: ["whatsapp.inbound_message.received", "whatsapp.message.updated"], description: "Asalat Orders", status: "active" }) });
    const d = await r.json().catch(() => null);
    if (!r.ok || !d?.secret) return json({ http: r.status, error: d?.error?.message || "no_secret" }, 502);
    const { error: e } = await srv.from("wa_cfg").update({ hook_id: d.id, hook_secret: d.secret }).eq("id", 1);
    return json({ ok: !e, id: d.id, events: d.enabledEvents, status: d.status });
  }
  // {do:'row', id}: one card the database prepared. wa_take gives it once, and only to a number that wa_cfg allows.
  if (q.do !== "row") { const b = build(String(q.name || ""), q.vars, q.token, () => crypto.randomUUID()); return json(b.error ? b : { dry: true, template: b.template }, b.error ? 400 : 200); }
  if (!key || !from) return json({ error: "not_ready" }, 503);
  const { data: row, error } = await srv.rpc("wa_take", { p_id: q.id });
  if (error) return json({ error: "db" }, 502);
  if (!row) return json({ ok: false, skipped: true });
  const tell = (s: string, w: string | null, k: unknown, e: string | null) => srv.rpc("wa_state", { p_id: row.id, p_s: s, p_wamid: w, p_keys: k, p_err: e });
  const b = build(row.name, row.vars, row.token, () => crypto.randomUUID());
  if (b.error) { await tell("failed", null, null, b.error); return json(b, 400); }
  const r = await fetch("https://api.ycloud.com/v2/whatsapp/messages/sendDirectly", {
    method: "POST", headers: { "Content-Type": "application/json", "X-API-Key": key }, body: JSON.stringify({ from, to: row.to_tel, type: "template", template: b.template, externalId: row.id }), signal: AbortSignal.timeout(30000),
  }).catch(() => null);
  const d = r ? await r.json().catch(() => null) : null, ok = !!r?.ok && !!d?.wamid && d?.status !== "failed";
  // no answer from YCloud: the card may have left, so it is never sent again by itself
  const { error: e1 } = await tell(ok ? "accepted" : "failed", d?.wamid || null, b.keys, ok ? null : String(d?.error?.message || d?.errorMessage || (r ? r.status : "no answer")));
  return json({ ok, id: row.id, http: r?.status || 0, status: d?.status, db: !e1 }, ok ? 200 : 502);
});
