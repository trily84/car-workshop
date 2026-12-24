# Rebuilds the app icon and browser tab icon from the game's GT12. Needs Playwright with Chrome, numpy and OpenCV.
import threading,http.server,base64,os,sys,numpy as np,cv2
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class Q(http.server.SimpleHTTPRequestHandler):
    def translate_path(s,p): p=p.split('?')[0]; return ROOT+p if p.startswith('/art/') else ROOT+'/public'+p
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),Q); threading.Thread(target=srv.serve_forever,daemon=True).start()
PAGE='<body style="margin:0"><link rel=stylesheet href="/fonts/barlow.css"><script type="module">await document.fonts.load("700 20px Barlow");await import("/art/icon.js")</script>'
N=1536
V={'app':([0,5,60],[0,3.6,0],20.5),'tab':([0,5,60],[0,4.3,0],18.8)}
def save(im,name,n,rad=0):
    o=cv2.resize(im,(n,n),interpolation=cv2.INTER_AREA)
    if n<100: o=np.clip(o+(o-cv2.GaussianBlur(o,(0,0),.7))*.6,0,1)
    o=(np.clip(o,0,1)*255).astype(np.uint8)
    if rad:
        k=8; m=np.zeros((n*k,n*k),np.uint8); q=int(rad*n*k); cv2.rectangle(m,(q,0),(n*k-q,n*k),255,-1); cv2.rectangle(m,(0,q),(n*k,n*k-q),255,-1); [cv2.circle(m,c,q,255,-1) for c in((q,q),(n*k-q,q),(q,n*k-q),(n*k-q,n*k-q))]; o=np.dstack([o,cv2.resize(m,(n,n),interpolation=cv2.INTER_AREA)])
    cv2.imwrite(name if name[0]=='/' else f'{ROOT}/public/{name}.png',o)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']); g=b.new_page(); g.set_default_timeout(300000); g.on('pageerror',lambda e:print('ERR',str(e)[:400]))
    g.route('**/art/page',lambda r:r.fulfill(content_type='text/html',body=PAGE)); g.goto(f'http://127.0.0.1:{srv.server_port}/art/page'); g.wait_for_function('window.ready')
    if len(sys.argv)>1: print(g.evaluate('mats()'))
    for n,(c,t,f) in V.items():
        A,B=[cv2.imdecode(np.frombuffer(base64.b64decode(g.evaluate('a=>shot(...a)',[N,c,t,f,'#c8140c',m]).split(',')[1]),np.uint8),-1).astype(np.float32)/255 for m in(False,True)]
        y,x=np.mgrid[0:N,0:N].astype(np.float32)/N; d=np.hypot((x-.5)*1.0,(y-.45)*1.25)
        bg=np.array([.045,.04,.045],np.float32)+np.exp(-(d/.36)**2)[...,None]*np.array([.10,.16,.52],np.float32)*.95  # warm red glow behind the car (B,G,R)
        if n=='tab': bg=np.array([.93,.93,.92],np.float32)-np.clip(y-.45,0,1)[...,None]*.55-np.exp(-((y-.735)/.035)**2-((x-.5)/.36)**4)[...,None]*.6; bg=np.clip(bg,0,1)*np.ones((N,N,1),np.float32)
        else: bg=bg-np.exp(-((y-.7)/.02)**2-((x-.5)/.4)**4)[...,None]*.1  # shadow under the bumper
        r=cv2.GaussianBlur(B,(0,0),5,sigmaY=12); fade=np.clip(1-(y-.62)/.3,0,1)[...,None]*(.42 if n=='app' else 0); im=bg*(1-r[...,3:]*(.85 if n=='app' else 0))+r[...,:3]*fade*r[...,3:]
        im=im*(1-A[...,3:])+A[...,:3]*A[...,3:]; gl=np.clip(im-.8,0,1)*A[...,3:]*(n=='app'); im=im+sum(cv2.GaussianBlur(gl,(0,0),q)*k for q,k in((10,.5),(34,.7),(90,.9)))*np.array([.8,.92,1],np.float32); lum=im.mean(2,keepdims=True); im=lum+(im-lum)*1.12; im=np.clip(im,0,1)
        if n=='app': [save(im,f'icon-gt-{s}',s) for s in(512,192,180)]
        else: save(im,'icon-gt-tab',96,.2); save(im,'/tmp/ic/t32.png',32,.2); save(im,'/tmp/ic/t16.png',16,.2); save(im,'/tmp/ic/t512.png',512)
    b.close()
