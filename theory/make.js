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
 p.insertAdjacentHTML('afterbegin','<div class="top"><strong class="word">arsinus<span>.</span></strong><span>ЕГЭ · профиль · задание ${n}</span></div>');
 p.insertAdjacentHTML('beforeend','<div class="foot"><span><b>${title}</b> · ${kind === 'full' ? 'полная теория' : 'конспект'} к заданию ${n}</span><span><a href="https://t.me/arsmath_bot">@arsmath_bot</a>　 /　'+(i+1)+' / '+all.length+'</span></div>')});
</script></body></html>`;

(async () => {
  fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(TMP, { recursive: true });
  const files = fs.readdirSync(path.join(D, 'src')).filter(f => /^\d+(-full)?\.html$/.test(f)).sort();
  const browser = await chromium.launch({executablePath:process.env.PDF_BROWSER});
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
      if(document.querySelector('mjx-merror,[data-mjx-error]'))throw Error('MathJax error');
      for(const page of document.querySelectorAll('.page')){
        const foot=page.querySelector('.foot').getBoundingClientRect();
        const blocks=[...page.children].filter(e=>!e.matches('.foot,style,script'));
        const bottom=Math.max(...blocks.map(e=>e.getBoundingClientRect().bottom));
        if(bottom>foot.top-10){

          const wrap=document.createElement('div');
          page.prepend(wrap);wrap.append(...blocks);
          const y=wrap.getBoundingClientRect().top;
          wrap.style.transformOrigin='top center';
          wrap.style.transform='scale('+((foot.top-y-12)/(bottom-y))+')';
        }
      }
    });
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
