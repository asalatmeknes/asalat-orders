# The appointment confirmed on the client's page: how to switch it on (prepared 30/12/2026)
1. Meta must have approved: asalat_visit_page, asalat_visit_wait, asalat_visit_confirmed.
2. Database: `visits.sql` (visit_save, visit_strip), `client_visit.sql` (visit_client), then all of `wa_visit.sql`. `wa_cfg.page` stays false: nothing changes.
3. Functions: `whatsapp-send` (cards.js) and `push-send` (titles.js, the notice «vcad»).
4. App and client page: `python3 build.py`, push.
5. `update wa_cfg set page = true` while mode = 'test': only the owner's phone. He tries it.
6. Only after he agrees: `mode = 'live'`, `live = {asalat_visit, asalat_visit_today, asalat_visit_page, asalat_visit_wait, asalat_visit_confirmed}`, and a `day_max` agreed with him.

## 30/12 afternoon: the details before the confirmation, and Google's map
- His name, address and house on the map are required before «أؤكد الموعد» and before asking another time (`visit_addr_put`). Not confirmed on the day: he gets the page card, not a press.
- The key of the map: `wa_cfg.map_key`, pasted by the manager in الإعدادات ← خريطة Google. Without it: his place by the phone, or a link.
- First Google's demo key (trial only, his phone). Before step 6: a real key (project with billing, Maps JavaScript API only, limited to `https://asalatmeknes.github.io/*`), a low quota and a budget alert.
