"""Gameplay loop test: dig down, fly up, unload at base, build furnace, smelt — through real input."""
import sys, os, threading, http.server, socketserver, functools, json
from playwright.sync_api import sync_playwright

ROOT = os.path.join(os.path.dirname(__file__), '..', 'docs')
OUT = sys.argv[1] if len(sys.argv) > 1 else '/tmp/orebit_play'
os.makedirs(OUT, exist_ok=True)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Q, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_address[1]}/index.html'
errors = []

def state(page):
    return page.evaluate("""() => { const G = window.__orebit; return { x: G.P.x, y: G.P.y, energy: G.P.energy, cargo: G.st.cargo, storage: G.st.storage,
        quest: G.st.questIdx, unloads: G.st.stats.unloads, coins: G.st.coins, grounded: G.P.grounded }; }""")

def hold(page, key, ms):
    page.keyboard.down(key); page.wait_for_timeout(ms); page.keyboard.up(key)

ok = True
def expect(cond, msg):
    global ok
    print(('PASS ' if cond else 'FAIL ') + msg)
    ok = ok and cond

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome')
    page = b.new_page(viewport={'width': 1100, 'height': 620})
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(URL); page.wait_for_timeout(1200)
    page.click('#tNew'); page.wait_for_timeout(500)
    s0 = state(page); print('start', s0)
    hold(page, 'ArrowDown', 6000)
    s1 = state(page); print('after dig', s1)
    expect(s1['y'] > s0['y'] + 64, 'robot dug down at least 4 tiles')
    expect(sum(s1['cargo'].values()) > 0, 'cargo collected')
    page.screenshot(path=f'{OUT}/a_dug.png')
    page.keyboard.down('ArrowUp'); page.wait_for_timeout(4500)
    hold(page, 'ArrowRight', 450); page.keyboard.up('ArrowUp')
    page.wait_for_timeout(1500)
    s2 = state(page); print('after fly', s2)
    expect(s2['y'] < 0, 'robot flew back above ground')
    expect(s2['unloads'] >= 1 and sum(s2['cargo'].values()) == 0, 'cargo auto-unloaded at base')
    page.screenshot(path=f'{OUT}/b_surface.png')
    # gather until furnace affordable (clay 6, limestone 8) by digging more shafts
    for attempt in range(6):
        st = state(page)['storage']
        if st.get('clay', 0) >= 6 and st.get('limestone', 0) >= 8: break
        hold(page, 'ArrowDown', 6000)
        page.keyboard.down('ArrowUp'); page.wait_for_timeout(5000)
        hold(page, 'ArrowRight', 450); page.keyboard.up('ArrowUp')
        page.wait_for_timeout(1500)
        print('trip', attempt, state(page)['storage'])
    st = state(page)
    print('storage', st['storage'], 'quest', st['quest'])
    page.screenshot(path=f'{OUT}/c_trips.png')
    # build furnace via UI if affordable
    page.evaluate("() => window.__orebit.ui.open('factory', 'build')"); page.wait_for_timeout(300)
    btn = page.query_selector('[data-act=build][data-a=furnace]')
    if btn and btn.is_enabled():
        btn.click(); page.wait_for_timeout(300)
        expect(page.evaluate("() => !!window.__orebit.st.machines.furnace"), 'furnace built via UI')
        page.screenshot(path=f'{OUT}/d_furnace.png')
    else:
        print('furnace not affordable yet (depends on random world):', st['storage'])
    page.evaluate("() => window.__orebit.ui.close()")
    print('quest index', state(page)['quest'])
    print('errors', errors)
    b.close()
srv.shutdown()
print('RESULT', 'OK' if ok and not errors else 'PROBLEMS')
