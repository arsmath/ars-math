"""Add one verified Cyrillic bookmark for each printed sheet without flattening links."""
import json
import sys
from pathlib import Path
import pymupdf as pdf

ROOT = Path(__file__).parent
OUT = ROOT.parent / 'public' / 'theory'

def toc(entry, topics):
    result=[]
    assert len(topics)==entry['pages'], entry['file']
    for i,heads in enumerate(topics,1):
        title=heads[0] if heads else entry['title']
        if title=='Частые ошибки' and 'Проверь себя' in heads:
            title='Частые ошибки и самопроверка'
        if len(heads)>1 and title in ('Треугольник','Окружность','Как оформить','Как оформлять','Вклады','Система или совокупность'):
            title+=' · '+heads[1][0].lower()+heads[1][1:]
        result.append([1,f'{i}. {title}',i])
    return result

def update(name):
    manifest=OUT / (name+'.json')
    entries=json.loads(manifest.read_text('utf8'))
    topics=json.loads((ROOT / (name+'-topics.json')).read_text('utf8'))
    assert set(topics)=={t['file'] for t in entries}
    for t in entries:
        file=OUT / t['file']
        outline=toc(t,topics[t['file']])
        with pdf.open(file) as book:
            if book.get_toc()!=outline:
                assert len(book)==t['pages'], t['file']
                book.set_toc(outline)
                book.set_metadata({'title':t['title']+' · Arsinus','author':'Arsinus','subject':'ЕГЭ · профильная математика'})
                data=book.tobytes(garbage=4, deflate=True, no_new_id=True)
                with pdf.open(stream=data,filetype='pdf') as check:
                    assert check.get_toc()==outline, file
                file.write_bytes(data)
        t['kb']=round(file.stat().st_size/1024)
    manifest.write_text(json.dumps(entries,ensure_ascii=False,indent=1)+'\n',encoding='utf8',newline='\n')

if __name__=='__main__':
    for name in sys.argv[1:] or ('index','spravka'):
        update(name)
