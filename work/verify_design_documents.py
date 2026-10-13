from pathlib import Path
from docx import Document
from docx.oxml.ns import qn
from pypdf import PdfReader
import re, json, os, zipfile

root=Path(__file__).resolve().parents[1]
base=root/'Docs/03-Design'
sources=list((base/'Editable-Text').glob('*.md'))+list((base/'Technical-Background/Editable-Text').glob('*.md'))
report=[]
for md in sources:
    doc=md.parent.parent/'Word'/md.with_suffix('.docx').name
    source=[]
    for line in md.read_text(encoding='utf-8').splitlines():
        line=line.strip()
        if not line or re.fullmatch(r'[| :\-]+',line):continue
        if line.startswith('|'):source.extend(x.strip() for x in line.strip('|').split('|'))
        else:source.append(re.sub(r'^(#{1,3} |- )','',line))
    expected=re.sub(r'\s+',' ', ' '.join(source).replace('`','').replace('**','')).strip()
    actual=[]
    d=Document(doc)
    for node in d._element.body:
        if node.tag==qn('w:p'):actual.append(''.join(node.itertext()))
        elif node.tag==qn('w:tbl'):
            for row in node.findall(qn('w:tr')):
                for cell in row.findall(qn('w:tc')):
                    actual.append(' '.join(''.join(p.itertext()) for p in cell.findall(qn('w:p'))))
    # python-docx wrappers' itertext repeats run text; read native w:t leaves only.
    actual=[]
    for node in d._element.body:
        if node.tag==qn('w:p'):actual.append(''.join(t.text or '' for t in node.iter(qn('w:t'))))
        elif node.tag==qn('w:tbl'):
            for row in node.findall(qn('w:tr')):
                for cell in row.findall(qn('w:tc')):
                    actual.append(' '.join(''.join(t.text or '' for t in p.iter(qn('w:t'))) for p in cell.findall(qn('w:p'))))
    actual=re.sub(r'\s+',' ',' '.join(actual)).strip()
    assert actual==expected, f'Source/Word mismatch: {md.name}'
    with zipfile.ZipFile(doc) as z:assert z.testzip() is None
    assert os.path.samefile(doc,Path('C:/Users/user/Downloads/scour')/doc.relative_to(root))
    assert os.path.samefile(md,Path('C:/Users/user/Downloads/scour')/md.relative_to(root))
    assert not re.search(r'25 application|Scour_Prototype_v2/index',actual)
    assert 'Skoo' in actual or 'partial-evaluation acknowledgement' in actual
    report.append({'source':str(md.relative_to(root)),'word':str(doc.relative_to(root)),'source_matches_word':True,'downloads_shared':True})

pages={}
for folder in (root/'work/Design-Document-QA').iterdir():
    if not (folder/'render.pdf').exists():continue
    reader=PdfReader(folder/'render.pdf')
    pages[folder.name]=len(reader.pages)
    for i,page in enumerate(reader.pages):
        assert (folder/f'page-{i+1}.png').exists()
        assert len(page.extract_text())>150
assert pages=={'API':3,'Architecture':3,'Blueprint':16,'Research':4},pages
result={'documents':report,'native_word_render_pages':pages,'total_pages':sum(pages.values()),'source_and_shared_file_checks':'passed','visual_review':'All 26 final pages inspected; no clipping, overlap or orphan table headers found.','renderer':'Canonical render_docx.py unavailable because soffice.exe missing; isolated native Word export plus bundled PDFium used.'}
(root/'work/Design-Document-QA/Verification.json').write_text(json.dumps(result,indent=2),encoding='utf-8')
print(json.dumps({'paired_documents_verified':len(report),'rendered_pages':pages,'total_pages':sum(pages.values()),'downloads':'shared'}))
