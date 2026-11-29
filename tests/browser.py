"""Headless browser smoke test: loads the built game, plays a bit, opens every panel, screenshots.
Run: python3 tests/browser.py [outdir]"""
import sys, os, time, threading, http.server, socketserver, functools
from playwright.sync_api import sync_playwright

ROOT = os.path.join(os.path.dirname(__file__), '..', 'docs')
OUT = sys.argv[1] if len(sys.argv) > 1 else '/tmp/orebit_shots'
os.makedirs(OUT, exist_ok=True)

Handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)
class Quiet(Handler.func):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT))
port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{port}/index.html'

errors = []
def hook(page):
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: errors.append('PAGEERROR: ' + str(e)))

def hold(page, key, secs):
    page.keyboard.down(key); page.wait_for_timeout(int(secs * 1000)); page.keyboard.up(key)

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--autoplay-policy=no-user-gesture-required'])
    # ── PC
    page = b.new_page(viewport={'width': 1280, 'height': 720})
    hook(page)
    page.goto(URL); page.wait_for_timeout(1500)
    page.screenshot(path=f'{OUT}/01_title.png')
    page.click('#tNew'); page.wait_for_timeout(800)
    page.screenshot(path=f'{OUT}/02_start.png')
    hold(page, 'ArrowDown', 2.5)
    hold(page, 'ArrowRight', 1.5)
    hold(page, 'ArrowDown', 3)
    page.screenshot(path=f'{OUT}/03_digging.png')
    st = page.evaluate("() => ({cargo: window.__orebit.st.cargo, dug: window.__orebit.st.stats.dug, disc: Object.keys(window.__orebit.st.discovered)})")
    print('after digging:', st)
    hold(page, 'ArrowUp', 3.5)
    page.wait_for_timeout(800)
    page.screenshot(path=f'{OUT}/04_backup.png')
    # world stats
    print(page.evaluate("""() => { const w = window.__orebit.world; const c = {}; for (let i=0;i<w.ore.length;i++) if (w.ore[i]) c[w.ore[i]]=(c[w.ore[i]]||0)+1; return c; }"""))
    # give resources and open panels
    page.evaluate("""() => { const G = window.__orebit; const s = G.st.storage;
      Object.assign(s, {clay: 20, limestone: 30, coal: 30, malachite: 10, cassiterite: 6, wood: 20, sand: 10});
      G.st.coins = 500; G.st.machines.furnace = {built: true, job: null}; G.afterChange(); }""")
    page.evaluate("() => window.__orebit.ui.open('factory')"); page.wait_for_timeout(400)
    page.screenshot(path=f'{OUT}/05_factory.png')
    page.click('[data-act=craft][data-a=smelt_cu][data-b="5"]'); page.wait_for_timeout(5000)
    page.screenshot(path=f'{OUT}/06_factory_running.png')
    page.click('[data-tab=build]'); page.wait_for_timeout(300)
    page.screenshot(path=f'{OUT}/07_build.png')
    page.evaluate("() => window.__orebit.ui.open('lab')"); page.wait_for_timeout(300)
    page.click('[data-act=ssel][data-a=d_bronze]'); page.wait_for_timeout(300)
    page.screenshot(path=f'{OUT}/08_lab.png')
    page.evaluate("() => window.__orebit.ui.open('market')"); page.wait_for_timeout(300)
    page.screenshot(path=f'{OUT}/09_market.png')
    page.evaluate("""() => { const G = window.__orebit; ['malachite','galena','quartz','graphite','water','h2so4','emerald','diamond','steel','bronze','rubber','he3','halite','wood','granite','ticl4','glass'].forEach(id => G.st.discovered[id]=true); G.ui.open('book', {cat:'ore'}); }""")
    page.wait_for_timeout(300)
    page.screenshot(path=f'{OUT}/10_book.png')
    for i, eid in enumerate(['malachite', 'galena', 'graphite', 'h2so4', 'diamond', 'steel', 'rubber', 'he3', 'granite', 'emerald']):
        page.evaluate(f"() => window.__orebit.ui.open('book', {{entry: '{eid}', cat: '{eid}'}})")
        page.evaluate(f"() => window.__orebit.ui.open('book', {{entry: '{eid}'}})")
        page.wait_for_timeout(250)
        page.screenshot(path=f'{OUT}/11_entry_{i}_{eid}.png')
    page.evaluate("() => window.__orebit.ui.open('menu')"); page.wait_for_timeout(300)
    page.screenshot(path=f'{OUT}/12_menu.png')
    page.evaluate("() => window.__orebit.ui.close()")
    # late game: deep + space
    page.evaluate("""() => { const G = window.__orebit; ['d_bronze','d_steel','d_tc','d_diamond','v_lantern','v_tungsten','v_geo','v_laser','h_bronze','h_steel','h_heat','s_rocket1','s_rocket2'].forEach(k => G.st.skills[k]=true);
       G.st.machines.launchpad = {built:true, job:null}; G.afterChange(); }""")
    page.evaluate("() => { const P = window.__orebit; }")
    page.evaluate("""() => { const G = window.__orebit; const w = G.world; for (let y=1;y<200;y++) { w.dig(30,y); } }""")
    page.evaluate("""() => { /* teleport robot deep */ }""")
    page.keyboard.press('KeyE')
    page.wait_for_timeout(200)
    page.screenshot(path=f'{OUT}/13_after_cheats_surface.png')
    page.evaluate("""() => { const G = window.__orebit; G.st.storage.hydrogen = 20; G.st.storage.oxygen = 10; G.travel('moon'); }""")
    page.wait_for_timeout(3000)
    page.screenshot(path=f'{OUT}/14_moon.png')
    hold(page, 'ArrowDown', 3)
    page.screenshot(path=f'{OUT}/15_moon_dig.png')
    page.evaluate("""() => { const G = window.__orebit; G.travel('asteroid'); }""")
    page.wait_for_timeout(3000)
    page.screenshot(path=f'{OUT}/16_asteroid.png')
    page.evaluate("""() => { const G = window.__orebit; G.travel('earth'); }""")
    page.wait_for_timeout(3000)
    # go deep on earth via shaft dug at x=30
    page.evaluate("""() => { const G = window.__orebit; const w = G.world; for (let y=0;y<235;y++) { w.dig(30,y); w.dig(31,y);} }""")
    page.evaluate("""() => { window.__orebit_tp = true; }""")
    b.close() if False else None
    # deep view: place robot at bottom of shaft by setting player position via module-free hack: fly is too slow; drop from top
    hold(page, 'ArrowRight', 0.1)
    page.screenshot(path=f'{OUT}/17_earth_return.png')
    print('PC errors:', {e: errors.count(e) for e in set(errors)})
    errors.clear()
    # ── Mobile landscape
    ctx = b.new_context(viewport={'width': 844, 'height': 390}, is_mobile=True, has_touch=True, device_scale_factor=3)
    m = ctx.new_page(); hook(m)
    m.goto(URL); m.wait_for_timeout(1500)
    m.screenshot(path=f'{OUT}/20_mobile_title.png')
    m.tap('#tNew'); m.wait_for_timeout(800)
    m.screenshot(path=f'{OUT}/21_mobile_play.png')
    m.evaluate("() => window.__orebit.ui.open('book')"); m.wait_for_timeout(300)
    m.screenshot(path=f'{OUT}/22_mobile_book.png')
    m.evaluate("() => window.__orebit.ui.open('factory', 'build')"); m.wait_for_timeout(300)
    m.screenshot(path=f'{OUT}/23_mobile_factory.png')
    # portrait
    ctx2 = b.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True, device_scale_factor=3)
    m2 = ctx2.new_page(); hook(m2)
    m2.goto(URL); m2.wait_for_timeout(1500)
    m2.tap('#tNew'); m2.wait_for_timeout(800)
    m2.screenshot(path=f'{OUT}/24_portrait.png')
    print('Mobile errors:', {e: errors.count(e) for e in set(errors)})
    b.close()
srv.shutdown()
