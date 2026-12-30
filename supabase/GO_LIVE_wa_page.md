# The appointment confirmed on the client's page: how to switch it on (prepared 30/12/2026)
1. Meta must have approved: asalat_visit_page, asalat_visit_wait, asalat_visit_confirmed.
2. Database: `visits.sql` (visit_save, visit_strip), `client_visit.sql` (visit_client), then all of `wa_visit.sql`. `wa_cfg.page` stays false: nothing changes.
3. Functions: `whatsapp-send` (cards.js) and `push-send` (titles.js, the notice «vcad»).
4. App and client page: `python3 build.py`, push.
5. `update wa_cfg set page = true` while mode = 'test': only the owner's phone. He tries it.
6. Only after he agrees: `mode = 'live'`, `live = {asalat_visit, asalat_visit_today, asalat_visit_page, asalat_visit_wait, asalat_visit_confirmed}`, and a `day_max` agreed with him.
