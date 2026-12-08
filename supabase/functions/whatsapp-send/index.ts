// =====================================================================
// Asalat Orders — WhatsApp sending through YCloud (PREPARED, NOT ACTIVE)
// Not deployed and not called by the app in this trial. It becomes usable only after:
//   1) a YCloud account and an approved WhatsApp Business number (YCloud pricing applies — needs your approval),
//   2) the API key saved as a Supabase secret:  YCLOUD_API_KEY   and the sender number: YCLOUD_FROM,
//   3) deploying this function (Supabase → Edge Functions), and a decision on which messages are sent.
// The YCloud key stays on the server: the phone app never sees it.
// API: POST https://api.ycloud.com/v2/whatsapp/messages  (header X-API-Key)  — docs.ycloud.com
// =====================================================================
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type" };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const key = Deno.env.get("YCLOUD_API_KEY"), from = Deno.env.get("YCLOUD_FROM");
  if (!key || !from) return json({ error: "whatsapp_not_configured" }, 503);

  // only an active manager account may send
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
  });
  const { data: ok } = await sb.rpc("is_manager");
  if (!ok) return json({ error: "forbidden" }, 403);

  const body = await req.json().catch(() => ({}));
  const to = String(body.to || "").replace(/[^\d+]/g, "");
  if (!to) return json({ error: "to_required" }, 400);
  // template messages (outside the 24 h window) or plain text / document link inside it
  const msg = body.template
    ? { from, to, type: "template", template: body.template }
    : body.document
    ? { from, to, type: "document", document: { link: body.document.link, filename: body.document.filename } }
    : { from, to, type: "text", text: { body: String(body.text || "") } };

  const r = await fetch("https://api.ycloud.com/v2/whatsapp/messages", {
    method: "POST", headers: { "Content-Type": "application/json", "X-API-Key": key }, body: JSON.stringify(msg),
  });
  return json(await r.json().catch(() => ({})), r.status);
});
