"""Verify exported PDF inventory, rendering and page bounds."""
from pathlib import Path
import json
import pymupdf as pdf

root = Path(__file__).resolve().parents[1]
src = root / 'public' / 'theory'
entries = {}
for index in ('index.json', 'spravka.json'):
    for row in json.loads((src / index).read_text('utf8')):
        entries[row['file']] = row['pages']
assert set(entries) == {f.name for f in src.glob('*.pdf')}
count = 0
for name, pages in entries.items():
    path = src / name
    assert path.read_bytes() == (root / 'docs' / 'theory' / name).read_bytes(), name
    with pdf.open(path) as book:
        assert len(book) == pages and not book.is_repaired, name
        toc = book.get_toc()
        assert [row[2] for row in toc] == list(range(1, pages+1)), (name,toc)
        assert all(len(row[1])>4 and '\ufffd' not in row[1] for row in toc), name
        for page in book:
            count += 1
            ref = (name, page.number+1)
            assert abs(page.rect.width-595)<2 and abs(page.rect.height-842)<2, ref
            pix = page.get_pixmap(matrix=pdf.Matrix(.5,.5), colorspace=pdf.csGRAY)
            assert sum(v<150 for v in pix.samples)>500, ref
            if name.startswith('spravka-'):
                text = page.get_text()
                assert 'ПРИМЕР' in text and 'Главное' in text and 'СПРАВОЧНИК' in text, ref
                assert len(text.splitlines()) >= 12 and '\ufffd' not in text, ref
                assert not any(img['bbox'][1]>60 for img in page.get_image_info()), ref
            links = page.get_links()
            assert any(l.get('uri')=='https://t.me/arsmath_bot' for l in links), ref
            targets = {l.get('page') for l in links if l['kind'] in (pdf.LINK_GOTO,pdf.LINK_NAMED)}
            assert all(i in targets for i in (page.number-1,page.number+1) if 0<=i<pages), (ref,targets)
            # Verify rendered header, bright green mark and gold node, not only PDF text.
            header = page.get_pixmap(clip=pdf.Rect(0,0,85,55))
            rgb = header.samples
            pixels = list(zip(rgb[0::3],rgb[1::3],rgb[2::3]))
            assert sum(g>180 and g>b+25 and r>90 for r,g,b in pixels)>5, ref
            assert sum(r>200 and g>140 and b<150 for r,g,b in pixels)>1, ref
            bounds = page.rect + (-1,-1,1,1)
            for block in page.get_text('blocks'):
                assert bounds.contains(pdf.Rect(block[:4])), (ref, block[:4])
            assert all(link.get('uri','').startswith('https://') for link in page.get_links() if link.get('uri')), ref
print('OK', len(entries), 'PDFs,', count, 'pages')
