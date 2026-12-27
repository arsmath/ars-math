"""Structural checks for every bank task plus numerical checks for selected figures."""
from pathlib import Path
import math, json, re, sys, xml.etree.ElementTree as ET
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'bank'))
import figs
tasks=json.loads((root/'bank/bank.json').read_text(encoding='utf8'))['tasks']
report=[]
for t in tasks:
    src=t.get('svg')
    item={'id':t['id'],'svg':bool(src)}
    report.append(item)
    if not src:
        assert not re.search('на рисунке|по рисунку|на чертеже',t['q'],re.I),t['id']
        continue
    r=ET.fromstring(src)
    x,y,w,h=map(float,r.attrib['viewBox'].split())
    assert w>0 and h>0 and len(r)>0 and not re.search(r'NaN|Infinity|undefined',src),t['id']
    for label in r.iter('text'):
        assert x<=float(label.get('x',0))<=x+w and y<=float(label.get('y',0))<=y+h,t['id']
    if t['id']=='1-1':
        a,b,c=[(float(l.get('x1')),float(l.get('y1'))) for l in r.findall('line')[:3]]
        assert abs(math.degrees(math.atan2(a[1]-c[1],c[0]-a[0]))-37)<.1
        assert abs(math.dist(a,c)-math.dist(b,c))<.1
        assert '37°' in src
    if t['n']!=1:continue
    index=t['idx']+1
    expected={1:('BAC',37),2:('ACB',104),3:('ABC',86),4:('ACB',72),5:('BAC',56),6:('ABC',30),
      11:('ACB',58),12:('BAC',44),13:('BAC',30),16:('BAC',math.degrees(math.acos(.7))),17:('BAC',math.degrees(math.acos(.28))),
      23:('ABC',35),24:('ABC',66),25:('ABC',31),26:('ABC',31),27:('ABC',23),28:('ABC',6),
      37:('CDA',78),42:('BAD',58),43:('ABC',77),44:('ACB',36),45:('AOB',56),46:('AOD',114),47:('BAC',32),48:('ACB',40),
      49:('ABC',98),50:('BCD',91),51:('CAD',35),52:('ACO',27),53:('ACO',28),54:('ACB',122),55:('ABC',46),56:('ACB',45),57:('ACB',135)}
    if index not in expected:continue
    f=figs.triangle if index<29 else figs.quad if index<38 else figs.circle
    points=f(t['q'],t['grp']).P
    key,value=expected[index]
    a,b,c=[points[v] for v in key]
    u,v,z=math.dist(a,b),math.dist(b,c),math.dist(a,c)
    actual=math.degrees(math.acos((u*u+v*v-z*z)/(2*u*v)))
    assert abs(actual-value)<.01,(index,key,value,actual)
    item['angle_checked']=[key,value]
print('PASS',len(tasks),'bank entries,',sum(x['svg'] for x in report),'SVGs,',sum('angle_checked' in x for x in report),'angle checks')
if len(sys.argv)>1:Path(sys.argv[1]).write_text(json.dumps(report,indent=2),encoding='utf8')
