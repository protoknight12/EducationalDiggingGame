"""Measure jetpack responsiveness with a real touch on the ▲ button (mobile emulation).
Reports ms until the robot visibly rises 4 px from the ground, and ms to stop a fall."""
import os, sys, threading, http.server, socketserver, functools
from playwright.sync_api import sync_playwright

ROOT = os.path.join(os.path.dirname(__file__), '..', 'docs')
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Q, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_address[1]}/index.html'

SAMPLER = """(mode) => new Promise(res => {
  const G = window.__orebit, P = G.P, t0 = performance.now(), y0 = P.y;
  function tick() {
    const t = performance.now() - t0;
    if (mode === 'lift' && P.y < y0 - 4) return res(Math.round(t));
    if (mode === 'brake' && P.vy <= 0) return res(Math.round(t));
    if (t > 2000) return res(-1);
    requestAnimationFrame(tick);
  }
  tick();
})"""

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome')
    ctx = b.new_context(viewport={'width': 844, 'height': 390}, is_mobile=True, has_touch=True, device_scale_factor=3)
    pg = ctx.new_page()
    pg.goto(URL); pg.wait_for_timeout(1200)
    pg.tap('#tNew'); pg.wait_for_timeout(600)
    box = pg.query_selector('[data-btn=up]').bounding_box()
    cx, cy = box['x'] + box['width'] / 2, box['y'] + box['height'] / 2
    cdp = ctx.new_cdp_session(pg)
    def touch(kind):
        pts = [{'x': cx, 'y': cy}] if kind != 'touchEnd' else []
        cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': pts})
    lifts, brakes = [], []
    for i in range(4):
        pg.wait_for_timeout(700)  # grounded
        pg.evaluate('(m) => { window.__m = (' + SAMPLER + ')(m); }', 'lift')
        touch('touchStart')
        lifts.append(pg.evaluate('() => window.__m'))
        pg.wait_for_timeout(500)
        touch('touchEnd')
        pg.wait_for_timeout(450)  # falling now
        vy = pg.evaluate('() => window.__orebit.P.vy')
        pg.evaluate('(m) => { window.__m = (' + SAMPLER + ')(m); }', 'brake')
        touch('touchStart')
        brakes.append((pg.evaluate('() => window.__m'), round(vy)))
        touch('touchEnd')
        pg.wait_for_timeout(1500)
    print('lift-off ms (to rise 4px):', lifts)
    print('fall-stop ms (to stop falling), with fall speed px/s:', brakes)
    print('lowfx:', pg.evaluate('() => window.__orebit.st.settings.lowfx'))
    b.close()
srv.shutdown()
