# Задание 2. Векторы. Задачи и решения из курса Арсения (прототипы 2.1–2.8).
N = 2

def vecs_svg(vs, xmax=10, ymax=9, unit=22):
    """Клетчатое поле с векторами: vs = [(подпись, (x0,y0), (x1,y1)), ...]."""
    X = lambda x: 14 + x * unit
    Y = lambda y: 10 + (ymax - y) * unit
    g = [f'<line class="g-grid" x1="{X(i)}" y1="{Y(0)}" x2="{X(i)}" y2="{Y(ymax)}"/>' for i in range(xmax + 1)]
    g += [f'<line class="g-grid" x1="{X(0)}" y1="{Y(j)}" x2="{X(xmax)}" y2="{Y(j)}"/>' for j in range(ymax + 1)]
    g.append(f'<line class="g-axis" x1="{X(0)}" y1="{Y(0)}" x2="{X(xmax)}" y2="{Y(0)}"/><line class="g-axis" x1="{X(0)}" y1="{Y(0)}" x2="{X(0)}" y2="{Y(ymax)}"/>')
    g.append(f'<g class="glab"><text x="{X(xmax)-8}" y="{Y(0)-5}">x</text><text x="{X(0)+5}" y="{Y(ymax)+10}">y</text>'
             f'<text x="{X(1)-3}" y="{Y(0)+13}">1</text><text x="{X(0)-10}" y="{Y(1)+4}">1</text><text x="{X(0)-10}" y="{Y(0)+13}">0</text>')
    for lab, (x0, y0), (x1, y1) in vs:
        import math
        dx, dy = X(x1) - X(x0), Y(y1) - Y(y0); L = math.hypot(dx, dy); ux, uy = dx / L, dy / L
        hx, hy = X(x1) - 10 * ux, Y(y1) - 10 * uy
        g.append(f'<path class="g-line" d="M{X(x0)} {Y(y0)} L{X(x1)} {Y(y1)} M{hx - 5*uy:.1f} {hy + 5*ux:.1f} L{X(x1)} {Y(y1)} L{hx + 5*uy:.1f} {hy - 5*ux:.1f}"/>')
        g.append(f'<circle class="g-pt" cx="{X(x0)}" cy="{Y(y0)}" r="2.5"/>')
        mx, my = (X(x0) + X(x1)) / 2 - 12 * uy, (Y(y0) + Y(y1)) / 2 + 12 * ux
        g.append(f'<text x="{mx:.0f}" y="{my:.0f}" font-style="italic">{lab}</text>')
    g.append('</g>')
    W, H = X(xmax) + 10, Y(0) + 18
    return f'<svg viewBox="0 0 {W} {H}" style="max-width:{min(W, 260)}px" role="img" aria-label="Векторы на клетчатой плоскости">' + ''.join(g) + '</svg>'

TASKS = [
('Векторы', r'Даны векторы $\vec a(41;\,0)$ и $\vec b(1;\,-1)$. Найдите длину вектора $\vec a-20\vec b$.', 29,
 r'$20\vec b(20;\,-20)$, $\vec a-20\vec b(21;\,20)$. $|\vec a-20\vec b|=\sqrt{21^2+20^2}=\sqrt{841}=29$.'),
('Векторы', r'Даны векторы $\vec a(1;\,2)$, $\vec b(-3;\,6)$ и $\vec c(4;\,-2)$. Найдите длину вектора $\vec a-\vec b+\vec c$.', 10,
 r'$\vec a-\vec b+\vec c=(1+3+4;\ 2-6-2)=(8;\,-6)$. Длина $\sqrt{64+36}=10$.'),
('Скалярное произведение', r'Даны векторы $\vec a(-13;\,4)$ и $\vec b(-6;\,1)$. Найдите скалярное произведение $\vec a\cdot\vec b$.', 82,
 r'$\vec a\cdot\vec b=x_1x_2+y_1y_2=(-13)\cdot(-6)+4\cdot1=82$.'),
('Скалярное произведение', r'Длины векторов $\vec a$ и $\vec b$ равны $3$ и $5$, а угол между ними равен $60^\circ$. Найдите скалярное произведение $\vec a\cdot\vec b$.', 7.5,
 r'$\vec a\cdot\vec b=|\vec a|\cdot|\vec b|\cdot\cos\varphi=3\cdot5\cdot\tfrac12=7{,}5$.'),
('Векторы по рисунку', r'На координатной плоскости изображены векторы $\vec a$ и $\vec b$, координатами которых являются целые числа. Найдите длину вектора $\vec a+4\vec b$.', 11,
 r'По клеткам: $\vec a(3;\,4)$, $\vec b(2;\,-1)$. $4\vec b(8;\,-4)$, $\vec a+4\vec b(11;\,0)$. Длина $\sqrt{121+0}=11$.',
 vecs_svg([('a', (1, 2), (4, 6)), ('b', (5, 5), (7, 4))], xmax=9, ymax=8)),
('Векторы по рисунку', r'На координатной плоскости изображены векторы $\vec a$ и $\vec b$. Найдите скалярное произведение $\vec a\cdot\vec b$.', 12,
 r'По клеткам: $\vec a(4;\,6)$, $\vec b(6;\,-2)$. $\vec a\cdot\vec b=4\cdot6+6\cdot(-2)=12$.',
 vecs_svg([('a', (1, 2), (5, 8)), ('b', (6, 6), (12, 4))], xmax=13, ymax=9)),
('Угол между векторами', r'Даны векторы $\vec a(3;\,4)$ и $\vec b(-4;\,-3)$. Найдите косинус угла между ними.', -0.96,
 r'$\vec a\cdot\vec b=3\cdot(-4)+4\cdot(-3)=-24$. $|\vec a|=|\vec b|=\sqrt{25}=5$. $\cos\varphi=\dfrac{-24}{5\cdot5}=-0{,}96$.'),
('Скалярное произведение', r'Даны векторы $\vec a(5;\,2)$ и $\vec b(3;\,-6)$. Найдите скалярное произведение векторов $\vec a-\vec b$ и $5\vec a-\vec b$.', 172,
 r'$\vec a-\vec b(2;\,8)$, $5\vec a-\vec b=(25-3;\ 10+6)=(22;\,16)$. Произведение $2\cdot22+8\cdot16=172$.'),
]
