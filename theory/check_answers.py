"""Regression checks for the self-test keys. Run alongside check_geometry.py."""
from pathlib import Path
import math
import re
from fractions import Fraction

root=Path(__file__).parent/'src'
def key(n):
    s=(root/(n+'.html')).read_text(encoding='utf8')
    block=re.search(r'Ответы(?: б\))?:</b>(.*?)</',s,re.S).group(1)
    parts=re.split(r'\d+\)\s+',block.replace('&nbsp;',' '))[1:]
    return [t.strip().replace(r'\(','').replace(r'\)','').replace('−','-').replace('{,}',',') for t in parts]

# Expected values independently calculated from the exercises, in the printed units.
short=[
'76 0,38 45 8 40 76 12 34','10 25 1 -14 0,96 -5 10 5','27 7 21 27 80 5 40 40',
'0,46 0,33 0,6 0,75 0,08 0,42 0,12 0,9','0,512 0,9025 0,84 0,33 0,0464 0,13 0,32 3',
'1 -0,5 2,5 6 5 77 1 -0,5','9 -4 33 2,5 -0,8 6 3 4','7 5 10 2 -3 3 10 4',
'1,8 55 20 0,08 375 7','15 2 72 21 4 4','21 8 -0,5 8 4 9','4 2 1 0 5 4']
long=[
'133 900 7,5 9 13 10','10 10 4 10 6 45','27 7 8 15 20 240',
'0,65 0,125 0,3 0,17 0,98 0,2','0,64 0,01 0,91 0,9375 0,48 0,13',
'6 19 16 -4 -3 1','9 6 -8 8 4 9','2 -3 5 -2 10 10','10 10000 16 16 60 60',
'40 10 24 21 15 50',*short[-2:]]
for suffix,rows in [('',short),('-full',long)]:
    for i,expected in enumerate(rows,1):
        n=f'{i:02}'+suffix
        assert key(n)==expected.split(),(n,key(n))

# All roots of these five equations are multiples of pi/12.
sin,cos,pi=math.sin,math.cos,math.pi
trig=[(12,30,lambda x:2*sin(x)**2-sin(x)),(-24,-6,lambda x:2*cos(x)**2+3*sin(x)-3),
      (12,30,lambda x:cos(2*x)+sin(x)),(-12,6,lambda x:sin(2*x)-cos(x)),
      (-12,6,lambda x:2*sin(x)**2+sin(2*x))]
def as_pi(s):
    s=s.strip().replace(r'\frac','').replace('{','').replace('}','')
    if s=='0':return 0
    a,b=s.split(r'\pi')
    return Fraction(int(a+'1' if a in ('','-') else a),int(b or 1))
intervals=[r'[0;1]',r'(-\infty;0)\cup(1;+\infty)',r'(1;9]',r'(-2;2)',r'(-\infty;2)\cup[3;+\infty)',r'[3;5)']
for suf in ('','-full'):
    assert len(key('13'+suf))==5
    for (a,b,f),s in zip(trig,key('13'+suf)):
        assert [Fraction(j,12) for j in range(a,b+1) if abs(f(pi*j/12))<1e-8]==[as_pi(t) for t in s.split(';\\ ')],s
    assert key('14'+suf)==[r'\frac{4\sqrt3}3',r'45^\circ',r'60^\circ',r'45^\circ',r'\frac{\sqrt2}2']
    assert key('15'+suf)==([intervals[0]]+intervals[3:] if suf else intervals)
    assert key('16'+suf)==['121 000 руб.','810 тыс. руб.']+(['10'] if suf else ['1,278 млн руб.','10','331 000 руб.'])
    assert key('17'+suf)==['0,2','8','9','4,8','6']
    assert key('18'+suf)[:4]==[r'a\lt 4',r'k=\pm2',r'a\ne2',r'a=\pm2']
    assert key('18'+suf)[4]==r'a\in\{-1;0;1\}' if suf else key('18')[4].endswith('таких a нет')
    v=key('19'+suf)
    assert v[0].startswith('нет') and v[1]=='55' and v[2].startswith('нет') and v[4].startswith('нет')
    assert v[3]==('12 и 840' if suf else '304')
assert 6 < Fraction(15359,2310) < Fraction(665,100)
assert [sum(range(2,2*(35-k)+1,2))+sum(range(3,10*k,10)) for k in (0,2,4,6)]==[1260,1138,1064,1038]
assert sum(set(range(1,104))-{70,84,98,103})+119==5120
print('OK:',sum(len(key(f.stem)) for f in root.glob('*.html')),'answers')
