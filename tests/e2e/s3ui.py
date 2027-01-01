"""The 3D page as it is since 31/12: one way for the tests to reach each choice («تخصيص», «الثوب», «الخشب», or the piece touched)."""
import json
from base import E
MENU = {'fh': 'hgt', 'fg': 'hgt', 'aw': 'arm', 'ah': 'arm', 'arm': 'arm', 'armall': 'arm', 'sw': 'sew', 'lay': 'lay', 'rg': 'rug', 'rgw': 'rug', 'rgl': 'rug', 'rsz': 'rug', 'phx': 'fab', 'ed': 'fab'}
q = lambda A, c: A.locator(f'#s3d [data-pt="{c}"]:visible, #s3d [data-s3="{c}"]:visible')
def press(A, c, w=250): q(A, c).first.click(); A.wait_for_timeout(w)
def none(A): E(A, '(S3D.pick(),1)'); A.wait_for_timeout(200)
def pick(A, t, key=''):
    """touches a piece: cu a cushion, sc a small one, fo a foam, ar an armrest, fr the wooden front, co a corner, ac an accessory"""
    ok = E(A, "(()=>{const p=S3D.PK().find(p=>p.t===%s&&(!%s||p.key.endsWith(%s)));if(!p)return 0;S3D.pick(p.t,p.key);return 1})()" % (json.dumps(t), json.dumps(key), json.dumps(key))); A.wait_for_timeout(300); return bool(ok)
def menu(A, m, sub=''):
    """a list of «تخصيص», open"""
    none(A)
    if not q(A, 'mm:acc').count() and not q(A, 'mm:dim').count() and not A.locator('#s3d .mo').count(): press(A, 'more')
    if A.locator(f'#s3d [data-pt="mm:{m}"]').get_attribute('aria-pressed') != 'true': press(A, 'mm:' + m)
    if sub: press(A, sub)
def setp(A, c):
    """one choice by its name, its list opened first when it is not on the screen"""
    k = c.split(':')[0]
    if not q(A, c).count() and k in MENU: menu(A, MENU[k], 'fsl:' + c.split(':')[1] if k in ('phx', 'ed') and c[-1] != 'R' and c[-1] != 'W' else '')
    press(A, c)
def front(A, i): none(A); press(A, 'sec:wood') if not q(A, 'wt:f').count() else None; (press(A, 'wt:f') if not q(A, f'fr:{i}').count() else None); press(A, f'fr:{i}')
def wood(A, i): none(A); press(A, 'sec:wood') if not q(A, 'wt:c').count() else None; (press(A, 'wt:c') if not A.locator(f'#s3d [data-s3="wood:{i}"]:visible, #s3d [data-pt$=":{i}"]:visible').count() else None); A.locator(f'#s3d [data-s3="wood:{i}"]:visible, #s3d [data-pt$=":{i}"]:visible').first.click(); A.wait_for_timeout(250)
def save(A, w=700): press(A, 'save', w)
def undo(A, w=500):
    press(A, 'undo', w)
    if A.is_visible('#v6dlg'): A.click('#v6dlg [data-v6ok]'); A.wait_for_timeout(w)
def shut(A): none(A) if E(A, '!!S3D') else None; press(A, 'close', 300)
def cam(A, v):
    """the three views are behind one button"""
    if not q(A, 'cam:' + v).count(): A.locator('#s3d [data-s3^="cam:"]:visible').first.click(); A.wait_for_timeout(200)
    press(A, 'cam:' + v)
