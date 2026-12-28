/* Черновики принадлежат устройству: облако не заменяет набираемый ответ другого устройства. */
const DRAFTS={
 position(view,list){
  if(!list.length||view.task.n!==view.n)return -1;
  if(view.task.gen)return Number.isInteger(view.i)&&list[view.i]?view.i:0;
  return list.findIndex(t=>t.id===view.task.id&&t.q===view.task.q);
 },
 get(t){const d=(store.get('ars-drafts',{})||{})[t.id];return d&&d.q===t.q&&Date.now()-d.at<30*864e5?d.answer:''},
 put(t,answer,view){const bag=store.get('ars-drafts',{})||{};
  if(answer)bag[t.id]={q:t.q,answer:String(answer).slice(0,20),at:Date.now()};else delete bag[t.id];
  const keys=Object.keys(bag).sort((a,b)=>bag[b].at-bag[a].at);store.set('ars-drafts',Object.fromEntries(keys.slice(0,40).map(k=>[k,bag[k]])));
  if(view)store.set('ars-draft-view',{...view,task:t})},
 drop(t){const bag=store.get('ars-drafts',{})||{};delete bag[t.id];store.set('ars-drafts',bag);const v=store.get('ars-draft-view',null);if(v&&v.task&&v.task.id===t.id)store.set('ars-draft-view',null)}
};
