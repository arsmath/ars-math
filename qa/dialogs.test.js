// Контракт окон: подтверждение/отмена завершают Promise, фокус остаётся внутри окна.
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const listeners=new Map();const doc={
 addEventListener(n,f){if(!listeners.has(n))listeners.set(n,new Set());listeners.get(n).add(f)},
 removeEventListener(n,f){listeners.get(n)?.delete(f)},
 dispatchEvent(e){for(const f of [...(listeners.get(e.type)||[])])f(e);return!e.defaultPrevented}};
class Element extends EventTarget{
 constructor(tag){super();this.tagName=tag;this.children=[];this.attrs={};this.isConnected=false}
 setAttribute(k,v){this.attrs[k]=v}
 appendChild(c){this.children.push(c);c.parent=this;c.isConnected=true;return c}
 remove(){this.isConnected=false;if(this.parent)this.parent.children=this.parent.children.filter(x=>x!==this)}
 focus(){doc.activeElement=this}
 select(){this.selected=true}
}
doc.createElement=t=>new Element(t);doc.body=new Element('body');doc.body.isConnected=true;
const previous=new Element('button');previous.isConnected=true;doc.activeElement=previous;
const ctx={document:doc};vm.createContext(ctx);
vm.runInContext(fs.readFileSync(require('node:path').join(__dirname,'../src/dialogs.js'),'utf8')+';this.confirm=arsConfirm;this.copy=arsCopyFallback;',ctx);
const modal=()=>doc.body.children[0],actions=()=>modal().children[0].children.at(-1).children;
function key(k,shift=false){const e=new Event('keydown',{cancelable:true});e.key=k;e.shiftKey=shift;doc.dispatchEvent(e);return e}
function pass(name){console.log('PASS '+name)}
const watchdog=setTimeout(()=>{console.error('FAIL: диалог не завершился');process.exitCode=1},2000);
(async()=>{
 let p=ctx.confirm('Без ответа 5 задач. Завершить?','Завершить');
 assert.equal(doc.activeElement,actions()[0]);assert.equal(modal().attrs['aria-modal'],'true');pass('изначально выбрана безопасная отмена');
 key('Tab');assert.equal(doc.activeElement,actions()[1]);key('Tab');assert.equal(doc.activeElement,actions()[0]);key('Tab',true);assert.equal(doc.activeElement,actions()[1]);pass('Tab и Shift+Tab удерживают фокус');
 actions()[1].onclick();assert.equal(await p,true);assert.equal(doc.body.children.length,0);assert.equal(doc.activeElement,previous);pass('подтверждение закрывает окно и восстанавливает фокус');
 p=ctx.confirm('Завершить?');actions()[0].onclick();assert.equal(await p,false);pass('отмена возвращает false');
 p=ctx.confirm('Завершить?');assert.ok(key('Escape').defaultPrevented);assert.equal(await p,false);pass('Escape отменяет действие');
 p=ctx.confirm('Завершить?');assert.equal(modal().dispatchEvent(new Event('ars:close',{cancelable:true})),false);assert.equal(await p,false);pass('кнопка Назад Telegram отменяет ожидающий Promise');
 const text='<script>не выполнять</script> https://example.test/';p=ctx.copy('Скопируй',text);
 const input=modal().children[0].children[1];assert.equal(input.value,text);assert.equal(input.readOnly,true);assert.equal(input.selected,true);
 actions()[0].onclick();await p;pass('запасное копирование показывает и выделяет текст без HTML');
 console.log('ИТОГ: всё PASS');
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>clearTimeout(watchdog));
