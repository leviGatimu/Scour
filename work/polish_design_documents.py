from pathlib import Path
from docx import Document
from docx.shared import Pt
from docx.oxml.ns import qn

root=Path(__file__).resolve().parents[1]
base=root/'Docs/03-Design'
heading_names={
 'Home index':'Home page','Discovery discover':'Discovery page',
 'Guided needs fit profile':'Guided needs page',
 'Shortlist shortlist':'Shortlist page','Comparison compare':'Comparison page',
 'Visit visit':'Visit checklist','Guides guides and guide':'Guides and articles',
 'Coverage coverage':'Coverage page','Report report':'Correction report page',
 'Privacy privacy':'Privacy page','For schools for schools':'Institution entry page',
 'Claim claim':'Claim a school page','Dashboard dashboard':'School dashboard',
 'Profile editor profile edit':'Profile editor','Fees fees edit':'Fees editor',
 'Programmes programmes edit':'Programmes editor',
 'Submissions submissions':'Submission history','Administrator queue admin':'Administrator queue',
 'Review review':'Review decision','Imports imports':'Imports workspace',
 'Corrections corrections':'Corrections workspace',
}
for md in list((base/'Editable-Text').glob('*.md'))+list((base/'Technical-Background/Editable-Text').glob('*.md')):
    s=md.read_text(encoding='utf-8')
    for old,new in heading_names.items():s=s.replace('### '+old+'\n','### '+new+'\n')
    s=s.replace('not a implemented three-screen wizard','not an implemented three-screen wizard')
    s=s.replace('Architecture and data documents from version 0.1 remain useful drafts; this document supersedes their limited screen coverage.', 'The architecture and API drafts are aligned to version 0.2; this blueprint supplies the current screen and interaction design.')
    md.write_text(s,encoding='utf-8')
    word=md.parent.parent/'Word'/md.with_suffix('.docx').name
    d=Document(word)
    for p in d.paragraphs:
        if p.text in heading_names:p.text=heading_names[p.text]
        for r in p.runs:
            r.text=r.text.replace('not a implemented three-screen wizard','not an implemented three-screen wizard').replace('Architecture and data documents from version 0.1 remain useful drafts; this document supersedes their limited screen coverage.', 'The architecture and API drafts are aligned to version 0.2; this blueprint supplies the current screen and interaction design.')
    d.styles['Heading 1'].paragraph_format.space_before=Pt(18)
    d.styles['Heading 2'].paragraph_format.space_after=Pt(5)
    d.styles['List Bullet'].paragraph_format.space_after=Pt(3)
    for table in d.tables:
        for cell in table.rows[0].cells:
            for p in cell.paragraphs:p.paragraph_format.keep_with_next=True
    d.save(word)
p=base/'Design-System/pages/D-Brand-Redesign.md'
s=p.read_text(encoding='utf-8-sig').replace('Earlier Word design docs remain baselines; MASTER.md and this amendment provide current styling.', 'Word design documents and editable sources now reflect this revision; MASTER.md and this amendment provide supporting design detail.')
p.write_text(s,encoding='utf-8')
print('Polished headings, spacing and table header pagination in four Word/source pairs.')
