"""26/12: the weather of tomorrow: the settings, the day of a delivery, the warning on the home pages and the page «طقس الغد» (24j-weather.js, the real weather.sql)"""
from base import *
import datetime
build(); srv = serve(); fs = FakeSupa(confirm=True)
T0 = (datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(hours=4)).date(); T1 = T0 + datetime.timedelta(days=1); ev = f'{T0} 21:04+04'
def answer(e, js):
    rows = []
    for h in range(0, 30):
        t = datetime.datetime(T1.year, T1.month, T1.day) + datetime.timedelta(hours=h - 4)
        rows.append({'time': t.strftime('%Y-%m-%dT%H:%M:%SZ'), 'data': {'instant': {'details': {'air_temperature': 27, 'wind_speed': js.get('wind', 3) if 13 <= h <= 16 else 3, 'fog_area_fraction': 0}}, 'next_1_hours': {'details': {'precipitation_amount': js.get('rain', 0) if 8 <= h <= 9 else 0}}}})
    fs.sql("insert into net._http_response(id,status_code,content) select req,200,$j$%s$j$ from wx_run where e='%s' and res is null" % (json.dumps({'properties': {'timeseries': rows}}), e))
with sync_playwright() as p:
    b = launch(p); ca, A = device(b, fs); register(A, 'المدير', '0501111111', 'secret1'); home(A); app = lambda P=A: P.inner_text('#app')
    E(A, "(()=>{staff={depts:[{id:'d1',name:'النجارة'}],workers:[{id:'w1',name:'عمر',dept:'d1'},{id:'w2',name:'أبيبي',dept:'d1'}]};saveStaff();return 1})()")
    for n, w, ph in (('عمر', 'w1', '0502222222'), ('أبيبي', 'w2', '0503333333')): E(A, "(async()=>{await AUTH.createWorker({name:'%s',phone:'%s',pw:'temp123'});return 1})()" % (n, ph)); fs.sql(f"update profiles set worker_id='{w}' where name='{n}'")
    synced = lambda: wait(A, "window.__ev('!Object.keys(dirty).length')", 15000); synced(); E(A, "(async()=>{await AUTH.loadProfiles?.();return 1})()")
    cw, W = device(b, fs); login(W, '0502222222', 'temp123'); home(W); cx, X = device(b, fs); login(X, '0503333333', 'temp123'); home(X)
    print('— the settings'); A.click('#tabbar [data-view=more]'); A.click('.mtile[data-view=wx]'); A.wait_for_timeout(200); ok('the page: off, the source is named', 'متوقفة' in app() and 'MET Norway' in app()); A.click('[data-wx=set]'); A.wait_for_timeout(200)
    ok('what he chose on the model is ready', A.input_value('#wx_fc') == 'أبوظبي' and A.get_attribute('[data-wx="to:all"]', 'aria-pressed') == 'true' and A.get_attribute('[data-wx="hh:21"]', 'aria-pressed') == 'true' and A.input_value('#wx_wind') == '40'); A.screenshot(path='/tmp/wx_set.png', full_page=True)
    A.click('[data-wx="on:1"]'); A.select_option('#wx_fc', 'دبي'); A.click('[data-wx="to:out"]'); ok('a choice keeps the others', A.input_value('#wx_fc') == 'دبي'); A.fill('#wx_wind', '400'); A.click('[data-wx=save]'); A.wait_for_timeout(200); ok('a wrong limit is refused', fs.j("select 1 from docs where path='wx/cfg'")[0] == []); A.fill('#wx_wind', '40'); A.click('[data-wx=save]')
    ok('saved, with the translations of the ready sentences', wait(A, "window.__ev(\"(wxCfg()||{}).on===true\")", 8000) and fs.j("select data from docs where path='wx/cfg'")[0][0]['data']['T']['rain']['en'].startswith('Bring'))
    A.fill('#wx_ll', 'هنا'); A.click('[data-wx=save]'); A.wait_for_timeout(200); ok('a place that is not one: refused', 'll' not in fs.j("select data from docs where path='wx/cfg'")[0][0]['data']); A.fill('#wx_ll', 'https://www.google.com/maps/place/X/@25.10,55.20,17z/data=!3d25.123456!4d55.234567'); A.click('[data-wx=save]'); ok('the place from a map link', wait(A, "window.__ev(\"JSON.stringify((wxCfg()||{}).ll)==='[25.1235,55.2346]'\")", 8000))
    print('— the day of the delivery'); O = E(A, "(()=>{order=blank();order.client={nick:'بو سعيد',name:'',phone:'0522565633',emirate:'أبوظبي'};const it=newSalon();it.shape='L';it.wood=Object.assign(it.wood,{A:'400',B:'300'});ensure(it);const o={...order,items:[it],status:'saved'};persist(o,true);goOrder(o.id);return o.id})()"); synced(); A.wait_for_timeout(300)
    ok('not before the confirmation', A.locator('.dld').count() == 0); A.click('[data-cfok]'); A.wait_for_timeout(200); A.click('#v6dlg [data-v6ok]'); A.wait_for_timeout(500); ok('then: not set yet', 'لم يُحدد بعد' in A.inner_text('.dld'))
    A.click('.dld'); A.click('[data-wx=dok]'); A.wait_for_timeout(150); ok('no day: it stays open', A.is_visible('#dld_d')); A.fill('#dld_d', str(T1)); A.click('[data-wx="dw:w1"]'); ok('the day is kept while he chooses who goes', A.input_value('#dld_d') == str(T1)); A.screenshot(path='/tmp/wx_dl.png'); A.click('[data-wx=dok]'); A.wait_for_timeout(300); synced()
    ok('written on the order', T1.strftime('%d/%m') in A.inner_text('.dld') and fs.j(f"select data->'dlv' v from docs where path='orders/{O}'")[0][0]['v'] == {'d': str(T1), 'w': ['w1']}, A.inner_text('.dld')); A.screenshot(path='/tmp/wx_o.png')
    wait(W, "window.__ev(\"orders.some(o=>o.id==='%s')\")" % O, 15000); E(W, "(()=>{goOrder('%s');return 1})()" % O); W.wait_for_timeout(300); ok('the worker reads it, without a button', 'موعد التوصيل' in W.inner_text('div.dld') and W.locator('button.dld').count() == 0); E(W, "(()=>{view='home';render();return 1})()")
    print('— the evening'); fs.sql(f"select wx_scan('{ev}')"); ok('Dubai and Abu Dhabi are asked', fs.sql("select string_agg(e,',' order by e collate \"C\") from wx_run")[0] in ('أبوظبي,دبي', 'دبي,أبوظبي')); answer('دبي', {'rain': 3}); answer('أبوظبي', {'wind': 15}); fs.sql(f"select wx_scan('{ev}')")
    [fs.note(r['path']) for r in fs.j("select path from docs where col='wx' or data->>'k'='wx'")[0]]
    E(A, "(()=>{view='home';render();return 1})()"); ok('the manager: two cards on his home page', wait(A, "document.querySelectorAll('.wxc').length===2", 15000), app()[:200]); A.screenshot(path='/tmp/wx_home.png')
    ok('who goes there: two', wait(W, "document.querySelectorAll('.wxc').length===2", 15000)); ok('who stays: the workshop only', wait(X, "document.querySelectorAll('.wxc').length===1", 15000) and 'دبي' in X.inner_text('.wxc'), app(X)[:200])
    t = A.locator('.wxc').first.inner_text(); ok('the words', 'مطر' in t and 'غداً' in t and '08:00' in t and '10:00' in t and 'أدخلوا الأغراض' in t, t)
    X.click('.wxc'); X.wait_for_timeout(200); ok('the page', 'طقس الغد' in app(X) and X.locator('.wxp').count() == 1 and X.locator('.wxb .wxx').count() == 2 and X.locator('[data-wx=set]').count() == 0); X.screenshot(path='/tmp/wx_page.png')
    X.evaluate("window.__ev(\"(()=>{prefs.lang='am';applyLang();startTr();render();return 1})()\")"); X.wait_for_timeout(500); t = app(X); ok('in Amharic', 'የነገ የአየር ሁኔታ' in t and 'ዝናብ' in t and 'ዱባይ' in t and 'እንጨቱንም' in t, t[:300])
    E(A, "(()=>{view='notes';render();return 1})()"); A.wait_for_timeout(300); ok('the notification', 'تنبيه طقس' in app() and 'مطر غداً في دبي من 08:00 إلى 10:00' in app(), app()[:300]); A.locator('[data-ntopen]', has_text='تنبيه طقس').first.click(); A.wait_for_timeout(300); ok('it opens the page', E(A, 'view') == 'wx' and A.locator('.wxp').count() == 2); A.screenshot(path='/tmp/wx_pageA.png', full_page=True)
    print('— the date removed'); E(A, "(()=>{goOrder('%s');return 1})()" % O); A.click('.dld'); A.click('[data-wx=dx]'); A.wait_for_timeout(300); ok('gone', 'لم يُحدد بعد' in A.inner_text('.dld'))
    ok('no page errors', not A.errs + W.errs + X.errs, (A.errs + W.errs + X.errs)[:3]); b.close()
summary()
