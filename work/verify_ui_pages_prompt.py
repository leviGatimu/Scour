from pathlib import Path
import re,json,os
root=Path('C:/Users/user/Downloads/scour')
p=root/'Docs/04-Development/Scour_Claude_UI_and_Pages_Prompt.md'
s=p.read_text(encoding='utf-8')
refs=re.findall(r'`(Docs/[^`]+\.md)`',s)
assert all((root/ref).exists() for ref in refs)
sections=[int(x) for x in re.findall(r'^## (\d+) ',s,re.M)]
assert sections==list(range(1,16))
for required in ['/sign-in','/sign-up','/forgot-password','/reset-password','/account','/referrals','/jobs','/teacher','/school/[id]','/admin','FR01-FR32','UC01-UC12','Playwright','HANDOFF.md']:
    assert required in s,required
assert r'C:\Users\user\Downloads\scour' in s
assert not re.search(r'sb_secret_[A-Za-z0-9_-]+',s)
current=[]
for page in (root/'web/src/app').rglob('page.tsx'):
    route='/'+page.parent.relative_to(root/'web/src/app').as_posix()
    if route=='/.':route='/'
    current.append(route)
assert all(route in s for route in current),[r for r in current if r not in s]
index=root/'Docs/04-Development/README.md'
text=index.read_text(encoding='utf-8-sig')
link='- [Complete pages and UI prompt](Scour_Claude_UI_and_Pages_Prompt.md)'
if link not in text:text=text.replace('- [Full Claude development prompt]',link+'\n- [Full Claude development prompt]',1)
notice='The pages/UI prompt resumes the existing web app and tested local module schema. It specifies public/auth/family/teacher/school/staff pages, backend wiring, role checks, interaction states and empirical UI verification. Its creation does not claim that missing APIs or pages were implemented.'
if notice not in text:text+='\n'+notice+'\n'
index.write_text(text,encoding='utf-8')
master=root/'Docs/04-Development/Scour_Claude_Development_Prompt.md'
text=master.read_text(encoding='utf-8')
link='- `Docs/04-Development/Scour_Claude_UI_and_Pages_Prompt.md` for the latest complete page catalogue, UI polish and authentication/admin acceptance work.'
if link not in text:
    marker='Inspect the root and phase indexes and read at least:\n'
    assert marker in text
    text=text.replace(marker,marker+'\n'+link+'\n',1)
master.write_text(text,encoding='utf-8')
qa=root/'work/UI-Pages-Prompt-QA';qa.mkdir(parents=True,exist_ok=True)
record={'date':'2026-10-13','prompt':str(p),'sections':len(sections),'existing_referenced_docs':len(refs),'current_nextjs_page_families':sorted(current),'existing_route_coverage':'passed','required_auth_admin_module_coverage':'passed','server_secret_values':'absent','changes':'prompts and index only; no application or database mutations','app_tests':'not run: prompt-authoring task; prior results are labelled handoff reports'}
(qa/'Verification.json').write_text(json.dumps(record,indent=2),encoding='utf-8')
print(json.dumps({'sections':len(sections),'references_checked':len(refs),'existing_pages_covered':len(current),'credential_check':'passed'},indent=2))
