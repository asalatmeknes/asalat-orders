"""02/01/2027 (his rules, from the model): a new salon starts with the fabrics laid out by rule, by what is at the two ends of each foam piece
and its number of cushions; what was changed by hand stays; older orders are not touched."""
import json
from base import *
build(); srv = serve(); fs = FakeSupa()
ok = bad = 0
def ck(n, v, *x):
    global ok, bad
    ok += bool(v); bad += not v; print(('ok  ' if v else 'BAD ') + n, *([] if v else x))
SV = {'شريط اكسسوار مع امتداد': 'S', 'اكسسوار كامل مع امتداد': 'B', 'اكسسوار كامل': 'b', 'وردة كاملة': 'A', 'سادة': 'C', 'نصف اكسسوار جهة التكاية مع امتداد': 'H', 'نصف اكسسوار يسار مع امتداد': 'h', 'نصف اكسسوار يمين مع امتداد': 'H'}
NB = {'مخدة واحدة': 1, 'مخدتان': 2}
RULES = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'first_cloth_rules.txt'), encoding='utf-8').read().strip().split('\n')
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    ca, A = device(b, fs); register(A, 'المدير', '0501111111', 'secret1'); home(A); J = lambda s: json.loads(E(A, f"JSON.stringify({s})"))
    K = {'بين زاويتين': 'm', 'زاوية وتكاية': 'e', 'تكايتين بدون زاوية': 'f'}; T = {'m': {}, 'e': {}, 'f': {}}
    for l in RULES:
        h, r = l.split(': '); k, n = h.split('، '); T[K[k]][str(NB.get(n) or int(n.split()[0]))] = ''.join(SV[x] for x in r.split(' | '))
    ck('the rules are his, word for word (25 cases)', J('FC_R') == T and sum(len(x) for x in T.values()) == 25, J('FC_R'), T)
    ck('a number without a rule: the nearest smaller one, more A in the middle', J("[fcRow('m',7),fcRow('m',9),fcRow('e',7),fcRow('e',13),fcRow('f',1),fcRow('m',1)]") == ['SbAAAbS', 'SbbAAAbbS', 'SbAAAbB', 'SCbbCAAACbbCB', 'A', 'A'], J("[fcRow('m',7),fcRow('m',9),fcRow('e',7),fcRow('e',13),fcRow('f',1),fcRow('m',1)]"))
    MK = """(sh,w,cor,mid)=>{const it=newSalon();it.shape=sh;Object.assign(it.wood,w);ensure(it);it.corners.forEach(c=>{c.type=cor;if(cor!=='pass')c.a=c.b='110'});it.etype={};it.ends={};(endsOf(it)||[]).forEach(([k,p])=>{it.etype[k+p]='arm';it.ends[k+p]='10'});if(mid)it.mids={A:[{t:'box',w:'40'}]};
      const fill=()=>{const c=calc(it);sidesOf(it).forEach(k=>c[k].segs.forEach(g=>{const o=cushSug(g)[0];if(o)it.cush[g.key]={n:String(o.n),sd:o.s,at:g.len}}))};fill();fcFill(it);return it}"""
    SH = "(it=>{const c=calc(it),I={m5:'S',m2:'B',m1:'A',m3:'C',m8:'H',m9:'h'},o={};sidesOf(it).forEach(k=>c[k].segs.forEach(g=>{o[g.key]={n:g.cn,len:g.len,mad:cdMadOf(it,g.key),r:cdList(it,c).filter(q=>q.seg===g).map(q=>{const x=I[cdIdOf(it,q.key)];return x==='B'&&!cdExtOn(it,q.key)?'b':x}).join('')}}));o.cor=cdCorners(it).map(z=>z.f).join('');o.cm=cdCoK(it).map(k=>cdIdOf(it,k)).join();o.miss=cdMissing(it).length;return o})"
    u = J(f"{SH}(({MK})('U',{{A:'640',B:'400',C:'400'}},'tri'))"); ck('U: five between two corners, «مضمة» over 400; the corner of an arm side on its right is mirrored', (u['A']['n'], u['A']['mad'], u['A']['r']) == (5, 'A', 'SAAAS') and u['A']['len'] > 400 and u['B']['r'] == 'SAH' and u['C']['r'] == 'hAS' and not u['B']['mad'], u)
    ck('U: the corners in A, foam and cushions; no cushion without a design', u['cor'] == 'AA' and set(u['cm'].split(',')) == {'m1'} and u['miss'] == 0, u)
    for cor in ('cushion', 'pass'):
        x = J(f"{SH}(({MK})('L',{{A:'420',B:'420'}},'{cor}'))"); ck(f'L with {cor}: the strip at the corner, the armrest outside', x['A']['r'][-1] == 'S' and x['B']['r'][0] == 'S' and x['A']['r'][0] in 'hB' and x['B']['r'][-1] in 'HB' and set(x['cor']) == {'A'}, x)
    i = J(f"{SH}(({MK})('I',{{A:'280'}},'tri'))"); ck('a straight one: a half at each armrest', i['A']['r'] == 'hAH', i)
    g = J(f"{SH}(({MK})('O',{{A:'640',B:'640',C:'400',D:'400'}},'tri'))"); ck('G: two between corners, two with an armrest', g['A']['r'] == 'S' + 'A' * (g['A']['n'] - 2) + 'S' and g['miss'] == 0, g)
    m = J(f"{SH}(({MK})('U',{{A:'640',B:'400',C:'400'}},'tri',1))"); ck('a box in the middle: each half has a corner and an open end', len([k for k in m if k.startswith('A')]) == 2 and m['A1']['r'][0] == 'S' and m['A2']['r'][-1] == 'S' and m['A1']['r'][-1] != 'S', m)
    r = J(f"""(()=>{{const it=({MK})('U',{{A:'640',B:'400',C:'400'}},'tri'),S={SH},o=[];it.cdes.ov['B:1']='m4';delete it.cdes.mad.A;fcFill(it);o.push(S(it));
      it.cush.B={{n:'4',at:calc(it).B.segs[0].len}};fcFill(it);o.push(S(it));return o}})()"""); ck('changed by hand: stays', r[0]['B']['r'][0] == 'S' and 'A' not in r[0]['B']['r'] and not r[0]['A']['mad'] and r[0]['A']['r'] == 'SAAAS', r[0]); ck('another number of cushions: that foam piece is laid out anew, the others stay', r[1]['B']['r'] == 'SAAB' and not r[1]['A']['mad'], r[1])
    o = J(f"""(()=>{{const it=({MK})('L',{{A:'420',B:'420'}},'tri');it.cdes={{all:'m3',u:1}};const a=JSON.stringify(it);fcFill(it);return a===JSON.stringify(it)}})()"""); ck('an order from before is not touched', o)
    w = J(f"""(()=>{{const k=settings.salonV;settings.salonV='wood';const it=({MK})('L',{{A:'420',B:'420'}},'tri');settings.salonV=k;return Object.keys(it.cdes.ov||{{}}).length}})()"""); ck('a salon of wood only: nothing', w == 0, w)
    # through the order itself: the stages save, the designs are there
    A.click('[data-go=new],[data-view=new]') if A.query_selector('[data-go=new],[data-view=new]') else None
    z = J(f"""(()=>{{order.items=[newSalon()];const it=order.items[0];it.shape='L';Object.assign(it.wood,{{A:'420',B:'420'}});ensure(it);it.corners[0].type='tri';it.corners[0].a=it.corners[0].b='110';const c=calc(it);sidesOf(it).forEach(k=>c[k].segs.forEach(g=>{{const o=cushSug(g)[0];it.cush[g.key]={{n:String(o.n),sd:o.s,at:g.len}}}}));save();return {SH}(it)}})()"""); ck('saving the order lays them out', z['A']['r'][-1] == 'S' and z['B']['r'][0] == 'S' and z['miss'] == 0, z)
    ck('no error on the page', not A.errs, A.errs); b.close()
print(ok, 'ok', bad, 'bad'); sys.exit(1 if bad else 0)
