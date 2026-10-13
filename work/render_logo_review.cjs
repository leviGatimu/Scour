const {chromium}=require('C:/Users/user/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const fs=require('fs');
const path=require('path');
(async()=>{const dir=path.resolve('Docs/03-Design/Branding/Explorations/Right-Entrance'); const browser=await chromium.launch({headless:true});const page=await browser.newPage({viewport:{width:512,height:512}});const svg=fs.readFileSync(path.join(dir,'scour-right-entrance-v1.svg'),'utf8');await page.setContent('<style>body{margin:0;background:white}svg{width:512px;height:512px}</style>'+svg);await page.screenshot({path:path.join(dir,'renders/verified-v1.png')});await browser.close();})();
