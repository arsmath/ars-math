"""Independent, limited arithmetic checker for the production TeX. No eval or TeX execution.
A numerical counterexample disproves a key. Passing samples cannot prove completeness.
"""
import json, math, re, html
from pathlib import Path
from collections import Counter

ROOT=Path(__file__).resolve().parents[1]
BANK=json.loads((ROOT/'bank'/'bank.json').read_text('utf8'))['tasks']
from decimal import Decimal as D, getcontext
getcontext().prec=55
PI=math.pi

def clean(s):
    return re.sub(r'\\(?:left|right|bigl|bigr|;|!|,| )|\s','',html.unescape(s).replace(r'{,}', '.').replace('−','-').replace(r'\operatorname{tg}',r'\tan').replace(r'\operatorname{arctg}',r'\atan').replace(r'\lt ','<').replace(r'\gt ','>')).replace(r'\dfrac',r'\frac').replace(r'\tfrac',r'\frac').replace(r'\cdot','*').replace(r'\times','*').replace(':','/')

def test(cond):
    if not cond: raise ValueError('unsupported TeX')

class Formula:
    def __init__(self,s,dec=False):
        self.dec=dec
        self.s=clean(s)
        self.pos=0
        self.f=self.sum()
        test(self.pos==len(self.s))
    def __call__(self,x=0):
        val=self.f(x)
        test(val.is_finite() if self.dec else isinstance(val,(int,float)) and math.isfinite(val))
        return val
    def take(self,t):
        if not self.s.startswith(t,self.pos):return False
        self.pos+=len(t)
        return True
    def sum(self):
        a=self.product()
        while True:
            if self.take('+'):
                b=self.product()
                a=lambda x,a=a,b=b:a(x)+b(x)
            elif self.take('-'):
                b=self.product()
                a=lambda x,a=a,b=b:a(x)-b(x)
            else:return a
    def product(self):
        a=self.power()
        while self.pos<len(self.s) and self.s[self.pos] not in '+-)}]':
            divide=self.take('/')
            if not divide:self.take('*')
            b=self.power()
            if divide:
                def quotient(x,a=a,b=b):
                    den=b(x)
                    if abs(den)<(D('1e-48') if self.dec else 1e-13):raise ValueError('zero denominator')
                    return a(x)/den
                a=quotient
            else:a=lambda x,a=a,b=b:a(x)*b(x)
        return a
    def power(self):
        if self.take('-'):
            a=self.power()
            return lambda x:-a(x)
        if self.take('+'):return self.power()
        a=self.atom()
        if self.take('^'):
            if self.take(r'\circ'):return lambda x:a(x)*PI/180
            b=self.atom(True)
            return lambda x:a(x)**b(x)
        return a
    def atom(self,small=False):
        for start,end in [('(',')'),('{','}'),('[',']')]:
            if self.take(start):
                a=self.sum()
                test(self.take(end))
                return a
        if self.take('|x|'):return lambda x:abs(x)
        if self.take('x'):return lambda x:x
        if self.take(r'\pi'):return lambda x:PI
        if self.take(r'\frac'):
            a=self.atom(True)
            b=self.atom(True)
            def frac(x):
                den=b(x)
                if abs(den)<(D('1e-48') if self.dec else 1e-13):raise ValueError('zero denominator')
                return a(x)/den
            return frac
        if self.take(r'\sqrt'):
            degree=self.atom(True) if self.s.startswith('[',self.pos) else lambda x:2
            a=self.atom(True)
            return lambda x:a(x)**((D(1) if self.dec else 1)/degree(x))
        for op,fn in [(r'\sin',math.sin),(r'\cos',math.cos),(r'\tan',math.tan),(r'\atan',math.atan),(r'\log',math.log),(r'\lg',math.log10),(r'\ln',math.log)]:
            if not self.take(op):continue
            exp=None
            if self.take('^'):exp=self.atom(True)
            if op==r'\log':
                test(self.take('_'))
                base=self.atom(True)
                if exp is None and self.take('^'):exp=self.atom(True)
            arg=self.power()
            if self.s.startswith('x',self.pos) and op in (r'\sin',r'\cos',r'\tan'):
                self.pos+=1
                arg=lambda x,arg=arg:arg(x)*x
            elif op in (r'\sin',r'\cos',r'\tan') and self.take(r'\pi'):
                arg=lambda x,arg=arg:arg(x)*PI
            val=(lambda x:math.log(arg(x),base(x))) if op==r'\log' else (lambda x:fn(arg(x)))
            if self.dec and op in (r'\log',r'\lg'):
                def val(x):
                    v=arg(x)
                    test(v>0)
                    if op==r'\lg':return v.log10()
                    d=base(x)
                    test(d>0 and d!=1)
                    return v.ln()/d.ln()
            return (lambda x:val(x)**exp(x)) if exp else val
        number=re.match(r'\d' if small else r'\d+(?:\.\d+)?',self.s[self.pos:])
        test(number)
        self.pos+=len(number[0])
        value=(D if self.dec else float)(number[0])
        if not small and self.s.startswith(r'\frac',self.pos) and self.pos>0:
            rest=self.atom()
            return lambda x:value+rest(x)
        return lambda x:value

def chunks(s):
    return re.findall(r'\$([^$]*)\$',s)
def eq(x,y):
    return math.isclose(x,y,abs_tol=1e-8,rel_tol=1e-8)

def relation(expr,dec=False):
    sides=re.split(r'(\\leq?|\\geq?|=|>|<)',clean(expr))
    test(len(sides)==3)
    return Formula(sides[0],dec),sides[1],Formula(sides[2],dec)

def interval(s,dec=False):
    s=clean(s).strip('$ ')
    def number(q):
        if q.endswith(r'\infty'):return -math.inf if q.startswith('-') else math.inf
        return Formula(q,dec)()
    pieces=[]
    for part in s.split(r'\cup'):
        if part.startswith(r'\{') and part.endswith(r'\}'):
            for q in part[2:-2].split(';'):
                v=number(q)
                pieces.append((v,v,True,True))
        else:
            test(part[0] in '([' and part[-1] in ')]')
            l,r=map(number,part[1:-1].split(';'))
            pieces.append((l,r,part[0]=='[',part[-1]==']'))
    return pieces

def inside(x,pieces):
    return any((x>l or eq(x,l) and il) and (x<r or eq(x,r) and ir) for l,r,il,ir in pieces)

def exercise(t):
    first,*other=chunks(t['q'])
    if t['n']==6:
        f,sign,g=relation(first)
        v=float(t['a'])
        return eq(f(v),g(v)),[v,f(v),g(v)]
    if t['n']==7:
        alpha=0
        if r'\alpha' in first:
            func,value=other[0].split('=')
            v=Formula(value)()
            if func.startswith(r'\sin'):alpha=PI-math.asin(v) # third quadrant in 21,22
            else:alpha=2*PI-math.acos(v) if len(other)>1 else math.acos(v)
            first=first.replace(r'\alpha','x')
        f=Formula(first)
        return eq(f(alpha),float(t['a'])),[f(alpha),t['a']]
    if t['n']==13:
        f,sign,g=relation(first)
        pieces=interval(other[-1])
        part=t['ans'].split('б)')[-1]
        roots=[Formula(v)() for z in chunks(part) for v in z.split(';') if v.strip()]
        test(roots and len(pieces)==1)
        for x in roots:
            if not inside(x,pieces) or not eq(f(x),g(x)):return False,[x,f(x),g(x)]
        l,r,il,ir=pieces[0]
        for j in range(math.floor(l*48/PI),math.ceil(r*48/PI)+1):
            x=PI*j/48
            if not inside(x,pieces):continue
            try: hit=eq(f(x),g(x))
            except (ArithmeticError,ValueError,TypeError):continue
            if hit and not any(eq(x,v) for v in roots):return False,['missing',j,'π/48']
        return True,len(roots)
    if t['n']==15:
        f,sign,g=relation(first,True)
        pieces=interval(chunks(t['ans'])[0],True)
        points=set(D(i)/16 for i in range(-160,161))
        for a,b,il,ir in pieces:
            for v in (a,b):
                if math.isfinite(v):points.update([v-D('.005'),v,v+D('.005')])
        bounds={v for a,b,_,_ in pieces for v in (a,b)}
        for x in sorted(points):
            try:
                l,r=f(x),g(x)
                if l==r or (x in bounds and abs(l-r)<D('1e-44')):hit=sign in (r'\ge',r'\geq',r'\le',r'\leq')
                else:hit=l>r if sign in (r'\ge',r'\geq','>') else l<r
            except (ValueError,ArithmeticError,TypeError):hit=False
            if hit!=inside(x,pieces):return False,[x,hit,inside(x,pieces)]
        return True,len(points)

def arithmetic(records):
    count=0
    failures=[]
    seen=set()
    for name,texts in records:
        for tex in texts:
            parts=clean(tex).split('=')
            for a,b in zip(parts,parts[1:]):
                if (a,b) in seen or 'x' in a+b or re.search('[a-zа-я]',re.sub(r'\\[a-z]+','',a+b)):continue
                seen.add((a,b))
                # In a degree calculation a terminal ° labels the result.
                rhs=b[:-6] if b.endswith(r'^\circ') and not re.search(r'\\(sin|cos|tan|circ|pi)',a+b[:-6]) else b
                try:f,g=Formula(a),Formula(rhs);x,y=f(),g()
                except (ValueError,ArithmeticError,TypeError,IndexError):continue
                count+=1
                if not eq(x,y):failures.append((name,a+'='+b,x,y))
    return count,failures

def mentioned(t):
    """Check that the answer is present somewhere in a numeric solution, not its proof."""
    if t['n']>12:return
    q=chunks(t['sol'])
    a=t['a']
    q+=re.findall(r'(?<!\d)(\d+)(?:%| ч\.)',t['sol'].split('$')[-1])
    for block in reversed(q):
        part=clean(re.split(r'=|\\approx|\\ge|\\le',block)[-1]).removesuffix(r'\%')
        part=part.removesuffix(r'^\circ')
        if 'x' in part:continue
        try:
            if eq(Formula(part)(),float(a)):return True
        except (ValueError,TypeError,ArithmeticError,IndexError):pass
    return False

def audit():
    checked=Counter()
    bad=[];unparsed=[]
    for t in BANK:
        if t['n'] not in (6,7,13,15):continue
        try:ok,info=exercise(t)
        except (ValueError,ArithmeticError,TypeError,IndexError):
            unparsed.append(t['id']);continue
        checked[t['n']]+=1
        if not ok:bad.append((t['id'],info))
    missing=[t['id'] for t in BANK if mentioned(t) is False]
    print('checked answers',dict(checked),'conflicts',bad,'unparsed',unparsed,'missing from solution',missing)
    failures=len(bad)+len(unparsed)+len(missing)
    pages=[(file.name,re.findall(r'\\\((.+?)\\\)',file.read_text('utf8'),re.S)) for file in sorted((ROOT/'theory/src').glob('*.html'))]
    import sys
    sys.path.insert(0,str(ROOT / 'theory'))
    from reference import build
    guides=[(guide['file'],re.findall(r'\\\((.+?)\\\)','\n'.join(guide['pages']),re.S)) for guide in build()]
    for label,rec in [('bank',[(t['id'],chunks(t['sol'])) for t in BANK]),('theory',pages),('guides',guides)]:
        count,errors=arithmetic(rec)
        print(label,count,'numeric steps, mismatches',errors[:10])
        failures+=len(errors)
    if failures:raise SystemExit(1)
if __name__=='__main__':audit()
