from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED
import re

root=Path(r'C:\Users\user\OneDrive\Documents\ChatGPT\Scout')
prototype=root/'Docs/03-Design/Prototype'
archive=root/'Archive/Package-Snapshots/Scour_Prototype_before_Search_UX_2026-10-06.zip'
# New experience files are excluded: the snapshot preserves the previous baseline.
if not archive.exists():
    with ZipFile(archive,'w',ZIP_DEFLATED) as z:
        for p in prototype.rglob('*'):
            if p.is_file() and p.name not in ('experience.css','experience.js'):
                z.write(p,p.relative_to(prototype))
s=(prototype/'app.js').read_text(encoding='utf-8')
def replace_function(name,value):
    global s
    pattern=r'^function '+re.escape(name)+r'\(.*$'
    s,n=re.subn(pattern,lambda _:value,s,count=1,flags=re.M)
    assert n==1,name
replace_function('brand', '''function brand(){return `<a class="brand" href="${url('index')}" aria-label="Scour home"><img src="${root}assets/scour-logo.png" alt="" width="42" height="42">Scour</a>`;}''')
replace_function('header', '''function header(){return `<div class="preview-bar">Design prototype · Fictional school data · Simulated AI <a href="#" data-action="directory">Browse all screens</a></div><header class="header"><div class="container nav">${brand()}<nav class="nav-links" aria-label="Main navigation">${navLink('discover','Explore schools')}${navLink('compare','Compare')}${navLink('search','Ask Scour')}</nav><div class="nav-actions"><a class="btn quiet" href="${url('shortlist')}" aria-label="Open shortlist">${icon('heart')}<span>Saved <span id="savedCount" class="badge-count">${saved.length}</span></span></a><a class="btn quiet school-link" href="${url('for-schools')}">For schools</a><a class="btn signin-link" href="${url('sign-in')}">Sign in</a><button class="icon-button mobile-nav-button" aria-label="Open navigation" data-action="menu">${icon('menu')}</button></div></div></header>`;}''')
replace_function('home','function home(){return experienceHome();}')
s=s.replace("const url=(p,q='')=>root+p+'.html'+q,", "const url=(p,q='')=>root+(p==='search'?'search/':p+'.html')+q,")
s=s.replace('const views={index:home,discover,', 'const views={index:home,search:searchPage,discover,')
s=s.replace("!['index','discover','school','shortlist'].includes(page)","!['index','search','discover','school','shortlist'].includes(page)")
old="if(f.id==='homeSearch'){const x=Object.fromEntries(new FormData(f));location.href=url('discover','?'+new URLSearchParams({...x,period:x.level==='University'?'year':'term',mode:'Either'}));}"
new="if(f.id==='homeSearch'){const x=Object.fromEntries(new FormData(f));location.href=searchRoute(querySentence({...x,budget:x.budget===''?null:Number(x.budget),period:x.level==='University'?'year':'term',mode:'Either',type:'Any'}));}"
assert old in s
s=s.replace(old,new)
s=s.replace("const pages=[['index','Home'],", "const pages=[['index','Home'],['search','New search experience'],")
s=s.replace('25 application pages and 50 individual fictional school URLs.', '26 application pages and 50 individual fictional school URLs.')
s=s.replace("if(page==='discover')renderResults(queryNeeds());sync();", "if(page==='discover')renderResults(queryNeeds());sync();initSchoolExperience();")
s=s.replace("url(p)}\">${({'discover'", "url(p==='assistant'?'search':p)}\">${({'discover'")
(prototype/'app.js').write_text(s,encoding='utf-8')

for p in list(prototype.glob('*.html'))+list((prototype/'schools').glob('*.html')):
    s=p.read_text(encoding='utf-8')
    prefix='../' if p.parent.name=='schools' else './'
    s=s.replace(f'<link rel="stylesheet" href="{prefix}styles.css">', f'<link rel="stylesheet" href="{prefix}styles.css"><link rel="stylesheet" href="{prefix}experience.css">')
    s=s.replace(f'<script src="{prefix}app.js" defer>', f'<script src="{prefix}experience.js" defer></script><script src="{prefix}app.js" defer>')
    p.write_text(s,encoding='utf-8')

search=prototype/'search';search.mkdir(exist_ok=True)
s=(prototype/'index.html').read_text(encoding='utf-8').replace('Home · Scour','Find your school · Scour').replace('data-page="index"','data-page="search"').replace('data-root="./"','data-root="../"')
for name in ('styles.css','experience.css','data.js','experience.js','app.js'):
    s=s.replace(f'href="./{name}"',f'href="../{name}"').replace(f'src="./{name}"',f'src="../{name}"')
(search/'index.html').write_text(s,encoding='utf-8')
(prototype/'assets').mkdir(exist_ok=True)
print('Homepage, shared header and /search/ shell updated; previous baseline ZIP preserved.')
