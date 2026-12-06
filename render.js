// Картинки задач для Telegram-бота: текст + формулы (MathJax → SVG) + рисунок задачи → PNG.
const path = require('path');
const { createCanvas, loadImage, GlobalFonts } = require('@napi-rs/canvas');
const { mathjax } = require('mathjax-full/js/mathjax.js');
const { TeX } = require('mathjax-full/js/input/tex.js');
const { SVG } = require('mathjax-full/js/output/svg.js');
const { liteAdaptor } = require('mathjax-full/js/adaptors/liteAdaptor.js');
const { RegisterHTMLHandler } = require('mathjax-full/js/handlers/html.js');
const { AllPackages } = require('mathjax-full/js/input/tex/AllPackages.js');

GlobalFonts.registerFromPath(path.join(__dirname, 'assets/fonts/DejaVuSans.ttf'), 'ArsSans');
GlobalFonts.registerFromPath(path.join(__dirname, 'assets/fonts/DejaVuSans-Bold.ttf'), 'ArsSans');
const adaptor = liteAdaptor();
RegisterHTMLHandler(adaptor);
const mj = mathjax.document('', { InputJax: new TeX({ packages: AllPackages }), OutputJax: new SVG({ fontCache: 'none' }) });

const W = 1080, PAD = 64, F = 'ArsSans';
const C = { bg: '#0b1020', card: '#151c36', ink: '#f2f4fb', muted: '#a2aac6', ok: '#2fd27a', bad: '#ff5c72', pen: '#8b6dff' };

function texSvg(tex, color) {
  const node = mj.convert(tex, { display: false });
  let svg = adaptor.innerHTML(node);
  const w = parseFloat(/width="([\d.]+)ex"/.exec(svg)?.[1] || 1), h = parseFloat(/height="([\d.]+)ex"/.exec(svg)?.[1] || 1);
  const va = parseFloat(/vertical-align:\s*(-?[\d.]+)ex/.exec(svg)?.[1] || 0);
  // Skia не понимает размеры в ex — задаём в пикселях (масштаб всё равно задаётся при отрисовке)
  svg = svg.replace(/currentColor/g, color).replace(/width="[\d.]+ex"/, `width="${(w * 24).toFixed(1)}"`).replace(/height="[\d.]+ex"/, `height="${(h * 24).toFixed(1)}"`);
  return { svg, w, h, va };
}
const unesc = (s) => s.replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\uFE0F]/gu, '').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/&quot;/g, '"');
async function tokens(html, color) {
  const txt = unesc(String(html).replace(/<br\s*\/?>/gi, ' \n ').replace(/<[^>]+>/g, ''));
  const out = [];
  for (const p of txt.split(/(\$[^$]+\$)/)) {
    if (!p) continue;
    if (p[0] === '$' && p.length > 2) {
      try { const m = texSvg(p.slice(1, -1), color); out.push({ ...m, img: await loadImage(Buffer.from(m.svg)) }); } catch (e) { out.push({ w: p }); }
    } else p.split(/(\s+)/).forEach((w, i) => { if (w.includes('\n')) out.push({ br: 1 }); else if (w.trim()) out.push({ w, glue: i === 0 && /^[.,;:!?)]/.test(w) && out.length && !out[out.length - 1].br }); });
  }
  return out;
}
function layout(x, toks, size, maxW, weight = 'normal') {
  const ex = size * 0.5, sp = size * 0.3; x.font = `${weight} ${size}px ${F}`;
  const lines = [[]]; let lw = 0;
  for (const t of toks) {
    if (t.br) { lines.push([]); lw = 0; continue; }
    const pw = t.img ? t.w * ex : x.measureText(t.w).width;
    if (t.glue && lines[lines.length - 1].length) lw -= sp;
    if (lw + pw > maxW && lines[lines.length - 1].length && !t.glue) { lines.push([]); lw = 0; }
    lines[lines.length - 1].push({ ...t, pw }); lw += pw + sp;
  }
  const ls = lines.filter((l) => l.length);
  // высота строки — по самой высокой формуле в ней (дроби не раздувают весь абзац)
  const lhs = ls.map((l) => Math.max(size * 1.5, ...l.filter((t) => t.img).map((t) => t.h * ex * 1.25)));
  return { lines: ls, size, ex, sp, weight, lhs, total: lhs.reduce((a, b) => a + b, 0) };
}
function draw(x, L, y0, color) {
  x.fillStyle = color; x.font = `${L.weight} ${L.size}px ${F}`; x.textBaseline = 'alphabetic'; x.textAlign = 'left';
  let y = y0;
  L.lines.forEach((ln, i) => {
    let cx = PAD + 24; const base = y + (L.lhs[i] - L.size * 1.5) / 2 + L.size * 1.15; y += L.lhs[i];
    ln.forEach((t, k) => { if (t.glue && k) cx -= L.sp; if (t.img) { const h = t.h * L.ex; x.drawImage(t.img, cx, base - h - t.va * L.ex, t.pw, h); } else x.fillText(t.w, cx, base); cx += t.pw + L.sp; });
  });
  return y0 + L.total;
}
// рисунок задачи (SVG сайта) — подставляем цвета вместо CSS-переменных
const FIG = { 'g-grid': 'stroke="#d9dce8" stroke-width="1"', 'g-axis': 'stroke="#141a2e" stroke-width="1.4"', 'g-line': 'stroke="#6d4dff" stroke-width="2.6" fill="none"', 'g-pt': 'fill="#ffffff" stroke="#141a2e" stroke-width="1.6"' };
async function figure(svg) {
  // Skia не поддерживает CSS-классы — переводим их в атрибуты
  let s = svg.replace(/<svg([^>]*?)style="[^"]*"/, '<svg$1').replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg" width="440" height="440"');
  s = s.replace(/class="([^"]+)"/g, (m, c) => c.split(' ').map((k) => FIG[k] || '').join(' '))
    .replace(/<text/g, '<text font-family="ArsSans" font-size="12" fill="#141a2e"')
    .replace(/var\(--[a-z-]+\)/g, '#141a2e').replace(/currentColor/g, '#141a2e');
  try { return await loadImage(Buffer.from(s)); } catch (e) { return null; }
}
function rrect(x, X, Y, w, h, r) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); }

// t: {n, topic, type, q, svg}; o: {title, foot} | {result:{ok, answer, sol, hint}}
async function renderTask(t, o = {}) {
  const probe = createCanvas(W, 10).getContext('2d');
  const qT = await tokens(t.q, C.ink);
  const qL = layout(probe, qT, 40, W - 2 * PAD - 48);
  const fig = t.svg ? await figure(t.svg) : null;
  let sL = null, hL = null;
  if (o.result) {
    sL = layout(probe, await tokens(o.result.sol || '', C.ink), 32, W - 2 * PAD - 48);
    if (o.result.hint) hL = layout(probe, await tokens(o.result.hint, '#ffd9a0'), 30, W - 2 * PAD - 48);
  }
  let H = 150 + 70 + qL.total + (fig ? 480 : 0) + 60;
  if (o.result) H += 140 + (hL ? hL.total + 40 : 0) + sL.total + 40;
  H += 90;
  const cv = createCanvas(W, Math.ceil(H)); const x = cv.getContext('2d');
  x.fillStyle = C.bg; x.fillRect(0, 0, W, H);
  const g = x.createRadialGradient(W * 0.1, 0, 0, W * 0.1, 0, W * 0.9); g.addColorStop(0, 'rgba(124,92,255,.45)'); g.addColorStop(1, 'rgba(11,16,32,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  // шапка
  const lg = x.createLinearGradient(PAD, 40, PAD + 72, 112); lg.addColorStop(0, '#7c5cff'); lg.addColorStop(1, '#00c2ff'); x.fillStyle = lg; rrect(x, PAD, 40, 72, 72, 18); x.fill();
  x.fillStyle = '#fff'; x.font = `bold 46px ${F}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('∑', PAD + 36, 78);
  x.textAlign = 'left'; x.font = `bold 40px ${F}`; x.fillText('Arsinus', PAD + 92, 78);
  x.textAlign = 'right'; x.fillStyle = C.muted; x.font = `30px ${F}`; x.fillText(o.title || `Задание ${t.n}`, W - PAD, 78);
  // карточка задачи
  let y = 150;
  const cardH = 70 + qL.total + (fig ? 480 : 0) + 30;
  x.fillStyle = C.card; rrect(x, PAD, y, W - 2 * PAD, cardH, 28); x.fill();
  x.fillStyle = C.muted; x.font = `bold 26px ${F}`; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
  const head = `ЗАДАНИЕ ${t.n} · ${String(t.topic || '').toUpperCase()}${t.type ? ' · ' + String(t.type).toUpperCase() : ''}`;
  let hs = 26; while (x.measureText(head).width > W - 2 * PAD - 48 && hs > 16) { hs -= 1; x.font = `bold ${hs}px ${F}`; }
  x.fillText(head, PAD + 24, y + 48);
  y = draw(x, qL, y + 70, C.ink);
  if (fig) { x.fillStyle = '#fff'; rrect(x, (W - 460) / 2, y + 10, 460, 460, 20); x.fill(); x.drawImage(fig, (W - 440) / 2, y + 20, 440, 440); y += 480; }
  y = 150 + cardH + 40;
  if (o.result) {
    const r = o.result; x.fillStyle = r.ok ? 'rgba(47,210,122,.16)' : 'rgba(255,92,114,.16)';
    const bh = 120 + (hL ? hL.total + 40 : 0) + sL.total + 20;
    rrect(x, PAD, y, W - 2 * PAD, bh, 28); x.fill();
    x.fillStyle = r.ok ? C.ok : C.bad; x.font = `bold 52px ${F}`; x.fillText(r.ok ? '✓ Верно!' : `Ответ: ${r.answer}`, PAD + 24, y + 72);
    y += 110;
    if (hL) { y = draw(x, hL, y, '#ffd9a0') + 30; }
    x.fillStyle = C.muted; x.font = `bold 26px ${F}`; x.fillText('РЕШЕНИЕ', PAD + 24, y + 6); y += 16;
    y = draw(x, sL, y, C.ink) + 40;
  }
  x.fillStyle = C.muted; x.font = `28px ${F}`; x.textAlign = 'center';
  x.fillText(o.foot || (o.result ? 'Ещё задачи и пробники — arsmath.ru' : 'Пришли ответ числом в ответ на это сообщение'), W / 2, H - 40);
  return cv.encode('png');
}
module.exports = { renderTask };
