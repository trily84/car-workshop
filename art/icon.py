# Draws the app icon and the browser tab icon. Run: python3 art/icon.py
import os, sys
from playwright.sync_api import sync_playwright
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public')
DEFS = '''<defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd84a"/><stop offset="1" stop-color="#ffb000"/></linearGradient>
<linearGradient id="r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff6a3d"/><stop offset=".45" stop-color="#e2321c"/><stop offset="1" stop-color="#9c1710"/></linearGradient>
<linearGradient id="roof" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff7d4f"/><stop offset="1" stop-color="#d42c18"/></linearGradient>
<linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6f8ba0"/><stop offset=".5" stop-color="#22303c"/><stop offset="1" stop-color="#111a22"/></linearGradient>
<linearGradient id="s" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8d979f"/><stop offset=".35" stop-color="#fbfdfe"/><stop offset=".7" stop-color="#c3ccd2"/><stop offset="1" stop-color="#7d8890"/></linearGradient>
<radialGradient id="l"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#ffe9a8"/></radialGradient></defs>'''
WRENCH = '<g transform="rotate({a} 256 256)"><path fill-rule="evenodd" d="M229 328V178c-36-10-62-42-62-80 0-34 20-64 50-76v68l39 24 39-24V22c30 12 50 42 50 76 0 38-26 70-62 80v150h-54z" fill="url(#s)" stroke="#17181a" stroke-width="13" stroke-linejoin="round"/></g>'
def car(small):
    k = 15 if small else 11
    d = f'''<g stroke="#17181a" stroke-width="{k}" stroke-linejoin="round" stroke-linecap="round">
<path d="M64 372h84v56a18 18 0 0 1-18 18H88a24 24 0 0 1-24-24zM448 372h-84v56a18 18 0 0 0 18 18h42a24 24 0 0 0 24-24z" fill="#2b2d30"/>
<path d="M146 268c10-42 26-72 44-82 26-13 106-13 132 0 18 10 34 40 44 82z" fill="url(#roof)"/>
<path d="M170 266c8-30 20-50 33-57 24-9 82-9 106 0 13 7 25 27 33 57z" fill="url(#g)"/>
<path d="M132 262c-22-8-46-6-58 2-7 6-2 20 12 21l40 1zM380 262c22-8 46-6 58 2 7 6 2 20-12 21l-40 1z" fill="#e2321c"/>
<path d="M256 254c70 0 118 6 146 20 34 16 58 40 62 70 3 24-2 48-12 60-8 9-20 12-36 12H96c-16 0-28-3-36-12-10-12-15-36-12-60 4-30 28-54 62-70 28-14 76-20 146-20z" fill="url(#r)"/>'''
    if small: d += '''<path d="M76 322l84 22-14 26-66-10zM436 322l-84 22 14 26 66-10z" fill="#fff"/><path d="M178 376h156l-20 40H198z" fill="#17181a"/></g>'''
    else: d += '''<path d="M70 318c30 0 66 10 92 30l-14 24c-22 2-52-4-74-16-8-10-9-26-4-38zM442 318c-30 0-66 10-92 30l14 24c22 2 52-4 74-16 8-10 9-26 4-38z" fill="#24282c"/>
<path d="M194 364h124l22 22-20 30H192l-20-30z" fill="#17181a"/><path d="M74 384l66 6-14 26H92c-12-4-18-18-18-32zM438 384l-66 6 14 26h34c12-4 18-18 18-32z" fill="#17181a"/></g>
<circle cx="99" cy="343" r="14" fill="url(#l)"/><circle cx="130" cy="355" r="10" fill="url(#l)"/><circle cx="413" cy="343" r="14" fill="url(#l)"/><circle cx="382" cy="355" r="10" fill="url(#l)"/>
<path d="M196 384h120M192 399h128" stroke="#5b6167" stroke-width="5"/><path d="M168 284c-10 22-18 42-20 56M344 284c10 22 18 42 20 56" stroke="#8d150e" stroke-width="6" stroke-linecap="round" fill="none" opacity=".7"/>
<path d="M120 288c30-14 70-20 136-20s106 6 136 20" stroke="#ffb394" stroke-width="7" stroke-linecap="round" fill="none" opacity=".8"/><path d="M196 252c6-16 13-26 20-31h26l-22 31z" fill="#fff" opacity=".28"/>'''
    return d
def svg(kind):
    r = 0 if kind == 'app' else 104
    body = ('<g transform="translate(236 262) scale(1.02) translate(-256 -286)">' + WRENCH.format(a=45) + '</g><ellipse cx="256" cy="452" rx="194" ry="13" fill="#8a5a00" opacity=".45"/><g transform="translate(256 306) scale(.87) translate(-256 -300)">' + car(False) + '</g>') if kind != 'tab' else '<g transform="translate(256 262) scale(1.08) translate(-256 -318)">' + car(True) + '</g>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">{DEFS}<rect width="512" height="512" rx="{r}" fill="url(#bg)"/>{body}</svg>'
open(os.path.join(OUT, 'icon-tab.svg'), 'w').write(svg('tab'))
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome'); g = b.new_page()
    for name, kind, n in [('icon-app-512', 'app', 512), ('icon-app-192', 'app', 192), ('icon-app-180', 'app', 180), ('icon-tab-48', 'tab', 48)] + ([('/tmp/ic/t32', 'tab', 32), ('/tmp/ic/t16', 'tab', 16)] if len(sys.argv) > 1 else []):
        g.set_viewport_size({'width': n, 'height': n}); g.set_content('<style>*{margin:0}svg{display:block;width:100vw;height:100vh}</style>' + svg(kind)); g.screenshot(path=name + '.png' if name[0] == '/' else os.path.join(OUT, name + '.png'), omit_background=True)
    b.close()
