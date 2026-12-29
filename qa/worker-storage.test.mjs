// Функциональная проверка подписки и сохранения приглашений в KV после перезапуска.
import {readFileSync,writeFileSync} from 'node:fs';
import {createHmac} from 'node:crypto';
import assert from 'node:assert/strict';
const file=new URL('./.worker.tmp.mjs',import.meta.url);writeFileSync(file,readFileSync(new URL('../cloudflare/worker.js',import.meta.url)));
const first=(await import(file.href+'?storage=first')).default,second=(await import(file.href+'?storage=second')).default;
const kv=new Map(),env={ACCESS_MODE:'public',BOT_TOKEN:'123:TEST',APP_URL:'https://app.test/',WEBHOOK_SECRET:'test',CHANNEL:'test',KV:{get:async k=>kv.get(k)||null,put:async(k,v)=>kv.set(k,v)}};
let sent=[],membership={ok:true,result:{status:'member'}};
globalThis.fetch=async(url,o)=>{const method=String(url).split('/').pop(),body=JSON.parse(o.body);if(method==='getChatMember')return Response.json(membership);sent.push(body);return Response.json({ok:true,result:{}})};
const data=id=>{const p=new URLSearchParams({auth_date:String(Math.floor(Date.now()/1000)),user:JSON.stringify({id,first_name:'Test'})}),text=[...p.entries()].sort().map(([k,v])=>k+'='+v).join('\n'),key=createHmac('sha256','WebAppData').update(env.BOT_TOKEN).digest();p.set('hash',createHmac('sha256',key).update(text).digest('hex'));return p.toString()};
const post=(worker,path,id,body={})=>worker.fetch(new Request('https://worker.test/'+path,{method:'POST',body:JSON.stringify({initData:data(id),...body})}),env);
const start=(worker,id,arg)=>worker.fetch(new Request('https://worker.test/tg',{method:'POST',headers:{'X-Telegram-Bot-Api-Secret-Token':'test'},body:JSON.stringify({message:{chat:{type:'private',id},from:{id,first_name:'Test'},text:'/start '+arg}})}),env);
let count=0;function check(name,fn){fn();count++;console.log('PASS '+name)}
for(const [status,is_member,expected]of [['member',false,true],['administrator',false,true],['creator',false,true],['restricted',true,true],['restricted',false,false],['left',false,false],['kicked',false,false]]){membership={ok:true,result:{status,is_member}};const response=await post(first,'',900001),result=await response.json();check('подписка '+status+' / is_member='+is_member,()=>assert.equal(result.member,expected))}
membership={ok:false,description:'Telegram API unavailable'};const error=await post(first,'',900001);check('сбой Telegram API не становится ложной подпиской',()=>assert.equal(error.status,502));
const inviter=900002,friend=900003,old=900004;const tag=(await(await post(first,'sign',inviter,{kind:'i'})).json()).tag,arg='i'+inviter+'z'+tag;
sent=[];await start(first,friend,arg);check('новое приглашение с KV создаёт уведомление пригласившему',()=>assert.equal(sent.filter(m=>String(m.chat_id)===String(inviter)).length,1));
sent=[];await start(second,friend,arg);check('перезапуск воркера с KV не повторяет уведомление',()=>assert.equal(sent.filter(m=>String(m.chat_id)===String(inviter)).length,0));
const claim=await(await post(second,'claim',friend,{p:arg})).json();check('приглашённый сохраняет право на бонус после перезапуска',()=>assert.equal(claim.ok,true));
await start(first,old,'go');sent=[];await start(second,old,arg);const oldClaim=await(await post(second,'claim',old,{p:arg})).json();check('старый пользователь после перезапуска не становится новичком',()=>{assert.equal(oldClaim.ok,false);assert.equal(sent.filter(m=>String(m.chat_id)===String(inviter)).length,0)});
console.log(`ИТОГО ${count} PASS, 0 FAIL`);
