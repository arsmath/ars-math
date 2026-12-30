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
