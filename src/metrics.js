// Optional, in-memory only. A missing Worker or network must never block study.
(function(){
  if(!TGW?.initData || !TGM?.check || !window.TG_UID) return;
  const queue=[], seen=new Set(), sections=['num','exam','prog','discovery','quiz','run','duel'];
  let enabled=false, busy=false, retry=0, timer, lastOpen=0, probeBusy=false;
  function enqueue(kind,n,ok){
    if(queue.length>=48) return;
    if(kind!=='answer' && kind!=='paper'){
      if(seen.has(kind)) return;
      seen.add(kind);
    }
    const id=Date.now().toString(36)+'_'+Math.random().toString(36).slice(2);
    queue.push(kind==='answer'?{id,kind,n,ok}:{id,kind});
    if(enabled) flush();
  }
  async function flush(){
    if(!enabled || busy || !queue.length) return;
    busy=true;
    clearTimeout(timer);
    const events=queue.slice(0,24);
    let response;
    try{response=await tgPost('metrics',{version:1,events})}catch{}
    busy=false;
    if(response?.ok){
      queue.splice(0,events.length); retry=0;
      if(queue.length) flush();
    }else if(retry<3) timer=setTimeout(flush,1500*2**retry++);
  }
  function section(){
    const p=document.documentElement.dataset.arsPage;
    if(p==='formulas'||p==='game') enqueue(p);
    if(p==='trainer'){
      const active=sections.find(k=>{const el=document.getElementById('tab-'+k);return el&&!el.hidden});
      if(active) enqueue(active);
    }
  }
  async function connect(){
    if(enabled || probeBusy) return;
    probeBusy=true;
    try{
      const url=new URL('metrics',TGM.check.replace(/\/?$/,'/'));
      const r=await fetch(url,{cache:'no-store',credentials:'omit'});
      if(!r.ok || !(r.headers.get('content-type')||'').includes('application/json')) return;
      const config=await r.json();
      if(config.version!==1 || !config.enabled) return;
      enabled=true;
      const key='arsinus-privacy-v1-'+window.TG_UID;
      try{
        if(!localStorage.getItem(key)){
          toast('Статистика для автора · подробнее и отключение — /privacy в боте');
          localStorage.setItem(key,'1');
        }
      }catch{}
      flush();
    }catch{}finally{probeBusy=false}
  }
  function opened(){
    const now=Date.now();
    if(!lastOpen || now-lastOpen>=30*60000 || Math.floor((now+10800000)/86400000)!==Math.floor((lastOpen+10800000)/86400000)){
      lastOpen=now;seen.clear();enqueue('open');section();
    }
    if(!enabled) connect(); else flush();
  }
  window.arsReport=(kind,n,ok)=>{
    if(!['answer','paper'].includes(kind)&&!sections.includes(kind)) return;
    enqueue(kind,n,ok);
  };
  addEventListener('ars-page',section);
  addEventListener('online',opened);
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible') opened()});
  opened();
})();
