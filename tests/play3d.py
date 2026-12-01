"""Headless 3D smoke test: loads the built game (WebGL via SwiftShader), starts a new game, looks around,
digs, checks pickups and opens every panel. Run: python3 tests/play3d.py [outdir]"""
import sys, os, threading, http.server, socketserver, functools, json
from playwright.sync_api import sync_playwright

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'docs')
OUT = sys.argv[1] if len(sys.argv) > 1 else '/tmp/orebit3d'
os.makedirs(OUT, exist_ok=True)

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT))
port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{port}/index.html'
errors = []

def ev(page, js):
    return page.evaluate(js)

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'])
    page = b.new_page(viewport={'width': 1280, 'height': 720})
    page.on('console', lambda m: errors.append(m.text) if m.type in ('error', 'warning') else None)
    page.on('pageerror', lambda e: errors.append('PAGEERROR: ' + str(e)))
    page.goto(URL); page.wait_for_timeout(2500)
    page.screenshot(path=f'{OUT}/01_title.png')
    page.click('#tNew'); page.wait_for_timeout(1500)
    ev(page, "() => { window.__orebit.P.yaw = Math.PI * 0.75; }")
    page.wait_for_timeout(500)
    page.screenshot(path=f'{OUT}/02_base.png')
    # look down and drill straight down a few blocks (step off the pad first)
    ev(page, "() => { const P = window.__orebit.P; P.x = 14.5; P.z = 20.5; P.y = 0.001; P.pitch = -1.5; }")
    page.wait_for_timeout(300)
    page.keyboard.down('f'); page.wait_for_timeout(9000); page.keyboard.up('f')
    page.screenshot(path=f'{OUT}/03_shaft.png')
    print('after digging down:', ev(page, "() => { const G = window.__orebit; return {y: G.P.y.toFixed(2), cargo: G.st.cargo, dug: G.st.stats.dug, drops: G.P.drops.length}; }"))
    # look sideways and dig a tunnel
    ev(page, "() => { window.__orebit.P.pitch = -0.1; }")
    page.keyboard.down('f'); page.keyboard.down('w'); page.wait_for_timeout(7000); page.keyboard.up('w'); page.keyboard.up('f')
    page.screenshot(path=f'{OUT}/04_tunnel.png')
    print('tunnel:', ev(page, "() => { const G = window.__orebit; return {x: G.P.x.toFixed(2), z: G.P.z.toFixed(2), y: G.P.y.toFixed(2), cargo: G.st.cargo, disc: Object.keys(G.st.discovered).length}; }"))
    # teleport deep to see veins, enable scanner
    ev(page, "() => { const G = window.__orebit; G.st.skills.v_geo = true; G.st.skills.v_laser = true; G.st.skills.v_lantern = true; G.afterChange(); const P = G.P; P.x = 30.5; P.z = 30.5; P.y = -60; const w = G.world; for (let y = 59; y < 63; y++) for (let z = 28; z < 34; z++) for (let x = 28; x < 34; x++) w.dig(x, y, z); P.y = -62.99; }")
    page.wait_for_timeout(1500)
    page.keyboard.press('q'); page.wait_for_timeout(800)
    page.screenshot(path=f'{OUT}/05_deep_scan.png')
    # fly back up
    ev(page, "() => { const P = window.__orebit.P; P.x = 14.5; P.z = 20.5; P.y = -4; P.vy = 0; }")
    page.keyboard.down('Space'); page.wait_for_timeout(2500); page.keyboard.up('Space')
    print('flew up to y', ev(page, "() => window.__orebit.P.y.toFixed(2)"))
    # walk into base to unload
    ev(page, "() => { const P = window.__orebit.P; P.x = 12.5; P.z = 11.5; P.y = 0.5; }")
    page.wait_for_timeout(1500)
    print('after unload:', ev(page, "() => ({cargo: window.__orebit.st.cargo, storage: window.__orebit.st.storage, unloads: window.__orebit.st.stats.unloads})"))
    page.screenshot(path=f'{OUT}/06_base_unload.png')
    for name in ['factory', 'lab', 'market', 'book', 'quests', 'menu', 'inv']:
        ev(page, f"() => window.__orebit.ui.open('{name}')"); page.wait_for_timeout(300)
        page.screenshot(path=f'{OUT}/07_{name}.png')
        ev(page, "() => window.__orebit.ui.close()")
    ev(page, "() => window.__orebit.ui.open('book', {entry: 'galena', cat: 'ore'})"); page.wait_for_timeout(400)
    page.screenshot(path=f'{OUT}/08_book_galena.png')
    ev(page, "() => window.__orebit.ui.close()")
    # save / reload round trip
    ev(page, "() => window.__orebit.save()")
    page.reload(); page.wait_for_timeout(2500)
    page.click('#tContinue'); page.wait_for_timeout(1200)
    print('after reload:', ev(page, "() => { const G = window.__orebit; return {y: G.P.y.toFixed(2), x: G.P.x.toFixed(2), dug: G.st.stats.dug, airAtShaft: G.world.hostAt(14, 3, 20)}; }"))
    page.screenshot(path=f'{OUT}/09_reloaded.png')
    # mobile
    m = b.new_page(viewport={'width': 844, 'height': 390}, has_touch=True, is_mobile=True)
    m.on('pageerror', lambda e: errors.append('PAGEERROR(m): ' + str(e)))
    m.goto(URL); m.wait_for_timeout(2500)
    m.tap('#tContinue') if m.query_selector('#tContinue') else m.tap('#tNew')
    m.wait_for_timeout(1200)
    m.screenshot(path=f'{OUT}/10_mobile.png')
    b.close()
print('errors:', json.dumps(errors[:20], indent=1))
