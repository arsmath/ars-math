// Parse the exact HTML shipped after concatenation and template substitutions.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
for(const file of ['docs/index.html','.release/app.html','public/index.html']){
 const html=fs.readFileSync(file,'utf8');
 let app=false;
 for(const [,attrs,body] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)){
  if(/\bsrc\s*=|application\/(?:ld\+)?json/i.test(attrs))continue;
  if(body.includes('function renderGame('))app=true;
  new vm.Script(body,{filename:file});
 }
 if(file==='docs/index.html')assert(!app&&!html.includes('%%')&&html.includes('workers.dev/app')&&!html.includes('window.arsStarted=true'));
 else assert(app,'Missing application in '+file);
 console.log('PASS executable scripts in '+file);
}
