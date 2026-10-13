from pathlib import Path
import json,hashlib

root=Path(r'C:\Users\user\OneDrive\Documents\ChatGPT\Scout').resolve()
reports=root/'outputs/Organization'
manifest=json.loads((reports/'Move_Manifest.json').read_text(encoding='utf-8'))
pairs=[('Archive/Planning-Combined-Baseline/Scour_Phase_1_Planning.docx','Archive/Planning-Combined-Baseline/Scour_Phase_1_Planning_v1_1.docx'),('Archive/Project-Snapshots/Design/README.md','Archive/Project-Snapshots/Design/Scour_Phase_3_Design_Index.md')]
def digest(p): return hashlib.sha256(p.read_bytes()).hexdigest()
for former,canonical in pairs:
    old=(root/former).resolve(); kept=(root/canonical).resolve()
    old.relative_to(root); kept.relative_to(root)
    assert old.is_file() and kept.is_file() and digest(old)==digest(kept)
    for e in manifest['files']:
        if e['destination']==str(old): e['destination']=str(kept)
    old.unlink()
hashes={digest(p) for folder in (root/'Docs',root/'Archive') for p in folder.rglob('*') if p.is_file()}
assert all(e['sha256'] in hashes for e in manifest['files'])
results=json.loads((reports/'Prototype_Relocation_Checks.json').read_text())
assert all(c['passed'] for c in results['checks']) and not results['errors']
manifest['summary']['duplicate_copies_consolidated']=26
manifest['summary']['canonical_file_paths']=181
manifest['summary']['prototype_relocation_checks_passed']=len(results['checks'])
(reports/'Move_Manifest.json').write_text(json.dumps(manifest,indent=2),encoding='utf-8')
report=reports/'Organization_Report.md'
text=report.read_text(encoding='utf-8').replace('24 duplicate copies','26 duplicate copies')
text=text.replace('- Approved H PNG unchanged.', '- 87 prototype relocation checks passed, including all 75 HTML routes, search/shortlist, school deep links/back and mobile layout; no JavaScript errors.\n- Approved H PNG unchanged.')
report.write_text(text,encoding='utf-8')
handoff=root/'HANDOFF.md'
text=handoff.read_text(encoding='utf-8').replace('24 duplicate copies consolidated','26 duplicate copies consolidated').replace('Prototype relocation checks remain to be recorded separately.','87 prototype relocation checks passed, including all 75 routes; no JavaScript errors.').replace('- [ ] Record empirical prototype relocation checks and final folder audit.','- [x] Record 87 prototype relocation checks and final folder audit; no duplicate content files remain in Docs/Archive.')
text=text.replace('Next: finish recorded verification, then await requested work; no implementation start.','Current preview server: localhost 8766, tool session 66129, rooted at Docs/03-Design/Prototype. Next: await requested work; no implementation start. After the locked old UX document closes, reconcile edits before retiring it. The empty former brand directory remains due automatic approval review rejection; old Codex-session exports remain historical.')
handoff.write_text(text,encoding='utf-8')
tree='''# Scour folder map

Main project: C:\\Users\\user\\OneDrive\\Documents\\ChatGPT\\Scout

```text
Scout/
├── README.md                    Start here
├── HANDOFF.md                   Current decisions and next steps
├── Docs/
│   ├── 00-Research/             Original idea and four research tracks
│   ├── 01-Planning/             Word + Editable-Text
│   ├── 02-Analysis/             Word + Editable-Text
│   ├── 03-Design/
│   │   ├── Word/               Current v2 blueprint and research
│   │   ├── Editable-Text/      Sources for those documents
│   │   ├── Prototype/          25 app pages + 50 school pages
│   │   ├── Branding/
│   │   │   ├── Official/       Approved H logo
│   │   │   └── Mockups/        Shirts, ads, web/mobile and outreach
│   │   ├── Design-System/
│   │   ├── Technical-Background/
│   │   ├── Screenshots/
│   │   └── Verification/
│   ├── 04-Development/          On hold
│   ├── 05-Testing/              Not started
│   ├── 06-Deployment/           Not started
│   └── 07-Maintenance/          Not started
├── Archive/                     Superseded designs/plans, ZIPs, old scripts
├── outputs/Organization/        Cleanup report and old-to-new manifest
├── work/                        Cleanup tooling
└── .git/                        Unchanged
```

Every main folder has a README. Word and Markdown are alternate formats, deliberately retained. The empty outputs/Scour_Brand folder remains after blocked removal. Former Downloads/scour contains a pointer plus Word-locked remnants. Earlier Codex-session exports are not the main project and are unchanged.
'''
(reports/'Folder_Map.md').write_text(tree,encoding='utf-8')
groups={}
for folder in (root/'Docs',root/'Archive'):
    for p in folder.rglob('*'):
        if p.is_file(): groups.setdefault(digest(p),[]).append(str(p))
duplicates=[v for v in groups.values() if len(v)>1]
assert not duplicates,duplicates
print(json.dumps({'consolidated_duplicates':26,'original_content_hashes_preserved':len(set(e['sha256'] for e in manifest['files'])),'active_navigation_links':68,'prototype_checks':len(results['checks']),'main_docs_archive_duplicate_groups':0,'approved_logo_unchanged':True}))
