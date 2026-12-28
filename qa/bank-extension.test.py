"""Проверки авторского пополнения и неизменности идентичности старых задач."""
from pathlib import Path
from fractions import Fraction as F
import json, hashlib, math, itertools

root=Path(__file__).resolve().parent.parent
b=json.loads((root/'bank/bank.json').read_text(encoding='utf-8'))
by={t['id']:t for t in b['tasks']}
baseline=json.loads((root/'qa/bank-baseline.json').read_text(encoding='utf-8'))
launch=json.loads((root/'qa/launch-baseline.json').read_text(encoding='utf-8'))
assert len(by)==len(b['tasks']), 'Duplicate task ID'
assert not (baseline.keys() & launch['extra'].keys())
for key,digest in {**baseline,**launch['extra']}.items():
    t=by[key]
    actual=hashlib.sha256(json.dumps([t['q'],t.get('a'),t.get('ans')],ensure_ascii=False,separators=(',',':')).encode()).hexdigest()
    assert actual==digest, f'Existing task identity changed: {key}'
old_variants=json.loads((root/'bank/variants.json').read_text(encoding='utf-8'))
assert b['variants'][:len(old_variants)]==old_variants
new={t['n']:t for t in b['tasks'] if t.get('extension')=='launch2026'}
assert len(new)==19
expected={
 1:F(9**2,15),2:math.hypot(2*3-1,2*(-2)+4),3:math.sqrt(3**2+4**2+12**2),
 4:F(sum(i%6==0 for i in range(101,141)),40),
 5:F(sum(sum(bits)==3 for bits in itertools.product([0,1],repeat=4)),16),
 6:F(5,2),7:math.log2(80/5)+7,8:3*5**2-12*5,9:math.sqrt(54/1.5),
 10:1/(F(1,12)+F(1,18)),11:-2*5+3,12:max(x**3-12*x+7 for x in [-3,-2,1])}
for n,a in expected.items():assert abs(float(a)-new[n]['a'])<1e-10,(n,a)
# №13: полный отбор по всем сериям, включая оба конца отрезка.
roots=sorted({round((start+2*n)*math.pi,10) for start in [F(1,6),F(5,6),F(1,2)] for n in range(-4,5) if 1<=start+2*n<=3})
assert roots==[round(x*math.pi,10) for x in [F(13,6),F(5,2),F(17,6)]]
assert all(abs(2*math.sin(x)**2-3*math.sin(x)+1)<1e-8 for x in roots)
# №14: три точки плоскости и отсутствие пересечения BD с ней.
assert all(x+y-z==0 for x,y,z in [(0,0,0),(6,0,6),(0,6,6)])
assert all(abs((6-6*t)+6*t-6)<1e-12 for t in [-10,0,.4,1,20])
assert math.isclose(12/math.sqrt(3),4*math.sqrt(3))
# №15: исходное логарифмическое неравенство, ОДЗ и граничная точка.
for x in [F(k,10) for k in range(-30,81)]:
 actual=x>3 and math.log2(float(x-1))+math.log2(float(x-3))<=3+1e-12
 assert actual==(3<x<=5),x
# №16: независимый пошаговый расчёт долга и платежей, в точных дробях.
debt=F(1200000);paid=[]
for year in range(3):
 interest=debt/5;payment=F(400000)+interest;paid.append(payment);debt=debt+interest-payment
assert debt==0 and sum(paid)==1680000 and paid==[640000,560000,480000]
# №17: площадь и полупериметр малого прямоугольного треугольника.
ah,ch,ac=F(36,10),F(48,10),F(6)
assert ah*ch/((ah+ch+ac))==F(6,5)
# №18: число различных корней при всех типах значений параметра.
for a,count in [(-1,0),(0,2),(F(1,10),4),(2,4),(F(39,10),4),(4,3),(5,2)]:
 r={round(sign*math.sqrt(float(v)),10) for v in [4+a,4-a] if a>=0 and v>=0 for sign in [-1,1]}
 assert len(r)==count,(a,r)
# №19: обе конструкции, нижняя оценка и достижимость минимума.
assert sum(range(1,10))+36>80
assert sum([*range(1,10),35])==80
example=[3,4,5,6,7,9,10,11,12,13]
assert len(set(example))==10 and sum(example)==80 and max(example)==13
assert sum(range(3,13))==75<80
papers={v['id']:v['tasks'] for v in b['variants']}
assert len(papers)==len(b['variants']), 'Duplicate variant ID'
for key,ids in launch['papers'].items():
    assert papers[key]==ids, f'Published paper changed: {key}'
for key,ids in papers.items():
    assert [by[id]['n'] for id in ids]==list(range(1,20)), key
    assert sum(by[id].get('max',1) for id in ids)==32, key
for n in range(1,20):
    rows=[row for row in b['tasks'] if row['n']==n]
    assert [row['idx'] for row in rows]==list(range(len(rows))), n
    assert any(row.get('free') for row in rows), n

assert b['variants'][8]['tasks']==[new[n]['id'] for n in range(1,20)]
print('PASS: 761 launch task identities, 9 fixed variants, 19 new answers/proofs, new complete variant')

practice=[t for t in b['tasks'] if t.get('extension')=='practice']
assert len(practice)==len(set(t['q'] for t in practice))==120
assert all(t['free'] and t['sol'] and t['id'] not in baseline for t in practice)
assert not set(t['q'] for t in practice).intersection(t['q'] for t in b['tasks'] if t not in practice)
groups={n:[t for t in practice if t['n']==n] for n in (2,4,5,6,7,9,10,11,12)}
for i,k in enumerate(range(2,14)):
    batch=[rows[i] for n,rows in groups.items() if n!=6]
    assert [t['a'] for t in batch]==[4*k-3*(k+1),float(1-F(k,40)),float(1-F(k,100)*F(5,100)),k**10/k**8,math.sqrt(6*k*k/6),1/(F(1,3*k)+F(1,6*k)),3*k+k+1,k]
    x,y=[t['a'] for t in groups[6][2*i:2*i+2]]
    assert math.sqrt(3*x+k*k+3*k)==k and math.log2(2*y+32-2*k)==5
print('PASS: 120 free exercises, 10 templates, answers and unique questions')
