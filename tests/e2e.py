import asyncio,tempfile,threading,json,sys,os
from pathlib import Path
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from playwright.async_api import async_playwright
ROOT=Path(__file__).resolve().parent.parent
EXT=str(ROOT/'dist'/'chrome')
CHROME=os.environ['CHROME_PATH']  # a full Chromium build, not headless shell
SHOTS=tempfile.mkdtemp()
hits=[]
class H(BaseHTTPRequestHandler):
    def log_message(s,*a):pass
    def do_GET(s):
        host=s.headers['Host'].split(':')[0]; hits.append((host,s.path,s.headers.get('Sec-GPC'),s.headers.get('Cookie')))
        s.send_response(200); s.send_header('Content-Type','application/javascript' if '.js' in s.path else 'text/html'); s.end_headers()
        if '.js' in s.path: s.wfile.write(b'window.loaded=(window.loaded||0)+1')
        else: s.wfile.write(b'<div class="ad-slot" id="slot">ad</div><div class="upload-slot" id="keep">keep</div>ok')
srv=ThreadingHTTPServer(('127.0.0.1',8765),H); threading.Thread(target=srv.serve_forever,daemon=True).start()
results=[]
def check(name,cond,extra=''): results.append(cond); print('PASS' if cond else 'FAIL',name,extra)
async def main():
    async with async_playwright() as p:
        c=await p.chromium.launch_persistent_context(tempfile.mkdtemp(),executable_path=CHROME,headless=False,
          args=[f'--disable-extensions-except={EXT}',f'--load-extension={EXT}','--host-resolver-rules=MAP * 127.0.0.1','--no-proxy-server'])
        w=c.service_workers[0] if c.service_workers else await c.wait_for_event('serviceworker')
        i=w.url.split('/')[2]; await asyncio.sleep(1.5)
        x=await c.new_page(); await x.goto('chrome://extensions/')
        await x.evaluate("()=>new Promise(r=>chrome.developerPrivate.updateProfileConfiguration({inDeveloperMode:true},r))")
        await x.evaluate("async i=>{await chrome.developerPrivate.updateExtensionConfiguration({extensionId:i,errorCollection:true});await chrome.developerPrivate.reload(i,{failQuietly:true})}",i)
        await asyncio.sleep(2)
        errs=[]
        opt=await c.new_page(); opt.on('pageerror',lambda e:errs.append(str(e))); opt.on('console',lambda m: m.type=='error' and errs.append(m.text))
        await opt.goto(f'chrome-extension://{i}/options/options.html'); await asyncio.sleep(1)
        async def store(**patch):
            await opt.evaluate("async p=>{const s=(await chrome.storage.local.get('settings')).settings;await chrome.storage.local.set({settings:{...s,...p}})}",patch); await asyncio.sleep(.7)
        async def visit(host='news.test',q=''):
            pg=await c.new_page(); await pg.goto(f'http://{host}:8765/{q}'); 
            r={}
            for d in ['doubleclick.net','hotjar.com','fingerprint.com','safe.test']:
                r[d]=await pg.evaluate("u=>new Promise(r=>{const s=document.createElement('script');s.src=u;s.onload=()=>r('loaded');s.onerror=()=>r('blocked');document.body.append(s)})",f'http://{d}:8765/a.js')
            r['slot']=await pg.locator('#slot').is_visible(); r['keep']=await pg.locator('#keep').is_visible()
            r['popup']=await pg.evaluate("()=>new Promise(res=>setTimeout(()=>{const w=window.open('http://safe.test:8765/p');res(w===null?'blocked':'opened');w&&w.close()},5500))")
            r['url']=pg.url; await pg.close(); return r
        for level,expect in [('ON',('blocked','loaded','loaded',True)),('FREE',('blocked','blocked','loaded',False)),('MID',('blocked','blocked','loaded',False)),('ADVANCED',('blocked','blocked','blocked',False))]:
            await store(level=level,enabled=True)
            r=await visit(q='?utm_source=x&id=1')
            check(f'{level} filtering',(r['doubleclick.net'],r['hotjar.com'],r['fingerprint.com'],r['slot'])==expect and r['safe.test']=='loaded' and r['keep'] and r['popup']=='blocked',json.dumps(r))
            check(f'{level} link cleaning',('utm_source' in r['url'])==(level in('ON','FREE')))
        check('GPC header sent',any(h[2]=='1' for h in hits))
        await store(level='FREE',allowlist=['news.test'])
        r=await visit(); check('trusted site: nothing blocked, popup allowed',r['doubleclick.net']=='loaded' and r['slot'] and r['popup']=='opened',json.dumps(r))
        await store(allowlist=[],enabled=False)
        r=await visit(); check('off: nothing blocked, popup allowed',r['doubleclick.net']=='loaded' and r['slot'] and r['popup']=='opened',json.dumps(r))
        await store(enabled=True,blocklist=['safe.test'],customRules=['@@||doubleclick.net^','!note'])
        r=await visit(); check('blocklist and custom exception',r['safe.test']=='blocked' and r['doubleclick.net']=='loaded',json.dumps(r))
        await store(blocklist=[],customRules=[])
        for n in range(15): await opt.evaluate("async n=>{const s=(await chrome.storage.local.get('settings')).settings;chrome.storage.local.set({settings:{...s,level:['ON','FREE','MID','ADVANCED'][n%4]}})}",n)
        await asyncio.sleep(2)
        d=await opt.evaluate("()=>chrome.storage.local.get(null)")
        check('rapid level switching',d['status']['ok'] and not d['status']['message'],json.dumps(d['status']))
        check('real statistics recorded',d['stats']['blockedRequests']>0 and d['stats']['byCategory'].get('ads',0)>0,json.dumps(d['stats']['byCategory']))
        # UI
        await store(level='FREE')
        await opt.set_viewport_size({'width':1100,'height':760})
        for s in ['dashboard','protection','websites','rules','privacy','general','about']:
            await opt.evaluate("h=>location.hash=h",s); await asyncio.sleep(.35); await opt.screenshot(path=f'{SHOTS}/{s}.png')
        await opt.evaluate("location.hash='websites'"); await opt.fill('form[data-list=blocklist] input','https://www.Bad.com/x'); await opt.press('form[data-list=blocklist] input','Enter'); await asyncio.sleep(.5)
        check('add blocked site from UI',await opt.locator('#blocklist').get_by_text('bad.com').count()==1)
        await opt.evaluate("location.hash='general'"); await opt.click('[data-reset=lists]'); await opt.click('#confirm-yes'); await asyncio.sleep(.5)
        check('confirm dialog clears lists',(await opt.evaluate("async()=>(await chrome.storage.local.get('settings')).settings.blocklist"))==[])
        pop=await c.new_page(); pop.on('pageerror',lambda e:errs.append(str(e))); await pop.set_viewport_size({'width':370,'height':560})
        await pop.goto(f'chrome-extension://{i}/popup/popup.html'); await asyncio.sleep(1)
        await pop.screenshot(path=f'{SHOTS}/popup.png',full_page=True)
        await pop.click('#enabled'); await asyncio.sleep(.8)
        check('popup shield toggles',await pop.get_attribute('#enabled','aria-pressed')=='false')
        await pop.screenshot(path=f'{SHOTS}/popup_off.png')
        await pop.click('#enabled'); await pop.click('[data-level=MID]'); await asyncio.sleep(.8)
        check('popup level change',await pop.get_attribute('[data-level=MID]','aria-pressed')=='true')
        info=(await x.evaluate("async()=>await chrome.developerPrivate.getExtensionsInfo()"))[0]
        check('no manifest errors/warnings',not info['manifestErrors'] and not info['installWarnings'],str(info['manifestErrors'])+str(info['installWarnings']))
        check('no runtime errors',not info['runtimeErrors'] and not errs,str([e['message'] for e in info['runtimeErrors']])+str(errs))
        await c.close()
    print(sum(results),'/',len(results))
asyncio.run(main())
sys.exit(0 if results and all(results) else 1)
