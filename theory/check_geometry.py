"""Regression checks for the geometry in the actual printable SVGs."""
from pathlib import Path
import math
import re
from xml.etree import ElementTree as ET

src = Path(__file__).parent / 'src'
def drawing(heading, name='01-full'):
    html = (src / (name+'.html')).read_text(encoding='utf8')
    block = html.split('<h4>'+heading+'</h4>',1)[1].split('</div>',1)[0]
    return ET.fromstring(re.search(r'<svg.*?</svg>',block,re.S).group())

def numbers(svg,idx=0):
    return [float(v) for v in re.findall(r'-?\d+(?:\.\d+)?',svg.findall('path')[idx].get('d'))]

def check(x,y):
    assert abs(x-y)<0.003,(x,y)

def edges(vertices):
    return zip(vertices,vertices[1:]+vertices[:1])

def circle(svg):
    c=svg.find('circle')
    return (float(c.get('cx')),float(c.get('cy'))),float(c.get('r'))

def inscribed(svg,points):
    (x,y),r=circle(svg)
    for (a,b),(c,d) in edges(points):
        check(abs((x-a)*(d-b)-(y-b)*(c-a))/math.hypot(c-a,d-b),r)

svg=drawing('Медиана к гипотенузе')
x,y,b,c,h=numbers(svg)
mx,my,u,v=numbers(svg,1)
check(mx,x)
check(my,y)
check(u,(b+c)/2)
check(v,(y+h)/2)
check(math.dist((x,y),(u,v)),math.dist((b,y),(c,h))/2)
x,y,b,c,h=numbers(drawing('Катет против 30°'))
check(math.degrees(math.atan2(y-h,b-x)),30)
svg=drawing('Описанный четырёхугольник')
x,y,b,c,d,e=numbers(svg)
inscribed(svg,[(x,y),(b,y),(c,d),(e,d)])
svg=drawing('Через вписанную окружность')
x,y,b,c,d=numbers(svg)
inscribed(svg,[(x,y),(b,y),(c,d)])
svg=drawing('Вписанный четырёхугольник')
o,r=circle(svg)
p=numbers(svg)
for xy in zip(p[::2],p[1::2]):
    check(math.dist(o,xy),r)
svg=drawing('Отрезки касательных')
o,r=circle(svg)
a,b,c,d,e,f=numbers(svg)[:6]
for xy in [(a,b),(e,f)]:
    check(math.dist(o,xy),r)
    check(math.dist(xy,(c,d)),math.sqrt(math.dist(o,(c,d))**2-r*r))
for name in ['01-full','03-full']:
    svg=drawing('Правильный шестиугольник',name)
    x,y,b,c,d,e,f,g,h,i=numbers(svg)
    for start,end in edges([(x,y),(b,y),(c,d),(e,f),(g,f),(h,i)]):
        check(math.dist(start,end),b-x)
print('OK: median, 30 degrees, tangency, cyclic vertices and regular hexagons')

for name in ['01-full','01','17','17-full']:
    endpoints=[]
    for title,expected in [('Центральный угол',120),('Вписанный угол',60),('Опирается на диаметр',90)]:
        svg=drawing(title,name)
        center,r=circle(svg)
        x,y,u,v,a,b=numbers(svg)
        for point in [(x,y),(a,b)]:
            check(math.dist(point,center),r)
        check(math.dist((u,v),center),0 if expected==120 else r)
        cosine=((x-u)*(a-u)+(y-v)*(b-v))/(math.dist((x,y),(u,v))*math.dist((a,b),(u,v)))
        check(math.degrees(math.acos(cosine)),expected)
        labels={el.text for el in svg.findall('text')}
        assert {'A','B','O' if expected==120 else 'C'}<=labels
        assert any(p.get('fill')=='#ffdb87' for p in svg.findall('path'))
        if expected!=90:
            endpoints.append((x,y,a,b))
            assert str(expected)+'°' in labels
            assert any(p.get('stroke')=='#db7600' for p in svg.findall('path'))
    assert endpoints[0]==endpoints[1]
print('OK: 120, 60 and 90 degrees, common arc, labels and markers in 4 PDFs')

# Compare slopes with the adjacent derivative graph in screen coordinates.
function, derivative = [drawing(t,'08-full') for t in ('График обычной функции','График производной')]
curve, slopes = [numbers(s,1) for s in (function,derivative)]
assert curve[::2]==slopes[::2]
axis = numbers(derivative)[1]
for i in range(3,len(curve)-2,2):
    dy=curve[i-2]-curve[i+2]
    value=axis-slopes[i]
    assert (abs(dy)<0.11 and abs(value)<0.11) or dy*value>0
for point in function.findall('circle'):
    x=float(point.get('cx'))
    check(slopes[2*curve[::2].index(x)+1],axis)
print('OK: derivative signs and stationary points')
