from pathlib import Path
import json, re, shutil, os, zipfile
from docx import Document
from docx.shared import Pt, Inches, RGBColor
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.enum.table import WD_CELL_VERTICAL_ALIGNMENT

ROOT = Path(__file__).resolve().parents[1]
QA = ROOT / 'work/Referral-Teacher-Document-QA'
QA.mkdir(parents=True, exist_ok=True)
ARCHIVE = ROOT / 'Archive/Document-Revisions/2026-10-13-Referral-Teacher'
ARCHIVE.mkdir(parents=True, exist_ok=True)
prd = ROOT/'Docs/02-Analysis/Editable-Text/Scour_Product_Requirements_Document.md'
srs = ROOT/'Docs/02-Analysis/Editable-Text/Scour_Production_Requirements.md'
acceptance = ROOT/'Docs/02-Analysis/Editable-Text/Scour_Acceptance_and_Traceability.md'
new_sources = [
    ROOT/'Docs/01-Planning/Editable-Text/Scour_Revenue_and_Recruitment_Plan.md',
    ROOT/'Docs/02-Analysis/Editable-Text/Scour_Referral_and_Teacher_Requirements.md',
    ROOT/'Docs/03-Design/Technical-Background/Editable-Text/Scour_Referral_and_Teacher_System_Design.md',
]

def word_path(p):
    return p.parent.parent/'Word'/(p.stem+'.docx')

def backup(p):
    dst = ARCHIVE/p.relative_to(ROOT)
    dst.parent.mkdir(parents=True, exist_ok=True)
    if p.exists() and not dst.exists(): shutil.copy2(p, dst)

for p in [prd,srs,acceptance]:
    backup(p); backup(word_path(p))

def replace_once(text, old, new):
    if text.count(old) != 1: raise ValueError('Expected one occurrence: '+old[:100])
    return text.replace(old,new,1)

s=prd.read_text(encoding='utf-8-sig')
s=replace_once(s,'Version 0.1 | 6 October 2026','Version 0.2 | 13 October 2026')
s=replace_once(s,'Development remains on hold until the founder requests it.',
    'The founder authorised preparation for local development on 7 October 2026. This revision records referral tracking and teacher recruitment as product additions; it does not establish implementation, launch approval or settled commercial terms.')
s=replace_once(s,'Resolve contradictions explicitly and update affected documents together.',
    'Resolve contradictions explicitly and update affected documents together. The 13 October additions are detailed in Scour Referral and Teacher Requirements, which adds FR17 to FR32 and planned tests. Scour Revenue and Teacher Recruitment Plan extends planning; Scour Referral and Teacher System Design extends screen, data and API design. The original discovery contracts remain applicable.')
s=replace_once(s,'### School and operational users',
    '### Teachers and hiring users\n\nTeachers need to find legitimate school vacancies, review requirements, create a private teacher profile, apply and track progress. Verified school hiring staff need to publish vacancies and review only their authorised applicants. A teacher account does not prove qualifications or grant school authority.\n\n### School and operational users')
s=replace_once(s,'## Core product journeys', '''## Referral tracking and teacher recruitment

### Registered introductions and income

Scour needs a sustainable income while families continue to search freely. A school-page view cannot establish that a student enrolled because of Scour. Register an introduction only when a family chooses a supported contact or visit action, verifies the permitted adult contact and consents to sharing with the named school. Save the learner, school/offering, intake, origin, introduction date and relevant partner terms. The school acknowledges a new prospect or disputes a pre-existing application.

Track the visit/application separately from enrolment. The school supplies agreed enrolment evidence; the family confirms or disputes the outcome. Scour reviews the statements, evidence and qualifying conditions. Only an eligible reviewed enrolment creates a commission under active school terms; invoicing and payment reconciliation are separate. School silence, a click, a visit or an offer never becomes a paid outcome automatically. Offline enrolments without a registered introduction may remain unknown. No government student database is required for this flow.

The school pays, not the family. Rates, fixed versus percentage basis, attribution windows, refunds, evidence standards and payment terms remain undecided. A percentage option needs a defined collected tuition period, exclusions and cap; recurring future fees are not assumed. Subscription tools and sponsor services remain alternative income hypotheses. School payments cannot affect recommendations. School-origin applications using Scour software are not automatically recruitment referrals.

### Teacher vacancies and applications

Schools with verified hiring authority create reviewed vacancies with subject, education level, location, contract, requirements and deadline. Teachers browse public jobs and the school Careers section, create a teacher account, complete a private profile, select a CV and review information sharing before applying. School hiring staff review their applicants and publish useful progress such as received, shortlist, interview, offer and rejection. Teachers can track and withdraw applications. School-reported hiring and teacher-confirmed employment are distinct.

Private applications are separate from school discovery and student referrals. Qualifications remain self-reported unless checked. Job browsing and applications remain free for teachers; no hiring commission, public CV directory, payroll or automated hiring is approved. FR25 to FR32 define the minimum recruitment module. The original prototype has not been updated to implement either new journey.

### Delivery and success conditions

Both additions are accepted for documentation and product design. The founder still needs to assign them to a delivery milestone; neither is silently made mandatory for the first school-choice pilot. FR17 to FR32 and N01 to N08 are Must before releasing the respective modules. Measure introductions, verified enrolments, disputes, invoices and collected revenue separately. For recruitment, measure legitimate vacancies, submission completion, school response and confirmed outcomes. New delivery estimates and operating costs require review; the existing budget is not automatically sufficient.

## Core product journeys''')
s=replace_once(s,'| Later | Native clients, cross-device accounts/saved searches, alerts, richer transport information and optional institutional tools. | Separate approval and requirements needed |',
    '| Module release pending | Registered school introductions, evidence-based enrolment review and school commission billing. | FR17 to FR24; Must for this module |\n| Module release pending | Teacher accounts, school vacancies, private applications and hiring progress. | FR25 to FR32; Must for this module |\n| Later | Native clients, cross-device accounts/saved searches, alerts, richer transport information and further institutional tools. | Separate approval and requirements needed |')
s=replace_once(s,'| Pilot success and schedule | Founder | Agree sample, thresholds, capacity, spending ceiling and release conditions. |',
    '| Pilot success and schedule | Founder | Agree sample, thresholds, capacity, spending ceiling and release conditions. |\n| Referral and teacher release priority | Founder | Select milestones and review cost, staffing and tests; no new release date is promised. |\n| Referral agreements and evidence | Founder and adviser | Agree participating schools, lawful processing, attribution, fee basis, disputes, refunds and payment terms. |\n| Hiring authority and private files | Founder and reviewers | Agree vacancy moderation, credential labels, access, retention and application communication. |')
s=replace_once(s,'This is a sequencing proposal, not permission to release an incomplete Must journey or to start development now.',
    'This is a sequencing proposal. The 7 October development prompt authorises local implementation of the discovery baseline; new-module milestones remain to be selected. No incomplete Must journey is approved for public release.')
s=replace_once(s,'Development remains on hold.',
    'Local development preparation was authorised on 7 October. Referral and recruitment documentation is complete for review; implementation and production operation are not claimed.')
s+='\n\n## Revision history\n\nVersion 0.2 on 13 October 2026 adds the referral attribution and enrolment verification approach, school-paid commission boundaries, teacher vacancies and private applications, FR17 to FR32 references, and new release decisions. Original matching and free guest discovery requirements are preserved.\n'
prd.write_text(s,encoding='utf-8')

s=srs.read_text(encoding='utf-8-sig')
s=replace_once(s,'Version 0.1 draft | 5 October 2026','Version 0.2 | 13 October 2026')
s=replace_once(s,'Saved searches, notifications, native clients and optional institutional tools are Later until requirements and privacy decisions support them.',
    'Saved searches, notifications, native clients and further institutional tools are Later until requirements and privacy decisions support them. Referral and teacher recruitment are now specified additions below; their delivery priority remains open.')
extension='''## Referral and teacher additions FR17 to FR32

Scour Referral and Teacher Requirements is the detailed module specification, including new use cases, data/privacy rules and T-FR17 to T-FR32 acceptance cases. It extends this specification and the supporting data, journey, integration and quality documents for these modules. The original FR01 to FR16 and N01 to N08 remain valid. These new requirements are Must before releasing their module, not an automatic expansion of the first school-choice release.

| Requirement | Required behaviour |
| --- | --- |
| FR17 | Scope partner terms and disclose referrals without affecting free choice or rank. |
| FR18 | Register a verified permitted contact and consented introduction to a named school. |
| FR19 | Preserve origin and school acknowledgment; resolve duplicates and pre-existing prospects. |
| FR20 | Show real referral progress; visits, offers and failed delivery are not enrolment. |
| FR21 | Review school evidence and family statements; hold unknown or disputed outcomes. |
| FR22 | Qualify and calculate at most one commission per eligible enrolment under saved terms. |
| FR23 | Invoice approved commissions and reconcile actual payments and adjustments safely. |
| FR24 | Protect referral details, evidence, access, retention and operational history. |
| FR25 | Provide teacher accounts and private profiles with accurate qualification labels. |
| FR26 | Permit verified hiring members to draft and publish reviewed school vacancies. |
| FR27 | Show public jobs, vacancy details and school Careers sections accurately. |
| FR28 | Submit consented application snapshots with deadline, file and duplicate checks. |
| FR29 | Give scoped hiring staff recorded applicant review and status transitions. |
| FR30 | Let teachers track their applications and withdraw with useful status updates. |
| FR31 | Distinguish reported and confirmed hires; exclude student commission billing. |
| FR32 | Protect private applicant data and files, and handle abuse and role removal. |

School agreements, commission basis/rate, proof standards, staffing, recruitment moderation, actual processing arrangements and release priority remain decisions. Do not collect real personal data, bill schools or report a confirmed outcome merely because this specification exists. The new journeys are not implemented in the current static prototype.

'''
s=replace_once(s,'## Quality dependencies and completion',extension+'## Quality dependencies and completion')
srs.write_text(s,encoding='utf-8')

s=acceptance.read_text(encoding='utf-8-sig')
s=replace_once(s,'Version 0.1 draft | 5 October 2026','Version 0.2 | 13 October 2026')
new_analysis=new_sources[1].read_text(encoding='utf-8')
test_table=new_analysis.split('| Test and requirement | Observable check |',1)[1].split('\n\n## Release dependencies',1)[0]
s+='\n\n## Referral and teacher module acceptance\n\nScour Referral and Teacher Requirements defines UC10 to UC12 and FR17 to FR32. The following checks extend the existing matrix and remain Pending. Each module must pass its applicable checks and N01 to N08 before release. Existing prototype checks do not verify these additions. Record evidence using the same test record rules above.\n\n| Test and requirement | Observable check |'+test_table+'\n\nRates, school agreements, evidence policy, private-file/retention arrangements and module milestones must be resolved for actual deployment. Use fictional referrals, documents and payments for initial verification; a synthetic confirmation is not production evidence.\n'
acceptance.write_text(s,encoding='utf-8')

def parse(md):
    lines=md.splitlines(); out=[];i=0
    while i<len(lines):
        line=lines[i].strip();i+=1
        if not line:continue
        if line.startswith('|'):
            rows=[line]
            while i<len(lines) and lines[i].strip().startswith('|'):
                rows.append(lines[i].strip());i+=1
            vals=[[c.strip() for c in row.strip('|').split('|')] for row in rows if not re.fullmatch(r'[| :\-]+',row)]
            out.append(('table',vals));continue
        if line.startswith('# '):out.append(('Title',line[2:]));continue
        if line.startswith('## '):out.append(('Heading 1',line[3:]));continue
        if line.startswith('### '):out.append(('Heading 2',line[4:]));continue
        if line.startswith('- '):out.append(('List Bullet',line[2:]));continue
        if re.match(r'^\d+\. ',line):out.append(('List Paragraph',line));continue
        while i<len(lines) and lines[i].strip() and not re.match(r'^(#|\||- |\d+\. )',lines[i].strip()):
            line+=' '+lines[i].strip();i+=1
        out.append(('Normal',line))
    return out

sources=[prd,srs,acceptance]+new_sources
# The retained PRD controls fonts, margins and hierarchy for consistent project style.
style_reference=ARCHIVE/'Docs/02-Analysis/Word/Scour_Product_Requirements_Document.docx'
manifest=[]
for source in sources:
    target=word_path(source);target.parent.mkdir(parents=True,exist_ok=True)
    d=Document(style_reference)
    for child in list(d._element.body):
        if child.tag!=qn('w:sectPr'):d._element.body.remove(child)
    d.styles['Title'].font.color.rgb=RGBColor(0,0,0)
    d.styles['Normal'].font.size=Pt(11)
    d.styles['Normal'].paragraph_format.space_after=Pt(5)
    for name in ['Heading 1','Heading 2']:
        d.styles[name].font.color.rgb=RGBColor.from_string('075E59')
        d.styles[name].paragraph_format.keep_with_next=True
    phase='Planning' if '01-Planning' in str(source) else 'Design' if '03-Design' in str(source) else 'Analysis'
    for section in d.sections:
        # Preserve the existing project page size/margins; refresh the document-specific footer.
        for p in section.footer.paragraphs:
            p.clear();p.add_run('Scour '+phase+'  |  ')
            f=OxmlElement('w:fldSimple');f.set(qn('w:instr'),'PAGE');p._p.append(f)
            for r in p.runs:r.font.size=Pt(9)
    blocks=parse(source.read_text(encoding='utf-8'))
    for kind,value in blocks:
        if kind!='table':d.add_paragraph(value,style=kind);continue
        t=d.add_table(rows=1,cols=len(value[0]));t.style='Table Grid';t.autofit=False
        widths=[1.55,5.45] if len(value[0])==2 else [1.15,3.45,2.4]
        if value[0][0]=='Decision':widths=[1.65,1.4,3.95]
        for c,w in zip(t.columns,widths):c.width=Inches(w)
        for rowidx,vals in enumerate(value):
            row=t.rows[0] if rowidx==0 else t.add_row()
            props=row._tr.get_or_add_trPr();props.append(OxmlElement('w:cantSplit'))
            if rowidx==0:props.append(OxmlElement('w:tblHeader'))
            for cell,txt,w in zip(row.cells,vals,widths):
                cell.width=Inches(w);cell.vertical_alignment=WD_CELL_VERTICAL_ALIGNMENT.CENTER
                p=cell.paragraphs[0];p.add_run(txt)
                p.paragraph_format.space_before=Pt(4);p.paragraph_format.space_after=Pt(4)
                for r in p.runs:r.font.size=Pt(10)
                if rowidx==0:
                    p.paragraph_format.keep_with_next=True
                    for r in p.runs:r.bold=True
                    shade=OxmlElement('w:shd');shade.set(qn('w:fill'),'E4F2ED');cell._tc.get_or_add_tcPr().append(shade)
        d.add_paragraph('').paragraph_format.space_after=Pt(0)
    d.core_properties.title=blocks[0][1];d.core_properties.author='Scour'
    d.save(target)
    manifest.append({'source':str(source),'word':str(target),'qa':str(QA/source.stem)})

def edit_index(path,old,new):
    backup(path)
    txt=path.read_text(encoding='utf-8-sig')
    path.write_text(replace_once(txt,old,new),encoding='utf-8')

for phase,source in zip(['01-Planning','02-Analysis','03-Design'],new_sources):
    base=ROOT/'Docs'/phase;idx=base/'README.md'
    md=source.relative_to(base).as_posix();doc=word_path(source).relative_to(base).as_posix()
    title=parse(source.read_text(encoding='utf-8'))[0][1].removeprefix('Scour ')
    link=f'- [{title}]({doc}) — [editable source]({md})'
    marker='## Current design' if phase=='03-Design' else '## Documents'
    edit_index(idx,marker,marker+'\n\n'+link+'\n\nThe 13 October addition defines registered referrals and teacher recruitment alongside the original school-choice baseline. Read it with the PRD and existing requirements; module release priority and commercial terms remain open. The current prototype does not implement these journeys.')

edit_index(ROOT/'Docs/01-Planning/README.md','Nine separate planning documents.','Ten separate planning documents, including the revenue and recruitment addition.')
edit_index(ROOT/'Docs/02-Analysis/README.md','Nine product and production analysis documents, including the dedicated PRD.','Ten product and production analysis documents, including the PRD and FR17 to FR32 module specification.')
edit_index(ROOT/'Docs/03-Design/README.md','Development remains on hold.','Local development preparation was authorised on 7 October; no implementation of the new referral or teacher journeys is claimed here.')

notice='''\n\n## Referral and teacher document update\n\nOn 13 October 2026, the founder requested documentation for registered school introductions and teacher recruitment. The PRD is version 0.2; Production Requirements and Acceptance and Traceability are version 0.2. New phase documents provide revenue planning, FR17 to FR32 with tests, and proposed UI/data/API design. They extend the original school-choice contracts; release priority, agreements, fees and actual processing arrangements remain open. The static prototype was not changed.\n\n- [Revenue and recruitment plan](01-Planning/Word/Scour_Revenue_and_Recruitment_Plan.docx)\n- [Referral and teacher requirements](02-Analysis/Word/Scour_Referral_and_Teacher_Requirements.docx)\n- [Referral and teacher system design](03-Design/Technical-Background/Word/Scour_Referral_and_Teacher_System_Design.docx)\n'''
p=ROOT/'Docs/README.md';backup(p);p.write_text(p.read_text(encoding='utf-8-sig')+notice,encoding='utf-8')
p=ROOT/'README.md';backup(p);p.write_text(p.read_text(encoding='utf-8-sig')+'\n\nThe 13 October referral-tracking and teacher-recruitment additions are documented in the [SDLC update](Docs/README.md#referral-and-teacher-document-update). Product scope and acceptance are defined; commercial terms, release priority and implementation remain separate.\n',encoding='utf-8')

p=ROOT/'Docs/04-Development/Scour_Claude_Development_Prompt.md';backup(p)
s=p.read_text(encoding='utf-8-sig')
old='School-paid commission and referral billing were discussed as a hypothesis. Do not implement commissions, payments, invoices, enrolment tracking or referral personal-data collection as an approved requirement. List them as a separate future decision.'
new='''The 13 October documentation update adds registered student introductions, evidence-based enrolment review and teacher recruitment as defined product journeys. Read the new planning, requirements and design documents below. FR17 to FR32 are Must for their affected module; first-release priority and milestone sequencing remain open. Include these journeys in the implementation plan rather than treating them as unspecified ideas. Do not assume a rate, agreement, qualification verification or real-data permission. Implement synthetic module work only when it is selected in the development milestone; actual billing, school contact, production personal-data processing and deployment require the appropriate explicit authorisation and arrangements. Student commission terms never apply automatically to teacher hiring.

Additional required reading:

- `Docs/01-Planning/Editable-Text/Scour_Revenue_and_Recruitment_Plan.md`.
- `Docs/02-Analysis/Editable-Text/Scour_Referral_and_Teacher_Requirements.md`.
- `Docs/03-Design/Technical-Background/Editable-Text/Scour_Referral_and_Teacher_System_Design.md`.

Preserve registered origin/consent, school acknowledgment, separate enrolment/financial states, review evidence and concurrent billing uniqueness. Preserve private teacher profiles, reviewed school vacancies, deadline-safe application snapshots, scoped hiring staff and withdrawals. Add T-FR17 to T-FR32 to the module test plan; old prototype checks cannot satisfy them.'''
p.write_text(replace_once(s,old,new),encoding='utf-8')
p=ROOT/'Docs/04-Development/README.md';backup(p);p.write_text(p.read_text(encoding='utf-8-sig')+'\n\nThe master prompt now references the 13 October referral and teacher specifications. Decide their delivery milestones before expanding local implementation; no live commissions or private applicant processing is authorised by this documentation update.\n',encoding='utf-8')

(ARCHIVE/'README.md').write_text('# Before the referral and teacher update\n\nThese snapshots preserve the previous versions changed on 13 October 2026. Current documents are under numbered Docs phases. They are history, not a parallel working copy.\n',encoding='utf-8')
(QA/'manifest.json').write_text(json.dumps(manifest,indent=2),encoding='utf-8')
print(json.dumps({'word_documents':len(manifest),'qa':str(QA),'archive':str(ARCHIVE)},indent=2))
