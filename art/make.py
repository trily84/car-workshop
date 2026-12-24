# Rebuilds public/img/tools.webp from art/tools.js. Needs Playwright with Chrome, and Pillow.
import threading,http.server,base64,io,os,json
from playwright.sync_api import sync_playwright
from PIL import Image
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class Q(http.server.SimpleHTTPRequestHandler):
    def translate_path(s,p): p=p.split('?')[0]; return ROOT+p if p.startswith('/art/') else ROOT+'/public'+p
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),Q); threading.Thread(target=srv.serve_forever,daemon=True).start()
PAGE='<link rel=stylesheet href="/fonts/barlow.css"><script type="importmap">{"imports":{"three":"/vendor/three/three.module.min.js","three/addons/":"/vendor/addons/"}}</script><script type="module">await document.fonts.load("700 20px Barlow");await import("/art/tools.js")</script>'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']); g=b.new_page(); g.on('pageerror',lambda e:print('ERR',str(e)[:400]))
    u=f'http://127.0.0.1:{srv.server_port}/art/page'; g.route('**/art/page',lambda r:r.fulfill(content_type='text/html',body=PAGE)); g.goto(u); g.wait_for_function('window.names',timeout=60000)
    n=g.evaluate('names'); [g.evaluate('i=>draw(i)',i) for i in range(len(n))]
    im=Image.open(io.BytesIO(base64.b64decode(g.evaluate('sheet()').split(',')[1]))); os.makedirs(ROOT+'/public/img',exist_ok=True); im.save(ROOT+'/public/img/tools.webp',quality=86,method=6); im.save('/tmp/tools.png'); print(len(n),os.path.getsize(ROOT+'/public/img/tools.webp')//1024,'KB'); b.close()
