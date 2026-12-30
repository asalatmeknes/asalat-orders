// Asalat Orders - what YCloud tells us (30/12/2026): the client pressed a button of a card, or a card arrived / was read.
// Every call must be signed by YCloud. Only guard() decides whether a press counts. Messages that people write are not read, not stored, not logged.
// What a press changes is decided in the database (wa_press, wa_visit.sql): today only the measuring appointment.
import { createClient } from "npm:@supabase/supabase-js@2";
import { guard, IN, signed } from "./guard.js";
const out = (s: number) => new Response(null, { status: s });
Deno.serve(async (req) => {
  if (req.method !== "POST") return out(405);
  const body = await req.text();
  if (body.length > 200_000) return out(413);
  const srv = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: g, error } = await srv.from("wa_cfg").select("hook_secret").eq("id", 1).single();
  if (error) return out(503);   // YCloud tries again later
  if (!(await signed(req.headers.get("YCloud-Signature"), body, g.hook_secret))) return out(401);
  try {
    const ev = JSON.parse(body);
    if (ev.type === "whatsapp.message.updated") {
      const m = ev.whatsappMessage;
      if (m?.wamid && m?.status) {
        const { error: e } = await srv.rpc("wa_dstate", { p_wamid: m.wamid, p_s: String(m.status), p_err: String(m.errorMessage || m.errorCode || "") });
        if (e) return out(503);
      }
      return out(200);
    }
    if (ev.type !== IN) return out(200);
    const r = await guard(ev, {
      own: [Deno.env.get("YCLOUD_FROM") || ""],
      card: async (w: string) => { const { data, error } = await srv.from("wa_out").select("to_tel,keys,st,exp").eq("wamid", w).maybeSingle(); if (error) throw error; return data && { to: data.to_tel, keys: data.keys, st: data.st, exp: data.exp ? Date.parse(data.exp) : 0 }; },
      seen: async (id: string) => { const { data, error } = await srv.from("wa_ev").select("id").eq("id", id).maybeSingle(); if (error) throw error; return !!data; },
    });
    if (r.act) { const { error: e } = await srv.rpc("wa_press", { p_ev: r.ev, p_wamid: r.card, p_act: r.act }); if (e) return out(503); }
    return out(200);
  } catch (e) { console.error("wa-in", e instanceof Error ? e.name : "error"); return out(503); }
});
