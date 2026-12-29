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
        for page in book:
            count += 1
            ref = (name, page.number+1)
            assert abs(page.rect.width-595)<2 and abs(page.rect.height-842)<2, ref
            pix = page.get_pixmap(matrix=pdf.Matrix(.5,.5), colorspace=pdf.csGRAY)
            assert sum(v<150 for v in pix.samples)>500, ref
            bounds = page.rect + (-1,-1,1,1)
            for block in page.get_text('blocks'):
                assert bounds.contains(pdf.Rect(block[:4])), (ref, block[:4])
            assert all(link.get('uri','').startswith('https://') for link in page.get_links() if link.get('uri')), ref
print('OK', len(entries), 'PDFs,', count, 'pages')
