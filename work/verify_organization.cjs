const fs=require('fs');
const path=require('path');
const {chromium}=require('C:/Users/user/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const root=process.cwd(), dir=path.join(root,'Docs/03-Design/Prototype');
const base='http://127.0.0.1:8766/';
const checks=[];
function check(name,passed){checks.push({name,passed:!!passed});if(!passed)throw Error(name);}
function files(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(path.join(dir,e.name)):[path.join(dir,e.name)]);}
(async()=>{
 const browser=await chromium.launch({headless:true});
 const context=await browser.newContext();
 const p=await context.newPage(),errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 const html=files(dir).filter(f=>f.endsWith('.html'));
 check('75 HTML routes retained',html.length===75);
 for(const file of html){const relative=path.relative(dir,file).replaceAll('\\','/');const r=await context.request.get(base+relative);check('HTTP route '+relative,r.status()===200);}
 const urls=new Set();
 for(const file of html){const relative=path.relative(dir,file).replaceAll('\\','/');const content=fs.readFileSync(file,'utf8');for(const match of content.matchAll(/(?:href|src)="([^"]+)"/g)){const v=match[1];if(v.startsWith('#')||v.startsWith('mailto:')||v.startsWith('tel:'))continue;const url=new URL(v,base+relative);if(url.origin===new URL(base).origin){url.hash='';urls.add(url.toString());}}}
 for(const url of urls){const r=await context.request.get(url);check('Internal link/asset '+url.replace(base,''),r.status()===200);}
 await p.goto(base);check('Home renders',await p.locator('h1').count()===1);
 await p.goto(base+'discover.html?level=Secondary&area=Kigali&budget=250000&period=term&mode=Day&type=Any');check('Fixture search still returns 5 matches',(await p.locator('#resultCount').innerText()).includes('5'));
 await p.locator('[data-action="save"][data-id="1"]').click();await p.goto(base+'shortlist.html');check('Shortlist persists across relocated pages',(await p.locator('main').innerText()).includes('Amahoro Learning Academy'));
 await p.goto(base+'schools/ikiraro-university.html');check('Selected university profile renders',(await p.locator('.profile-head h1').innerText()).includes('Ikiraro'));
 await p.goto(base+'schools/amahoro-learning-academy.html#fees');check('Fees section deep link survives relocation',(await p.locator('#schoolSections').innerText()).includes('Understand the full cost'));
 await p.locator('[data-section="academics"]').click();await p.waitForFunction(()=>document.querySelector('#schoolSections').textContent.includes('Learning pathways'));await p.goBack();await p.waitForFunction(()=>document.querySelector('#schoolSections').textContent.includes('Understand the full cost'));check('Browser back restores school section',true);
 await p.setViewportSize({width:360,height:900});await p.goto(base);check('Mobile home no horizontal overflow',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 check('No browser JavaScript errors',errors.length===0);
 await browser.close();
 fs.writeFileSync(path.join(root,'outputs/Organization/Prototype_Relocation_Checks.json'),JSON.stringify({checks,errors},null,2));
 console.log(JSON.stringify({passed:checks.length,html_routes:html.length,internal_links:urls.size,errors}));
})().catch(e=>{console.error(e);process.exit(1);});
