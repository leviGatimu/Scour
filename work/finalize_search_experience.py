from pathlib import Path
import json,os,hashlib,re

root=Path('.').resolve();downloads=Path(r'C:\Users\user\Downloads\scour');prototype=root/'Docs/03-Design/Prototype';out=root/'outputs/Search-Experience'
verification=json.loads((out/'Verification.json').read_text(encoding='utf-8'));audit=json.loads((out/'Audit.json').read_text(encoding='utf-8'))
checks=verification['checks']+audit['checks']
assert all(c['pass'] for c in checks) and not verification['errors'] and not audit['errors']
assert len(checks)==133
assert os.path.samefile(prototype/'assets/scour-logo.png',root/'Docs/03-Design/Branding/Official/Scour_Official_Logo.png')
assert os.path.samefile(prototype/'app.js',downloads/'Docs/03-Design/Prototype/app.js')
assert os.path.samefile(root/'HANDOFF.md',downloads/'HANDOFF.md')
assert len(list(prototype.rglob('*.html')))==76

notes=f'''# Search experience verification

6 October 2026. Updated prototype at Docs/03-Design/Prototype. Preview: http://127.0.0.1:8766/

## What changed

- Homepage follows the founder's centered navy/cobalt reference, with official H logo, three controls and school cards.
- Search goes to /search/ with editable natural-language text derived from selected needs.
- Centered progress, clear status text, clarification and animated explained results.
- Cancel/in-flight editing invalidates older completions; cancelled requests stay idle after reload.
- Unknown fees and unsupported needs stay explicit. Partial matches need a deliberate user action.
- Search results connect to existing school pages, saved schools and comparison.

## Evidence

{len(checks)} checks passed: 42 interaction/parser/responsive checks and 91 route/advanced checks. All 76 HTML routes render (26 application views, 50 school pages). No browser JavaScript errors in either suite. Tests cover preset editing, exact budget boundary, missing/ambiguous inputs, cancellation/reload, stale-response prevention, explicit no-budget-limit choice, unassessed needs, escaped input, failure/retry, keyboard submission, back navigation, comparison and mobile dialog dismissal. Layout checked at 360/768/1024/1440px, with a landscape probe and reduced motion. Root-font scaling probe does not establish assistive text-scaling compliance.

Desktop home/progress/results and mobile home/results screenshots were visually inspected. Campus images are illustrative remote stock assets; some initial snapshots occurred before image completion and were recaptured after loading. The phase wording demonstrates local fictional-record search, not live AI work. Artificial progress delays are for the prototype and must not be ported into production.

Official logo image is unchanged and referenced through a hard link; it is the same underlying file as Branding/Official/Scour_Official_Logo.png. Downloads/Docs/03-Design/Prototype/app.js is the same file as the main project. Prior baseline preserved in Archive/Package-Snapshots/Scour_Prototype_before_Search_UX_2026-10-06.zip.

## Limits

No live AI, auth, MINEDUC data, real contacts, mobile-device usability study, screen-reader audit, production privacy/security/load testing or deployment was performed. Language interpretation is a bounded English simulation that clarifies unsupported/unrecognized requirements. School facts, costs and images are not verified Rwanda school records. Existing v2 Word design documents remain historical baseline; the search design-system note documents this revision. Production development remains on hold.

## Files

- Home_Desktop.png / Home_Mobile.png
- Search_Progress.png / Search_Results.png / Search_Mobile.png
- Verification.json / Audit.json
- Design decisions: Docs/03-Design/Design-System/pages/Search-Experience.md
'''
(out/'README.md').write_text(notes,encoding='utf-8')
(prototype.parent/'Verification/Scour_Search_Experience_Verification.md').write_text(notes,encoding='utf-8')
# The verification copy is an intentional readable phase record; JSON and screenshots stay in outputs.
handoff=f'''# HANDOFF

## Current Task
Update the Scour HTML prototype to match the founder's brand mockup and provide an editable search journey with progress and explained matches.

## Status
Solved for this design iteration. Home and /search/ revised, approved H mark integrated into shared header/footer. 133 browser checks passed, including all 76 HTML routes. Desktop/mobile screenshots inspected. Production development remains on hold.

## Progress
- [x] Read project context and existing HTML/JS/CSS; apply UI/UX Pro Max and Frontend Design.
- [x] Preserve previous baseline ZIP, retain 50 school pages and operator workflows.
- [x] Build reference-style home, editable /search/ request, progress, clarification and result states.
- [x] Verify cancellation, stale-response prevention, retry, back, keyboard, matching boundaries, responsive/reduced-motion behavior and existing integrations.
- [x] Save screenshots, evidence and design notes; verify shared Downloads access and unchanged official logo.
- [ ] Collect founder/user feedback; real data rights, school verification, vendor/privacy decisions and production readiness remain open.
- [ ] Reconcile old Word-locked historical document when closed; do not discard unsaved edits.

## Working Notes
Main root: {root}. Downloads/scour shares numbered Docs phase folders, Archive, outputs and work through junctions; root README/HANDOFF and Docs/README use hard links. Maintain this handoff via in-place write to preserve linked access. Current prototype: Docs/03-Design/Prototype. Local HTTP server on port 8766, session 66129, serving that folder; use http://127.0.0.1:8766/ and /search/. New experience.js/experience.css extend app.js and styles.css. 26 application views +50 school profiles. Official H PNG at Branding/Official and runtime assets/scour-logo.png are one underlying file; do not replace the approved identity. Old 8765 preview is a previous session export, not this updated prototype.

Search takes q/run/partial parameters. A bounded parser and local fictional records simulate interpretation; no live model/backend or school data. Every unfamiliar need requires clarification or explicit partial-match consent. Costs use required totals and matching periods; unknown fees aren't zero, no admission odds or quality scores. Search token cancellation prevents stale completion; browser history restores request, cancelled URL removes run. Motion respects reduced-motion; production should use actual execution statuses and remove artificial waits. Assets/fonts remain external except logo. Existing comparison requires at least two schools. The proof suites are work/test_search_experience.cjs (42) and work/audit_search_experience.cjs (91). Evidence/screenshots in outputs/Search-Experience; scoped design note under Design-System/pages. Earlier builder/cleanup scripts are one-time/path-dependent: do not rerun blindly. The pre-search prototype ZIP is in Archive/Package-Snapshots. Older phase1/2 and v2 Word documents remain baseline; search note supplies the revision. No commits, live ads, deployment or production development. Next exact step: gather feedback on this preview, then follow requested design changes. Development is still explicitly on hold.

## Recently Completed
- 6 October 2026: Reference-style homepage and editable search/progress/results UX; 133 browser checks passed.
- 6 October 2026: Organized project and linked Downloads access; official H brand approved.
- 5 October 2026: Full v2 application design accepted; production development held.
'''
(root/'HANDOFF.md').write_text(handoff,encoding='utf-8')
assert os.path.samefile(root/'HANDOFF.md',downloads/'HANDOFF.md')
print(json.dumps({'checks_passed':len(checks),'routes':76,'official_logo_unchanged':True,'downloads_shared':True,'development':'on hold'}))
