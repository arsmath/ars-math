# Справочные материалы в фирменном стиле: python3 theory/restyle.py
# Берёт исходники theory/spravka-src/NN.pdf (как их сделал автор в Word) и пересобирает:
# шапка, тематическая подсказка, навигация,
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
LOGO = open(os.path.join(D, 'mark.png'), 'rb').read()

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


TIPS = {
    0:'Проверь, при каких значениях определены обе части формулы.',
    1:'Вписанный угол равен половине градусной меры дуги, на которую он опирается.',
    2:'Координаты вектора получаем вычитанием координат начала из координат конца.',
    3:'При подобии длины меняются в k раз, площади в k² раз, объёмы в k³ раз.',
    4:'Для отношения числа подходящих исходов к общему нужны равновероятные исходы.',
    6:'После возведения в квадрат проверь корни в исходном уравнении.',
    7:'Квадратный корень из квадрата числа равен его модулю.',
    8:'Положительная производная на интервале означает возрастание функции на нём.',
    9:'Перед подстановкой приведи все величины к единицам из условия.',
    10:'При совместной работе складываются производительности участников.',
    11:'Проверь найденные коэффициенты по ещё одной точке графика.',
    12:'Для экстремальных значений на отрезке проверь также оба его конца.',
    13:'При отборе корней проверь концы промежутка и ограничения исходного уравнения.',
    14:'Для угла между прямыми возьми модуль косинуса угла между направляющими векторами.',
    15:'При умножении неравенства на отрицательное число знак меняется на противоположный.',
    16:'Разделяй остаток долга до начисления процентов и остаток после платежа.',
    17:'Равные вписанные углы на одну хорду обоснуй тем, что они опираются на одну дугу.',
    19:'Для доказательства максимума нужны верхняя оценка и пример, на котором она достигается.',
}


EXAMPLES = {
    0:'Для дроби сначала исключи нули знаменателя. Например, при x = 3 дробь 1/(x − 3) не определена.',
    1:'При катетах 6 и 8 гипотенуза равна 10, а медиана к ней равна 5.',
    2:'Из A(−2; 3) в B(4; 1) сдвиг на 6 вправо и на 2 вниз. Координаты вектора AB равны (6; −2).',
    3:'Ребро куба увеличили вдвое. Площадь поверхности выросла в 4 раза, объём в 8 раз.',
    4:'У честного кубика три чётные грани из шести. Вероятность чётного результата равна 3/6 = 0,5.',
    6:'Если квадратный корень равен x − 2, сразу требуем x ≥ 2. Иначе правая часть отрицательна.',
    7:'При x = −5 модуль x равен 5. Арифметический квадратный корень из 25 тоже равен 5.',
    8:'Если производная меняет знак с плюса на минус, в этой точке непрерывная функция имеет максимум.',
    9:'Для скорости в м/с переведи километры в метры, а часы в секунды. 72 км/ч = 72 : 3,6 = 20 м/с.',
    10:'По отдельности работу выполняют за 6 и 3 часа. Вместе за час сделают 1/6 + 1/3 = 1/2, всего за 2 часа.',
    11:'Прямая через (0; 2) и (3; 8) имеет наклон (8 − 2) : 3 = 2. Подстановка даёт 8 = 2 · 3 + 2.',
    12:'Для квадрата x на отрезке от −2 до 1 минимум равен 0 при x = 0, максимум равен 4 при x = −2.',
    13:'На отрезке от 0° до 360° синус равен нулю трижды. В ответ входят 0°, 180° и 360°.',
    14:'Если направляющие векторы образуют угол 120°, угол между прямыми равен 180° − 120° = 60°.',
    15:'Из −2x > 6 получаем x < −3. Подставь −4 для проверки. Получится 8 > 6.',
    16:'Долг 100 000 после начисления 10 % стал 110 000. После платежа 30 000 осталось 80 000.',
    17:'Если вершины лежат по разные стороны хорды, вписанные углы на эту хорду в сумме дают 180°.',
    19:'Для целых x и y с суммой 10 произведение не больше 25, так как (x − y)² ≥ 0. При x = y = 5 оно равно 25.'
}
# Pair a local rule with a worked example on each geometry sheet.
LOCAL = {
 (1,0):('Медиана прямоугольного треугольника, проведённая к гипотенузе, равна её половине.',EXAMPLES[1]),
 (1,1):('В равностороннем треугольнике центр делит высоту в отношении 2 к 1 от вершины.','Высота равна 9. Радиус описанной окружности равен 6, вписанной равен 3.'),
 (1,2):(TIPS[1],'Если дуга AB без вершины C равна 120°, то вписанный угол ACB равен 60°.'),
 (3,1):('Объём пирамиды равен трети произведения площади основания на высоту.','Площадь основания 18, высота 5. Объём равен 18 · 5 : 3 = 30.'),
 (3,3):('Правильный шестиугольник разбивается из центра на шесть равносторонних треугольников.','Если площадь шестиугольника равна 42, площадь каждого такого треугольника равна 7.'),
 (17,0):('Внешний угол треугольника равен сумме двух внутренних углов, не смежных с ним.','Если внешний угол равен 115°, а один из этих двух углов равен 48°, то второй равен 67°.'),
 (17,1):('Биссектриса внутреннего угла делит противоположную сторону пропорционально прилежащим сторонам.','Если AB : AC = 2 : 3 и AD — биссектриса, то BD : DC = 2 : 3. При BC = 15 получаем BD = 6 и DC = 9.'),
 (17,2):('Диагонали параллелограмма точкой пересечения делятся пополам.','Диагонали AC и BD пересекаются в O. Если AO = 7 и BO = 5, то AC = 14 и BD = 10.'),
 (17,3):('Сумма внутренних углов выпуклого многоугольника с n сторонами равна (n − 2) · 180°.','Для шестиугольника получаем 720°. У правильного шестиугольника каждый угол равен 120°.')
}


def recolor_stream(s):
    for a, b in RECOLOR:
        # после очистки файла числа пишутся без нуля впереди: .204 вместо 0.204
        pat = r'\s+'.join('0?' + re.escape(v.lstrip('0')) if v.startswith('0.') else re.escape(v) for v in a.split())
        s = re.sub(r'(?<![\d.])' + pat + r'\s+(rg|RG)\b', b + r' \1', s)
    # чёрные рамки таблиц
    s = re.sub(r'(?<![\d.])0 g\b', '0.067 0.184 0.251 rg', s)
    s = re.sub(r'(?<![\d.])0 G\b', '0.067 0.184 0.251 RG', s)
    return s


def equilateral(out,kind):
    # Rebuild the diagram in the old cell without touching the typeset formula.
    start,end = [(63,306),(63,306),(32,274),(32,265)][kind]
    with fitz.open() as tile:
        pg=tile.new_page(width=319,height=end-start)
        pg.insert_font(fontname='msb',fontfile=F_SB)
        def label(x,y,t):
            pg.insert_text((x,y),t,fontname='msb',fontsize=20,color=PEN)
        x=159
        a=184 if kind==3 else 222
        y=12
        h=a*math.sqrt(3)/2
        base=y+h
        cy=y+2*h/3
        pg.draw_polyline([(x,y),(x-a/2,base),(x+a/2,base),(x,y)],color=INK,width=3)
        label(x-86,y+h/2,'a')
        label(x+72,y+h/2,'a')
        label(x-6,base+23,'a')
        for side in (-1,1):
            mid=x+side*a/4
            pg.draw_line((mid-6,y+h/2+side*3.464),(mid+6,y+h/2-side*3.464),color=INK,width=2)
        if kind==0:
            label(x-17,y+68,'60°')
            label(x-73,base-10,'60°')
            label(x+40,base-10,'60°')
        elif kind==1:
            pg.draw_line((x,y),(x,base),color=PEN,width=2)
            pg.draw_polyline([(x,base-13),(x+13,base-13),(x+13,base)],color=PEN,width=2)
            label(x+10,cy,'h')
        else:
            r=h/3 if kind==2 else 2*h/3
            pg.draw_circle((x,cy),r,color=PEN,width=2)
            pg.draw_circle((x,cy),3,color=INK,fill=INK)
            pg.draw_line((x,cy),(x,base if kind==2 else y),color=PEN,width=2)
            label(x+9,cy+35 if kind==2 else cy-18,'r' if kind==2 else 'R')
        out[start:end,1:320]=np.frombuffer(pg.get_pixmap().samples,dtype=np.uint8).reshape(-1,319,3)


def circle_tile(out, index):
    # Reuse the exact constructions from the long course in the legacy table cells.
    import xml.etree.ElementTree as ET
    from pathlib import Path
    html = (Path(D)/'src/01-full.html').read_text(encoding='utf8')
    heading = ['Вписанный угол','Центральный угол','Касательная','Отрезки касательных',
               'Касательная и хорда','Описанный четырёхугольник','Вписанный четырёхугольник'][index]
    fragment=html.split('<h4>'+heading+'</h4>',1)[1]
    svg=ET.fromstring(re.search(r'<svg.*?</svg>',fragment,re.S).group())
    top,bottom=[(32,270),(32,270),(32,255),(63,301),(63,301),(63,300),(63,300)][index]
    x,y,w,h=map(float,svg.attrib['viewBox'].split())
    labels=svg.findall('text')
    for el in labels:
        svg.remove(el)
    svg.attrib={'width':str(w),'height':str(h),'viewBox':svg.attrib['viewBox'],'xmlns':'http://www.w3.org/2000/svg'}
    data=ET.tostring(svg).replace(b'#5b3df5',b'#00796e').replace(b'#1b1a3a',b'#112f40')
    with fitz.open(stream=data,filetype='svg') as art, fitz.open() as tile, fitz.open(stream=art.convert_to_pdf(),filetype='pdf') as vec:
        pg=tile.new_page(width=318,height=bottom-top)
        k=min(318/w,(bottom-top)/h)
        left=(318-k*w)/2
        up=(bottom-top-k*h)/2
        pg.show_pdf_page(pg.rect,vec,0)
        font=fitz.Font(fontfile=F_XB)
        pg.insert_font(fontname='bold',fontfile=F_XB)
        for el in labels:
            label=el.text
            if index==4 and label=='60°': label='α'
            px=left+(float(el.get('x'))-x)*k
            py=up+(float(el.get('y'))-y)*k
            pg.insert_text((px-font.text_length(label,fontsize=7*k)/2,py),label,fontsize=7*k,fontname='bold',color=INK)
        out[top:bottom,2:320]=np.frombuffer(pg.get_pixmap().samples,dtype=np.uint8).reshape(-1,318,3)


def secants(out,index):
    start,end=[(63,305),(32,272),(32,272)][index]
    with fitz.open() as tile:
        pg=tile.new_page(width=318,height=end-start)
        pg.insert_font(fontname='bold',fontfile=F_XB)
        cx,cy,r=195,116,82
        pg.draw_circle((cx,cy),r,color=INK,width=3)
        def label(x,y,t):
            pg.insert_text((x,y),t,fontname='bold',fontsize=21,color=INK)
        def segment(a,b,c=PEN):
            pg.draw_line(a,b,color=c,width=3)
            for point in (a,b):
                pg.draw_circle(point,4,fill=INK,color=None)
        if index==0:
            a=(31,198)
            segment(a,(cx,198))
            segment(a,(cx+2*r/math.sqrt(5),cy-r/math.sqrt(5)))
            pg.draw_circle((cx-2*r/math.sqrt(5),cy+r/math.sqrt(5)),4,fill=INK,color=None)
            label(15,225,'A')
            label(94,149,'B')
            label(275,70,'C')
            label(188,225,'D')
        elif index==1:
            a=(29,116)
            slope=.3
            root=math.sqrt((1+slope**2)*r*r-(cx-a[0])**2*slope**2)
            near,far=[(cx-a[0]+v)/(1+slope**2) for v in (-root,root)]
            for sign in (-1,1):
                segment(a,(a[0]+far,cy+sign*slope*far))
                pg.draw_circle((a[0]+near,cy+sign*slope*near),4,fill=INK,color=None)
            for x,y,t in [(6,124,'A'),(101,78,'B'),(265,45,'C'),(101,171,'D'),(265,201,'E')]:
                label(x,y,t)
        else:
            dx,dy=math.sqrt(r*r-20**2),math.sqrt(r*r-25**2)
            segment((cx-dx,96),(cx+dx,96))
            segment((170,cy-dy),(170,cy+dy),(.72,.34,.02))
            pg.draw_circle((170,96),4,fill=INK,color=None)
            for x,y,t in [(141,87,'a'),(216,87,'b'),(148,145,'c'),(181,69,'d')]:
                label(x,y,t)
        out[start:end,2:320]=np.frombuffer(pg.get_pixmap().samples,dtype=np.uint8).reshape(-1,318,3)


def correct_triangle(pix, out):
    key = hashlib.sha256(pix.samples).hexdigest()
    circles=['bc751397a9177f26','8d6491b7aec31408','8814e5ea420a20cc','36ec6cd2ad624d2b',
             'd1926fc85c88aef0','bf9e7f4789e47745','af8f4da394e44469']
    extra=['0e014c8f48e207fe','efcf52355a2adc22','a70e1fe56bb35b34']
    if key[:16] in extra:
        return secants(out,extra.index(key[:16]))
    if key[:16] in circles:
        return circle_tile(out,circles.index(key[:16]))
    kinds=['0e7a1efcdd267ee8','f67498ca0ffdeaa1','d4ad05c4d7ef583d','46183e4b59075b31']
    if key[:16] in kinds:
        return equilateral(out,kinds.index(key[:16]))
    if key.startswith('00de0f55ac625e0e'):
        with fitz.open() as tile:
            pg=tile.new_page(width=319,height=104)
            pg.insert_font(fontname='msb',fontfile=F_SB)
            for i,line in enumerate(['Проведённые к основанию','высота, биссектриса','и медиана совпадают.']):
                pg.insert_text((6,26+29*i),line,fontname='msb',fontsize=19,color=INK)
            out[262:366,1:320]=np.frombuffer(pg.get_pixmap().samples,dtype=np.uint8).reshape(-1,319,3)
        return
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

    tr = lambda r: fitz.Rect(X0 + r.x0 * s, Y0 + r.y0 * s, X0 + r.x1 * s, Y0 + r.y1 * s)
    label = ('по всем заданиям' if not nums else
             ('к заданиям ' + ' и '.join(map(str, nums)) if len(nums) > 1 else f'к заданию {nums[0]}'))
    total = len(src)
    for pno in range(total):
        pg = doc.new_page(width=W, height=H)
        # Page one already reserves space for the original Word heading.
        s = 0.931 if pno == 0 else 0.883
        X0, Y0 = (W - W * s) / 2, 39 if pno == 0 else 79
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
        pg.draw_rect((0,0,W,45),fill=INK,color=None)
        pg.insert_image((24,6,57,39),stream=LOGO)
        pg.insert_text((64,29),'arsinus.',fontname='mxb',fontsize=18,color=PAPER)
        pg.insert_link(dict(kind=fitz.LINK_URI,uri='https://t.me/arsmath_bot',**{'from':fitz.Rect(22,4,144,41)}))
        mint=(.53,.93,.84)
        gold=(1,.81,.45)
        for t in range(4):
            x=212+t*34
            pg.draw_bezier((x,22),(x+11,22-17*(-1)**t),(x+23,22-17*(-1)**t),(x+34,22),color=mint,width=1.5)
        pg.draw_circle((297,9.25),2.6,fill=gold,color=None)
        topic=TOPICS.get(nums[0]) if nums else 'Сводный справочник'
        part='ЗАДАНИЯ ' + ' И '.join(map(str,nums)) if len(nums)>1 else 'ЗАДАНИЕ '+str(nums[0]) if nums else 'ЕГЭ   /   ПРОФИЛЬ'
        for text,size,y,c in [(part,8,17,mint),(topic,13,34,PAPER)]:
            pg.insert_text((W-24-fx.text_length(text,fontsize=size),y),text,fontname='mxb',fontsize=size,color=c)
        fs = fitz.Font(fontfile=F_SB)
        pg.draw_rect((0,45,W,65),fill=(1,.95,.84),color=None)
        pg.insert_text((24,58),'Главное',fontname='mxb',fontsize=9,color=(.45,.24,.05))
        number=nums[0] if nums else 0
        tip,example=LOCAL.get((number,pno),(TIPS[number],EXAMPLES[number]))
        pg.draw_rect((0,65,W,82),fill=(.9,.97,.96),color=None)
        pg.insert_text((24,77),'Пример',fontname='mxb',fontsize=9,color=PEN)
        pg.insert_text((78,77),example,fontname='msb',fontsize=min(9.3,485/fs.text_length(example,fontsize=1)),color=INK)
        pg.insert_text((78,58),tip,fontname='msb',fontsize=min(9.3,485/fs.text_length(tip,fontsize=1)),color=INK)
        # PDF viewers that support internal links allow moving between sheets.
        pg.draw_line((25,818),(W-25,818),color=(.76,.84,.85),width=.6)
        for x,text,url in [(25,'Тренажёр','arsmath_bot'),(100,'Разборы','arsmath'),(164,'Занятия с Арсением','snmbound')]:
            pg.insert_text((x,833),text,fontname='mxb',fontsize=8.5,color=PEN)
            pg.insert_link({'kind':fitz.LINK_URI,'uri':'https://t.me/'+url,'from':fitz.Rect(x,820,x+fx.text_length(text,fontsize=8.5),840)})
        pg.insert_text((492,833),f'{pno+1}  /  {total}',fontname='mxb',fontsize=8.5,color=INK)
        pg.draw_line((310,830),(410,830),color=(.83,.89,.92),width=3)
        pg.draw_line((310,830),(310+100*(pno+1)/total,830),color=PEN,width=3)
    for i,pg in enumerate(doc):
        for x,text,target in [(443,'Назад',i-1),(535,'Далее',i+1)]:
            if 0<=target<total:
                pg.insert_text((x,833),text,fontname='mxb',fontsize=8.5,color=PEN)
                pg.insert_link({'kind':fitz.LINK_GOTO,'page':target,'from':fitz.Rect(x-4,819,x+39,840),'to':fitz.Point(0,0)})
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
