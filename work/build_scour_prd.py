from pathlib import Path
import re
from docx import Document
from docx.shared import Pt, Inches, RGBColor
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

root=Path(__file__).resolve().parents[1]
base=root/'Docs/02-Analysis'
source=base/'Editable-Text/Scour_Product_Requirements_Document.md'
target=base/'Word/Scour_Product_Requirements_Document.docx'
d=Document(base/'Word/Scour_Production_Requirements.docx')
for child in list(d._element.body):
    if child.tag!=qn('w:sectPr'):d._element.body.remove(child)
d.styles['Title'].font.color.rgb=RGBColor(0,0,0)
d.styles['Title'].font.size=Pt(26)
for name in ['Heading 1','Heading 2']:
    d.styles[name].font.color.rgb=RGBColor.from_string('075E59')
    d.styles[name].paragraph_format.keep_with_next=True
d.styles['Heading 1'].paragraph_format.space_before=Pt(16)
d.styles['Heading 2'].paragraph_format.space_before=Pt(8)
d.styles['Heading 2'].paragraph_format.space_after=Pt(5)
d.styles['Normal'].font.size=Pt(11)
d.styles['Normal'].paragraph_format.space_after=Pt(5)
d.styles['List Bullet'].paragraph_format.space_after=Pt(3)
for section in d.sections:
    for p in section.footer.paragraphs:
        for r in p.runs:r.text=r.text.replace('Scour Phase 2','Scour Phase 2 PRD')
def paragraph(text,style=None):
    p=d.add_paragraph(style=style)
    p.add_run(text)
    return p
lines=source.read_text(encoding='utf-8').splitlines();i=0
while i<len(lines):
    line=lines[i].strip();i+=1
    if not line:continue
    if line.startswith('|'):
        rows=[line]
        while i<len(lines) and lines[i].strip().startswith('|'):
            rows.append(lines[i].strip());i+=1
        values=[[x.strip() for x in row.strip('|').split('|')] for row in rows if not re.fullmatch(r'[| :\-]+',row)]
        table=d.add_table(rows=1,cols=len(values[0]));table.style='Table Grid'
        widths=[2.1,4.9] if len(values[0])==2 else [1.15,3.45,2.4]
        if values[0][0]=='Decision':widths=[1.65,1.4,3.95]
        table.autofit=False
        for col,width in zip(table.columns,widths):col.width=Inches(width)
        for j,items in enumerate(values):
            cells=table.rows[0].cells if j==0 else table.add_row().cells
            for cell,text,width in zip(cells,items,widths):
                cell.width=Inches(width)
                cell.paragraphs[0].add_run(text)
                cell.paragraphs[0].paragraph_format.space_before=Pt(4)
                cell.paragraphs[0].paragraph_format.space_after=Pt(4)
                for run in cell.paragraphs[0].runs:run.font.size=Pt(10)
                if j==0:
                    for run in cell.paragraphs[0].runs:run.bold=True
                    cell.paragraphs[0].paragraph_format.keep_with_next=True
                    shade=OxmlElement('w:shd');shade.set(qn('w:fill'),'E4F2ED');cell._tc.get_or_add_tcPr().append(shade)
            if j==0:
                repeat=OxmlElement('w:tblHeader');table.rows[0]._tr.get_or_add_trPr().append(repeat)
            avoid=OxmlElement('w:cantSplit');table.rows[j]._tr.get_or_add_trPr().append(avoid)
        paragraph('').paragraph_format.space_after=Pt(0)
    elif line.startswith('# '):paragraph(line[2:],'Title')
    elif line.startswith('## '):paragraph(line[3:],'Heading 1')
    elif line.startswith('### '):paragraph(line[4:],'Heading 2')
    elif line.startswith('- '):paragraph(line[2:],'List Bullet')
    elif re.match(r'^\d+\. ',line):paragraph(line,'List Paragraph')
    else:
        text=line
        while i<len(lines) and lines[i].strip() and not re.match(r'^(#|\||- |\d+\. )',lines[i].strip()):
            text+=' '+lines[i].strip();i+=1
        paragraph(text)
d.core_properties.title='Scour Product Requirements Document'
d.core_properties.subject='Scour product scope outcomes journeys and release criteria'
d.core_properties.author='Scour'
d.save(target)

p=base/'README.md'
s=p.read_text(encoding='utf-8-sig').replace('Eight production analysis drafts.', 'Nine product and production analysis documents, including the dedicated PRD.').replace('## Documents','## Documents\n\n- [Product Requirements Document](Word/Scour_Product_Requirements_Document.docx) — [editable source](Editable-Text/Scour_Product_Requirements_Document.md)')
s=s.replace('Use these separate documents as the current baseline.', 'Start with the PRD for product purpose, outcomes, scope and priorities. Production Requirements remains the detailed engineering specification, supported by the other analysis documents. Open choices remain provisional. Use these separate documents as the current baseline.')
p.write_text(s,encoding='utf-8')
p=root/'Docs/README.md'
s=p.read_text(encoding='utf-8-sig').replace('Eight production analysis drafts.', 'Nine analysis documents including the dedicated PRD.').replace('Accepted v2 application direction and official H logo.', 'Current cream/teal/coral application design and D logo with Skoo mascot.')
p.write_text(s,encoding='utf-8')
p=root/'README.md'
s=p.read_text(encoding='utf-8').replace('- [SDLC documents]', '- [Product requirements](Docs/02-Analysis/Word/Scour_Product_Requirements_Document.docx)\n- [SDLC documents]')
p.write_text(s,encoding='utf-8')
print('Created PRD Word/source pair and updated project navigation.')
