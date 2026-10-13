'use strict';

// Visual design layer for the static prototype. Matching and review contracts live in app.js.
function guideMark(size=100, className='guide-character') {
  return `<img class="${className}" src="${root}assets/scour-guide.svg" alt="" width="${size}" height="${size}">`;
}
function landscape() {
  return `<svg class="scour-landscape" viewBox="0 0 1440 230" preserveAspectRatio="none" aria-hidden="true"><path fill="#dceee7" d="M0 8C140 12 153 137 360 145C620 165 698 166 907 137C1201 105 1195 5 1440 44V230H0Z"/><path fill="#9bcfc4" d="M0 97C206 103 167 229 436 210C720 196 1005 225 1130 172C1290 105 1324 76 1440 77V230H0Z"/><path fill="#087f75" d="M0 141C160 111 175 249 480 228H1440V230H0Z"/><path fill="#075e59" d="M1440 133C1230 110 1286 223 1030 230H1440Z"/></svg>`;
}
function journeyLinks() {
  if (['guides','guide','visit','privacy','coverage','report','settings'].includes(page)) return [['guides','School choice guides','book'],['visit','Prepare a visit','pin'],['coverage','Coverage & sources','file'],['privacy','Privacy & trust','shield']];
  if (['for-schools','claim','sign-in'].includes(page)) return [['for-schools','For institutions','school'],['claim','Claim a school page','shield'],['sign-in','Workspace access','user'],['coverage','Our data approach','file']];
  return [['search','Describe your needs','spark'],['discover','Explore schools','search'],['shortlist','Your shortlist','heart'],['compare','Compare your options','compare'],['visit','Plan a school visit','pin']];
}
function journeyRail() {
  return `<aside class="journey-rail"><b>Your next step</b><nav aria-label="School choice journey">${journeyLinks().map(([p,t,i])=>`<a href="${url(p)}" ${page===p?'aria-current="page"':''}>${icon(i)}${t}</a>`).join('')}</nav><div class="guide-note">${guideMark(84)}<h3>One choice at a time.</h3><p>Keep your needs in view. Confirm important facts with the school.</p></div></aside>`;
}
function brandHome() {
  return `<main id="main" class="experience-home branded-home"><section class="scour-welcome"><div class="container welcome"><h1>Find the right school for you.</h1><p>Your needs. Your school.</p><form id="homeAsk" class="home-ask"><label class="visually-hidden" for="homeQuestion">Describe the school you want</label>${icon('search')}<input id="homeQuestion" name="request" maxlength="1200" placeholder="A secondary school near Kigali within my budget"><button class="btn primary" type="submit">Search ${icon('arrow')}</button></form><form id="homeSearch" class="home-search" aria-label="Start your school search"><label><span>${icon('pin')} Location</span><select name="area">${searchAreas.map(x=>`<option>${x}</option>`).join('')}<option value="Any">Anywhere in Rwanda</option></select></label><label><span>${icon('file')} <span id="homeBudgetLabel">Budget per term</span></span><select name="budget"><option value="250000">Up to 250,000 RWF</option><option value="350000">Up to 350,000 RWF</option><option value="500000">Up to 500,000 RWF</option><option value="1000000">Up to 1,000,000 RWF</option><option value="2000000">Up to 2,000,000 RWF</option><option value="">Any budget</option></select></label><label><span>${icon('school')} School level</span><select name="level">${['Secondary','Primary','Nursery','TVET','University'].map(x=>`<option>${x}</option>`).join('')}</select></label><button class="btn" type="submit">Use these needs ${icon('arrow')}</button></form><div class="home-assurances"><span>${icon('check')} Free to explore</span><span>${icon('check')} Public and private</span><span>${icon('check')} No account needed</span></div></div>${landscape()}<div class="hero-guide">${guideMark(145)}<span class="guide-spark spark-one"></span><span class="guide-spark spark-two"></span></div></section><div class="container home-content"><section class="home-possibilities" aria-labelledby="homeSchools"><div class="section-heading"><div><h2 id="homeSchools">A few places to start</h2><p class="muted small">Explore the possibilities. Keep what fits.</p></div><a href="${url('discover')}" class="text-link">View all schools ${icon('arrow')}</a></div><div class="experience-cards">${[schools[0],schools[1],schools[4]].map(s=>experienceCard(s,null,true)).join('')}</div><p class="fixture-caption">Demo schools · Fictional profiles and illustrative campus photos. These examples are not a ranking.</p></section><section class="school-pathways"><div><h2>Every chapter has a starting point.</h2><p>Choose a level, then tell us what matters to you.</p></div><div class="home-levels" aria-label="Explore by education level">${searchLevels.map(x=>`<a href="${searchRoute(`Find ${x.toLowerCase()} schools anywhere in Rwanda, day or boarding, with any budget.`)}">${icon(x==='University'?'book':'school')}${x}${icon('arrow')}</a>`).join('')}</div></section><section class="home-conversation"><div class="conversation-icon">${guideMark(90)}</div><div><h2>Your needs don’t fit in a dropdown.</h2><p>Describe them in your own words. We’ll show what we can check and what still needs a school’s confirmation.</p></div><a href="${searchRoute(searchExample)}" class="btn primary">Try a search ${icon('arrow')}</a></section><section class="choice-steps"><article>${icon('search')}<h3>Find your options</h3><p>Start with your location, budget and learning needs.</p></article><article>${icon('compare')}<h3>See the differences</h3><p>Compare costs and details, with missing facts kept visible.</p></article><article>${icon('pin')}<h3>Make a confident visit</h3><p>Save your favourites and prepare the questions that matter.</p></article></section></div></main>`;
}
function installScourDesign(views) {
  const originalExperienceCard=experienceCard;
  experienceCard=(s,q,compact=false)=>{const html=originalExperienceCard(s,q,compact);return compact?html.replace('</div></article>',`<div class="home-school-cost"><span>${esc(s.mode)}</span><b>${money(total(s))}<small> / ${esc(s.period)}</small></b></div></div></article>`):html;};
  brand=()=>`<a class="brand" href="${url('index')}" aria-label="Scour home"><span class="brand-tile">${guideMark(44,'brand-guide')}</span><span>Scour</span></a>`;
  heading=(title,desc,items=[])=>`<div class="page-heading brand-page-heading"><div>${bread(items.length?items:[[title,null]])}<h1>${title}</h1><p>${desc}</p></div><div class="heading-guide">${guideMark(126)}</div></div>`;
  workspace=(title,desc,html,admin=false)=>`<main id="main" class="work-area"><div class="container"><div class="workspace">${workspaceNav(admin)}<section class="workspace-content"><div class="workspace-heading"><div><p class="workspace-context">${admin?'Review workspace':'School workspace'}</p><h1>${title}</h1><p>${desc}</p></div><span class="pill blue">${admin?'Reviewer':'Representative'} role preview</span></div><div class="workspace-trust">${icon('shield')}<span>Simulated workspace access. Production requires separate authenticated roles and scoped permissions.</span></div>${html}</section></div></div></main>`;
  views.index=brandHome;
  const originalHeader=header;
  header=()=>originalHeader().replace('Design prototype · Fictional school data · Simulated AI','Design preview · 50 demo schools · Simulated AI');
  document.addEventListener('submit',e=>{if(e.target.id==='homeAsk'){e.preventDefault();const text=e.target.elements.request.value.trim();location.href=searchRoute(text||searchExample);}});
}
function refineScourStructure() {
  document.body.classList.add('scour-brand-design');
  const main=document.querySelector('main');
  const isWorkspace=!!main.querySelector('.workspace');
  document.body.dataset.layout=isWorkspace?'workspace':page==='school'?'profile':['index','search','discover','assistant'].includes(page)?page:'journey';
  if(page==='school') {
    const gallery=main.querySelector('.profile-gallery'),head=main.querySelector('.profile-head');
    if(gallery&&head) gallery.before(head);
    const aside=main.querySelector('.contact-panel');
    if(aside)aside.insertAdjacentHTML('beforeend',`<div class="profile-guide-note">${guideMark(68)}<span>A visit can help you see how a school fits your daily life.</span></div>`);
  }
  if(page==='discover') {
    main.querySelector('.filter-panel')?.insertAdjacentHTML('beforeend',`<div class="filter-help"><b>Have more to say?</b><p>Describe your needs in a sentence.</p><a class="text-link" href="${url('search')}">Ask Scour ${icon('arrow')}</a></div>`);
  }
  if(document.body.dataset.layout==='journey') {
    const head=main.querySelector('.page-heading');
    if(head) {
      const container=head.parentElement;container.classList.add('journey-container');
      const siblings=[];let next=head.nextElementSibling;while(next){siblings.push(next);next=next.nextElementSibling;}
      const layout=document.createElement('div');layout.className='journey-layout';
      layout.innerHTML=journeyRail()+'<div class="journey-content"></div>';
      siblings.forEach(node=>layout.lastElementChild.appendChild(node));head.after(layout);
    } else if(page==='for-schools') main.querySelector('.hero')?.classList.add('institution-hero');
  }
  const form=document.querySelector('#fitForm');
  if(form) {
    const grid=form.querySelector('.form-grid');const fields=[...grid.children];grid.innerHTML='';
    for(const [title,indices] of [['Where your next chapter starts',[0,1]],['Budget and everyday life',[2,3,4,5]],['What else matters',[6,7]]]){
      const group=document.createElement('fieldset');group.className='needs-group';group.innerHTML=`<legend>${title}</legend><div class="form-grid"></div>`;indices.forEach(i=>group.lastElementChild.append(fields[i]));grid.append(group);
    }
  }
  document.querySelectorAll('.empty').forEach(node=>node.insertAdjacentHTML('afterbegin',`<div class="empty-guide">${guideMark(82)}</div>`));
  const assistantAvatar=document.querySelectorAll('.ai-avatar');assistantAvatar.forEach(node=>{node.innerHTML=guideMark(36);});
}

