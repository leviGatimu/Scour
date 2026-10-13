import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import sharp from 'sharp';
import {FileBlob,Presentation,PresentationFile} from '@oai/artifact-tool';
const root='C:/Users/user/OneDrive/Documents/ChatGPT/Scout';
const tmp=path.join(root,'work/Scour-Presentation');
const skill='C:/Users/user/.codex/plugins/cache/openai-primary-runtime/presentations/26.1004.11800/skills/presentations';
const {finalizePresentation,resolvePresentationFont}=await import(pathToFileURL(path.join(skill,'container_tools/artifact_tool_utils.mjs')));
const font=resolvePresentationFont({fontFamily:'Arial'});
const C={cream:'#FFF6E3',paper:'#FFFCF4',teal:'#087F75',dark:'#075E59',ink:'#102E43',coral:'#FF6348',muted:'#506561'};
const p=Presentation.create({slideSize:{width:1280,height:720}});
const src={charter:'Docs/01-Planning/Editable-Text/Scour_Project_Overview_and_Charter.md',concept:'Docs/01-Planning/Editable-Text/Scour_Product_Concept_and_How_It_Works.md',design:'Docs/03-Design/Editable-Text/Scour_Application_Design_Blueprint_v2.md'};
function text(s,t,x,y,w,h,size=30,color=C.ink,bold=false){const o=s.shapes.add({geometry:'textbox',position:{left:x,top:y,width:w,height:h},fill:'none',line:{fill:'none',width:0}});o.text=t;o.text.style={typeface:font,fontSize:size,color,bold,autoFit:'none'};return o;}
function slide(title,bg=C.paper,dark=false){const s=p.slides.add();s.background.fill=bg;if(title)text(s,title,72,57,1136,105,48,dark?C.cream:C.ink,true);text(s,String(p.slides.items.length).padStart(2,'0'),1160,659,48,25,18,dark?C.cream:C.muted);return s;}
function notes(s,t,keys=['charter','concept']){s.speakerNotes.textFrame.setText(t+'\n\nProject sources:\n'+keys.map(k=>path.join(root,src[k])).join('\n'));}
async function img(s,file,x,y,w,h){s.images.add({blob:new Uint8Array(await fs.readFile(file)),contentType:'image/png',alt:path.basename(file),fit:'contain',position:{left:x,top:y,width:w,height:h}});}
async function crop(name,rect){const f=path.join(tmp,name+'.png');await sharp(path.join(root,'outputs/D-Brand-Redesign',name+'_1440.png')).extract(rect).png().toFile(f);return f;}
const home=await crop('Home',{left:150,top:110,width:1140,height:410});
const search=await crop('Search',{left:160,top:330,width:1120,height:800});
const school=await crop('School',{left:100,top:120,width:1240,height:800});
let s=slide('',C.teal,true);
text(s,'Scour',72,130,670,115,94,C.cream,true);
text(s,'Your needs.\nYour school.',76,280,680,170,60,C.cream,true);
text(s,'Helping families find a school that fits\ntheir life in Rwanda',78,502,660,90,29,C.cream);
await img(s,path.join(root,'Docs/03-Design/Branding/Official/Scour_D_Logo_Mascot.png'),800,155,390,390);
notes(s,'Project overview. Scour is a planned school-choice service. Skoo artwork is the approved D redraw. Original branding asset: Docs/03-Design/Branding/Official/Scour_D_Logo_Mascot.png.');
s=slide('The problem: finding a school that fits');
text(s,'A school name alone\nis not enough.',72,192,620,150,57,C.teal,true);
text(s,'Families need answers before they\nspend time on visits or enrolment.',72,389,615,106,32);
text(s,'Can we afford the full cost?',755,195,440,72,32,C.ink,true);
text(s,'Will the daily journey work?',755,310,440,72,32,C.ink,true);
text(s,'Does it meet the learner’s needs?',755,425,440,100,32,C.ink,true);
text(s,'The founder observed these difficulties; interviews are still needed to validate their frequency.',72,601,1080,47,22,C.muted);
notes(s,'The problem is a founder observation, not a measured prevalence claim. Unexpected costs, commute and learner fit can lead to another school change, but Scour cannot prevent every transfer.');
s=slide('What Scour is');
text(s,'A free school-choice service\nbuilt around your needs.',72,174,1120,119,46,C.teal,true);
await img(s,home,72,311,780,281);
text(s,'Describe needs.\nUse a simple form.',907,327,295,100,29,C.ink,true);
text(s,'Find options.\nRead the reasons.\nMake a shortlist.',907,459,295,146,27);
text(s,'Current design prototype · fictional school data · simulated AI',72,613,1120,30,21,C.muted);
notes(s,'Core search, AI help, comparison and contact links are planned to remain free. First search requires no account. The image is a cropped current prototype home screen, not a live product. Screenshot: outputs/D-Brand-Redesign/Home_1440.png.',['charter','concept','design']);
s=slide('Who it helps');
text(s,'Parents & guardians',72,197,650,58,39,C.teal,true);
text(s,'Choosing a first school, moving area\nor considering a transfer.',72,266,650,93,30);
text(s,'Students',72,399,650,58,39,C.teal,true);
text(s,'Finding a programme or planning\nthe next step in education.',72,468,650,93,30);
text(s,'Schools',865,197,340,58,39,C.teal,true);
text(s,'Keep profiles current\nand help families\nprepare useful enquiries.',865,266,340,159,30);
text(s,'Wider vision: nursery, primary, secondary, TVET and university across Rwanda.',72,614,1100,35,23,C.muted);
notes(s,'Long-term coverage includes public, government-aided, private and international institutions. Coverage expands in stages and is not promised for the initial pilot. Counsellors and sponsors are additional users.');
s=slide('How a family would use Scour');
const steps=[['01','Describe','Share the area, level,\nbudget and essentials.'],['02','Clarify','Confirm missing details,\nsuch as the cost period.'],['03','Compare','Read reasons, costs\nand facts still unknown.'],['04','Contact','Confirm fees, places\nand entry requirements.']];
steps.forEach((a,i)=>{const x=72+i*292;text(s,a[0],x,224,220,80,62,C.teal,true);text(s,a[1],x,345,255,55,36,C.ink,true);text(s,a[2],x,421,257,110,27);});
text(s,'The family keeps control of the final choice.',72,595,1100,52,33,C.teal,true);
notes(s,'Intended production journey. Essential requirements are not changed without the user agreeing. The school or authority decides admission.');
s=slide('Example: a parent in Kimironko',C.dark,true);
text(s,'“I need a private day school near\nKimironko with science subjects.\nMy total budget is 300,000 RWF\nper term.”',72,184,1120,274,47,C.cream,true);
text(s,'Scour asks: “Should transport and all compulsory costs\nfit within that amount?”',72,492,1100,102,31,C.cream);
text(s,'Illustrative scenario · fictional schools and costs',72,625,1080,29,21,C.cream);
notes(s,'This is the made-up example in the product concept. The parent confirms all compulsory costs and transport are within the budget and chooses a practical travel limit. These values do not describe real institutions. Academic and travel evaluation are planned production requirements and are not implemented by the current prototype.');
s=slide('Example results: keep uncertainty visible');
text(s,'Strict budget: 300,000 RWF per term, including transport',72,167,1120,48,28,C.teal,true);
const table=s.tables.add({rows:4,columns:3,left:72,top:247,width:1136,height:290,columnWidths:[155,410,571],values:[['Option','Known cost per term','What Scour should say'],['School A','280,000 RWF total','Within budget; confirm the commute.'],['School B','220,000 RWF tuition only','Transport missing; affordability unknown.'],['School C','340,000 RWF total','Over the strict budget; excluded.']]});
table.borders.assign({fill:'#D0DED7',width:1,style:'solid'});
for(let r=0;r<4;r++)for(let c=0;c<3;c++){const cell=table.getCell(r,c);cell.fill=r===0?C.teal:C.paper;cell.text.style={typeface:font,fontSize:25,color:r===0?C.cream:C.ink,bold:r===0};}
text(s,'Missing costs are never treated as zero.\nThe budget stays unchanged unless the parent agrees.',72,568,1120,84,30,C.ink,true);
notes(s,'Fictional options from the product concept. A has a complete confirmed cost total but travel remains unconfirmed. B must remain in the needs-confirmation group. C fails a strict requirement. No admission or quality ranking is inferred.');
s=slide('Read the reasons. Prepare the next step.');
await img(s,search,70,170,655,465);
text(s,'Why it may fit',799,191,410,52,35,C.teal,true);
text(s,'See which stated needs\nthe available facts meet.',799,258,410,100,30);
text(s,'What to confirm',799,396,410,52,35,C.teal,true);
text(s,'Compare options. Ask schools\nabout costs, travel, subjects\nand available places.',799,463,410,126,28);
text(s,'Prototype screenshot · fictional profiles · academic and travel needs remain unassessed',72,645,1080,25,20,C.muted);
notes(s,'Cropped search-result screenshot from outputs/D-Brand-Redesign/Search_1440.png. It demonstrates limited fictional matching for area, level, mode and known compulsory cost, not production AI. The screenshot uses a separate 250,000 RWF demo request; it is not the previous fictional Kimironko example.',['concept','design']);
s=slide('Trust is part of the product');
text(s,'Facts with sources',72,205,520,55,37,C.teal,true);
text(s,'Show where important information\ncame from and when it applies.',72,276,520,107,29);
text(s,'Clear limits',72,425,520,55,37,C.teal,true);
text(s,'Show gaps. Never invent fees\nor promise admission.',72,496,520,107,29);
text(s,'Fair matching',731,205,477,55,37,C.teal,true);
text(s,'Schools cannot pay for\na better match position.',731,276,477,107,29);
text(s,'Reviewed updates',731,425,477,55,37,C.teal,true);
text(s,'Check school representatives\nand review important corrections.',731,496,477,107,29);
notes(s,'These are intended production rules. Checked representative identity, factual evidence and accreditation must stay separate. AI must explain returned records, not invent school facts. School staff and administrators have distinct responsibilities.');
s=slide('Where the project stands');
text(s,'Today',72,200,490,58,40,C.teal,true);
text(s,'Planning and requirements drafts.\nApproved visual direction.\nConnected design prototype\nwith 50 fictional school profiles.',72,278,560,218,31);
text(s,'Proposed pilot',739,200,468,58,40,C.teal,true);
text(s,'30–50 verified profiles.\nOne school-choice journey.\nFamily and school testing.\nExpand with evidence.',739,278,468,218,31);
text(s,'The goal: a useful shortlist before the first school visit.',72,566,1110,78,39,C.ink,true);
notes(s,'Status as of 6 October 2026. Production development remains on hold. AI, identity, contact actions and publication are simulated. Government access is unsecured. Pilot area, initial education journey, real data, providers/privacy and validation remain open. No public launch or measured adoption is claimed.',['charter','design']);
await fs.writeFile(path.join(tmp,'presentation.json'),JSON.stringify(p.toProto()));
const candidate=path.join(tmp,'candidate.pptx');
await (await PresentationFile.exportPptx(p)).save(candidate);
const result=await finalizePresentation({workspaceDir:root,candidatePath:candidate,finalPath:path.join(root,'outputs/Scour-Presentation/Scour_Project_Presentation.pptx'),pythonExecutable:'C:/Users/user/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/python.exe',integrityValidatorPath:path.join(skill,'container_tools/inspect_presentation_package_integrity.py'),layoutValidatorPath:path.join(skill,'container_tools/inspect_presentation_layout_geometry.py'),layoutArgs:['--expected-slide-size-emu','12192000,6858000','--validate-heading-fit','--require-native-table-slide','7'],requiredNativeTableOwnerSlides:[7],fontPolicy:{basis:'design',families:[font]},verifyArtifactToolImport:true,receiptPath:path.join(tmp,'validation-final.json')});
console.log(JSON.stringify(result));
const finalDeck=await PresentationFile.importPptx(await FileBlob.load(path.join(root,'outputs/Scour-Presentation/Scour_Project_Presentation.pptx')));
for(let i=0;i<finalDeck.slides.items.length;i++){const b=await finalDeck.export({slide:finalDeck.slides.items[i],format:'png',scale:1});await fs.writeFile(path.join(tmp,`slide-${i+1}.png`),new Uint8Array(await b.arrayBuffer()));}



