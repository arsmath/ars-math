"""Схематичные чертежи к заданиям №1 (планиметрия) и №3 (стереометрия).
fig(n, grp, q) -> svg-строка или None. Чертёж строится по группе и тексту условия:
буквы вершин, биссектрисы/высоты/медианы, средние линии, касательные и т. п.
Цвета через currentColor и var(--pen), чтобы работало в тёмной теме."""
import math, re
from svg_layout import polish_svg

PEN = 'var(--pen,#7c5cff)'


class Fig:
    def __init__(s):
        s.P = {}        # имя -> (x, y) в координатах модели (y вверх)
        s.items = []    # примитивы
        s.lab = {}      # имя -> направление подписи (или None = от центра)
        s.cen = None
        s.drawn = set()
        s.polys = []

    def pt(s, name, p, show=True, d=None):
        s.P[name] = p
        if show: s.lab[name] = d
        return p

    def seg(s, a, b, dash=False, pen=False):
        if isinstance(a, str) and isinstance(b, str):
            k = frozenset((a, b))
            if k in s.drawn: return
            s.drawn.add(k)
        a = s.P.get(a, a); b = s.P.get(b, b)
        s.items.append(('seg', a, b, dash, pen))

    def poly(s, names, dash=False, pen=False, close=True):
        if all(isinstance(n, str) for n in names): s.polys.append(list(names))
        ps = [s.P.get(n, n) for n in names]
        for i in range(len(ps) - (0 if close else 1)):
            s.items.append(('seg', ps[i], ps[(i + 1) % len(ps)], dash, pen))

    def path(s, pts, dash=False, pen=False, fill=False):
        s.items.append(('path', pts, dash, pen, fill))

    def circ(s, c, r, n=72):
        s.path([(c[0] + r * math.cos(2 * math.pi * i / n), c[1] + r * math.sin(2 * math.pi * i / n)) for i in range(n + 1)])

    def dot(s, p, pen=False):
        s.items.append(('dot', s.P.get(p, p), pen))

    def angle(s, v, a, b, label='', pen=False):
        s.items.append(('arc', s.P[v], s.P[a], s.P[b], label, pen))

    def tick(s, a, b, k=1):
        s.items.append(('tick', s.P[a], s.P[b], k))

    def note(s, a, b, text):
        s.items.append(('note', s.P[a], s.P[b], text))

    def right(s, v, a, b, k=0.16):
        v, a, b = (s.P.get(x, x) for x in (v, a, b))
        u = _unit(_sub(a, v)); w = _unit(_sub(b, v))
        p1 = _add(v, _mul(u, k)); p3 = _add(v, _mul(w, k)); p2 = _add(p1, _mul(w, k))
        s.items.append(('path', [p1, p2, p3], False, False, False))

    def svg(s, label='Чертёж'):
        pts = list(s.P.values())
        for it in s.items:
            if it[0] == 'seg': pts += [it[1], it[2]]
            elif it[0] == 'path': pts += it[1]
            elif it[0] == 'dot': pts.append(it[1])
        x0 = min(p[0] for p in pts); x1 = max(p[0] for p in pts)
        y0 = min(p[1] for p in pts); y1 = max(p[1] for p in pts)
        sc = min(220 / max(x1 - x0, 1e-6), 165 / max(y1 - y0, 1e-6))
        M = 20
        W = round((x1 - x0) * sc + 2 * M); H = round((y1 - y0) * sc + 2 * M)
        T = lambda p: ((p[0] - x0) * sc + M, (y1 - p[1]) * sc + M)
        f = lambda v: f'{v:.1f}'.rstrip('0').rstrip('.')
        cen = s.cen or ((x0 + x1) / 2, (y0 + y1) / 2)
        g = []
        st = lambda dash, pen: (f' stroke="#7c5cff" style="stroke:{PEN};stroke-width:2"' if pen else ' stroke="currentColor" stroke-width="1.5"') + (' stroke-dasharray="4 3"' if dash else '')
        for it in s.items:
            if it[0] == 'seg':
                a, b = T(it[1]), T(it[2])
                g.append(f'<line x1="{f(a[0])}" y1="{f(a[1])}" x2="{f(b[0])}" y2="{f(b[1])}"{st(it[3], it[4])}/>')
            elif it[0] == 'path':
                d = 'M' + 'L'.join(f'{f(T(p)[0])} {f(T(p)[1])}' for p in it[1])
                fill = f' fill="#7c5cff" style="fill:{PEN};fill-opacity:.18;stroke:none"' if it[4] else ' fill="none"'
                g.append(f'<path d="{d}"{fill}{"" if it[4] else st(it[2], it[3])}/>')
        for it in s.items:
            if it[0] == 'arc':
                V, A, B = T(it[1]), T(it[2]), T(it[3])
                a1 = math.atan2(A[1] - V[1], A[0] - V[0]); a2 = math.atan2(B[1] - V[1], B[0] - V[0])
                dl = (a2 - a1 + math.pi) % (2 * math.pi) - math.pi
                r = 15 if it[4] != '?' else 13
                pts = [(V[0] + r * math.cos(a1 + dl * i / 16), V[1] + r * math.sin(a1 + dl * i / 16)) for i in range(17)]
                g.append(f'<path d="M' + 'L'.join(f'{f(x)} {f(y)}' for x, y in pts) + '" fill="none"' + (f' stroke="#7c5cff" style="stroke:{PEN};stroke-width:1.6"' if it[5] or it[4] == '?' else ' stroke="currentColor" stroke-width="1.2"') + '/>')
                if it[4]:
                    am = a1 + dl / 2; rr = r + 6 + 3 * len(it[4])
                    if abs(dl) < .6: rr += 8
                    g.append(f'<text x="{f(V[0] + rr * math.cos(am))}" y="{f(V[1] + rr * math.sin(am) + 4)}" text-anchor="middle" font-size="11"'
                             + (f' fill="#7c5cff" style="fill:{PEN}" font-weight="700"' if it[4] == '?' else ' fill="currentColor"') + f'>{it[4]}</text>')
            elif it[0] == 'tick':
                A, B = T(it[1]), T(it[2]); m = ((A[0] + B[0]) / 2, (A[1] + B[1]) / 2)
                u = _unit((B[0] - A[0], B[1] - A[1])); nrm = (-u[1], u[0])
                for j in range(it[3]):
                    c = (m[0] + u[0] * (j - (it[3] - 1) / 2) * 4, m[1] + u[1] * (j - (it[3] - 1) / 2) * 4)
                    g.append(f'<line x1="{f(c[0] - nrm[0] * 5)}" y1="{f(c[1] - nrm[1] * 5)}" x2="{f(c[0] + nrm[0] * 5)}" y2="{f(c[1] + nrm[1] * 5)}" stroke="currentColor" stroke-width="1.5"/>')
            elif it[0] == 'note':
                A, B = T(it[1]), T(it[2]); m = ((A[0] + B[0]) / 2, (A[1] + B[1]) / 2); C = T(cen)
                u = _unit((B[0] - A[0], B[1] - A[1])); nrm = (-u[1], u[0])
                if (m[0] - C[0]) * nrm[0] + (m[1] - C[1]) * nrm[1] < 0: nrm = (-nrm[0], -nrm[1])
                g.append(f'<text x="{f(m[0] + nrm[0] * 11)}" y="{f(m[1] + nrm[1] * 11 + 4)}" text-anchor="middle" font-size="11"' + (f' fill="#7c5cff" style="fill:{PEN}" font-weight="700"' if it[3] == '?' else ' fill="currentColor"') + f'>{it[3]}</text>')
        for it in s.items:
            if it[0] == 'dot':
                a = T(it[1])
                g.append(f'<circle cx="{f(a[0])}" cy="{f(a[1])}" r="{3 if it[2] else 2.2}"'
                         + (f' fill="#7c5cff" style="fill:{PEN}"' if it[2] else ' fill="currentColor"') + '/>')
        for nm, d in s.lab.items():
            p = s.P[nm]
            if d is None:
                d = _sub(p, cen)
                if abs(d[0]) + abs(d[1]) < 1e-9: d = (0.0, 1.0)
            d = _unit(d)
            a = T(p)
            x = a[0] + d[0] * 11; y = a[1] - d[1] * 11 + 4.5
            base, sub = (nm[0], nm[2:]) if '_' in nm else (nm, '')
            t = base + (f'<tspan font-size="9" dy="3">{sub}</tspan>' if sub else '')
            g.append(f'<text x="{f(x)}" y="{f(y)}" text-anchor="middle" font-size="14" font-style="italic" font-family="KaTeX_Math,Times New Roman,serif" fill="currentColor">{t}</text>')
        return polish_svg(1, (f'<svg class="fig" viewBox="0 0 {W} {H}" style="max-width:{min(W, 260)}px;width:100%;display:block;margin:10px auto" '
                f'role="img" aria-label="{label}">' + ''.join(g) + '</svg>'))


def _sub(a, b): return (a[0] - b[0], a[1] - b[1])
def _add(a, b): return (a[0] + b[0], a[1] + b[1])
def _mul(a, k): return (a[0] * k, a[1] * k)
def _unit(a):
    l = math.hypot(*a) or 1
    return (a[0] / l, a[1] / l)
def _mid(a, b): return ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
def _foot(p, a, b):
    d = _sub(b, a); t = ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2)
    return _add(a, _mul(d, t))
def _inter(p1, p2, p3, p4):
    d1 = _sub(p2, p1); d2 = _sub(p4, p3)
    den = d1[0] * d2[1] - d1[1] * d2[0]
    if abs(den) < 1e-9: return None
    t = ((p3[0] - p1[0]) * d2[1] - (p3[1] - p1[1]) * d2[0]) / den
    return _add(p1, _mul(d1, t))
def _on(c, r, deg): return (c[0] + r * math.cos(math.radians(deg)), c[1] + r * math.sin(math.radians(deg)))


def _math(q):
    return re.findall(r'\$([^$]*)\$', q)


def _names(q):
    """Отрезки/углы/многоугольники из формул: списки вершин."""
    out = []
    for m in re.finditer(r'(\S*)\s*\$([^$]*)\$', q):
        for tok in re.findall(r'(?:[A-Z](?:_1)?){2,}', m.group(2)):
            out.append((re.findall(r'[A-Z](?:_1)?', tok), m.group(1).lower()))
    return out


def _draw_mentions(F, q, skip=(), pen=False, dash_if=lambda a, b: False):
    for vs, before in _names(q):
        if ''.join(vs) in skip or len(vs) > 4: continue
        if not all(v in F.P for v in vs): continue
        close = len(vs) >= 4 or (len(vs) == 3 and re.match(r'(треуг|трапец|четырёх|многоуг)', before))
        for i in range(len(vs) - (0 if close else 1)):
            a, b = vs[i], vs[(i + 1) % len(vs)]
            if frozenset((a, b)) in F.drawn: continue
            F.seg(a, b, dash=dash_if(a, b), pen=pen)


# ---------------------------------------------------------------- №1
CEV = {'биссектрис': 'bis', 'высот': 'h', 'медиан': 'med'}


def _cevians(q):
    """[(вид, 'AD'), ...] из текста."""
    res = []
    for m in re.finditer(r'\$([A-Z])([A-Z])\$\s*—\s*(биссектрис|высот|медиан)', q):
        res.append((CEV[m.group(3)], m.group(1) + m.group(2)))
    for m in re.finditer(r'(биссектрис|высот|медиан)\w*\s+((?:\$[A-Z]{2}\$(?:,\s*|\s+и\s+)?)+)', q):
        for s in re.findall(r'\$([A-Z]{2})\$', m.group(2)):
            res.append((CEV[m.group(1)], s))
    seen = set(); out = []
    for k, s in res:
        if s not in seen: seen.add(s); out.append((k, s))
    return out


def _cevian_pt(F, kind, v, tri):
    a, b = [x for x in tri if x != v]
    V, A, B = F.P[v], F.P[a], F.P[b]
    if kind == 'med': return _mid(A, B)
    if kind == 'h': return _foot(V, A, B)
    la = math.dist(V, A); lb = math.dist(V, B)
    return _add(A, _mul(_sub(B, A), la / (la + lb)))


def triangle(q, grp):
    F = Fig()
    m = re.search(r'угол \$([ABC])\$ равен \$90', q)
    eq = re.search(r'\$([ABC])([ABC])\$ и \$([ABC])([ABC])\$ равны|\$([ABC])([ABC])\s*=\s*([ABC])([ABC])', q)
    apex = None
    if eq:
        g = [x for x in eq.groups() if x]
        apex = (set(g[:2]) & set(g[2:])).pop() if set(g[:2]) & set(g[2:]) else None
    if 'равносторон' in grp.lower() or 'равносторон' in q:
        L = {'A': (0, 0), 'B': (3, 0), 'C': (1.5, 2.6)}
    elif m or 'Прямоуг' in grp or 'прямоугольн' in q:
        r = m.group(1) if m else 'C'
        o = [x for x in 'ABC' if x != r]
        L = {r: (0, 0), o[0]: (0, 2.2), o[1]: (3.3, 0)}
    elif apex or 'Равнобедр' in grp or 'равнобедрен' in q:
        apex = apex or 'B'
        o = [x for x in 'ABC' if x != apex]
        L = {o[0]: (0, 0), o[1]: (3, 0), apex: (1.5, 2.3)}
    else:
        L = {'A': (0, 0), 'B': (1.2, 2.1), 'C': (3.5, 0)}
    # Resolve supplied angles before constructing bisectors, feet and medians.
    angles = {k:float(v) for k,v in re.findall(r'угол \$([ABC])\$ равен \$(\d+)\^', q, re.I)}
    half = re.search(r'угол \$[BC]AD\$ равен \$(\d+)', q)
    if half and 'биссектрис' in q:
        angles['A'] = 2*int(half[1])
    if apex and not m and 'Прямоуг' not in grp and 'равносторон' not in grp.lower():
        o=[v for v in 'ABC' if v!=apex]
        ext = re.search(r'Внешний угол при вершине \$[ABC]\$ равен \$(\d+)', q)
        if ext: angles[apex] = 180-int(ext[1])
        if 'противолежащей основанию' in q and '$30^' in q: angles[apex]=30
        base = next((angles[v] for v in o if v in angles), None)
        if apex in angles: base = (180-angles[apex])/2
        if '$CH$ равна $7$' in q and '$AC=14$' in q: base = 30
        if '$AH$ равна $8$' in q and '$AB=20$' in q: base = math.degrees(math.asin(.4))
        if '$BH=6$' in q and '$AB=15$' in q: base = math.degrees(math.acos(.4))
        if '$AC=BC=20$' in q and '$AB=28$' in q: base = math.degrees(math.acos(.7))
        if '$CH$ равна $19{,}2$' in q: base = math.degrees(math.acos(7/25))
        if base and 0 < base < 90:
            L = {o[0]:(0,0),o[1]:(3,0),apex:(1.5,1.5*math.tan(math.radians(base)))}
    elif m or 'Прямоуг' in grp:
        b = angles.get('B')
        if ('$BC=12$' in q and '$AC=9$' not in q) or '$BC=6$' in q: b=math.degrees(math.acos(.6))
        if r'$\sin A=0{,}8$' in q: b=math.degrees(math.acos(.8))
        if r'$\operatorname{tg}A=' in q: b=math.degrees(math.asin(2/3))
        if 'равен $66^' in q: b=66
        if 'равен $23^' in q: b=23
        if 'равен $14^' in q: b=31
        if 'равны $84^' in q: b=6
        if b and 0<b<90 and r=='C':
            L={'C':(0,0),'A':(0,3*math.sin(math.radians(b))),'B':(3*math.cos(math.radians(b)),0)}
    elif angles:
        if len(angles)==1:
            for v in 'ABC':
                if v not in angles:
                    angles[v]=(180-sum(angles.values()))/2
                    break
        for v in 'ABC':
            if v not in angles: angles[v]=180-sum(angles.values())
        if min(angles.values())>0:
            length=3*math.sin(math.radians(angles['C']))/math.sin(math.radians(angles['B']))
            L={'A':(0,0),'C':(3,0),'B':_on((0,0),length,angles['A'])}
    if 'стороны треугольника равны $21$ и $28$' in q:
        L={'A':(0,0),'B':(math.sqrt(21**2-15**2),15),'C':(28,0)}
    for k, p in L.items(): F.pt(k, p)
    F.poly('ABC')
    if m or ('Прямоуг' in grp):
        r = m.group(1) if m else 'C'
        o = [x for x in 'ABC' if x != r]
        F.right(r, o[0], o[1])
    cev = _cevians(q)
    if not cev and 'из вершины прямого угла' in q:
        for k, nm in (('bis', 'CD'), ('med', 'CM'), ('h', 'CH')):
            if re.search({'bis': 'биссектрис', 'med': 'медиан', 'h': 'высот'}[k], q): cev.append((k, nm))
    if not cev and re.search(r'[Вв]ысот', q):
        cev.append(('h', 'BH'))
    for kind, s in cev:
        v, p = s
        if v not in 'ABC' or p in 'ABC': continue
        F.pt(p, _cevian_pt(F, kind, v, 'ABC'), show=bool(re.search(r'\$' + s, q)), d=None)
        F.seg(v, p, pen=True)
        if kind == 'h':
            a, b = [x for x in 'ABC' if x != v]
            P = F.P[p]
            if math.dist(P, F.P[a]) > 0.2 and math.dist(P, F.P[b]) > 0.2:
                F.right(p, v, a if math.dist(P, F.P[a]) > 0.2 else b)
            # высота вне треугольника: продолжение стороны
            A, B = F.P[a], F.P[b]
            if (P[0] - A[0]) * (P[0] - B[0]) + (P[1] - A[1]) * (P[1] - B[1]) > 1e-6:
                F.seg(b if math.dist(P, B) < math.dist(P, A) else a, p, dash=True)
    if len(cev) >= 2 and re.search(r'пересекаются в точке \$([A-Z])\$', q):
        o = re.search(r'пересекаются в точке \$([A-Z])\$', q).group(1)
        (k1, s1), (k2, s2) = cev[:2]
        X = _inter(F.P[s1[0]], F.P[s1[1]], F.P[s2[0]], F.P[s2[1]])
        if X: F.pt(o, X); F.dot(o)
    ml = re.search(r'\$([A-Z])([A-Z])\$\s*—\s*средняя линия', q)
    if ml:
        par = re.search(r'параллельная стороне \$([ABC])([ABC])\$', q)
        side = par.groups() if par else ('A', 'B')
        v = [x for x in 'ABC' if x not in side][0]
        d, e = ml.groups()
        F.pt(d, _mid(F.P[v], F.P[side[0]])); F.pt(e, _mid(F.P[v], F.P[side[1]]))
        F.seg(d, e, pen=True)
    ext = re.search(r'\$CBD\$ — внешний|[Вв]нешний угол при вершине \$([A-Z])\$', q)
    if ext:
        v = ext.group(1) or 'B'
        a = 'A' if v != 'A' else 'C'
        if ext.group(0).startswith('$CBD'): v, a = 'B', 'A'
        P = _add(F.P[v], _mul(_sub(F.P[v], F.P[a]), 0.55))
        if ext.group(0).startswith('$CBD'): F.pt('D', P); F.seg(v, 'D')
        else: F.seg(v, P)
    _draw_mentions(F, q)
    return F


def quad(q, grp):
    F = Fig(); g = grp.lower()
    if 'трапец' in g:
        iso = 'равнобедренн' in q
        L = {'A': (0, 0), 'B': (1 if iso else 0.7, 1.7), 'C': (2.6, 1.7), 'D': (3.6 if iso else 3.8, 0)}
        if 'равные $10$ и $4$' in q: L={'A':(0,0),'B':(4,6),'C':(10,6),'D':(14,0)}
        if 'равны $2$ и $4$' in q: L={'A':(0,0),'B':(.6,2),'C':(2.6,2),'D':(4,0)}
        if 'равна $150$' in q: L={'A':(0,0),'B':(3,10),'C':(13,10),'D':(20,0)}
    elif 'ромб' in g:
        angle=102 if '$78^' in q else 72 if '$54^' in q else 50
        L = {'A': (0, 0), 'B': _on((0, 0), 2, angle), 'D': (2, 0)}
        L['C'] = _add(L['B'], L['D'])
    else:
        L = {'A': (0, 0), 'B': (0.9, 1.7), 'C': (3.9, 1.7), 'D': (3, 0)}
    for k, p in L.items(): F.pt(k, p)
    F.poly('ABCD')
    if 'трапец' in g:
        if 'средн' in q:
            F.pt('M', _mid(F.P['A'], F.P['B']), show=False); F.pt('N', _mid(F.P['C'], F.P['D']), show=False)
            F.seg('M', 'N', pen=True)
        if 'диагонал' in q: F.seg('A', 'C')
        if re.search(r'[Вв]ысот', q):
            F.pt('H', (F.P['B'][0], 0), show=False); F.seg('B', 'H', pen=True); F.right('H', 'B', 'D')
    elif 'ромб' in g:
        if 'диагонал' in q: F.seg('A', 'C'); F.seg('B', 'D')
    else:
        mm = re.search(r'Точка \$([A-Z])\$ — середина стороны \$([A-Z])([A-Z])\$', q)
        if mm: F.pt(mm.group(1), _mid(F.P[mm.group(2)], F.P[mm.group(3)]))
        if re.search(r'[Вв]ысота', q):
            F.pt('H', (F.P['B'][0], 0), show=False); F.seg('B', 'H', pen=True); F.right('H', 'B', 'D')
    _draw_mentions(F, q, skip={'ABCD'}, pen=True)
    return F


def circle(q, grp):
    F = Fig(); O = (0, 0); R = 1.0
    F.cen = O
    F.circ(O, R)
    showO = '$O$' in q or 'центральн' in q.lower()

    def on(nm, deg): F.pt(nm, _on(O, R, deg), d=_on((0, 0), 1, deg)); F.dot(nm)

    def tang(angles, names):
        for i, nm in enumerate(names):
            a, b = angles[i], angles[(i + 1) % 4]
            if b < a: b += 360
            F.pt(nm, _on(O, R / math.cos(math.radians((b - a) / 2)), (a + b) / 2), d=_on((0, 0), 1, (a + b) / 2))
        F.poly(names)

    if re.search(r'вписана окружность', q):
        tang([75, 165, 250, 330], 'BADC')
    elif re.search(r'трапеци\w+, описанной около окружности', q):
        tang([90, 180, 270, 340] if 'прямоугольн' in q else [90, 205, 270, 335], 'BADC')
    elif re.search(r'[Чч]етырёхугольник\w* \$?A?B?C?D?\$? ?вписан|вписанного в окружность четырёхугольника', q):
        arcs=(215,125,40,305)
        if '$56^' in q and '$77^' in q: arcs=(230,76,24,324)
        if '$ABD$ равен $61^' in q: arcs=(210,128,46,332)
        if '$ABD$ равен $53^' in q: arcs=(210,134,45,316)
        if '$ABC$ равен $82^' in q: arcs=(210,112,14,304)
        if '$BAD$ равен $58^' in q: arcs=(210,88,30,332)
        for nm,d in zip('ABCD',arcs): on(nm,d)
        F.poly('ABCD')
    elif 'касается окружности' in q:
        a = 63 if '$27^' in q else 62
        C = F.pt('C', (R/math.cos(math.radians(a)),0),d=(1,0))
        F.pt('A', _on(O, R, a), d=_on((0, 0), 1, a)); F.pt('B', (R, 0), d=(0.6, -1))
        if '$D$' in q: F.pt('D', (-R, 0), d=(-1, 0)); F.seg('C', 'D')
        F.seg('C', 'A'); F.seg('C', O); F.seg(O, 'A', dash=True); F.right('A', O, 'C'); showO = True
    elif 'касательные' in q:
        a=29 if '$58^' in q else math.degrees(math.acos(R / 2.4))
        F.pt('C',(R/math.cos(math.radians(a)),0),d=(1,0))
        F.pt('A', _on(O, R, a), d=_on((0, 0), 1, a)); F.pt('B', _on(O, R, -a), d=_on((0, 0), 1, -a))
        F.seg('A', 'C'); F.seg('B', 'C'); F.seg(O, 'A', dash=True); F.seg(O, 'B', dash=True); showO = True
    elif 'касательной' in q:
        on('B', 270); on('A', 2); F.pt('C', (1.4, -R), d=(0, -1)); F.seg((-1.0, -R), 'C'); F.seg('A', 'B')
    elif 'диаметры' in q:
        mm = re.search(r'\$AOD\$ равен \$(\d+)', q); k = int(mm.group(1)) if mm else 110
        on('A', 160); on('C', 340); on('D', 160 + k); on('B', 340 + k); F.seg('A', 'C'); F.seg('B', 'D'); showO = True
    elif re.search(r'отмечены точки', q):
        on('A', 190); on('B', 110); on('C', 30); F.poly('ABC')
    elif re.search(r'вписанный угол|центральный угол', q):
        arc=72 if 'dfrac15' in q else 56 if '$28^' in q else 110
        on('A',270-arc/2); on('B',270+arc/2); on('C',100); F.seg('C', 'A'); F.seg('C', 'B')
        if 'центральн' in q.lower(): F.seg(O, 'A'); F.seg(O, 'B')
    elif re.search(r'\$135\^\\circ\$', q):
        on('A', 225); on('B', 315); on('C', 270); F.poly('ABC'); showO = True
    else:   # треугольник, вписанный в окружность
        on('A', 210 if 'острый угол' in q else 150); on('B', 300); on('C', 4 if '$32^' in q else 5); F.poly('ABC')
        if 'описанной окружности' in q or 'описанной около' in q: showO = True
    if showO:
        F.pt('O', O, d=(-0.5, -1) if 'касательные' not in q else (-1, 0)); F.dot('O')
    _draw_mentions(F, q)
    return F


# ---------------------------------------------------------------- №3
class Solid:
    def __init__(s, bx=0.45, by=0.35):
        s.F = Fig(); s.bx, s.by = bx, by; s.V = {}; s.hid = set(); s.hide_e = set()

    def pr(s, p): return (p[0] + s.bx * p[1], p[2] + s.by * p[1])

    def v(s, nm, p, show=True):
        s.V[nm] = p; s.F.pt(nm, s.pr(p), show=show)

    def edges(s, es, pen=False):
        for a, b in es:
            s.F.seg(a, b, dash=(a in s.hid or b in s.hid or (a, b) in s.hide_e or (b, a) in s.hide_e), pen=pen)

    def ring(s, c, r, z_dashback=True, fill=False, pen=False, full=False):
        t0 = math.atan2(s.bx, 1)
        P = lambda t: s.pr((c[0] + r * math.cos(t), c[1] + r * math.sin(t), c[2]))
        front = [P(t0 - math.pi * i / 36) for i in range(37)]       # sin(t - t0) < 0
        back = [P(t0 + math.pi * i / 36) for i in range(37)]
        if fill: s.F.path(front + back[::-1][1:], fill=True)
        s.F.path(front, pen=pen)
        s.F.path(back, dash=z_dashback and not full, pen=pen)
        return P(t0), P(t0 + math.pi)

    def silh(s, c, r):
        t0 = math.atan2(s.bx, 1)
        return ((c[0] + r * math.cos(t0), c[1] + r * math.sin(t0), c[2]), (c[0] - r * math.cos(t0), c[1] - r * math.sin(t0), c[2]))


def _sb(nm):
    return nm + '_1'


def prism(S, base, h, names, hidden=(), hide_e=()):
    for nm, (x, y) in zip(names, base):
        S.v(nm, (x, y, 0)); S.v(_sb(nm), (x, y, h))
    S.hid = set(hidden); S.hide_e = set(hide_e)
    n = len(names); es = []
    for i in range(n):
        a, b = names[i], names[(i + 1) % n]
        es += [(a, b), (_sb(a), _sb(b)), (a, _sb(a))]
    S.edges(es)


def pyramid(S, base, h, names, hidden=(), hide_e=(), top='S'):
    cx = sum(p[0] for p in base) / len(base); cy = sum(p[1] for p in base) / len(base)
    for nm, (x, y) in zip(names, base): S.v(nm, (x, y, 0))
    S.v(top, (cx, cy, h)); S.hid = set(hidden); S.hide_e = set(hide_e)
    n = len(names)
    S.edges([(names[i], names[(i + 1) % n]) for i in range(n)] + [(top, x) for x in names])
    S.V['O'] = (cx, cy, 0)
    return (cx, cy)


TRI = [(0, 0), (1.3, -1.1), (2.5, 0.2)]
HEX = [(math.cos(math.radians(a)) * 1.4 + 1.4, math.sin(math.radians(a)) * 1.4) for a in (180, 240, 300, 0, 60, 120)]


def solid(q, grp):
    g = grp.lower(); ql = q.lower()
    ql = ql.replace('куб.', 'кв.')
    rot = re.search(r'цилиндр|конус|шар|сфер', g + ' ' + ql)
    poly = re.search(r'куб|параллелепипед|призм|пирамид', g + ' ' + ql)
    hexa = 'ABCDEF' in q or 'шестиугольн' in ql
    S = Solid(*((0.0, 0.4) if hexa else (0.25, 0.3) if poly and rot else (0.45, 0.35) if poly else (0.0, 0.32)))
    F = S.F
    if re.search(r'тетраэдр|[Вв]не плоскости', ql) and ('$ABCD$' in q or '$' not in q.split('тетраэдр')[0][-40:]) or 'отмечена точка $d$' in ql:
        pyramid(S, TRI, 2.6, 'ABC', hide_e=[('A', 'C')], top='D')
        _draw_mentions(F, q, pen=True, dash_if=lambda a, b: {a, b} == {'A', 'C'})
        return F
    if poly:
        names = re.findall(r'\$((?:[A-Z](?:_1)?){4,})\$', q)
        nm = max(names, key=len) if names else ''
        cube = 'куб' in g
        if hexa and not cube:
            if 'пирамид' in g and 'призм' not in ql: pyramid(S, HEX, 3.2, 'ABCDEF', hidden='EF')
            else: prism(S, HEX, 2.4, 'ABCDEF', hidden='EF')
        elif not cube and nm.startswith('ABCA_1') or not cube and ('треугольн' in ql and 'призм' in ql):
            prism(S, TRI, 2.2, 'ABC', hide_e=[('A', 'C')])
        elif not cube and 'SABC' in nm or not cube and re.search(r'пирамид', g) and not re.search(r'призм|параллелепипед|куб', ql):
            if 'SABCD' in nm or 'четырёхугольн' in ql:
                pyramid(S, [(0, 0), (2.2, 0), (2.2, 2.2), (0, 2.2)], 2.6, 'ABCD', hidden='D')
            else:
                pyramid(S, TRI, 2.6, 'ABC', hide_e=[('A', 'C')])
            if '$O$' in q: S.v('O', S.V['O']); F.seg('S', 'O', dash=True); F.dot('O')
            if 'средн' in ql:
                a, b, c = S.V['A'], S.V['B'], S.V['C']
                m1 = S.pr(tuple((a[i] + b[i]) / 2 for i in range(3))); m2 = S.pr(tuple((c[i] + b[i]) / 2 for i in range(3)))
                F.seg(m1, m2, pen=True); F.seg('S', m1, pen=True); F.seg('S', m2, pen=True)
            if 'точка $e$' in ql: S.v('E', tuple((S.V['S'][i] + S.V['B'][i]) / 2 for i in range(3))); F.dot('E')
            for k in list(F.lab):
                if k != 'S' and k not in q: F.lab.pop(k)
        else:
            if 'куб' in g + ql and 'параллелепипед' not in ql: dims = (2, 2, 2)
            elif 'цилиндр' in ql: dims = (2.2, 2.2, 2.0)
            elif 'четырёхугольн' in ql: dims = (1.8, 1.8, 2.8)
            else: dims = (2.8, 1.7, 1.9)
            a, b, c = dims
            prism(S, [(0, 0), (a, 0), (a, b), (0, b)], c, 'ABCD', hidden='D')
            if re.search(r'диагонал', ql) and not re.search(r'\$[A-Z]', q): F.seg('A_1', 'C', pen=True)  # не AC_1: в этой проекции она почти параллельна рёбрам AD и B_1C_1 и сливается с ними
            if re.search(r'вписан в куб|сфер|шар', ql):
                ctr = (a / 2, b / 2, c / 2); r = min(dims) / 2
                F.circ(S.pr(ctr), r); F.dot(S.pr(ctr))
            if 'цилиндр' in ql:
                r = min(a, b) / 2
                for z in (0, c): S.ring((a / 2, b / 2, z), r, full=z > 0)
                s1, s2 = S.silh((a / 2, b / 2, 0), r)
                F.seg(S.pr(s1), S.pr((s1[0], s1[1], c))); F.seg(S.pr(s2), S.pr((s2[0], s2[1], c)))
        if 'S' not in S.V and 'треугольн' in ql and 'призм' in ql and 'средн' in ql:
            m1 = tuple((S.V['A'][i] + S.V['B'][i]) / 2 for i in range(3)); m2 = tuple((S.V['C'][i] + S.V['B'][i]) / 2 for i in range(3))
            p = [m1, m2, (m2[0], m2[1], m2[2] + 2.2), (m1[0], m1[1], m1[2] + 2.2)]
            F.path([S.pr(x) for x in p + p[:1]], pen=True)
        if 'цилиндр' in ql and 'призм' in ql and 'треугольн' in ql:
            pass
        # подсветка: вершины многогранника из условия и упомянутые отрезки
        vm = re.search(r'вершинами которого являются (?:вершины|точки)(.*?)(?:прямоугольного|правильной|прямой|куба|\.)', q)
        if vm:
            vs = re.findall(r'\$([A-Z](?:_1)?)\$', vm.group(1))
            vs = [x for x in vs if x in S.V]
            for x in vs: F.dot(x, pen=True)
            for a, b in _hull_edges({x: S.V[x] for x in vs}):
                F.seg(a, b, pen=True, dash=a in S.hid or b in S.hid or (a, b) in S.hide_e or (b, a) in S.hide_e)
        skip = {n for n in names}
        _draw_mentions(F, q, skip=skip, pen=True, dash_if=lambda a, b: a in S.hid or b in S.hid)
        if not re.search(r'\$[A-Z]', q):
            for k in list(F.lab):
                if k not in 'S': F.lab.pop(k)
        F.cen = S.pr(tuple(sum(p[i] for p in S.V.values()) / len(S.V) for i in range(3)))
        return F
    if not rot: return None
    r, h = 1.2, 2.4
    if 'конус' in g + ql and 'цилиндр' not in ql and 'шар' not in g + ql and 'сфер' not in ql:
        vessel = 'сосуд' in ql
        if vessel:   # сосуд остриём вниз
            S.ring((0, 0, h), r, full=True)
            a, b = S.silh((0, 0, h), r)
            F.seg(S.pr(a), S.pr((0, 0, 0))); F.seg(S.pr(b), S.pr((0, 0, 0)))
            k = 2 / 3 if '\\tfrac23' in q else 0.5
            S.ring((0, 0, h * k), r * k, fill=True, pen=True, full=True)
        else:
            S.ring((0, 0, 0), r)
            a, b = S.silh((0, 0, 0), r)
            F.seg(S.pr(a), S.pr((0, 0, h))); F.seg(S.pr(b), S.pr((0, 0, h)))
            F.seg(S.pr((0, 0, 0)), S.pr((0, 0, h)), dash=True); F.seg(S.pr((0, 0, 0)), S.pr((r, 0, 0)), dash=True)
            F.dot(S.pr((0, 0, 0)))
            if re.search(r'плоскость|параллельно основанию|делящую', ql):
                k = 1 / 3 if '1:2' in q else 0.5
                S.ring((0, 0, h * k), r * (1 - k), pen=True)
        return F
    if 'шар' in g + ql or 'сфер' in ql:
        R = 1.3
        F.circ(S.pr((0, 0, 0)), R); S.ring((0, 0, 0), R)
        F.dot(S.pr((0, 0, 0)))
        if 'конус' in ql:
            if 'радиус основания конуса равен радиусу шара' in ql or 'вписан в шар' in ql:
                zc, rc = 0, R
            else:
                zc, rc = -0.5, math.sqrt(R * R - 0.25)
            a, b = S.silh((0, 0, zc), rc)
            if zc != 0: S.ring((0, 0, zc), rc)
            F.seg(S.pr(a), S.pr((0, 0, R)), pen=True); F.seg(S.pr(b), S.pr((0, 0, R)), pen=True)
        elif 'цилиндр' in ql:
            for z in (-R, R): S.ring((0, 0, z), R, full=z > 0)
            a, b = S.silh((0, 0, 0), R)
            for p in (a, b): F.seg(S.pr((p[0], p[1], -R)), S.pr((p[0], p[1], R)))
        else:
            F.seg(S.pr((0, 0, 0)), S.pr((R, 0, 0)), dash=True)
        return F
    # цилиндр (и конус в цилиндре)
    S.ring((0, 0, 0), r)
    S.ring((0, 0, h), r, full=True)
    a, b = S.silh((0, 0, 0), r)
    for p in (a, b): F.seg(S.pr(p), S.pr((p[0], p[1], h)))
    if 'конус' in ql:
        F.seg(S.pr(a), S.pr((0, 0, h)), pen=True); F.seg(S.pr(b), S.pr((0, 0, h)), pen=True)
    if re.search(r'уровень жидкости|налили|сосуд', ql):
        S.ring((0, 0, h * 0.45), r, fill=True, pen=True)
    return F


def _hull_edges(V):
    ks = list(V); P = [V[k] for k in ks]; n = len(P)
    if n < 4: return [(ks[i], ks[j]) for i in range(n) for j in range(i + 1, n)]
    sub = lambda a, b: tuple(a[i] - b[i] for i in range(3))
    cross = lambda a, b: (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])
    dot = lambda a, b: sum(a[i] * b[i] for i in range(3))
    planes = []
    for i in range(n):
        for j in range(i + 1, n):
            for k in range(j + 1, n):
                nr = cross(sub(P[j], P[i]), sub(P[k], P[i]))
                L = math.sqrt(dot(nr, nr))
                if L < 1e-9: continue
                nr = tuple(x / L for x in nr); d = dot(nr, P[i])
                sd = [dot(nr, p) - d for p in P]
                if all(x <= 1e-7 for x in sd) or all(x >= -1e-7 for x in sd):
                    on = frozenset(m for m in range(n) if abs(sd[m]) < 1e-7)
                    if on not in planes: planes.append(on)
    out = []
    for i in range(n):
        for j in range(i + 1, n):
            if sum(1 for f in planes if i in f and j in f) >= 2: out.append((ks[i], ks[j]))
    return out


def _num(x):
    return x.replace('{,}', ',')


def _marks(F, q):
    """Отметки как на ЕГЭ: дуги данных углов с градусами, «?» у искомого, засечки на равных сторонах, длины."""
    def rays(v):
        if len(v) == 3: return v[1], v[0], v[2]
        for pl in F.polys:
            if v in pl:
                i = pl.index(v); return v, pl[i - 1], pl[(i + 1) % len(pl)]
        return None
    done = set()
    for m in re.finditer(r'(?:[Уу]гол|\\angle)\s*\$?\s*([A-Z]{1,3})\$?\s*(?:равен|=)\s*\$?\s*(\d+(?:\{,\}\d+)?)\s*\^\\circ', q):
        v, d = m.group(1), m.group(2)
        if '$104^' in q and '$5^' in q: continue
        if len(v) == 2 or d == '90' or v in done: continue
        r = rays(v)
        if r and all(x in F.P for x in r): F.angle(*r, label=_num(d) + '°'); done.add(v)
    for m in re.finditer(r'Найдите (?:вписанный |центральный )?угол \$([A-Z]{1,3})\$', q):
        v = m.group(1); r = rays(v)
        if r and all(x in F.P for x in r) and v not in done: F.angle(*r, label='?')
    k = 1
    for grp in [re.findall(r'[A-Z]{2}', m.group(0)) for m in re.finditer(r'\$[A-Z]{2}\$ и \$[A-Z]{2}\$ равны', q)] + \
               [re.findall(r'[A-Z]{2}', c) for c in re.findall(r'\$((?:[A-Z]{2}=)+[A-Z]{2})(?:=[^$]*)?\$', q)]:
        segs = [x for x in grp if x[0] in F.P and x[1] in F.P]
        if len(segs) >= 2:
            for x in segs: F.tick(x[0], x[1], k)
            k += 1
    for a, b, v in re.findall(r'\$([A-Z])([A-Z])\s*=\s*(\d+(?:\{,\}\d+)?)\$', q):
        if a in F.P and b in F.P: F.note(a, b, _num(v))
    for a, b in re.findall(r'Найдите \$([A-Z])([A-Z])\$', q):
        if a in F.P and b in F.P: F.note(a, b, '?')


def fig(n, grp, q):
    try:
        if n == 1:
            g = grp.lower()
            if 'окружн' in g: F = circle(q, grp)
            elif re.search(r'трапец|параллелограмм|ромб', g): F = quad(q, grp)
            else: F = triangle(q, grp)
            _marks(F, q)
            return F.svg('Чертёж к задаче')
        if n == 3:
            F = solid(q, grp)
            return F.svg('Чертёж к задаче') if F else None
    except Exception as e:  # чертёж не обязателен
        print('fig fail', n, grp, e)
    return None


# ---------------------------------------------------------------- №17: чертёж под каждую задачу
def _dir(deg): return (math.cos(math.radians(deg)), math.sin(math.radians(deg)))
def _second(P, d, O=(0, 0)):
    """вторая точка пересечения прямой P + t·d с окружностью центра O, если P на ней"""
    t = -2 * ((P[0] - O[0]) * d[0] + (P[1] - O[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2)
    return _add(P, _mul(d, t))
def _cc(A, B, C):
    ax, ay = A; bx, by = B; cx, cy = C
    d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by))
    ux = ((ax * ax + ay * ay) * (by - cy) + (bx * bx + by * by) * (cy - ay) + (cx * cx + cy * cy) * (ay - by)) / d
    uy = ((ax * ax + ay * ay) * (cx - bx) + (bx * bx + by * by) * (ax - cx) + (cx * cx + cy * cy) * (bx - ax)) / d
    return (ux, uy), math.dist((ux, uy), A)
def _bis(V, A, B):  # направление биссектрисы угла AVB
    return _add(_unit(_sub(A, V)), _unit(_sub(B, V)))


def _f17(q):
    F = Fig(); P = F.pt; S = F.seg
    def poly(s, **k): F.poly(list(s) if isinstance(s, str) else s, **k)
    def circ(c, r, **k): F.circ(c, r)
    if 'построен равносторонний треугольник $BDC$' in q:
        A = (0, 0); B = (4, 0); C = (-1.5, 2.598)
        m = _mid(B, C); n = _unit((-(C[1] - B[1]), C[0] - B[0])); D = _add(m, _mul(n, -math.dist(B, C) * math.sqrt(3) / 2))
        if (D[0] - m[0]) * (A[0] - m[0]) + (D[1] - m[1]) * (A[1] - m[1]) > 0: D = _add(m, _mul(n, math.dist(B, C) * math.sqrt(3) / 2))
        for k, p in zip('ABCD', (A, B, C, D)): P(k, p)
        poly('ABC'); S('B', 'D'); S('C', 'D'); O, r = _cc(A, B, C); circ(O, r)
    elif 'квадрата $ABCD$' in q:
        for k, p in zip('ABCDEK', ((0, 0), (0, 2), (2, 2), (2, 0), (2, 1), (1, 0))): P(k, p)
        poly('ABCD'); S('B', 'E', pen=True); S('C', 'K', pen=True)
        P('O', _inter(F.P['B'], F.P['E'], F.P['C'], F.P['K'])); c, r = _cc(F.P['A'], F.P['B'], F.P['K']); circ(c, r)
    elif 'продолжения высоты $CC_1$' in q:
        A, B, C = _on((0, 0), 1, 140), _on((0, 0), 1, 310), _on((0, 0), 1, 60)
        for k, p in zip('ABC', (A, B, C)): P(k, p)
        circ((0, 0), 1); poly('ABC')
        C1 = _foot(C, A, B); N = _second(C, _sub(C1, C)); B1 = _inter(B, _add(B, _bis(B, A, C)), A, C); M = _second(B, _sub(B1, B))
        P('C_1', C1); P('N', N); P('B_1', B1); P('M', M); S('C', 'N', pen=True); S('B', 'M', pen=True); F.right('C_1', 'C', 'B', k=.09)
    elif 'Пятиугольник $ABCDE$' in q:
        for k, a in zip('ABCDE', (160, 100, 50, -10, -60)): P(k, _on((0, 0), 1, a))
        circ((0, 0), 1); poly('ABCDE'); S('B', 'E'); S('A', 'D')
        P('M', _inter(F.P['B'], F.P['E'], F.P['A'], F.P['D'])); S('C', 'M', dash=True)
    elif 'высоты $BP$ и $BQ$' in q:
        A = (0, 0); B = _mul(_dir(60), math.sqrt(3)); D = (2, 0); C = _add(B, D)
        for k, p in zip('ABCD', (A, B, C, D)): P(k, p)
        poly('ABCD'); P('P', (B[0], 0)); P('Q', _foot(B, C, D)); P('M', (1.5, 0))
        S('B', 'P', pen=True); S('B', 'Q', pen=True); S('B', 'M'); S('P', 'Q', dash=True); F.right('P', 'B', 'D', k=.12); F.right('Q', 'B', 'D', k=.12)
    elif 'прямые $AC$ и $BE$ перпендикулярны' in q:
        for k, a in zip('ABCDE', (0, 80, 210, 260, 310)): P(k, _on((0, 0), 1, a))
        circ((0, 0), 1); poly('ABCDE'); S('A', 'C'); S('B', 'E'); S('B', 'D')
        P('T', _inter(F.P['A'], F.P['C'], F.P['B'], F.P['D'])); S('E', 'C', pen=True)
    elif 'касается сторон угла с вершиной $N$' in q:
        a = math.degrees(math.acos(1 / 2.4))
        P('O', (0, 0), d=(-1, -.3)); P('N', (2.4, 0)); P('A', _on((0, 0), 1, a)); P('B', _on((0, 0), 1, -a)); P('C', _on((0, 0), 1, 180 - a))
        F.dot('O'); circ((0, 0), 1); S('N', 'A'); S('N', 'B'); S('B', 'C'); S('A', 'C', pen=True); S('N', 'O', dash=True)
    elif 'острых углов $A$ и $B$ прямоугольного треугольника' in q:
        A, B, C = (-1, 0), (1, 0), _on((0, 0), 1, 115)
        for k, p in zip('ABC', (A, B, C)): P(k, p)
        circ((0, 0), 1); poly('ABC'); F.right('C', 'A', 'B', k=.1)
        A1 = _second(A, _bis(A, B, C)); B1 = _second(B, _bis(B, A, C)); P('A_1', A1); P('B_1', B1)
        S('A', 'A_1', pen=True); S('B', 'B_1', pen=True); S('B', 'A_1', dash=True)
    elif 'биссектрисы треугольников $ACH$' in q:
        A, B, C = (0, 0), (5, 0), (1.8, 2.4); H = (1.8, 0)
        for k, p in zip('ABCH', (A, B, C, H)): P(k, p)
        poly('ABC'); S('C', 'H'); F.right('H', 'C', 'B', k=.18); F.right('C', 'A', 'B', k=.18)
        M = _inter(A, _add(A, _bis(A, H, C)), C, H); N = _inter(C, _add(C, _bis(C, H, B)), A, B)
        P('M', M); P('N', N); S('A', 'M', pen=True); S('C', 'N', pen=True)
    elif '$\\angle BAC=2\\angle ABC$' in q:
        A, B, C = _on((0, 0), 1, 210), _on((0, 0), 1, 330), _on((0, 0), 1, 130)
        for k, p in zip('ABC', (A, B, C)): P(k, p)
        P('O', (0, 0)); F.dot('O'); circ((0, 0), 1); poly('ABC'); S('A', 'O'); S('O', 'C')
        c, r = _cc(A, (0, 0), C); F.circ(c, r)
        Pp = _second(C, _sub(B, C), c); P('P', Pp); S('A', 'P', pen=True)
    elif 'ромба $ABCD$' in q:
        A = (0, 0); B = (1, math.sqrt(24)); D = (5, 0); C = _add(B, D)
        for k, p in zip('ABCD', (A, B, C, D)): P(k, p)
        poly('ABCD'); S('A', 'C'); S('B', 'D')
        M = _add(A, _mul(C, 1 / 3)); N = _inter(B, D, (2, 0), (2, 1)); P('M', M); P('N', N)
        S((2, 0), (2, B[1] * .75), pen=True); F.right((2, 0), (2, 1), D, k=.35)
    elif 'угол $BAC$ вдвое больше угла $CAD$' in q:
        t = 3 * math.tan(math.radians(25)) / (math.sin(math.radians(75)) - math.tan(math.radians(25)) * math.cos(math.radians(75)))
        A = (0, 0); B = _mul(_dir(75), t); D = (3, 0); C = _add(B, D)
        for k, p in zip('ABCD', (A, B, C, D)): P(k, p)
        poly('ABCD'); S('A', 'C'); L = _inter(A, _dir(50), B, C); P('L', L); S('A', 'L', pen=True)
        m = _mid(A, C); n = (-(C[1]), C[0]); E = _inter(m, _add(m, n), C, D); P('E', E); S('D', 'E', dash=True); S('A', 'E'); S('C', 'E')
    elif 'Точки $E$ и $F$ — середины сторон $AB$ и $BC$' in q:
        A, C, B = (0, 0), (6, 0), (3, math.sqrt(72))
        for k, p in zip('ABC', (A, B, C)): P(k, p)
        poly('ABC'); r = 6 * B[1] / 2 / 12; F.circ((3, r), r)
        P('E', _mid(A, B)); P('F', _mid(B, C)); S('E', 'F', pen=True)
    elif 'высоты $AA_1$, $BB_1$ и $CC_1$' in q:
        A, B, C = (0, 0), (5, 0), (2, 3.6)
        for k, p in zip('ABC', (A, B, C)): P(k, p)
        poly('ABC'); A1 = _foot(A, B, C); B1 = _foot(B, A, C); C1 = _foot(C, A, B)
        P('A_1', A1); P('B_1', B1); P('C_1', C1); S('A', 'A_1'); S('B', 'B_1'); S('C', 'C_1')
        H = _inter(A, A1, B, B1); P('H', H, d=(.3, 1)); K = _inter(C1, _add(C1, _sub(B1, B)), A, A1); P('K', K, d=(-1, .4)); S('C_1', 'K', pen=True)
    elif 'Серединный перпендикуляр к гипотенузе' in q:
        C, A, B = (0, 0), (0, 3), (5, 0)
        for k, p in zip('ABC', (A, B, C)): P(k, p)
        poly('ABC'); F.right('C', 'A', 'B', k=.25); M = _mid(A, B); P('M', M)
        N = _inter(M, _add(M, (3, 5)), C, B); P('N', N); S('M', 'N', pen=True); F.right('M', 'N', 'B', k=.25)
        S('A', 'N'); S('C', 'M', dash=True)
    elif 'центр вписанной в треугольник $ABC$' in q:
        A, B, C = (0, 0), (2, 4), (6, 0)
        for k, p in zip('ABC', (A, B, C)): P(k, p)
        a, b, c = math.dist(B, C), math.dist(A, C), math.dist(A, B)
        I = ((a * A[0] + b * B[0] + c * C[0]) / (a + b + c), (a * A[1] + b * B[1] + c * C[1]) / (a + b + c))
        O, r = _cc(A, B, C); F.circ(O, r); poly('ABC'); P('O', I, d=(1, .2)); F.dot('O')
        Pp = _second(B, _sub(I, B), O); P('P', Pp); S('B', 'P', pen=True); S('A', 'P'); S('A', 'O')
    elif 'серединный перпендикуляр к отрезку $BM$' in q:
        A, C, B = (0, 0), (4, 0), (2, 2 * math.sqrt(3)); M = (1.3, 0)
        for k, p in zip('ABCM', (A, B, C, M)): P(k, p)
        poly('ABC'); m = _mid(B, M); n = (-(M[1] - B[1]), M[0] - B[0])
        E = _inter(m, _add(m, n), A, B); K = _inter(m, _add(m, n), B, C); P('E', E); P('K', K)
        S('E', 'K', pen=True); S('B', 'M', dash=True); S('E', 'M'); S('K', 'M')
    else:
        return None
    return F


def fig2(n, q):
    try:
        if n == 17:
            F = _f17(q)
            if F: _marks(F, q.split('б)')[0])
            return F.svg('Чертёж к задаче') if F else None
        if n == 14:
            F = solid(q, '')
            return F.svg('Чертёж к задаче') if F else None
    except Exception as e:
        print('fig2 fail', n, e)
    return None
