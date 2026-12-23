/* Asalat Orders — connection settings.
   url and key come from Supabase → Project Settings → API.
   The "anon / publishable" key is meant to be inside the app: it opens nothing by itself;
   the database permissions (RLS) protect the data. NEVER put the service_role / secret key here. */
window.ASALAT_CFG = {
  url: 'https://khtqjswogblzecgtkbtq.supabase.co',
  key: 'sb_publishable_1uTUG_DB1tzvb3cxFbQbFg_btweN79z',   // publishable key (public by design)
  phoneDomain: 'phone.asalat-orders.app',   // internal login names (phone accounts); not a real mailbox
  bucket: 'media',
  pushFn: 'Push-send-',   // name of the notifications Edge Function in Supabase
  voiceFn: 'voice-ask',   // 24/12: speaking to the app (Edge Function; the button is hidden until it is ready)
  appUrl: 'https://asalatmeknes.github.io/asalat-orders/',   // address written in sheets and WhatsApp messages
  shortUrl: 'https://asalatmeknes.github.io/t#'   // 21/12: short client links, e.g. 'https://asalatmeknes.github.io/t#' (the page t.html of the repository asalatmeknes.github.io); empty = the long address
};
