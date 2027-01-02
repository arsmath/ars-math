// Isolated Telegram bridge. No downloads or messages leave the test browser.
const {chromium,open,ok,done}=require('./h');
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
(async()=>{
 const b=await chromium.launch();
 try {
  for(const width of [320,390,1366]){
   const p=await open(b,{vp:{width,height:844},plat:width===1366?'tdesktop':'ios'});
   await p.evaluate(()=>{window.files=[];Telegram.WebApp.downloadFile=o=>files.push(o)});
   for(const theme of ['light','dark']){
    if(theme==='dark')await p.click('#theme');
    for(const screen of ['home','trainer','formulas','game','author']){
     await p.evaluate(s=>ARS_PAGE(s),screen);await p.waitForTimeout(330);
     const data=await p.evaluate(()=>[document.documentElement.scrollWidth-innerWidth,document.documentElement.dataset.theme]);
     ok(data[0]<=0&&data[1]===theme,[width,screen,theme,data].join(' '));
     if(screen==='formulas'){
      const search=p.locator('#fsearch');
      await search.fill('№ 1');
      ok(await p.locator('#pdfLibrary .thcard:visible').count()===3,'№1 excludes 10–19');
      await search.fill('5');
      ok(await p.locator('#pdfLibrary [data-theory="spravka-04-05.pdf"]:visible').count()===1,'shared 4/5');
      await search.fill('Вписанный угол');
      const full=p.locator('#pdfLibrary [data-theory="ege-01-planimetriya-polnyi.pdf"]');
      ok(await full.isVisible() && (await full.textContent()).includes('стр. 5'),'inscribed angle → page 5');
      ok((await p.locator('#pdfLibrary [data-theory="spravka-vse.pdf"]').textContent()).includes('стр. 7'),'angle, not quadrilateral');
      await full.click({timeout:3000});
      ok(await p.evaluate(()=>files.at(-1).file_name==='ege-01-planimetriya-polnyi.pdf'),'matched guide');
      await search.fill('номер 19 остатки');
      ok(await p.locator('#pdfLibrary [data-theory="spravka-19.pdf"]:visible').count()===1,'№19 by topic');
      await search.fill('');
      ok(!await p.locator('#pdfLibrary').evaluate(d=>d.open),'clear search');
      await p.click('#pdfLibrary summary');
      ok(await p.locator('#pdfLibrary .thcard:visible').count()===56,'all materials available');
      ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'open library fits');
      await p.click('#pdfClose');
      await p.evaluate(()=>{files.length=0});
     }
     if(screen!=='trainer'||theme!=='light')continue;
     if(width<761){
      await p.click('#pickNumber');
      ok(await p.locator('#numPick .nb:visible').count()===19,'19 numbers');
      await p.click('#pickMode');
      await p.click('#numPick [data-n="1"]');
      await p.waitForTimeout(600);
     }
     await p.evaluate(()=>document.querySelectorAll('#numHead [data-theory]').forEach(x=>x.click()));
     ok(await p.evaluate(()=>files.length===3),'three PDF buttons');
    }
   }
   const links=await p.evaluate(()=>{
    files.length=0;
    document.querySelectorAll('.thcard[data-theory]').forEach(button=>button.click());
    return files;
   });
   ok(new Set(links.map(l=>l.file_name)).size===56,'56 handouts');
   for(const {url,file_name} of links){
    const file=fs.readFileSync(path.join(__dirname,'../../docs/theory',file_name));
    const hash=crypto.createHash('sha256').update(file).digest('hex').slice(0,12);
    if(url!=='http://pages.test/ars-math/theory/'+file_name+'?v='+hash)throw Error(url);
   }
   ok(!p.errs.length,'JS '+p.errs.join(';'));await p.context().close();
  }
 }finally{await b.close()}
 process.exitCode=done()?1:0;
})()