/* 28/12 (his remark, seen on his phone): with Coexistence the buttons of a card can be pressed from OUR side too, in WhatsApp Business;
   the press then goes to the client as a message with the words of the button. It must never count as the client's answer.
   PREPARED, NOT DEPLOYED: nothing receives WhatsApp messages yet. The receiver must act only on what guard() returns with `act`.

   A press counts only when ALL of this is true:
   1. the event is exactly whatsapp.inbound_message.received (whatsapp.smb.message.echoes and every other kind never act);
   2. it comes from a number that is not ours, to our number;
   3. it is a real press (button / button_reply), not a text with the same words;
   4. it answers a card that the app itself sent (its wamid is known), and carries that card's own key;
   5. it comes from the very number that card was sent to;
   6. that card is still waiting: not answered, not replaced by a newer one, not expired; and the event was not handled before. */
export const IN = "whatsapp.inbound_message.received", ECHO = "whatsapp.smb.message.echoes";
export const tel = p => String(p ?? "").replace(/\D/g, "").replace(/^00/, "");
export function press(m) {
  if (m?.type === "button" && m.button) return { key: String(m.button.payload ?? ""), text: String(m.button.text ?? "") };
  const r = m?.type === "interactive" && m.interactive?.type === "button_reply" && m.interactive.button_reply;
  return r ? { key: String(r.id ?? ""), text: String(r.title ?? "") } : null;
}
/* ev: the event; own: our numbers; card(wamid): the card the app sent {to, keys:{key: action}, st:'wait'|…, exp}; seen(id): handled before */
export async function guard(ev, { own, card, seen, now = Date.now() }) {
  if (ev?.type === ECHO) return { no: "ours" };
  if (ev?.type !== IN) return { no: "other_event" };
  const m = ev.whatsappInboundMessage, ours = (own || []).map(tel).filter(Boolean);
  if (!m || !ev.id || !ours.length) return { no: "bad_event" };
  const from = tel(m.from), to = tel(m.to);
  if (!from) return { no: "no_number" };
  if (ours.includes(from)) return { no: "ours" };
  if (!ours.includes(to)) return { no: "not_to_us" };
  if (await seen(ev.id)) return { no: "again" };
  const p = press(m);
  if (!p) return { no: "not_a_press", from, text: m.type === "text" ? String(m.text?.body ?? "") : "" };
  const id = m.context?.id, c = id && await card(id);
  if (!c) return { no: "unknown_card", from };
  if (tel(c.to) !== from) return { no: "other_person", from };
  if (!Object.hasOwn(c.keys || {}, p.key)) return { no: "wrong_key", from };
  if (c.st !== "wait") return { no: "answered", from };
  if (c.exp && c.exp < now) return { no: "expired", from };
  return { act: c.keys[p.key], card: id, from, ev: ev.id };
}
/* YCloud-Signature: t=<seconds>,s=<hex HMAC-SHA256 of "t.body">, on the body exactly as received */
export async function signed(header, body, secret) {
  const h = Object.fromEntries(String(header || "").split(",").map(x => x.trim().split("=")));
  if (!secret || !/^\d+$/.test(h.t || "") || !/^[0-9a-f]{64}$/i.test(h.s || "")) return false;
  const e = new TextEncoder(), k = await crypto.subtle.importKey("raw", e.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
  return crypto.subtle.verify("HMAC", k, Uint8Array.from(h.s.match(/../g), x => parseInt(x, 16)), e.encode(h.t + "." + body));
}
