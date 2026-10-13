from pathlib import Path
from collections import defaultdict
import json, hashlib, re, os, shutil

ROOT=Path(r'C:\Users\user\OneDrive\Documents\ChatGPT\Scout')
LEGACY=Path(r'C:\Users\user\Downloads\scour')
REPORT=ROOT/'outputs/Organization'
entries=json.loads((REPORT/'Move_Plan.json').read_text(encoding='utf-8'))
def digest(p): return hashlib.sha256(p.read_bytes()).hexdigest()
updated_navigation={str(ROOT/f'Docs/{n}-{name}/README.md') for n,name in [('04','Development'),('05','Testing'),('06','Deployment'),('07','Maintenance')]}
updated_navigation.add(str(ROOT/'Docs/03-Design/Prototype/README.md'))
assert all(digest(Path(e['destination']))==e['sha256'] for e in entries if e['destination'] not in updated_navigation)
groups=defaultdict(list)
for e in entries: groups[e['sha256']].append(e)
summary={'files_examined':len(entries),'unique_original_contents_preserved':len(groups),'canonical_file_paths':len(set(e['destination'] for e in entries)),'duplicate_copies_consolidated':len(entries)-len(set(e['destination'] for e in entries)),'open_originals_retained':[e['source'] for e in entries if e.get('retain_open_original')],'empty_folder_retained':str(ROOT/'outputs/Scour_Brand'),'previous_session_exports':'Unchanged historical exports; only three otherwise missing earlier artifacts copied.'}

def write(path,text):
    p=ROOT/path; p.parent.mkdir(parents=True,exist_ok=True); p.write_text(text,encoding='utf-8')

def listing(folder):
    return '\n'.join(f'- [{p.stem}]({folder}/{p.name})' for p in sorted((ROOT/folder).glob('*.docx')))

phases=[('01','Planning','Nine separate planning documents. Validation and data arrangements remain open.'),('02','Analysis','Eight production analysis drafts. Evidence and requirements review remain open.'),('03','Design','Accepted v2 application direction and official H logo. Production decisions and user validation remain open.'),('04','Development','Not started. Explicitly on hold.'),('05','Testing','Production testing not started. Prototype verification lives in phase 3.'),('06','Deployment','Not started.'),('07','Maintenance','Not started.')]
# Preserve the four short historical status READMEs using their original builder template,
# requiring a byte-exact match to the pre-migration inventory before storing them.
old_statuses={'Development':('4','Not started. Future implementation and build documentation.'),'Testing':('5','Not started. Future test cases, evaluations, reports and defect records.'),'Deployment':('6','Not started. Future release, configuration and rollback plans.'),'Maintenance':('7','Not started. Future monitoring, support, change and incident records.')}
for name,(number,status) in old_statuses.items():
    source=LEGACY/'Docs'/name/'README.md'
    expected=next(e['sha256'] for e in entries if e['source']==str(source))
    original=f'# Phase {number} {name}\n\n{status}\n\nDocuments belong to this phase and use simple English. A written plan does not mean its implementation, test or approval has happened. See ../Scour_SDLC_Folder_Guide.md for the whole structure.\n'
    data=original.replace('\n','\r\n').encode('utf-8')
    assert hashlib.sha256(data).hexdigest()==expected
    (ROOT/'Archive/Project-Snapshots'/f'{name}-README-before-cleanup.md').write_bytes(data)
write(Path('README.md'),'''# Scour

A free school-choice application for Rwanda: helping learners and families find a school that suits their budget, location and educational needs.

This is the main project folder. The older Downloads/scour location is retired, except an open old Word document and its lock files.

## Start here

- [SDLC documents](Docs/README.md)
- [Current application design](Docs/03-Design/README.md)
- [Official logo](Docs/03-Design/Branding/Official/Scour_Official_Logo.png)
- [Brand applications](Docs/03-Design/Branding/README.md)
- [Prototype](Docs/03-Design/Prototype/index.html)
- [Current handoff](HANDOFF.md)
- [Organization report](outputs/Organization/Organization_Report.md)

## Folder rules

`Docs` contains the working SDLC documents and approved design. `Archive` contains superseded work, research history and fixed package snapshots. `outputs/Organization` contains this cleanup's reports and relocation manifest. `work` contains maintenance tooling. `.git` is unchanged.

In document phases, `Word` contains shareable documents and `Editable-Text` contains their Markdown sources. Those are intentional alternate formats, not accidental duplicated files. Update both when revising a document. Archived ZIPs are dated snapshots; use the active folders for current work.

Development remains on hold. The prototype contains fictional school data and simulated services. The official hand-and-seed logo is approved; a production vector master is still future work.
''')
write(Path('Docs/README.md'),'# Scour SDLC documents\n\nResearch is source material; the numbered phases show the project sequence.\n\n| Folder | Purpose and status |\n|---|---|\n| [00-Research](00-Research/README.md) | Original idea and four research tracks. |\n'+''.join(f'| [{n}-{name}]({n}-{name}/README.md) | {status} |\n' for n,name,status in phases)+'\nArchived versions are under [Archive](../Archive/README.md). Development has not started.\n')
write(Path('Docs/00-Research/README.md'),'''# Research sources

- [Original idea](Original-Idea/SCHOOL%20FINDER%20PROJECT.docx)
- Government-Data: original and revised government-data research, both preserved.
- Competitors: competitive landscape research.
- Parents: what families look for when choosing an institution.
- Schools: school research.

These are original research documents, not evidence of an established government partnership or approved data access. Duplicate root copies have been consolidated here.
''')
for n,name,status in phases:
    base=Path(f'Docs/{n}-{name}')
    if n in ('01','02'):
        docs=sorted((ROOT/base/'Word').glob('*.docx'))
        content=f'# Phase {n}: {name}\n\n{status}\n\n## Documents\n\n'+''.join(f'- [{p.stem.replace("Scour_", "").replace("_", " ")}](Word/{p.name}) — [editable source](Editable-Text/{p.stem}.md)\n' for p in docs)+'\nUse these separate documents as the current baseline. Historical combined plans and demo drafts are in [Archive](../../Archive/README.md).\n'
    elif n=='03':
        content='''# Phase 3: Design

The founder accepted the expanded v2 application direction on 5 October 2026 and approved H as the official logo on 6 October 2026.

## Current design

- [Application design blueprint](Word/Scour_Application_Design_Blueprint_v2.docx) — [editable source](Editable-Text/Scour_Application_Design_Blueprint_v2.md)
- [Design research and direction](Word/Scour_Design_Research_and_Direction_v2.docx) — [editable source](Editable-Text/Scour_Design_Research_and_Direction_v2.md)
- [Connected prototype](Prototype/index.html) — [run instructions](Prototype/README.md)
- [Official branding and mockups](Branding/README.md)
- [Design system](Design-System/MASTER.md)
- [Prototype verification](Verification/Scour_Prototype_v2_Verification.md)
- [Home screenshot](Screenshots/Scour_Prototype_v2_Home.png)
- [School screenshot](Screenshots/Scour_Prototype_v2_School.png)

Technical-Background retains the earlier architecture/flows and database/API drafts for reference; their production decisions remain subject to review. The rejected v1 visual/UX and handoff materials are in Archive/Design-v1.

The prototype has 25 application pages and 50 fictional school pages. AI, identity and review services are simulated. No live school data or secured MINEDUC access. Word document completion and prototype checks do not establish production readiness. Development remains on hold.
'''
    else:
        content=f'# Phase {n}: {name}\n\n{status}\n\nThis folder is reserved for this phase when the founder requests it. No phase implementation or production checks are claimed.\n'
    write(base/'README.md',content)

write(Path('Docs/03-Design/Branding/README.md'),'''# Scour branding

H is Scour's official logo, approved by the founder on 6 October 2026: an open navy hand supporting a cobalt seed. It represents supporting a learner's potential through finding a suitable school.

- [Official transparent PNG](Official/Scour_Official_Logo.png)
- [Shirts, billboard, website and mobile](Mockups/Scour_H_Brand_Applications_01.png)
- [Ad concepts, tote and outreach materials](Mockups/Scour_H_Brand_Applications_02.png)
- [Mockup notes and generation prompts](Mockups/Scour_H_Brand_Applications_Notes.md)

Preserve the shape and orientation. The mark stands alone; the name can appear separately where useful. Full color on light surfaces and white monochrome on navy are illustrated in the mockups. Current source is a raster reference; vector master/production exports remain future work. Mockups are illustrations, not purchased ads, real school listings or print-ready assets. Rejected concepts are in Archive/Brand-Explorations.
''')
write(Path('Docs/03-Design/Branding/Official/README.md'),'# Official Scour logo\n\nScour_Official_Logo.png is the founder-approved transparent raster reference. Approved 6 October 2026. The duplicate H concept filename was consolidated into this file without changing its bytes. Do not replace it with an earlier exploration. A vector master has not yet been prepared.\n')
write(Path('Archive/README.md'),'''# Archive

Historical reference only. Start at the root README for current work.

- Brand-Explorations: rejected marks, option sheets and their prompt notes.
- Design-v1: superseded small preview, UX/handoff drafts and original flow illustration.
- Planning-Combined-Baseline: older combined planning files; current separate documents live in phase 1.
- Analysis-Board-Demo: earlier demo-focused requirements; current analysis describes production.
- Package-Snapshots: old ZIP bundles, preserved as fixed snapshots. Their internal layout is historical.
- Project-Snapshots: prior handoffs, folder guides and indexes before consolidation.
- Internal-Scripts: earlier helpers that refer to old locations. Do not run them as current build tools.

Dates, source paths and pending-approval statements in historical materials describe their original context, not current project state. H is now the official logo. One open old Word document remains in Downloads until it can be reconciled after closing.
''')

proto=ROOT/'Docs/03-Design/Prototype/README.md'
snapshot=ROOT/'Archive/Project-Snapshots/Prototype-README-before-cleanup.md'
if not snapshot.exists(): shutil.copy2(proto,snapshot)
write(proto.relative_to(ROOT),'''# Scour application prototype v2

25 application pages plus 50 fictional school pages. This is the accepted design prototype, with simulated AI, identity and review services. It is not production software.

## Run

From the main project folder, run:

```powershell
python -m http.server 8765 --bind 127.0.0.1 --directory Docs/03-Design/Prototype
```

Then open http://127.0.0.1:8765/index.html. If that port is already occupied by the old preview, use 8766 instead. No installation or build step is required. HTTP serving supports tab-local state more reliably than direct file opening.

Shared assets: styles.css, app.js and data.js. School pages are in schools/. All school facts, fees and records are fictional. Use fictional inputs only. Settings resets tab-local preview state. Images/fonts still load from external services; this is not fully offline.

Design documents are in ../Word and ../Editable-Text. The prototype itself has not been redesigned during the folder cleanup, and the approved H mark has not been integrated into its interface yet. Development remains on hold.
''')

# The report is written in full after navigation checks below.
if not (REPORT/'Organization_Report.md').exists():
    (REPORT/'Organization_Report.md').write_text('# Scour folder cleanup\n\nVerification in progress.\n',encoding='utf-8')
# Validate all active Markdown local links against their actual relocated paths.
link_errors=[]
links_checked=0
for p in [ROOT/'README.md']+list((ROOT/'Docs').rglob('README.md')):
    for raw in re.findall(r'\[[^\]]*\]\(([^)]+)\)',p.read_text(encoding='utf-8')):
        if '://' in raw or raw.startswith('#'): continue
        from urllib.parse import unquote
        q=(p.parent/unquote(raw.split('#')[0])).resolve()
        links_checked+=1
        if not q.exists(): link_errors.append({'file':str(p),'link':raw})
assert not link_errors,link_errors
summary['active_navigation_links_checked']=links_checked
summary['approved_logo_unchanged']=any(e['sha256']==digest(ROOT/'Docs/03-Design/Branding/Official/Scour_Official_Logo.png') for e in entries if Path(e['source']).name=='Scour_Official_Logo.png')
assert summary['approved_logo_unchanged']

# Every original hash must remain somewhere, even when a navigation file is regenerated.
current_hashes={digest(p) for base in (ROOT/'Docs',ROOT/'Archive') for p in base.rglob('*') if p.is_file()}
missing=set(groups)-current_hashes
assert not missing, missing
summary['all_unique_original_contents_preserved']=True
(REPORT/'Move_Manifest.json').write_text(json.dumps({'summary':summary,'files':entries},indent=2),encoding='utf-8')
write(Path('outputs/Organization/Organization_Report.md'),f'''# Scour folder cleanup

6 October 2026. Main project: {ROOT}

- {summary['files_examined']} files inventoried across the original project, brand mirror and three missing historical exports.
- {summary['duplicate_copies_consolidated']} duplicate copies consolidated by SHA-256 and verified bytes.
- All {summary['unique_original_contents_preserved']} distinct original contents preserved, including historical navigation snapshots.
- {links_checked} active navigation links verified.
- Approved H PNG unchanged. Prototype source URLs/assets retained relative to its own folder.
- Word and editable Markdown are intentionally separate formats.
- Archives retain rejected designs and fixed ZIP snapshots; they are not current alternatives.

## Remaining exceptions

The old Scour_User_Experience_and_Visual_Design.docx has an open Word lock and remains in Downloads/scour/Docs/Design. Its on-disk copy is archived; subsequent unsaved edits must be reconciled after the original closes. A stale/remaining planning lock also remains untouched. No open Word windows were closed.

Automatic approval review blocked removal of the empty outputs/Scour_Brand directory with a blocked-by-policy message; it is empty and retained. Earlier Codex-session exports are historical and unchanged; three otherwise missing older artifacts were copied into Archive. That older session is not the main project.

Move_Manifest.json maps every old path to its retained file and original hash. Navigation README changes are documented by preserved originals. No git changes were committed or pushed. Development remains on hold.
''')

write(Path('HANDOFF.md'),f'''# HANDOFF

## Current Task
Consolidate and organize Scour from the root through all SDLC folders.

## Status
Solved for main project organization with disclosed open-file/empty-folder exceptions. Current root is {ROOT}. {summary['duplicate_copies_consolidated']} duplicate copies consolidated; all original contents preserved; {links_checked} active navigation links checked. Prototype relocation checks remain to be recorded separately.

## Progress
- [x] Audit original project and brand mirror, hash originals and plan file destinations.
- [x] Create numbered research/SDLC folders, separate Word/source formats, approved branding, active prototype and archives.
- [x] Consolidate exact duplicate copies after destination verification.
- [x] Rebuild root/phase/branding navigation and save relocation manifest.
- [ ] Record empirical prototype relocation checks and final folder audit.
- [ ] Reconcile open old Word original after it closes; do not discard user edits.

## Working Notes
Use this root as the main project. Docs/01-Planning and 02-Analysis contain Word and Editable-Text. Docs/03-Design contains current Word/source documents, Prototype (25 application +50 school pages), Branding/Official (approved H logo), Branding/Mockups, Design-System, Screenshots and Verification. Architecture/data drafts are Technical-Background, subject to review. Phases 04-07 remain not started; development explicitly on hold. Research originals preserved under Docs/00-Research. Rejected logos, v1 previews, combined plans, demo drafts, old ZIPs and path-dependent helper scripts are archived. Work contains cleanup tooling. outputs/Organization contains report, plan and manifest. Earlier Codex-session exports unchanged. Do not rerun organize_scour.py against the retired original; it is a one-time migration. One Word-locked old UX document and lock files remain at Downloads/scour, with a pointer README. Approved H stays unchanged, not yet integrated in prototype. Current assets are raster; vector master future work. Next: finish recorded verification, then await requested work; no implementation start.

## Recently Completed
- 6 October 2026: Main project consolidated and indexed; exact duplicate copies removed with hashes and mapping.
- 6 October 2026: Official H logo approved; eight-context brand mockups saved.
- 5 October 2026: v2 application design accepted; development on hold.
''')

LEGACY.joinpath('README.md').write_text(f'''# Scour project moved

The main project is now at:

{ROOT}

Start with its README.md. Research, SDLC documents, design prototype and approved branding were consolidated there. See outputs/Organization/Move_Manifest.json for old-to-new paths.

This location contains only this pointer and files retained because of Word locks. Do not continue editing this as the main project. An open old UX document may contain unsaved edits: keep it until those edits are reconciled. No user Word windows were closed.
''',encoding='utf-8')
print(json.dumps(summary,indent=2))
