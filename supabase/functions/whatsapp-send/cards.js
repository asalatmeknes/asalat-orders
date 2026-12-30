/* The cards approved by Meta on 30/12/2026: how many words each takes, its picture, its buttons.
   b: 'u' = opens the client's page (needs his link); any other word = a press, and what it means. */
const L = "wa-logo.jpg", S = "wa-salon.jpg", T = "https://asalatmeknes.github.io/asalat-orders/t/";
export const CARDS = {
  asalat_welcome: null,   // sent by hand from YCloud, not from here
  asalat_visit: { n: 3, h: L, b: ["visit_ok", "u"] }, asalat_visit_today: { n: 2, h: L, b: ["visit_here", "u"] },
  asalat_visit_page: { n: 3, h: L, b: ["u"] }, asalat_visit_wait: { n: 3, h: L, b: ["u"] }, asalat_visit_confirmed: { n: 3, h: L, b: ["u"] },   // waiting for Meta since 30/12
  asalat_design_ready: { n: 1, h: S, b: ["u"] }, asalat_design_changed: { n: 1, h: S, b: ["u"] }, asalat_design_confirm: { n: 2, h: S, b: ["design_ok"] },
  asalat_offer_ready_2: { n: 1, h: L, b: ["u"] }, asalat_offer_reminder_2: { n: 1, h: L, b: ["u"] }, asalat_offer_confirm: { n: 3, h: L, b: ["offer_ok"] },
  asalat_contract_info: { n: 2, h: L, b: ["u"] }, asalat_contract_info_fix: { n: 2, h: L, b: ["u"] }, asalat_contract_ready: { n: 3, h: L, b: ["u"] },
  asalat_contract_reminder: { n: 2, h: L, b: ["u"] }, asalat_contract_confirm: { n: 3, h: L, b: ["contract_ok"] },
  asalat_payment_receipt: { n: 4, h: L, b: ["u"] }, asalat_payment_reminder: { n: 4, h: L, b: ["u"] }, asalat_payment_late: { n: 4, h: L, b: ["u"] },
  asalat_question_answered_2: { n: 1, h: L, b: ["u"] }, asalat_service_fee: { n: 2, h: L, b: ["fee_ok", "fee_no"] },
};
/* -> { template, keys } or { error }. rnd() gives the secret word of one button. */
export function build(name, vars, token, rnd) {
  const c = Object.hasOwn(CARDS, name) && CARDS[name];
  if (!c) return { error: "unknown_card" };
  const v = (Array.isArray(vars) ? vars : []).map(x => String(x ?? "").replace(/\s+/g, " ").trim().slice(0, 200));   // Meta refuses new lines and long spaces
  if (v.length !== c.n || v.some(x => !x)) return { error: "bad_words", need: c.n };
  if (c.b.includes("u") && !/^[A-Za-z0-9_-]{8,64}$/.test(String(token || ""))) return { error: "no_link" };
  const keys = {}, components = [{ type: "header", parameters: [{ type: "image", image: { link: T + c.h } }] }, { type: "body", parameters: v.map(text => ({ type: "text", text })) }];
  c.b.forEach((b, i) => {
    if (b === "u") components.push({ type: "button", sub_type: "url", index: String(i), parameters: [{ type: "text", text: String(token) }] });
    else { const k = rnd(); keys[k] = b; components.push({ type: "button", sub_type: "quick_reply", index: String(i), parameters: [{ type: "payload", payload: k }] }); }
  });
  return { template: { name, language: { code: "ar", policy: "deterministic" }, components }, keys };
}
