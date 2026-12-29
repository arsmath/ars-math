# Справочные материалы в фирменном стиле: python3 theory/restyle.py
# Берёт исходники theory/spravka-src/NN.pdf (как их сделал автор в Word) и пересобирает:
# фон в клетку, фирменные цвета (тёмно-синий текст, жёлтые разделы, лавандовые подписи),
# заголовки шрифтом Manrope, логотип Arsinus и подвал со ссылкой на автора.
# Результат: public/theory/spravka-NN.pdf и public/theory/spravka.json (его читает build.py).
import json, os, re, hashlib, math
import numpy as np
import pymupdf as fitz

D = os.path.dirname(os.path.abspath(__file__))
SRC, OUT = os.path.join(D, 'spravka-src'), os.path.join(D, '..', 'public', 'theory')
F_XB = os.path.join(D, 'fonts', 'Manrope-ExtraBold.ttf')
F_SB = os.path.join(D, 'fonts', 'Manrope-SemiBold.ttf')
F_HAND = os.path.join(D, 'fonts', 'Caveat-Bold.ttf')
LOGO = open(os.path.join(D, 'arsinus-logo.png'), 'rb').read()

INK = (.067,.184,.251)
MUTED = (.25,.36,.41)
PEN = (0,.43,.39)
YEL = (.68,.94,.87)
PAPER = (1,1,1)
RECOLOR = [('0.204 0.196 0.204', '0.067 0.184 0.251'),   # тёмно-серый текст и линии → тёмно-синий
           ('0.922 0.969 1', '0.64 0.93 0.86'),             # голубые полосы разделов → жёлтые
           ('0.996 1 0.906', '0.89 0.96 0.95')]         # бледно-жёлтые подписи → лавандовые

TOPICS = {1: 'Планиметрия', 2: 'Векторы', 3: 'Стереометрия', 4: 'Теория вероятностей', 6: 'Уравнения', 7: 'Вычисления',
          8: 'Производная', 9: 'Прикладные задачи', 10: 'Текстовые задачи', 11: 'Графики функций', 12: 'Исследование функции',
          13: 'Уравнения', 14: 'Стереометрия', 15: 'Неравенства', 16: 'Экономическая задача', 17: 'Планиметрия', 19: 'Теория чисел'}


def recolor_stream(s):
    for a, b in RECOLOR:
        # после очистки файла числа пишутся без нуля впереди: .204 вместо 0.204
        pat = r'\s+'.join('0?' + re.escape(v.lstrip('0')) if v.startswith('0.') else re.escape(v) for v in a.split())
        s = re.sub(r'(?<![\d.])' + pat + r'\s+(rg|RG)\b', b + r' \1', s)
    # чёрные рамки таблиц
    s = re.sub(r'(?<![\d.])0 g\b', '0.067 0.184 0.251 rg', s)
    s = re.sub(r'(?<![\d.])0 G\b', '0.067 0.184 0.251 RG', s)
    return s


def correct_triangle(pix, out):
    key = hashlib.sha256(pix.samples).hexdigest()
    angle = key == '72f1bd7b30e7432a35b5442aac16bb13521b9a5bd2024faee40460fcd470174f'
    if not angle and key != 'bd5a0b91abf25aedfbe07d1b31e8ae51f75d706cfa0d1df1319917ec1093dbfd':
        return
    with fitz.open() as tile:
        pg = tile.new_page(width=320, height=190 if angle else 249)
        pg.insert_font(fontname='msb',fontfile=F_SB)
        def label(x,y,t):
            pg.insert_text((x,y),t,fontname='msb',fontsize=23,color=PEN)
        x,y,w = (44,173,254) if angle else (46,201,245)
        top = y-w/math.sqrt(3) if angle else 23
        pg.draw_polyline([(x,top),(x,y),(x+w,y),(x,top)],width=3,color=INK)
        pg.draw_polyline([(x,y-16),(x+16,y-16),(x+16,y)],width=2,color=PEN)
        if angle:
            pg.draw_line((x,y),(x,top),color=PEN,width=4)
            pg.draw_polyline([(x+w-44*math.cos(i*math.pi/180),y-44*math.sin(i*math.pi/180)) for i in range(31)],color=PEN,width=3)
            label(16,111,'a')
            label(180,88,'2a')
            label(174,158,'30°')
        else:
            label(15,35,'A')
            label(287,232,'B')
            label(20,232,'C')
        out[63:63+int(pg.rect.height),1:321] = np.frombuffer(pg.get_pixmap().samples,dtype=np.uint8).reshape(-1,320,3)


def recolor_image(pix):
    """Картинки-ячейки: бледно-жёлтые плашки → лавандовые, серо-чёрный текст и линии → тёмно-синие."""
    a = np.frombuffer(pix.samples, dtype=np.uint8).reshape(pix.height, pix.width, pix.n)[:, :, :3].astype(np.int16)
    out = a.copy()
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    grey = (np.abs(r - g) < 10) & (np.abs(g - b) < 10)
    t = np.clip((255 - (r + g + b) / 3) / 203.0, 0, 1)[..., None]       # 0 — белый, 1 — тёмный
    ink = np.array([17, 47, 64]); white = np.array([255, 255, 255])
    out[grey] = (white * (1 - t) + ink * t)[grey]
    yel = (np.abs(r - 254) < 6) & (np.abs(g - 255) < 6) & (np.abs(b - 231) < 10)
    out[yel] = [227, 245, 242]
    out = np.clip(out, 0, 255).astype(np.uint8)
    correct_triangle(pix, out)
    return fitz.Pixmap(fitz.csRGB, pix.width, pix.height, out.tobytes(), False)


def build(name):
    src = fitz.open(os.path.join(SRC, name + '.pdf'))
    nums = [int(x) for x in re.findall(r'\d+', name)] if name != '00' else []
    # 1) убираем старый значок (YouTube, VK, аватар) в правом верхнем углу первой страницы
    p0 = src[0]
    badge = [i for i in p0.get_image_info(xrefs=True) if i['bbox'][3] < 50 and i['bbox'][0] > 470]
    if badge:
        p0.add_redact_annot(fitz.Rect(min(i['bbox'][0] for i in badge) - 2, 8, 590, 50))
    # 2) запоминаем заголовки (их наберём заново шрифтом Manrope) и вырезаем старый текст
    heads, title = [], None
    for pno, p in enumerate(src):
        for b in p.get_text('dict')['blocks']:
            for l in b.get('lines', []):
                for s in l['spans']:
                    if 'myriad' not in s['font'].lower().replace(' ', '') or not s['text'].strip():
                        continue
                    r = fitz.Rect(s['bbox'])
                    if 'видеокурс' in s['text']:      # старые ссылки на видеокурс (курс больше не продаётся) → «Пример»
                        p.add_redact_annot(r)
                        heads.append((pno, r, 'Пример'))
                        continue
                    if s['size'] > 18:
                        title = (pno, r)
                    elif s['size'] >= 12:
                        heads.append((pno, r, s['text'].strip()))
                    else:
                        continue
                    p.add_redact_annot(r)
    for p in src:
        p.apply_redactions(images=fitz.PDF_REDACT_IMAGE_REMOVE if p.number == 0 else fitz.PDF_REDACT_IMAGE_NONE,
                           graphics=fitz.PDF_REDACT_LINE_ART_NONE)
    # 3) перекрашиваем векторную часть и картинки
    done = set()
    for p in src:
        for x in p.get_contents():
            src.update_stream(x, recolor_stream(src.xref_stream(x).decode('latin1')).encode('latin1'))
        for im in p.get_images(full=True):
            x = im[0]
            if x in done:
                continue
            done.add(x)
            pix = fitz.Pixmap(src, x)
            if pix.n - pix.alpha < 3:
                pix = fitz.Pixmap(fitz.csRGB, pix)
            p.replace_image(x, pixmap=recolor_image(pix))
    # 4) собираем новые страницы: клетка, исходник чуть меньше, заголовки, подвал
    doc = fitz.open()
    W, H = 595.3, 841.9
    s = 0.95
    X0, Y0 = (W - W * s) / 2, 10
    tr = lambda r: fitz.Rect(X0 + r.x0 * s, Y0 + r.y0 * s, X0 + r.x1 * s, Y0 + r.y1 * s)
    label = ('по всем заданиям' if not nums else
             ('к заданиям ' + ' и '.join(map(str, nums)) if len(nums) > 1 else f'к заданию {nums[0]}'))
    total = len(src)
    for pno in range(total):
        pg = doc.new_page(width=W, height=H)
        sh = pg.new_shape()
        sh.draw_rect(pg.rect); sh.finish(fill=PAPER, color=None)
        step = 17.0
        pg.draw_rect((0,0,W,5),fill=PEN,color=None)
        pg.show_pdf_page(fitz.Rect(X0, Y0, X0 + W * s, Y0 + H * s), src, pno)
        pg.insert_font(fontname='mxb', fontfile=F_XB)
        pg.insert_font(fontname='msb', fontfile=F_SB)
        pg.insert_font(fontname='hand', fontfile=F_HAND)
        fx = fitz.Font(fontfile=F_XB)
        # заголовки разделов
        for hp, r, text in heads:
            if hp != pno:
                continue
            R = tr(r)
            size = 9 if text == 'Пример' else 10.5
            wdt = fx.text_length(text, fontsize=size)
            room = W - 2 * X0 - 8
            if wdt > room:
                size *= room / wdt; wdt = fx.text_length(text, fontsize=size)
            cx = (R.x0 + R.x1) / 2
            x0 = cx - wdt / 2 if len(text) > 2 else R.x0
            pg.insert_text((x0, R.y1 - 2.2 * s), text, fontname='mxb', fontsize=size, color=INK)
        # шапка первой страницы
        if pno == 0:
            base = Y0 + 47 * s
            x0 = X0 + 14 * s
            t1 = 'Справочные материалы '
            sz = 19
            w1 = fx.text_length(t1, fontsize=sz)
            w2 = fx.text_length(label, fontsize=sz)
            sh = pg.new_shape()
            sh.draw_rect(fitz.Rect(x0 + w1 - 2, base - 8, x0 + w1 + w2 + 2, base + 2.5))
            sh.finish(fill=YEL, color=None); sh.commit()
            pg.insert_text((x0, base), t1, fontname='mxb', fontsize=sz, color=INK)
            pg.insert_text((x0 + w1, base), label, fontname='mxb', fontsize=sz, color=INK)
            pg.insert_text((W-100,base),'arsinus.',fontname='mxb',fontsize=17,color=PEN)
        # подвал
        fy = H - 13
        left = 'Arsinus · справочные материалы ' + label
        right = f'Занятия с Арсением · t.me/snmbound · {pno + 1} / {total}'
        fs = fitz.Font(fontfile=F_SB)
        pg.insert_text((X0 + 14 * s, fy), left, fontname='msb', fontsize=7, color=MUTED)
        rw = fs.text_length(right, fontsize=7)
        rx = W - X0 - 14 * s - rw
        pg.insert_text((rx, fy), right, fontname='msb', fontsize=7, color=MUTED)
        lx = rx + fs.text_length('Занятия с Арсением · ', fontsize=7)
        pg.insert_link({'kind': fitz.LINK_URI, 'uri': 'https://t.me/snmbound',
                        'from': fitz.Rect(lx, fy - 7, lx + fs.text_length('t.me/snmbound', fontsize=7), fy + 2)})
    title_txt = 'Справочные материалы ' + label
    doc.set_metadata({'title': title_txt, 'author': 'Arsinus', 'creator': 'Arsinus', 'producer': 'Arsinus', 'subject': 'ЕГЭ, профильная математика'})
    fn = 'spravka-' + ('vse' if not nums else '-'.join(f'{n:02d}' for n in nums)) + '.pdf'
    doc.subset_fonts()
    doc.save(os.path.join(OUT, fn), garbage=4, deflate=True)
    kb = round(os.path.getsize(os.path.join(OUT, fn)) / 1024)
    topic = TOPICS.get(nums[0], '') if nums else 'Все формулы в одном файле'
    return [{'n': n, 'title': topic, 'file': fn, 'pages': total, 'kb': kb, 'kind': 'spravka'} for n in (nums or [0])]


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    index = []
    for f in sorted(os.listdir(SRC)):
        if f.endswith('.pdf'):
            items = build(f[:-4])
            index += items
            print(f'  {f} → {items[0]["file"]} ({items[0]["pages"]} стр., {items[0]["kb"]} КБ)')
    json.dump(index, open(os.path.join(OUT, 'spravka.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('готово: public/theory/spravka.json, файлов:', len({i['file'] for i in index}))
