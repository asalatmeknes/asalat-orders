/* Asalat Orders — connection settings.
   url and key come from Supabase → Project Settings → API.
   The "anon / publishable" key is meant to be inside the app: it opens nothing by itself;
   the database permissions (RLS) protect the data. NEVER put the service_role / secret key here. */
window.ASALAT_CFG = {
  url: '',            // https://xxxx.supabase.co
  key: '',            // anon / publishable key
  phoneDomain: 'phone.asalat-orders.app',   // internal login names (phone accounts); not a real mailbox
  bucket: 'media'
};
