"""Audit and consolidate Scour files; --apply performs the reviewed mapping."""
from pathlib import Path
from collections import defaultdict
import hashlib, json, shutil, sys, re, os

ROOT = Path(r'C:\Users\user\OneDrive\Documents\ChatGPT\Scout').resolve()
LEGACY = Path(r'C:\Users\user\Downloads\scour').resolve()
OLD_OUTPUTS = Path(r'C:\Users\user\Documents\Codex\2026-10-05\i-x20\outputs').resolve()
REPORTS = ROOT / 'outputs/Organization'

def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def safe(path, root):
    path.resolve().relative_to(root.resolve())
    assert path.resolve() != root.resolve(), str(path)

def target(rel):
    parts = rel.parts
    name = rel.name
    if parts[0] != 'Docs':
        if name == 'HANDOFF.md':
            return Path('Archive/Project-Snapshots/Downloads-HANDOFF-before-cleanup.md')
        if name == 'SCHOOL FINDER PROJECT.docx':
            return Path('Docs/00-Research/Original-Idea') / name
        for n, folder in ((2,'Competitors'), (3,'Parents'), (4,'Schools')):
            if f'Track_{n}_' in name:
                return Path('Docs/00-Research') / folder / name
        return Path('Archive/Unclassified') / rel
    if len(parts) == 2:
        if name == 'SCHOOL FINDER PROJECT.docx':
            return Path('Docs/00-Research/Original-Idea') / name
        return Path('Archive/Project-Snapshots') / name
    phase = parts[1]
    if phase == 'Research':
        folder = next((v for k,v in [('Track 1','Government-Data'),('Track 2','Competitors'),('Track 3','Parents'),('Track 4','Schools')] if k in parts[2]), 'Other')
        return Path('Docs/00-Research') / folder / name
    if name.endswith('.zip'):
        return Path('Archive/Package-Snapshots') / name
    if phase in ('Development','Testing','Deployment','Maintenance'):
        number = {'Development':'04','Testing':'05','Deployment':'06','Maintenance':'07'}[phase]
        return Path(f'Docs/{number}-{phase}') / name
    if phase == 'Planning':
        if name.startswith('Scour_Phase_1_Planning'):
            return Path('Archive/Planning-Combined-Baseline') / name
        if name in ('README.md','Scour_Phase_1_Document_Index.md'):
            return Path('Archive/Project-Snapshots/Planning') / name
        if name == 'Scour_Planning_Tracker.md':
            return Path('Docs/01-Planning') / name
        return Path('Docs/01-Planning') / ('Word' if name.endswith('.docx') else 'Editable-Text') / name
    if phase == 'Analysis':
        if parts[2] == 'Demo':
            return Path('Archive/Analysis-Board-Demo') / name
        if name in ('README.md','Scour_Phase_2_Analysis_Index.md'):
            return Path('Archive/Project-Snapshots/Analysis') / name
        return Path('Docs/02-Analysis') / ('Word' if name.endswith('.docx') else 'Editable-Text') / name
    if phase == 'Design':
        if parts[2] == 'Prototype_v2':
            return Path('Docs/03-Design/Prototype') / Path(*parts[3:])
        if parts[2] == 'Brand':
            if name in ('Scour_Official_Logo.png','Scour_H_Emblem_Concept.png'):
                return Path('Docs/03-Design/Branding/Official/Scour_Official_Logo.png')
            if name.startswith('Scour_H_Brand_Applications'):
                return Path('Docs/03-Design/Branding/Mockups') / name
            if name == 'README.md':
                return Path('Archive/Project-Snapshots/Branding/README.md')
            return Path('Archive/Brand-Explorations') / name
        if parts[2] == 'design-system':
            return Path('Docs/03-Design/Design-System') / Path(*parts[3:])
        if name in ('README.md','Scour_Phase_3_Design_Index.md'):
            return Path('Archive/Project-Snapshots/Design') / name
        if name in ('Scour_Prototype_v2_Home.png','Scour_Prototype_v2_School.png'):
            return Path('Docs/03-Design/Screenshots') / name
        if name == 'Scour_Prototype_v2_Verification.md':
            return Path('Docs/03-Design/Verification') / name
        if name.startswith(('Scour_System_Architecture_and_Flows','Scour_Database_and_API_Design')):
            return Path('Docs/03-Design/Technical-Background') / ('Word' if name.endswith('.docx') else 'Editable-Text') / name
        if name.startswith(('Scour_Application_Design_Blueprint_v2','Scour_Design_Research_and_Direction_v2')):
            return Path('Docs/03-Design') / ('Word' if name.endswith('.docx') else 'Editable-Text') / name
        return Path('Archive/Design-v1') / name
    return Path('Archive/Unclassified') / rel

entries = []
locks = [p for p in LEGACY.rglob('*') if p.is_file() and p.name.startswith('~$')]
for p in sorted(LEGACY.rglob('*')):
    if p.is_file():
        if p.name.startswith('~$'): continue
        locked = any(p.parent==lock.parent and p.name.endswith(lock.name[2:]) for lock in locks)
        entries.append({'source':str(p),'destination':str(ROOT/target(p.relative_to(LEGACY))), 'sha256':digest(p), 'kind':'legacy','retain_open_original':locked})
for p in sorted((ROOT/'outputs/Scour_Brand').glob('*')):
    if p.is_file():
        entries.append({'source':str(p),'destination':str(ROOT/target(Path('Docs/Design/Brand')/p.name)), 'sha256':digest(p), 'kind':'brand-mirror'})
for p in sorted((ROOT/'work').glob('record_*.py')):
    entries.append({'source':str(p),'destination':str(ROOT/'Archive/Internal-Scripts'/p.name),'sha256':digest(p),'kind':'old-helper'})
# Unique earlier visual/flow artifacts were absent from the original project's design folder.
for name in ('Scour_Design_Preview.html','Scour_System_Flows.html','Scour_Phase_1_Planning.docx'):
    p=OLD_OUTPUTS/name
    if p.exists():
        folder='Planning-Combined-Baseline' if name.endswith('.docx') else 'Design-v1'
        entries.append({'source':str(p),'destination':str(ROOT/'Archive'/folder/name),'sha256':digest(p),'kind':'copy-historical'})

destinations = {}
for entry in entries:
    dest = Path(entry['destination'])
    safe(dest, ROOT)
    if str(dest) in destinations and destinations[str(dest)] != entry['sha256']:
        dest = dest.with_name(dest.stem + '__' + entry['sha256'][:8] + dest.suffix)
        entry['destination'] = str(dest)
    if dest.exists():
        assert digest(dest) == entry['sha256'], f'Conflicting existing destination: {dest}'
    destinations[str(dest)] = entry['sha256']

REPORTS.mkdir(parents=True, exist_ok=True)
(REPORTS/'Move_Plan.json').write_text(json.dumps(entries,indent=2),encoding='utf-8')
groups=defaultdict(list)
for e in entries: groups[e['sha256']].append(e['source'])
summary={'files_examined':len(entries),'unique_content_hashes':len(groups),'duplicate_groups':sum(len(v)>1 for v in groups.values()),'canonical_files':len(destinations),'duplicate_files_consolidated':len(entries)-len(destinations),'open_originals_retained':[e['source'] for e in entries if e.get('retain_open_original')],'apply': '--apply' in sys.argv}
print(json.dumps(summary,indent=2))
if '--apply' not in sys.argv:
    sys.exit(0)

# Stage ALL destinations and verify their original bytes BEFORE removing any source.
for e in entries:
    source=Path(e['source']); dest=Path(e['destination'])
    assert digest(source)==e['sha256'], f'Source changed since inventory: {source}'
    dest.parent.mkdir(parents=True,exist_ok=True)
    if not dest.exists(): shutil.copy2(source,dest)
    assert digest(dest)==e['sha256']

# Read-only provenance snapshots of existing handoffs before updating current state.
for path,label in ((ROOT/'HANDOFF.md','Current-HANDOFF-before-cleanup.md'),):
    shutil.copy2(path, ROOT/'Archive/Project-Snapshots'/label)

for e in entries:
    source=Path(e['source'])
    if e['kind']=='copy-historical': continue
    if e.get('retain_open_original'): continue
    allowed=LEGACY if e['kind']=='legacy' else ROOT
    safe(source,allowed)
    assert digest(Path(e['destination']))==e['sha256']
    source.unlink()

# Remove only empty directories, individually, beneath explicitly verified roots.
for base in (LEGACY/'Docs',ROOT/'outputs/Scour_Brand'):
    if base.exists():
        allowed = LEGACY if base.is_relative_to(LEGACY) else ROOT
        safe(base,allowed)
        dirs=sorted((p for p in base.rglob('*') if p.is_dir()),key=lambda p:len(p.parts),reverse=True)
        for p in dirs+[base]:
            safe(p,allowed)
            if not any(p.iterdir()): p.rmdir()

(REPORTS/'Move_Manifest.json').write_text(json.dumps({'summary':summary,'files':entries},indent=2),encoding='utf-8')
assert all(Path(e['destination']).exists() for e in entries)
print('Consolidation complete. Every source maps to a verified preserved copy; metadata/document navigation updates remain.')
