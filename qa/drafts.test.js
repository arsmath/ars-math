const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const values=new Map(),ctx={Date,store:{get:(k,d)=>values.has(k)?JSON.parse(values.get(k)):d,set:(k,v)=>values.set(k,JSON.stringify(v))}};
vm.createContext(ctx);vm.runInContext(fs.readFileSync(path.join(__dirname,'../src/drafts.js'),'utf8')+';this.D=DRAFTS;',ctx);
const D=ctx.D,t={id:'g1',q:'Первая задача',gen:1,a:42,n:1};let n=0;
function test(name,fn){fn();n++;console.log('PASS '+name)}
test('набранный ответ сохраняется',()=>{D.put(t,'12',{n:1,i:0});assert.equal(D.get(t),'12')});
test('условие аналога сохраняется вместе с черновиком',()=>assert.equal(JSON.parse(values.get('ars-draft-view')).task.q,t.q));
test('новая задача с тем же id не получает чужой ответ',()=>assert.equal(D.get({...t,q:'Другая задача'}),''));
test('удаление текста удаляет черновик',()=>{D.put(t,'',{n:1,i:0});assert.equal(D.get(t),'')});
test('проверенный ответ очищает и черновик, и маршрут восстановления',()=>{D.put(t,'42',{n:1,i:0});D.drop(t);assert.equal(D.get(t),'');assert.equal(JSON.parse(values.get('ars-draft-view')),null)});
test('количество черновиков ограничено',()=>{for(let i=0;i<50;i++)D.put({...t,id:'g'+i},'1');assert.equal(Object.keys(JSON.parse(values.get('ars-drafts'))).length,40)});
test('обновление банка восстанавливает задачу по id, а не по позиции',()=>{
 const task={id:'2-1',q:'Найди длину',n:2},v={task,n:2,i:0};
 assert.equal(D.position(v,[{id:'2-new',q:task.q,n:2},task]),1);
 assert.equal(D.position(v,[{...task,q:'Новое условие'}]),-1);
 assert.equal(D.position(v,[]),-1);
 assert.equal(D.position({...v,n:3},[task]),-1);
 assert.equal(D.position({...v,i:29,task:{...task,gen:1}},[task]),0);
});
console.log(`ИТОГО ${n} PASS, 0 FAIL`);
