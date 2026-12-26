/* Чистые функции: проверка кодов, ответов и локального продолжения. */
const DISC_CORE=(()=>{
 const codes=DISC_DATA.cases.map(c=>c.code);
 function code(v){if(typeof v!=='string'||v.length>40)return null;v=v.trim().toUpperCase().replace(/^А/,'A');if(/^A\d$/.test(v))v='A0'+v.slice(1);return codes.includes(v)?v:null}
 function route(search='',hash='',start=''){
  const q=new URLSearchParams(search);let raw=null;
  if(q.has('clip'))raw=q.get('clip');
  else if(q.get('view')==='trainer')return{requested:false,code:null};
  else if(hash.startsWith('#clip=')){try{raw=decodeURIComponent(hash.slice(6))}catch(e){raw=''}}
  else if(hash!=='#trainer'&&typeof start==='string'&&start.startsWith('clip_'))raw=start.slice(5);
  return{requested:raw!==null,code:code(raw)};
 }
 function judge(q,answer){
  if(q.choices)return Number.isInteger(answer)&&answer===q.answer;
  if(typeof answer!=='string')return false;
  const s=answer.trim().replace(/[\u2212\u2012-\u2015]/g,'-').replace(/\s/g,'').replace(',','.');
  return /^-?\d+(?:\.\d+)?$/.test(s)&&Math.abs(Number(s)-q.value)<1e-8;
 }
 function telegramHash(search,start){const q=new URLSearchParams(search);if(q.get('view')==='trainer')return '#trainer';const chosen=code(q.get('clip'))||code(String(start||'').slice(5));return '#clip='+encodeURIComponent(chosen||String(start||'').slice(5))}
 function mergeDone(a={},b={}){const out={};for(const k of codes){const x=a&&a[k],y=b&&b[k];if(x||y)out[k]={score:Math.max(0,Math.min(3,Number(x&&x.score)||0),Math.min(3,Number(y&&y.score)||0)),lesson:!!((x&&x.lesson)||(y&&y.lesson))}}return out}
 function dayKey(date=new Date()){return date.getFullYear()+'-'+String(date.getMonth()+1).padStart(2,'0')+'-'+String(date.getDate()).padStart(2,'0')}
 function dailyCase(date=new Date()){return codes[Math.floor(Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/86400000)%codes.length]}
 function days(v){return Array.isArray(v)?[...new Set(v.filter(x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&dayKey(new Date(x+'T12:00:00'))===x))].sort().slice(-90):[]}
 function checkpoint(v){
  const out={v:1,active:null,done:{},days:[]};if(!v||typeof v!=='object')return out;out.days=days(v.days);
  for(const k of codes){const d=v.done&&v.done[k];if(d&&typeof d==='object')out.done[k]={score:Math.max(0,Math.min(3,Number.isFinite(d.score)?Math.floor(d.score):0)),lesson:!!d.lesson}}
  const a=v.active,k=a&&code(a.code);if(!k)return out;
  const c=DISC_DATA.cases.find(x=>x.code===k),l=c.lesson&&DISC_DATA.lessons[c.lesson];
  const drill=a.drill&&typeof a.drill==='object'?a.drill:{};
  out.active={dailyDate:days([a.dailyDate])[0]||null,code:k,view:['case','live','practice','links'].includes(a.view)?a.view:'case',step:Math.max(0,Math.min(l?l.steps.length-1:0,Number.isInteger(a.step)?a.step:0)),
   guesses:Array.isArray(a.guesses)?[...new Set(a.guesses.filter(x=>Number.isInteger(x)&&x>=0&&x<c.lines.length))].slice(0,c.lines.length):[],
   found:!!a.found,shown:!!a.shown,started:typeof a.started==='number'&&Number.isFinite(a.started)?Math.min(Date.now(),a.started):Date.now(),
   drill:{at:Math.max(0,Math.min(3,Number.isInteger(drill.at)?drill.at:0)),answers:c.drills.map((q,i)=>{const x=Array.isArray(drill.answers)?drill.answers[i]:undefined;return q.choices?(Number.isInteger(x)&&x>=0&&x<q.choices.length?x:null):(typeof x==='string'?x.slice(0,12):'')}),checked:c.drills.map((_,i)=>!!(Array.isArray(drill.checked)&&drill.checked[i]))}};
  if(out.active.view==='live'&&!l)out.active.view='case';
  // Нельзя восстановить итог без завершения всех трёх вопросов.
  const first=out.active.drill.checked.indexOf(false);if(first>=0&&out.active.drill.at>first)out.active.drill.at=first;
  out.active.found=out.active.found&&out.active.guesses.includes(c.bad);
  return out;
 }
 return{code,route,judge,checkpoint,telegramHash,mergeDone,dayKey,dailyCase,days};
})();
