from pathlib import Path
import json,re,os,zipfile
from lxml import etree
import pypdfium2 as pdfium

root=Path(__file__).resolve().parents[1]
qa=root/'work/Referral-Teacher-Document-QA'
manifest=json.loads((qa/'manifest.json').read_text(encoding='utf-8'))
ns={'w':'http://schemas.openxmlformats.org/wordprocessingml/2006/main'}

def source_text(md):
    out=[]
    for line in md.splitlines():
        line=line.strip()
        if not line:continue
        if line.startswith('|'):
            if re.fullmatch(r'[| :\-]+',line):continue
            out.extend(x.strip() for x in line.strip('|').split('|'))
        else:out.append(re.sub(r'^(#{1,3} |- )','',line))
    return ' '.join(' '.join(out).split())

results=[]
for item in manifest:
    source=Path(item['source']);word=Path(item['word']);out=Path(item['qa'])
    with zipfile.ZipFile(word) as z:
        assert z.testzip() is None,word
        xml=etree.fromstring(z.read('word/document.xml'))
        body=' '.join(xml.xpath('//w:body//w:t/text()',namespaces=ns))
    assert ' '.join(body.split())==source_text(source.read_text(encoding='utf-8')), 'Source parity failed: '+str(source)
    for p in [source,word]:
        shared=Path('C:/Users/user/Downloads/scour')/p.relative_to(root)
        assert shared.exists() and os.path.samefile(p,shared), 'Downloads not shared: '+str(p)
    pdf=pdfium.PdfDocument(out/'render.pdf')
    for i in range(len(pdf)):
        page=pdf[i];bitmap=page.render(scale=1.5)
        bitmap.to_pil().save(out/f'page-{i+1}.png')
        bitmap.close();page.close()
    result={'word':str(word),'pages':len(pdf),'source_word_parity':'passed','package_integrity':'passed','downloads_samefile':'passed','visual_review':'pending'}
    results.append(result);pdf.close()

requirements=(root/'Docs/02-Analysis/Editable-Text/Scour_Referral_and_Teacher_Requirements.md').read_text(encoding='utf-8')
existing_ucs=set(re.findall(r'^### (UC\d+) ',(root/'Docs/02-Analysis/Editable-Text/Scour_User_Journeys_and_Use_Cases.md').read_text(encoding='utf-8'),re.M))
new_ucs=set(re.findall(r'^### (UC\d+) ',requirements,re.M))
assert new_ucs=={'UC10','UC11','UC12'} and not (new_ucs & existing_ucs), 'Use-case IDs collide'
for i in range(17,33):
    assert f'### FR{i} ' in requirements
    assert f'| T-FR{i} FR{i} |' in requirements
    assert f'| T-FR{i} FR{i} |' in (root/'Docs/02-Analysis/Editable-Text/Scour_Acceptance_and_Traceability.md').read_text(encoding='utf-8')
for index in ['README.md','Docs/README.md','Docs/01-Planning/README.md','Docs/02-Analysis/README.md','Docs/03-Design/README.md','Docs/04-Development/README.md']:
    path=root/index
    for target in re.findall(r'\]\(([^)]+)\)',path.read_text(encoding='utf-8')):
        if '://' in target or target.startswith('#'):continue
        resolved=(path.parent/target.split('#')[0]).resolve()
        assert resolved.exists(),f'Broken index link {index}: {target}'

record={'date':'2026-10-13','renderer':'isolated native Microsoft Word PDF export and bundled PDFium','canonical_renderer':'unavailable: soffice.exe missing','requirements':'FR17-FR32 with one mapped planned test each','indices':'local file links exist','application_tests':'not run: documentation-only changes; new module tests remain Pending','documents':results}
(qa/'Verification.json').write_text(json.dumps(record,indent=2),encoding='utf-8')
print(json.dumps({'documents':len(results),'pages':sum(r['pages'] for r in results),'checks':'parity, package, Downloads, requirement IDs and index links passed','page_counts':{Path(r['word']).stem:r['pages'] for r in results}},indent=2))
