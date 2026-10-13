from pathlib import Path
import os,json,hashlib,re
from urllib.parse import unquote

main=Path(r'C:\Users\user\OneDrive\Documents\ChatGPT\Scout')
downloads=Path(r'C:\Users\user\Downloads\scour')
folder_paths=[f'Docs/{n:02d}-{name}' for n,name in enumerate(['Research','Planning','Analysis','Design','Development','Testing','Deployment','Maintenance'])]+['Archive','outputs','work']
file_paths=['README.md','HANDOFF.md','Docs/README.md']
checks=[]
for relative in folder_paths+file_paths:
    assert os.path.samefile(main/relative,downloads/relative),relative
    checks.append({'path':relative,'same_underlying_file_or_directory':True})

readme=main/'README.md'
text=readme.read_text(encoding='utf-8')
text=text.replace('This is the main project folder. The older Downloads/scour location is retired, except an open old Word document and its lock files.', 'This is the main project folder. C:\\Users\\user\\Downloads\\scour exposes the same organized folders through Windows junctions. Root README/HANDOFF and Docs/README are hard links to the same files. Editing shared files from either location updates the same project. Two old unnumbered Downloads/Docs folders remain temporarily because of Word locks; they are historical remnants, not current phase folders. Do not replace the linked folders with independent copies.')
readme.write_text(text,encoding='utf-8')
assert downloads.joinpath('README.md').read_text(encoding='utf-8')==text

handoff=main/'HANDOFF.md'
text=handoff.read_text(encoding='utf-8')
text=text.replace('## Current Task\nConsolidate and organize Scour from the root through all SDLC folders.', '## Current Task\nExpose the same organized Scour project from Downloads without new duplicate copies.')
text=text.replace('with a pointer README', 'with linked access to the main project')
text=text.replace('One Word-locked old UX document and lock files remain at Downloads/scour, with a pointer README.', 'Downloads/scour uses junctions for numbered phase folders, Archive, outputs and work; README/HANDOFF and Docs/README are hard links. Two old unnumbered Docs folders retain one Word-locked UX document and lock files.')
text=text.replace('## Recently Completed', '## Recently Completed\n- 6 October 2026: Downloads/scour now exposes the same main files through 11 directory junctions and 3 hard links, verified without duplicate content.')
handoff.write_text(text,encoding='utf-8')
assert downloads.joinpath('HANDOFF.md').read_text(encoding='utf-8')==text

logo='Docs/03-Design/Branding/Official/Scour_Official_Logo.png'
assert os.path.samefile(main/logo,downloads/logo)
prototype=downloads/'Docs/03-Design/Prototype'
pages=list(prototype.rglob('*.html'))
assert len(pages)==75
assert all((prototype/name).exists() for name in ('styles.css','app.js','data.js'))
links=0
for p in [downloads/'README.md',downloads/'Docs/README.md']+list((main/'Docs').rglob('README.md')):
    for raw in re.findall(r'\[[^\]]*\]\(([^)]+)\)',p.read_text(encoding='utf-8')):
        if '://' in raw or raw.startswith('#'):continue
        assert (p.parent/unquote(raw.split('#')[0])).exists(),(p,raw)
        links+=1

result={'checks':checks,'approved_logo_same_file':True,'prototype_pages_accessible':len(pages),'navigation_links_checked':links,'main_to_downloads_readme_handoff_updates_visible':True,'legacy_open_file_remnants':['Docs/Design','Docs/Planning'],'git_not_linked':True}
# Write THROUGH Downloads and verify it appears as the very same file in the main folder.
report=downloads/'outputs/Organization/Downloads_Link_Verification.json'
report.write_text(json.dumps(result,indent=2),encoding='utf-8')
assert os.path.samefile(report,main/'outputs/Organization/Downloads_Link_Verification.json')
note=main/'outputs/Organization/Downloads_Access.md'
note.write_text('''# Downloads project access

C:\\Users\\user\\Downloads\\scour now opens the same organized project as C:\\Users\\user\\OneDrive\\Documents\\ChatGPT\\Scout.

Eleven Windows directory junctions expose all eight numbered research/phase folders plus Archive, outputs and work. Three hard links share root README/HANDOFF and Docs/README. No new project-file copies were created. The approved logo and all 75 prototype pages are accessible from either path. .git stays at the main root.

The old unnumbered Docs/Design and Docs/Planning remain only for one Word-locked historical document and Word lock remnants. Reconcile changes after closing the document before retiring those folders. Do not treat them as current phase folders.

Directory links depend on the main project remaining at its present location. If it moves, retarget links rather than copying everything again. Some applications replace a saved file instead of editing its existing bytes, which can break a hard link; root navigation/handoff files should be maintained at the main location if this occurs. Development remains on hold.

Verified: all 14 links share the expected underlying paths, all 75 prototype HTML files and assets are present, navigation resolves, edits to root README/HANDOFF are visible from Downloads, and a report written through Downloads is the same file in the main project.
''',encoding='utf-8')
print(json.dumps({'directory_links':11,'file_links':3,'prototype_pages':75,'navigation_links_checked':links,'shared_access_verified':True}))
