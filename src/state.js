/* Состояние между устройствами. Награды складываются, покупки хранятся отдельными операциями.
   Повторная доставка операции ничего не начисляет и не списывает второй раз. */
const ARS_STATE=(()=>{
 const clone=x=>JSON.parse(JSON.stringify(x)),obj=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
 const number=x=>Number.isFinite(x)?Math.max(0,x):0;
 const stable=x=>JSON.stringify(x,(_,v)=>obj(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
 const choose=(a,b)=>!a?b:!b?a:(a.t||0)!==(b.t||0)?((a.t||0)>(b.t||0)?a:b):stable(a)>=stable(b)?a:b;
 const union=(a={},b={},pick=choose)=>Object.fromEntries([...new Set([...Object.keys(a),...Object.keys(b)])].sort().map(k=>[k,clone(pick(a[k],b[k]))]));
 const actor=()=>{let id=localStorage.getItem('ars-sync-dev');if(!id){id='d'+Math.random().toString(36).slice(2,12);localStorage.setItem('ars-sync-dev',id)}return id};
 const clock=()=>{const t=Math.max(Date.now(),+(localStorage.getItem('ars-sync-c')||0)+1);localStorage.setItem('ars-sync-c',t);return t};
 const uid=()=>actor()+'-'+clock().toString(36)+'-'+Math.random().toString(36).slice(2,9);
 const maxParts=(a,b)=>union(a,b,(x,y)=>Object.fromEntries([...new Set([...Object.keys(x||{}),...Object.keys(y||{})])].sort().map(k=>[k,Math.max(number(x&&x[k]),number(y&&y[k]))])));
 const FIELDS=['id','inv','thanked','ch','au','skin'];
 function ensure(g={},t=0){g=clone(g||{});if(g._wallet&&g._wallet.v===1)return g;
  g._wallet={v:1,base:{t,state:clone(g)},earn:{},grants:{},ops:{},voids:{},flags:{},days:{}};
  if(g.day&&Array.isArray(g.day.q)){const d=g.day,p={ans:number(d.ans),okN:number(d.okN)},claimed={};
   for(const q of d.q){p['q:'+q.id]=number(q.p);if(q.c)claimed[q.id]=1}
   g._wallet.days[d.d]={seed:{t,a:'legacy',q:d.q.map(q=>({id:q.id,n:q.n||0}))},parts:{legacy:p},claimed,chest:number(d.chest)}}return g}
 function mergeDay(a,b){if(!a)return clone(b);if(!b)return clone(a);return{seed:clone(choose(a.seed,b.seed)),parts:maxParts(a.parts,b.parts),claimed:union(a.claimed,b.claimed,(x,y)=>Math.max(x||0,y||0)),chest:Math.max(a.chest||0,b.chest||0)}}
 function materialize(g){const w=g._wallet,base=w.base.state,out=Object.assign({},g);
  let earned=0;for(const [group,parts]of Object.entries(w.earn)){const sum=Object.values(parts).reduce((s,p)=>s+number(p.coins),0);earned+=group.startsWith('ok:')?Math.min(120,sum):sum}
  earned+=Object.values(w.grants).reduce((s,p)=>s+number(p.coins),0);
  out.bal=number(base.bal)+earned;out.xp=number(base.xp)+earned;
  out.items=clone(base.items||{});out.skins=[...(base.skins||[])];out.vars=[...(base.vars||[])];out.proUntil=number(base.proUntil);out.ana=clone(base.ana||null);
  const rejected=[];
  for(const [id,p]of Object.entries(w.ops).sort(([ia,a],[ib,b])=>(a.t-b.t)||(ia<ib?-1:ia>ib?1:0))){
   if(w.voids&&w.voids[id]){rejected.push(id);continue}
   if(p.kind==='buy'){
    const duplicate=p.sku.startsWith('skin_')?out.skins.includes(p.sku.slice(5)):p.sku==='var'?out.vars.includes(p.variant):p.sku.startsWith('topic_')&&out.items[p.sku]>0;
    if(duplicate||out.bal<number(p.cost)){rejected.push(id);continue}out.bal-=number(p.cost);
    if(p.sku==='hour')out.proUntil=Math.max(out.proUntil,p.t)+36e5;
    else if(p.sku==='pro1'||p.sku==='pro7')out.proUntil=Math.max(out.proUntil,p.t)+(p.sku==='pro1'?1:7)*864e5;
    else if(p.sku==='var')out.vars.push(p.variant);
    else if(p.sku==='ana5'){if(!out.ana||out.ana.d<p.day)out.ana={d:p.day,n:5};else if(out.ana.d===p.day)out.ana.n+=5}
    else if(p.sku.startsWith('skin_'))out.skins.push(p.sku.slice(5));
    else out.items[p.sku]=(out.items[p.sku]||0)+1;
   }else if(p.kind==='use'){const n=p.n||1;if((out.items[p.sku]||0)>=n)out.items[p.sku]-=n;else rejected.push(id)}
  }
  for(const field of FIELDS){if(base[field]!==undefined)out[field]=clone(base[field]);if(w.flags[field])out[field]=clone(w.flags[field].v)}
  out.refs=[...new Set([...(base.refs||[]),...Object.keys(w.grants).filter(k=>k.startsWith('ref:')).map(k=>k.slice(4)),...(g.refs||[])])].sort();
  const dates=Object.keys(w.days).sort(),day=dates.at(-1);
  if(day){const d=w.days[day],sum=k=>Object.values(d.parts).reduce((s,x)=>s+number(x[k]),0);
   out.day={d:day,ans:Math.min(120,sum('ans')),okN:sum('okN'),chest:d.chest||0,q:d.seed.q.map(q=>({...q,p:sum('q:'+q.id),c:d.claimed[q.id]||0}))}}
  out._wallet=w;out._walletRejected=rejected;return out}
 function merge(a,b,ta=0,tb=0){a=ensure(a,ta);b=ensure(b,tb);const x=a._wallet,y=b._wallet;
  const w={v:1,base:clone(choose(x.base,y.base)),earn:{},grants:union(x.grants,y.grants),ops:union(x.ops,y.ops),voids:union(x.voids,y.voids,(a,b)=>a||b),flags:union(x.flags,y.flags),days:union(x.days,y.days,mergeDay)};
  for(const k of [...new Set([...Object.keys(x.earn),...Object.keys(y.earn)])].sort())w.earn[k]=maxParts(x.earn[k],y.earn[k]);
  const out=Object.assign({},ta>=tb?b:a,ta>=tb?a:b,{_wallet:w});out.refs=[...new Set([...(a.refs||[]),...(b.refs||[])])].sort();return materialize(out)}
 function capture(g,previous={},t=0,a='local',bootstrap=false){g=ensure(g,t);const w=g._wallet;
  for(const f of FIELDS)if(g[f]!==undefined&&stable(g[f])!==stable(previous[f])){
   const stamp=bootstrap?w.base.t:t;w.flags[f]={t:stamp,a,v:clone(g[f])}}
  if(g.day){const d=g.day,old=previous.day&&previous.day.d===d.d?previous.day:null;
   let rec=w.days[d.d];if(!rec)rec=w.days[d.d]={seed:{t:bootstrap?w.base.t:t,a,q:d.q.map(q=>({id:q.id,n:q.n||0}))},parts:{},claimed:{},chest:0};
   const part=rec.parts[a]||(rec.parts[a]={});
   for(const k of ['ans','okN'])part[k]=(part[k]||0)+Math.max(0,number(d[k])-number(old&&old[k]));
   for(const q of d.q){const prev=old&&old.q.find(x=>x.id===q.id);part['q:'+q.id]=(part['q:'+q.id]||0)+Math.max(0,number(q.p)-number(prev&&prev.p));if(q.c)rec.claimed[q.id]=1}
   rec.chest=Math.max(rec.chest,number(d.chest))}
  return g}
 function grant(g,sum,a,key={}){g=ensure(g);const w=g._wallet;let added=sum;
  if(key.once){if(w.grants[key.once])added=0;else w.grants[key.once]={t:0,coins:sum}}
  else{const group=key.group||'earned',parts=w.earn[group]||(w.earn[group]={}),p=parts[a]||(parts[a]={coins:0});
   if(group.startsWith('ok:'))added=Math.max(0,Math.min(sum,120-Object.values(parts).reduce((s,x)=>s+number(x.coins),0)));p.coins+=added}
  return{game:materialize(g),added}}
 function buy(g,sku,cost,data={},id=uid(),t=clock()){g=materialize(ensure(g));if(g.bal<cost)return{game:g,ok:false};
  g._wallet.ops[id]={t,kind:'buy',sku,cost,...data};g=materialize(g);return{game:g,ok:!g._walletRejected.includes(id),id}}
 function use(g,sku,n=1,id=uid(),t=clock()){g=materialize(ensure(g));if((g.items[sku]||0)<n)return{game:g,ok:false};
  g._wallet.ops[id]={t,kind:'use',sku,n};g=materialize(g);return{game:g,ok:!g._walletRejected.includes(id),id}}
 // Отмена после сверки окончательна: новые заработанные арсики не выполняют старую покупку.
 function settle(g){g=materialize(ensure(g));const w=g._wallet;w.voids=w.voids||{};for(const id of g._walletRejected)w.voids[id]=1;return materialize(g)}
 const kinds={'ars-done':'map','ars-exams':'map','ars-ach':'map','ars-duels':'map','ars-errs':'set','ars-known':'set','ars-labs':'set','ars-duel-won':'set','ars-srs':'keyed'};
 const entries=(key,v)=>kinds[key]==='map'?(obj(v)?v:{}):Object.fromEntries((Array.isArray(v)?v:[]).map(x=>[kinds[key]==='keyed'?x.k:JSON.stringify(x),x]));
 const unpack=(key,state)=>kinds[key]==='map'?Object.fromEntries(Object.entries(state||{}).filter(([,r])=>!r.del).map(([k,r])=>[k,clone(r.v)])):Object.entries(state||{}).sort(([a],[b])=>a<b?-1:a>b?1:0).filter(([,r])=>!r.del).map(([,r])=>clone(r.v));
 function readCollections(s){let all={};try{all=JSON.parse(s.d['ars-entries']||'{}')||{}}catch(e){}
  for(const key of Object.keys(kinds))if(s.d[key]){let value;try{value=JSON.parse(s.d[key])}catch(e){continue}
   const state=all[key]||(all[key]={});for(const [id,v]of Object.entries(entries(key,value)))if(!state[id])state[id]={t:s.m[key]||0,a:'legacy',v}}
  return all}
 const mergeCollections=(a,b)=>union(a,b,(x,y)=>union(x,y));
 function editCollection(key,value,previous,all,t,a){const state=all[key]||(all[key]={}),before=entries(key,previous),after=entries(key,value);
  for(const id of new Set([...Object.keys(before),...Object.keys(after)])){
   if(stable(before[id])===stable(after[id]))continue;
   const existing=state[id];if(id in after){if(!existing||existing.del||stable(existing.v)!==stable(after[id]))state[id]={t,a,v:clone(after[id])}}
   else state[id]={t,a,del:1};
  }return unpack(key,state)}
 return{clone,stable,actor,clock,uid,wallet:{ensure,merge,materialize,capture,grant,buy,use,settle},collections:{kinds,read:readCollections,merge:mergeCollections,edit:editCollection,unpack}};
})();
window.ARS_STATE=ARS_STATE;
