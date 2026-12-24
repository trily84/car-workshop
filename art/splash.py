# Rebuilds public/img/garage-wide.webp and splash-tall.webp. Needs Playwright with Chrome, numpy and OpenCV.
import threading,http.server,base64,os,sys,numpy as np,cv2
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); K=float(sys.argv[1]) if len(sys.argv)>1 else 1
class Q(http.server.SimpleHTTPRequestHandler):
    def translate_path(s,p): p=p.split('?')[0]; return ROOT+p if p.startswith('/art/') else ROOT+'/public'+p
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),Q); threading.Thread(target=srv.serve_forever,daemon=True).start()
PAGE='<body style="margin:0"><link rel=stylesheet href="/fonts/barlow.css"><script type="importmap">{"imports":{"three":"/vendor/three/three.module.min.js","three/addons/":"/vendor/addons/"}}</script><script type="module">await document.fonts.load("700 20px Barlow");await import("/art/splash.js")</script>'
V={'wide':(2400,1350,[-25,7.2,50],[-13.5,12.2,-8],33),'tall':(1200,1950,[-27,8.5,62],[-.6,11,-8],46)}
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']); g=b.new_page(); g.set_default_timeout(400000); g.on('pageerror',lambda e:print('ERR',str(e)[:400]))
    g.route('**/art/page',lambda r:r.fulfill(content_type='text/html',body=PAGE)); g.goto(f'http://127.0.0.1:{srv.server_port}/art/page'); g.wait_for_function('window.ready')
    for n,(w,h,c,t,f) in V.items():
        w,h=int(w*K),int(h*K); I={k:cv2.imdecode(np.frombuffer(base64.b64decode(g.evaluate('a=>shot(...a)',[w,h,c,t,f,k,n]).split(',')[1]),np.uint8),1).astype(np.float32)/255 for k in('beauty','mirror','mask')}
        print('SIGN',n,g.evaluate('n=>JSON.stringify(corners(n))',n)); s=w/2400*(1 if n=='wide' else 1.6); a,m=I['beauty'],I['mask'][...,:1]; r=cv2.GaussianBlur(I['mirror'],(0,0),5*s,sigmaY=11*s); rng=np.random.default_rng(4); nz=sum(cv2.resize(rng.random((max(2,q//3),q)).astype(np.float32),(w,h),interpolation=cv2.INTER_CUBIC)*k for q,k in((6,.55),(17,.3),(60,.15))); wet=np.clip((nz-.36)*3.2,0,1)[...,None]
        a=a*(1-.32*m*wet)+np.minimum(r,.8)*m*(.1+.42*wet); gl=np.clip(a-.72,0,1); bloom=sum(cv2.GaussianBlur(gl,(0,0),q*s) for q in(8,28,80)); a=a+bloom*np.array([.45,.62,.8],np.float32)
        y,x=np.mgrid[0:h,0:w]; vg=1-.5*np.clip(np.hypot((x/w-.5)*1.25,(y/h-.6)*1.15)-.32,0,1)*1.5; a=a*vg[...,None]; lum=a.mean(2,keepdims=True); a=lum+(a-lum)*1.16; a=a*(1+np.array([-.05,.0,.06])*np.clip(lum*2,0,1)+np.array([.05,.01,-.02])*(1-np.clip(lum*2,0,1))); a=np.clip(a,0,1)**1.02; a+=rng.normal(0,.008,a.shape)
        o=cv2.resize((np.clip(a,0,1)*255).astype(np.uint8),None,fx=.75,fy=.75,interpolation=cv2.INTER_AREA) if K==1 else (np.clip(a,0,1)*255).astype(np.uint8); cv2.imwrite(f'/tmp/splash-{n}.png',o)
        if K==1: cv2.imwrite(f'{ROOT}/public/img/garage-{n}.webp',o,[cv2.IMWRITE_WEBP_QUALITY,82]); print(n,os.path.getsize(f'{ROOT}/public/img/garage-{n}.webp')//1024,'KB')
    b.close()
