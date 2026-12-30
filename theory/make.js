// Сборка конспектов: node theory/make.js
// Берёт theory/src/NN.html, оформляет в стиле theory/style.css и печатает в PDF через Chromium (Playwright).
// Результат: public/theory/<file>.pdf и public/theory/index.json (его читает build.py, чтобы показать кнопки).
const fs = require('fs'), path = require('path');
const { chromium } = require(process.env.PDF_DRIVER || 'playwright');
const D = __dirname, OUT = path.join(D, '..', 'public', 'theory'), TMP = path.join(D, '.tmp');
const MJ = path.join(D, '..', 'public', 'vendor', 'mathjax', 'tex-svg.js');

const meta = (src, k) => (new RegExp('<!--\\s*' + k + ':\\s*(.*?)\\s*-->').exec(src) || [])[1] || '';
const page = (n, title, body, kind) => `<!doctype html><html lang="ru"><head><meta charset="utf-8">
<link rel="stylesheet" href="../fonts/fonts.css"><link rel="stylesheet" href="../style.css">
<script>window.MathJax={tex:{inlineMath:[['\\\\(','\\\\)']]},svg:{fontCache:'local',mtextInheritFont:true},startup:{typeset:true}}</script>
<script src="${require('url').pathToFileURL(MJ).href}"></script></head><body>${body}
<script>
// шапка и подвал на каждой странице
document.querySelectorAll('.page').forEach((p,i,all)=>{
 p.id='page-'+(i+1);
 p.insertAdjacentHTML('afterbegin','<header class="top"><a href="https://t.me/arsmath_bot" class="word"><img src="../../assets/brand-mark.svg" width="44" height="44">arsinus<span>.</span></a><svg viewBox="0 0 220 50" fill="none" aria-hidden="true"><path d="M0 25H220M110 2V48" stroke="#3b6373" stroke-dasharray="3 4"/><path d="M0 25Q27 -17 55 25T110 25T165 25T220 25" stroke="#78e5ce" stroke-width="2.2"/><circle cx="137.5" cy="4" r="4" fill="#ffce71"/></svg><div class="edition">${kind==='full'?'Полная теория':'Конспект'}<b>Задание ${n}</b></div></header>');
 p.insertAdjacentHTML('beforeend','<footer class="foot"><a href="#page-1">${title}</a><span class="meter"><i style="width:'+((i+1)*100/all.length)+'%"></i></span><span>'+(i?'<a href="#page-'+i+'">Назад</a>　':'')+(i+1)+' / '+all.length+(i+1<all.length?'　<a href="#page-'+(i+2)+'">Далее</a>':'　<a href="https://t.me/arsmath_bot">В бот</a>')+'</span></footer>');
});
</script></body></html>`;

(async () => {
  fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(TMP, { recursive: true });
  const files = fs.readdirSync(path.join(D, 'src')).filter(f => /^\d+(-full)?\.html$/.test(f)).sort();
  const browser = await chromium.launch({executablePath:process.env.PDF_BROWSER});
  // Export the shared SVG mark for the PDF compositor (MuPDF lacks SVG gradients).
  const art=await browser.newPage();
  const svg=fs.readFileSync(path.join(D,'..','assets','brand-mark.svg')).toString('base64');
  const png=await art.evaluate(async data=>{
    const img=new Image();img.src='data:image/svg+xml;base64,'+data;await img.decode();
    const c=document.createElement('canvas');c.width=c.height=256;
    const g=c.getContext('2d');g.beginPath();g.roundRect(0,0,256,256,58);g.clip();g.drawImage(img,0,0,256,256);
    return c.toDataURL('image/png').split(',')[1];
  },svg);
  fs.writeFileSync(path.join(D,'mark.png'),Buffer.from(png,'base64'));
  await art.close();
  const index = [];
  for (const f of files) {
    const src = fs.readFileSync(path.join(D, 'src', f), 'utf8');
    const n = +meta(src, 'n'), title = meta(src, 'title'), file = meta(src, 'file'), kind = meta(src, 'kind') || 'konspekt';
    if (!n || !title || !/^[a-z0-9-]+\.pdf$/.test(file)) throw new Error(f + ': нужны комментарии n, title и file (латиница, .pdf)');
    const tmp = path.join(TMP, f);
    fs.writeFileSync(tmp, page(n, title, src, kind));
    const p = await browser.newPage();
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto(require('url').pathToFileURL(tmp).href);
    await p.evaluate(() => MathJax.startup.promise);
    await p.evaluate(()=>{
      for(const h of document.querySelectorAll('h3')){
        const box=h.closest('.card');
        if(!box||!h.textContent.includes('Подпишись на мой')||!box.querySelector('a'))continue;
        box.classList.add('practice-links');
        box.innerHTML='<a href="https://t.me/arsmath_bot">К тренировкам →</a><a href="https://t.me/arsmath">Разборы</a><a href="https://t.me/snmbound">Занятия с Арсением</a>';
      }
    });
    await p.evaluate(() => document.fonts.ready);
    if (errs.length) throw new Error(f + ': ' + errs.join('; '));
    // страница не должна вылезать за лист A4
    const over = await p.evaluate(() => [...document.querySelectorAll('.page')].map((s, i) => s.scrollHeight > s.clientHeight + 1 ? i + 1 : 0).filter(Boolean));
    if (over.length) console.warn('  внимание: ' + f + ' — не помещается страница ' + over.join(', ') + ' (лишних px: ' + (await p.evaluate(() => [...document.querySelectorAll('.page')].map(s => s.scrollHeight - s.clientHeight).filter(x => x > 1).join(','))) + ')');
    await p.evaluate(()=>{
      if([...document.querySelectorAll('.word img')].some(el=>!el.naturalWidth))throw Error('Missing mark');
      if(document.querySelector('mjx-merror,[data-mjx-error]'))throw Error('MathJax error');
      for(const page of document.querySelectorAll('.page')){
        const foot=page.querySelector('.foot').getBoundingClientRect();
        const blocks=[...page.children].filter(e=>!e.matches('.foot,.top,style,script'));
        const bottom=Math.max(...blocks.map(e=>e.getBoundingClientRect().bottom));
        if(bottom>foot.top-10){

          const wrap=document.createElement('div');
          page.querySelector('.top').after(wrap);wrap.append(...blocks);
          const y=wrap.getBoundingClientRect().top;
          wrap.style.transformOrigin='top center';
          wrap.style.transform='scale('+((foot.top-y-12)/(bottom-y))+')';
        }
      }
    });
    const issues=await p.evaluate(()=>[...document.querySelectorAll('.page')].flatMap((page,i)=>{
      const foot=page.querySelector('.foot').getBoundingClientRect();
      const bounds=page.getBoundingClientRect();
      const errors=[];
      for(const node of page.querySelectorAll('h1,h2,h3,h4,p,li,.card,.r,svg:not(.top svg),.ans,table')){
        const r=node.getBoundingClientRect();
        if(r.bottom>foot.top+1 || r.right>bounds.right-4 || r.left<bounds.left+4)
          errors.push([i+1,node.tagName,node.textContent.trim().slice(0,30)]);
      }
      return errors;
    }));
    if(issues.length)console.warn(f,JSON.stringify(issues.slice(0,6)));
    const pages = await p.evaluate(() => document.querySelectorAll('.page').length);
    await p.pdf({ path: path.join(OUT, file), format: 'A4', printBackground: true, preferCSSPageSize: true });
    await p.close();
    const kb = Math.round(fs.statSync(path.join(OUT, file)).size / 1024);
    index.push({ n, title, file, pages, kb, kind });
    console.log(`  задание ${n}: ${file} (${pages} стр., ${kb} КБ)`);
  }
  await browser.close();
  fs.rmSync(TMP, { recursive: true, force: true });
  fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify(index, null, 1) + '\n');
  console.log('готово: public/theory/index.json, конспектов: ' + index.length);
})().catch(e => { console.error(e.message); process.exit(1) });
