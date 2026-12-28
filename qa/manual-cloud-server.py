# Только локальная эмуляция Telegram. Рабочий бот и настоящее CloudStorage не используются.
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
import json,threading,os,time,re
ROOT=Path(__file__).resolve().parent.parent/'docs'
cloud={};lock=threading.Lock()
SDK=r"""
(function(){const events={},bb=[];let online=true;
const call=(m,a,cb)=>{if(!online){cb&&cb('offline');return}fetch('/__cloud',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({m,a})}).then(r=>r.json()).then(v=>cb&&cb(null,v)).catch(e=>cb&&cb(String(e)))};
window.Telegram={WebApp:{platform:'android',colorScheme:'dark',initData:'',initDataUnsafe:{},version:'8.0',
isFullscreen:false,requestFullscreen(){this.isFullscreen=true;(events.fullscreenChanged||[]).forEach(f=>f())},
exitFullscreen(){this.isFullscreen=false;(events.fullscreenChanged||[]).forEach(f=>f())},
isVersionAtLeast:()=>true,ready(){},expand(){},disableVerticalSwipes(){},setHeaderColor(){},setBackgroundColor(){},setBottomBarColor(){},
onEvent(n,f){(events[n]||(events[n]=[])).push(f)},openTelegramLink(){},openLink(){},HapticFeedback:{notificationOccurred(){}},
BackButton:{show(){},hide(){},onClick(f){bb.push(f)}},
CloudStorage:{getItems(ks,cb){call('get',[ks],cb)},getItem(k,cb){call('get',[[k]],(e,v)=>cb(e,v&&v[k]||''))},getKeys(cb){call('keys',[],cb)},removeItems(ks,cb){call('remove',[ks],cb)},setItem(k,v,cb){call('set',[k,v],cb)}}}};
addEventListener('DOMContentLoaded',()=>{const bar=document.createElement('details');bar.id='qa-controls';const labelQA=document.createElement('summary');labelQA.textContent='QA';bar.appendChild(labelQA);bar.style='position:fixed;top:66px;right:8px;max-width:80vw;z-index:1000;background:#fff;color:#000;padding:6px;border:1px solid #000;font:14px Arial';
const label=document.createElement('span');label.textContent='Тест: облако включено ';bar.appendChild(label);
const toggle=document.createElement('button');toggle.textContent='Отключить тестовое облако';toggle.onclick=()=>{online=!online;label.textContent=online?'Тест: облако включено ':'Тест: облако отключено ';toggle.textContent=online?'Отключить тестовое облако':'Включить тестовое облако';if(online)dispatchEvent(new Event('online'))};bar.appendChild(toggle);
const seed=document.createElement('button');seed.textContent='Новый тестовый профиль: 1000 арсиков';seed.onclick=async()=>{await fetch('/__seed',{method:'POST'});for(const k of Object.keys(localStorage))if(k.startsWith('ars-'))localStorage.removeItem(k);location.reload()};bar.appendChild(seed);
const low=document.createElement('button');low.textContent='Тест конфликта: 100 арсиков';low.onclick=async()=>{await fetch('/__seed?balance=100',{method:'POST'});for(const k of Object.keys(localStorage))if(k.startsWith('ars-'))localStorage.removeItem(k);location.reload()};bar.appendChild(low);
const back=document.createElement('button');back.textContent='Назад Telegram (тест)';back.onclick=()=>bb.forEach(f=>f());bar.appendChild(back);document.body.appendChild(bar)});
})();
"""
class Handler(SimpleHTTPRequestHandler):
 def __init__(self,*args,**kwargs):super().__init__(*args,directory=str(ROOT),**kwargs)
 def send(self,data,kind):
  self.send_response(200);self.send_header('Content-Type',kind);self.send_header('Content-Length',str(len(data)));self.send_header('Cache-Control','no-store');self.end_headers();self.wfile.write(data)
 def do_GET(self):
  if self.path=='/sdk.js':return self.send(SDK.encode(),'text/javascript; charset=utf-8')
  if self.path.split('?')[0] in ('/','/index.html'):
   data=(ROOT/'index.html').read_text(encoding='utf-8').replace('https://telegram.org/js/telegram-web-app.js','/sdk.js')
   return self.send(data.encode(),'text/html; charset=utf-8')
  super().do_GET()
 def do_POST(self):
  if self.path.split('?')[0]=='/__seed':
   text=(ROOT.parent/'src'/'viral.js').read_text(encoding='utf-8');section=text[text.index('const ACH='):text.index('function checkAch')]
   achievements={k:1 for k in re.findall(r"\['([^']+)'",section)}
   balance=100 if self.path.endswith('?balance=100') else 1000
   game={'bal':balance,'xp':balance,'items':{},'refs':[],'skins':[],'vars':[],'id':'qa-stable','day':None}
   data={'ars-fmt':'19','ars-stats':'{}','ars-p2':'{}','ars-errs':'[]','ars-known':'[]','ars-exams':'{}','ars-ach':json.dumps(achievements),'ars-game':json.dumps(game)}
   with lock:cloud.clear();cloud.update({'b0':json.dumps(data),'bn':'1','bt':str(int(time.time()*1000))})
   return self.send(b'{}','application/json')
  if self.path!='/__cloud':self.send_error(404);return
  body=json.loads(self.rfile.read(int(self.headers['Content-Length'])))
  with lock:
   if body['m']=='get':result={k:cloud.get(k,'') for k in body['a'][0]}
   elif body['m']=='keys':result=list(cloud)
   elif body['m']=='remove':
    for k in body['a'][0]:cloud.pop(k,None)
    result=True
   else:
    k,v=body['a'];assert len(v.encode())<=4096;assert k in cloud or len(cloud)<1024;cloud[k]=v;result=True
  self.send(json.dumps(result,ensure_ascii=False).encode(),'application/json')
 def log_message(self,*args):pass
port=int(os.environ.get("ARS_QA_PORT","8780"))
servers=[ThreadingHTTPServer(('127.0.0.1',p),Handler) for p in range(port,port+3)]
for server in servers:threading.Thread(target=server.serve_forever,daemon=True).start()
print(f'QA servers ready: {port} through {port+2} (shared simulated cloud)',flush=True)
try:threading.Event().wait()
except KeyboardInterrupt:pass
finally:
 for server in servers:server.shutdown()
