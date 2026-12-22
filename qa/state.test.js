const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const ctx={window:{}};vm.createContext(ctx);vm.runInContext(fs.readFileSync(path.join(__dirname,'../src/state.js'),'utf8'),ctx);
const {wallet:W,collections:C}=ctx.window.ARS_STATE,copy=x=>JSON.parse(JSON.stringify(x));let count=0;
function test(name,fn){fn();count++;console.log('PASS '+name)}
const initial=()=>W.ensure({bal:100,xp:100,refs:[],items:{},skins:[],vars:[]},1);
const a=W.grant(initial(),2,'A').game,b=W.grant(initial(),2,'B').game;
test('две награды 100 + 2 + 2 дают 104',()=>assert.equal(W.merge(a,b).bal,104));
test('повторная доставка награды не удваивает её',()=>assert.equal(W.merge(W.merge(a,b),a).bal,104));
const pa=W.buy(initial(),'freeze',60,{},'A-buy',10),pb=W.buy(initial(),'life',25,{},'B-buy',11),p=W.merge(pa.game,pb.game);
test('две покупки сохраняются и обе списываются',()=>{assert.equal(p.bal,15);assert.equal(p.items.freeze,1);assert.equal(p.items.life,1)});
test('повтор покупки после синхронизации не списывает снова',()=>assert.equal(W.merge(p,pa.game).bal,15));
test('порядок получения операций не меняет результат',()=>assert.equal(JSON.stringify(W.merge(pa.game,pb.game)._wallet),JSON.stringify(W.merge(pb.game,pa.game)._wallet)));
const expensive=W.buy(initial(),'time',70,{},'B-expensive',11),over=W.merge(pa.game,expensive.game);
test('конкурентная трата сверх остатка отклоняется без отрицательного баланса',()=>{assert.equal(over.bal,40);assert.equal(over.items.freeze,1);assert.ok(!over.items.time);assert.ok(over._walletRejected.includes('B-expensive'))});
test('отменённая покупка не выполняется после нового заработка',()=>{const settled=W.settle(over),paid=W.grant(settled,100,'A').game;assert.equal(paid.bal,140);assert.ok(!paid.items.time);assert.equal(W.merge(paid,expensive.game).bal,140)});
test('поздняя доставка старого использования не возвращает отменённую операцию',()=>{const one=W.buy(initial(),'life',25,{},'life',10).game,x=W.use(one,'life',1,'use-a',20).game,y=W.use(one,'life',1,'use-b',21).game;const settled=W.settle(W.merge(x,y)),more=W.buy(settled,'life',25,{},'life-2',30).game;assert.equal(W.merge(more,y).items.life,1)});
const skinA=W.buy(initial(),'skin_sun',50,{},'A-skin',10),skinB=W.buy(initial(),'skin_sun',50,{},'B-skin',11);
test('один скин не оплачивается дважды',()=>{const m=W.merge(skinA.game,skinB.game);assert.equal(m.bal,50);assert.equal(m.skins.length,1)});
test('одна награда за канал не дублируется на двух устройствах',()=>assert.equal(W.merge(W.grant(initial(),30,'A',{once:'channel'}).game,W.grant(initial(),30,'B',{once:'channel'}).game).bal,130));
test('дневной предел наград общий',()=>assert.equal(W.merge(W.grant(initial(),80,'A',{group:'ok:today'}).game,W.grant(initial(),80,'B',{group:'ok:today'}).game).bal,220));
test('использование предмета не возвращается старой копией',()=>{const used=W.use(p,'life',1,'A-use',20).game;assert.equal(W.merge(used,p).items.life,0)});
test('две недели PRO складываются',()=>{const g=W.ensure({bal:4000,xp:4000,items:{},refs:[]},1);const x=W.buy(g,'pro7',1500,{},'A-pro',1000).game,y=W.buy(g,'pro7',1500,{},'B-pro',1001).game;const m=W.merge(x,y);assert.equal(m.proUntil,1000+14*864e5);assert.equal(m.bal,1000)});
test('старые ачивки не получают повторную награду при новой',()=>{const awards=[],context={TGM:true,GS:{},GAME_CFG:{reward:{ach:50}},gDay:()=>({}),gAdd:(...x)=>awards.push(x),store:{get:()=>({old:1,new:2})}};vm.createContext(context);const source=fs.readFileSync(path.join(__dirname,'../src/game.js'),'utf8');vm.runInContext(source.slice(source.indexOf('function gameEv('),source.indexOf('/* предметы из магазина')),context);vm.runInContext("gameEv('ach',{ids:['new']})",context);assert.equal(awards.length,1);assert.equal(awards[0][3].once,'ach:new')});
const snapshot=(key,value,t)=>({d:{[key]:JSON.stringify(value)},m:{[key]:t}});
function records(key,value,t){return C.read(snapshot(key,value,t))}
test('разные решённые задачи объединяются',()=>{const x=C.merge(records('ars-done',{'1-1':[1,'106'],'1-2':[1,'66']},1),records('ars-done',{'1-1':[1,'106'],'1-3':[1,'47']},2));assert.equal(Object.keys(C.unpack('ars-done',x['ars-done'])).length,3)});
for(const key of ['ars-errs','ars-known']){
 test('разные элементы '+key+' сохраняются',()=>{const x=C.merge(records(key,['a'],1),records(key,['b'],2));assert.deepEqual(copy(C.unpack(key,x[key])),['a','b'])});
 test('удаление '+key+' не отменяется старой копией',()=>{const old=records(key,['a'],1),next=copy(old);C.edit(key,[],['a'],next,2,'A');assert.deepEqual(copy(C.unpack(key,C.merge(next,old)[key])),[])});
 test('старая открытая страница '+key+' не удаляет чужую новую запись',()=>{const remote=records(key,['a','b'],2);const value=C.edit(key,['a','c'],['a'],remote,3,'A');assert.deepEqual(copy(value),['a','b','c'])})}
test('повторение двух разных тем объединяется',()=>{const x=C.merge(records('ars-srs',[{k:'1|a',step:0}],1),records('ars-srs',[{k:'2|b',step:1}],2));assert.equal(C.unpack('ars-srs',x['ars-srs']).length,2)});
console.log(`ИТОГО ${count} PASS, 0 FAIL`);
