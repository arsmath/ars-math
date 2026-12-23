"""Полировка SVG: поля подписей, наложения и дубли рёбер; геометрия не меняется."""
import re
import xml.etree.ElementTree as ET


def polish_svg(n, source):
    root=ET.fromstring(source)
    view=[float(v) for v in root.get('viewBox','0 0 300 200').split()]
    width,height=view[2:]
    tag=lambda e:e.tag.rsplit('}',1)[-1]
    texts=[e for e in root.iter() if tag(e)=='text']
    plain=lambda e:''.join(e.itertext()).strip()
    def box(e):
        size=float(e.get('font-size','10' if n in (8,11) else '14'))
        x=float(e.get('x','0'));y=float(e.get('y','0'))
        w=max(1,len(plain(e)))*size*.55
        anchor=e.get('text-anchor','start')
        x-=w/2 if anchor=='middle' else w if anchor=='end' else 0
        return x,y-.85*size,w,size
    def collides(a,b):
        ax,ay,aw,ah=a;bx,by,bw,bh=b
        return min(ax+aw,bx+bw)-max(ax,bx)>2 and min(ay+ah,by+bh)-max(ay,by)>3
    if n in (8,11):
        # Название графика помещаем над сеткой, сохраняя координаты точек/кривых.
        for e in texts:
            if re.fullmatch(r"y\s*=\s*f'?\(x\)",plain(e)):
                e.set('x',str(width-14));e.set('y','10');e.set('font-size','10');e.set('text-anchor','end')
        indexed=[e for e in texts if re.fullmatch(r'x[₀-₉0-9]+',plain(e))]
        # В задачах на x₁…x₉ единичная подпись иногда попадает на подпись точки.
        # В этом случае убираем только эту лишнюю единицу, а не сдвигаем координаты.
        for parent in root.iter():
            for e in list(parent):
                if tag(e)=='text' and plain(e)=='1' and any(collides(box(e),box(other)) for other in indexed):parent.remove(e)
    elif n in (1,3,14,17):
        # Названия вершин приоритетны; размер/угол сдвигается на ближайшее свободное место.
        ordered=sorted(texts,key=lambda e:0 if re.fullmatch(r'[A-Z](?:[₀-₉0-9]+)?',plain(e)) else 1)
        occupied=[]
        for e in ordered:
            original=(float(e.get('x','0')),float(e.get('y','0')))
            initial=box(e)
            if any(collides(initial,b) for b in occupied):
                size=float(e.get('font-size','11'))
                offsets=[(22,0),(-22,0),(0,size+4),(0,-size-4),(26,size+4),(-26,size+4)] if plain(e)=='?' else [(0,size+4),(0,-size-4),(22,0),(-22,0),(26,size+4),(-26,size+4)]
                for dx,dy in offsets:
                    e.set('x',f'{original[0]+dx:.1f}');e.set('y',f'{original[1]+dy:.1f}')
                    b=box(e);x,y,w,h=b
                    if x>=3 and y>=2 and x+w<=width-3 and y+h<=height-2 and not any(collides(b,prev) for prev in occupied):break
                else:
                    e.set('x',str(original[0]));e.set('y',str(original[1]))
            occupied.append(box(e))
    # Fig.poly/seg могут независимо добавить одно и то же ребро.
    for parent in root.iter():
        seen=set()
        for e in list(parent):
            if tag(e)!='line':continue
            key=ET.tostring(e,encoding='unicode')
            if key in seen:parent.remove(e)
            else:seen.add(key)
    return ET.tostring(root,encoding='unicode')
