"""Save/reload persistence + hazards (magma, death/respawn) + travel round trip."""
import os, threading, http.server, socketserver, functools
from playwright.sync_api import sync_playwright

ROOT = os.path.join(os.path.dirname(__file__), '..', 'docs')
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Q, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_address[1]}/index.html'
ok = True
def expect(c, m):
    global ok; print(('PASS ' if c else 'FAIL ') + m); ok = ok and c
errors = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome')
    pg = b.new_page(viewport={'width': 1000, 'height': 600})
    pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.goto(URL); pg.wait_for_timeout(1000); pg.click('#tNew'); pg.wait_for_timeout(300)
    pg.keyboard.down('ArrowDown'); pg.wait_for_timeout(3000); pg.keyboard.up('ArrowDown')
    before = pg.evaluate("() => { const G = window.__orebit; G.st.storage.coal = 7; G.save(); let d=0; for (const v of G.world.dug) d+=v; return {dug: d, y: G.P.y, cargo: JSON.stringify(G.st.cargo), coins: G.st.coins}; }")
    print('before', before)
    pg.reload(); pg.wait_for_timeout(1200)
    expect(pg.query_selector('#tContinue') is not None, 'title offers Continue after reload')
    pg.click('#tContinue'); pg.wait_for_timeout(400)
    after = pg.evaluate("() => { const G = window.__orebit; let d=0; for (const v of G.world.dug) d+=v; return {dug: d, y: G.P.y, cargo: JSON.stringify(G.st.cargo), coins: G.st.coins, coal: G.st.storage.coal}; }")
    print('after', after)
    expect(after['dug'] >= before['dug'] and after['dug'] > 0, 'dug tiles persisted (%d -> %d)' % (before['dug'], after['dug']))
    expect(after['cargo'] == before['cargo'] and after['coal'] == 7, 'cargo + storage persisted')
    expect(after['y'] > 0 and abs(after['y'] - before['y']) < 40, 'robot position restored underground')
    # magma damage
    r = pg.evaluate("""() => { const G = window.__orebit, w = G.world;
        for (let i = 0; i < w.fg.length; i++) if (w.fg[i] === 10) { const x = i % w.w, y = (i / w.w) | 0;
          G.P.x = x * 16 + 2; G.P.y = y * 16 + 2; G.P.vx = G.P.vy = 0; return {x: x, y: y, hull: G.P.hull}; } return null; }""")
    pg.wait_for_timeout(1500)
    h = pg.evaluate("() => ({hull: window.__orebit.P.hull, disc: !!window.__orebit.st.discovered.magma})")
    expect(r is not None and h['hull'] < r['hull'], 'magma damages hull (%s -> %s)' % (r and r['hull'], h['hull']))
    expect(h['disc'], 'touching magma unlocks its encyclopedia entry')
    # death -> respawn, cargo lost
    pg.evaluate("""() => { const G = window.__orebit, w = G.world; G.st.cargo = {coal: 3}; G.P.hull = 2;
        for (let i = 0; i < w.fg.length; i++) if (w.fg[i] === 10) { G.P.x = (i % w.w) * 16 + 2; G.P.y = ((i / w.w) | 0) * 16 + 2; break; } }""")
    pg.wait_for_timeout(300)
    print('mid-death', pg.evaluate("() => ({hull: window.__orebit.P.hull, dead: window.__orebit.P.deadT, y: window.__orebit.P.y, cargo: JSON.stringify(window.__orebit.st.cargo)})"))
    pg.wait_for_timeout(2300)
    d = pg.evaluate("() => ({hull: window.__orebit.P.hull, y: window.__orebit.P.y, cargo: JSON.stringify(window.__orebit.st.cargo)})")
    print('after-death', d)
    expect(d['hull'] > 50 and d['y'] < 0 and d['cargo'] == '{}', 'wreck -> respawn at base with cargo lost')
    # fall damage
    pg.evaluate("() => { const G = window.__orebit; G.P.x = 30*16+2; G.P.y = -25*16; G.P.vy = 0; G.P.hull = 100; }")
    pg.wait_for_timeout(2500)
    f = pg.evaluate("() => window.__orebit.P.hull")
    expect(f < 100, 'long fall damages hull (100 -> %.1f)' % f)
    # travel round trip w/ fuel cost
    t = pg.evaluate("() => { const G = window.__orebit; G.st.skills.s_rocket1 = true; G.afterChange(); G.st.storage.hydrogen = 4; G.st.storage.oxygen = 2; G.travel('moon'); return 1; }")
    pg.wait_for_timeout(2800)
    m = pg.evaluate("() => ({w: window.__orebit.world.id, h: window.__orebit.st.storage.hydrogen || 0, visited: !!window.__orebit.st.visited.moon})")
    expect(m['w'] == 'moon' and m['h'] == 0 and m['visited'], 'rocket to the Moon consumes fuel')
    pg.evaluate("() => window.__orebit.travel('earth')"); pg.wait_for_timeout(2800)
    expect(pg.evaluate("() => window.__orebit.world.id") == 'earth', 'free return to Earth')
    after2 = pg.evaluate("() => { let d=0; for (const v of window.__orebit.world.dug) d+=v; return d; }")
    expect(after2 >= before['dug'], 'Earth digging preserved across travel')
    print('errors', errors)
    b.close()
srv.shutdown()
print('RESULT', 'OK' if ok and not errors else 'PROBLEMS')
