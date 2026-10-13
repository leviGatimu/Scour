'use strict';

// These views extend the existing static design prototype, not a production AI service.
let searchGeneration = 0;
let searchState = 'idle';
let searchInterpretation = null;
const searchAreas = ['Kigali', 'Huye', 'Musanze', 'Rubavu', 'Rwamagana'];
const searchLevels = ['Nursery', 'Primary', 'Secondary', 'TVET', 'University'];
const searchExample = 'Find day secondary schools in Kigali under 250,000 RWF per term.';
const searchRoute = text => url('search', '?' + new URLSearchParams({q:text, run:'1'}));

function experienceHome() {
  return `<main id="main" class="experience-home"><div class="container home-content">
    <section class="welcome"><h1>Find the right school for you.</h1><p>A clearer way to choose your next chapter.</p>
      <form id="homeSearch" class="home-search" aria-label="Start your school search">
        <label><span>${icon('pin')} Location</span><select name="area">${searchAreas.map(x=>`<option>${x}</option>`).join('')}<option value="Any">Anywhere in Rwanda</option></select></label>
        <label><span>${icon('file')} <span id="homeBudgetLabel">Budget per term</span></span><select name="budget"><option value="250000">Up to 250,000 RWF</option><option value="350000">Up to 350,000 RWF</option><option value="500000">Up to 500,000 RWF</option><option value="1000000">Up to 1,000,000 RWF</option><option value="2000000">Up to 2,000,000 RWF</option><option value="">Any budget</option></select></label>
        <label><span>${icon('school')} School level</span><select name="level">${['Secondary','Primary','Nursery','TVET','University'].map(x=>`<option>${x}</option>`).join('')}</select></label>
        <button class="btn primary" type="submit">${icon('search')} Search</button>
      </form>
      <div class="home-or"><span>Have something specific in mind?</span><a href="${url('search')}" class="text-link">Describe your ideal school ${icon('arrow')}</a></div>
    </section>
    <section class="home-possibilities" aria-labelledby="homeSchools"><div class="section-heading"><h2 id="homeSchools">A few places to start</h2><a href="${url('discover')}" class="text-link">Explore schools ${icon('arrow')}</a></div>
      <div class="experience-cards">${[schools[0],schools[1],schools[4]].map(s=>experienceCard(s,null,true)).join('')}</div>
      <p class="fixture-caption">Illustrative campuses and fictional profiles. These examples are not a ranking.</p>
    </section>
    <section class="home-conversation"><div class="conversation-icon">${icon('spark')}</div><div><h2>Your needs don’t fit in a dropdown.</h2><p>Start with a sentence. Adjust it, compare the facts, and keep the questions that matter.</p></div><a href="${searchRoute(searchExample)}" class="btn">Try a search ${icon('arrow')}</a></section>
    <section class="home-levels" aria-label="Explore by education level">${searchLevels.map(x=>`<a href="${searchRoute(`Find ${x.toLowerCase()} schools anywhere in Rwanda, day or boarding, with any budget.`)}">${x}</a>`).join('')}</section>
    <div class="home-assurances"><span>${icon('check')} Free to explore</span><span>${icon('check')} Public and private</span><span>${icon('check')} No account needed</span></div>
  </div></main>`;
}

function experienceCard(s, q, compact=false) {
  const cost = total(s);
  const reasons = !q ? [] : [q.level ? `${s.level} education` : null, q.area!=='Any' ? `Located in ${s.area}` : null, q.mode!=='Either' ? `${s.mode} school` : null, q.type!=='Any' ? `${s.type} institution` : null, cost!=null && q.budget!=null ? `${money(cost)} fits your ${q.period} budget` : null].filter(Boolean);
  return `<article class="experience-card ${compact?'compact':''}"><div class="experience-photo"><a href="${schoolUrl(s)}" tabindex="-1" aria-hidden="true"><img src="${photo(s,800)}" alt="" width="640" height="400" loading="lazy"></a><button class="save-button" data-action="save" data-id="${s.id}" aria-label="Save ${esc(s.name)}" aria-pressed="${saved.includes(s.id)}">${icon('heart')}</button></div>
    <div class="experience-card-body"><div class="school-type">${esc(s.type)} <span>·</span> ${esc(s.level)}</div><h3><a href="${schoolUrl(s)}">${esc(s.name)}</a></h3><p class="school-place">${icon('pin')} ${esc(s.district)}, ${esc(s.area)}</p>
    ${compact?'':`<div class="experience-cost"><span>Compulsory cost per ${esc(s.period)}</span><strong>${money(cost)}</strong>${cost==null?'<small class="unknown-cost">Required fees need confirmation. Affordability is unknown.</small>':''}</div>
    ${reasons.length?`<ul class="match-reasons">${reasons.map(t=>`<li>${icon('check')}${esc(t)}</li>`).join('')}</ul>`:''}
    <div class="experience-card-actions"><label class="check-label"><input type="checkbox" data-action="compare" data-id="${s.id}" ${compared.includes(s.id)?'checked':''}> Compare</label><a class="text-link" href="${schoolUrl(s)}">View school ${icon('arrow')}</a></div>`}</div></article>`;
}

function searchPage() {
  const params = new URLSearchParams(location.search);
  const text = params.get('q') || '';
  return `<main id="main" class="search-experience"><div class="container search-container">
    <div class="search-intro"><span class="search-eyebrow">A school that fits your life</span><h1>Start with what matters to you.</h1><p>You can change the request at any point.</p></div>
    <form id="scourSearchForm" class="request-composer"><label for="schoolRequest">Describe the school you’re looking for</label><div class="request-input-row"><textarea id="schoolRequest" name="request" maxlength="1200" rows="2" placeholder="${searchExample}" aria-describedby="searchScope searchError">${esc(text)}</textarea><button id="runSearch" class="btn primary" type="submit">${icon('search')}<span>Find schools</span></button></div><p id="searchError" class="request-error" role="alert"></p></form>
    <p class="search-scope" id="searchScope">Prototype: searches 50 fictional profiles. Language interpretation is simulated; no live AI is connected. Use fictional needs only.</p>
    <div id="searchStage" class="search-stage"></div><div id="searchResults" hidden></div>
  </div></main>`;
}

function searchIdle(message='') {
  searchState = 'idle';
  $('#searchResults').removeAttribute('aria-busy');
  $('#main').classList.remove('has-results','is-searching');
  $('#runSearch').disabled = false;
  $('#runSearch span').textContent = 'Find schools';
  $('#searchResults').hidden = true;
  $('#searchStage').hidden = false;
  $('#searchStage').innerHTML = `<div class="search-welcome"><img class="search-emblem" src="${root}assets/scour-guide.svg" alt="" width="76" height="76"><h2>Big decisions start with a question.</h2><p>${esc(message || 'Tell us about the school you have in mind. We’ll help make the options clearer.')}</p><div class="search-examples">${[searchExample,'Find primary schools in Huye, day or boarding, with any budget.','Find universities in Kigali under 2 million RWF per year, day or boarding.'].map(t=>`<button class="example-request" type="button" data-search-example="${esc(t)}">${esc(t)} ${icon('arrow')}</button>`).join('')}</div></div>`;
}

function cancelSchoolSearch(message) {
  ++searchGeneration;
  searchIdle(message);
  history.replaceState({},'',location.pathname+'?'+new URLSearchParams({q:$('#schoolRequest').value}));
}

function interpretSchoolRequest(text) {
  const full=text.toLowerCase(), s=full.split('additional needs to confirm:')[0], missing=[], q={level:null,area:null,budget:null,period:null,mode:null,type:'Any'}, unsupported=[];
  const levels=searchLevels.filter(x=>new RegExp('\\b'+x.toLowerCase()+'\\b').test(s));
  if(/\buniversities\b/.test(s))levels.push('University');
  if (/\b(pre[- ]?school|kindergarten)\b/.test(s)) levels.push('Nursery');
  const distinctLevels=[...new Set(levels)];
  if(distinctLevels.length===1)q.level=distinctLevels[0];else missing.push({key:'level',message:distinctLevels.length?'Choose one education level for this search.':'Which education level are you looking for?'});
  const areas=searchAreas.filter(x=>new RegExp('\\b'+x.toLowerCase()+'\\b').test(s));
  if(areas.length===1)q.area=areas[0];else if(!areas.length&&/anywhere|across rwanda|any (area|location)/.test(s))q.area='Any';else missing.push({key:'area',message:areas.length?'Choose one area, or explicitly choose anywhere in Rwanda.':'Which area should we search?'});
  if(/\b(day)\b/.test(s)&&/\bboarding\b/.test(s)) {if(/\bor\b|\beither\b/.test(s))q.mode='Either';}
  else if(/\bboarding\b/.test(s))q.mode='Boarding';else if(/\bday\b/.test(s))q.mode='Day';else if(/\beither\b/.test(s))q.mode='Either';
  if(!q.mode)missing.push({key:'mode',message:'Day school, boarding, or either?'});
  const types=[['Government-aided',/government[- ]aided/],['International',/\binternational\b/],['Private',/\bprivate\b/],['Public',/\bpublic\b/]].filter(([,rx])=>rx.test(s)).map(([v])=>v);
  if(types.length===1)q.type=types[0];
  else if(types.length>1&&!/all types/.test(s))missing.push({key:'type',message:'Choose one school type, or explicitly choose all types.'});
  const amounts=[];
  const amountRx=/(?:under|below|up to|within|at most|less than|max(?:imum)?(?: budget)?(?: of)?|budget(?: of)?)\s*(?:rwf\s*)?(\d[\d,]*(?:\.\d+)?)\s*(million|thousand|k|m)?\b|(\d[\d,]*(?:\.\d+)?)\s*(million|thousand|k|m)?\s*rwf\b/gi;
  for(const a of s.matchAll(amountRx)) {const n=Number((a[1]||a[3]).replaceAll(',','')), unit=a[2]||a[4];amounts.push(n*(unit==='million'||unit==='m'?1e6:unit==='thousand'||unit==='k'?1e3:1));}
  const uniqueAmounts=[...new Set(amounts)];
  const unlimited=/any budget|no budget limit|without a budget limit/.test(s);
  if(/(?:under|budget|below|maximum)\s*-\s*\d/.test(s)||uniqueAmounts.some(n=>!Number.isSafeInteger(n)||n<0)||uniqueAmounts.length>1||/between\s*\d/.test(s))missing.push({key:'budget',message:'Use one maximum budget, as a whole RWF amount of zero or more.'});
  else if(unlimited&&uniqueAmounts.length)missing.push({key:'budget',message:'Choose a maximum amount or no budget limit, rather than both.'});
  else if(uniqueAmounts.length===1)q.budget=uniqueAmounts[0];else if(!unlimited)missing.push({key:'budget',message:'What is your maximum budget? You can explicitly choose no budget limit.'});
  const term=/\bterm\b/.test(s),year=/\byear\b|\bannual(?:ly)?\b/.test(s);
  if(term!==year)q.period=term?'term':'year';else if(q.budget!=null)missing.push({key:'period',message:'Is your budget per term or per year?'});
  const constraints=[[/grades?|marks?|scores?|admission|eligib|acceptance|entry requirements/,'Academic eligibility'],[/disabil|wheelchair|special needs|autis|support needs|accessibility/,'Learning or accessibility support'],[/minutes?|kilomet|\bkm\b|distance|transport|\bnear(?:by)?\b|walking/,'Travel time or distance'],[/science|engineering|medicine|french|english|curricul|programme|program\b|scholarship/,'Programme, language or funding needs'],[/kicukiro|gasabo|nyarugenge|district-level/,'District-level location'],[/\b(excluded?|except|negated)\b|\bnot\s+(private|public|boarding|day|kigali|huye|primary|secondary)\b/,'Excluded or negated needs']];
  for(const [rx,label] of constraints)if(rx.test(full))unsupported.push(label);
  // A bounded demo parser must not claim it understood every unfamiliar requirement.
  const vocabulary=new Set(('find search looking look want need needs school schools institutions institution university universities nursery preschool kindergarten primary secondary tvet day boarding either or and public private government aided international all types type in anywhere across rwanda any area location kigali huye musanze rubavu rwamagana under below up to within at most less than maximum max budget of no limit without with per term terms year annual annually rwf frw million thousand k m a an the for i am im me my us our please that is are can help show options additional confirm').split(' '));
  const unexplained=(full.match(/[a-z]+/g)||[]).filter(word=>!vocabulary.has(word));
  if(unexplained.length&&!unsupported.length)unsupported.push('Other requested needs');
  return {q,missing,unsupported:[...new Set(unsupported)],text};
}

function querySentence(q) {
  const mode=q.mode==='Either'?'day or boarding':q.mode.toLowerCase();
  const where=q.area==='Any'?'anywhere in Rwanda':`in ${q.area}`;
  return `Find ${mode} ${q.type==='Any'?'':q.type.toLowerCase()+' '}${q.level.toLowerCase()} schools ${where}, ${q.budget==null?'with any budget':`under ${q.budget.toLocaleString('en-US')} RWF per ${q.period}`}.`;
}

function findSchoolMatches(q) {
  const scoped=schools.filter(s=>(!q.level||s.level===q.level)&&(q.area==='Any'||s.area===q.area)&&(q.mode==='Either'||s.mode===q.mode)&&(q.type==='Any'||s.type===q.type));
  const comparable=scoped.filter(s=>!q.period||s.period===q.period);
  const confirmed=comparable.filter(s=>total(s)!=null&&(q.budget==null||total(s)<=q.budget)).sort((a,b)=>total(a)-total(b)||a.name.localeCompare(b.name));
  const unknown=comparable.filter(s=>total(s)==null);
  return {scoped,confirmed,unknown,periodMismatch:scoped.filter(s=>q.period&&s.period!==q.period).length};
}

function searchClarify(parsed) {
  searchState='clarify'; searchInterpretation=parsed;
  $('#searchResults').removeAttribute('aria-busy');$('#main').classList.remove('is-searching');$('#runSearch').disabled=false;$('#runSearch span').textContent='Find schools';
  const options=(name,values,selected)=>`<label>${({level:'School level',area:'Location',mode:'Day or boarding',type:'School type',period:'Budget period'})[name]}<select name="${name}">${values.map(([v,t])=>`<option value="${v}" ${v===selected?'selected':''}>${t}</option>`).join('')}</select></label>`;
  const {q,missing,unsupported}=parsed;
  $('#searchStage').innerHTML=`<section class="clarify-panel"><span class="search-eyebrow">Let’s make the request clearer</span><h2 tabindex="-1" id="clarifyHeading">${missing.length?'A little more detail will help.':'Some needs still need a school’s confirmation.'}</h2><p>${missing.length?missing.map(x=>esc(x.message)).join(' '):'The preview can check location, level, mode, type and costs. It cannot confirm all the needs in your request.'}</p>
    ${missing.length?`<form id="clarifySearchForm"><div class="form-grid">${options('level',searchLevels.map(x=>[x,x]),q.level||'Secondary')}${options('area',[...searchAreas.map(x=>[x,x]),['Any','Anywhere in Rwanda']],q.area||'Kigali')}${options('mode',[['Either','Day or boarding'],['Day','Day only'],['Boarding','Boarding only']],q.mode||'Either')}${options('type',[['Any','All school types'],...['Public','Private','Government-aided','International'].map(x=>[x,x])],q.type)}<label>Maximum budget (RWF)<input name="budget" type="text" inputmode="numeric" value="${q.budget??''}" placeholder="Leave blank only if you choose no limit below"></label><label class="check-label"><input type="checkbox" name="unlimited" ${q.budget==null&&!missing.some(x=>x.key==='budget')?'checked':''}>No budget limit</label>${options('period',[['term','Per term'],['year','Per year']],q.period||'term')}</div><p id="clarifyError" class="request-error" role="alert"></p><button class="btn primary" type="submit">Update my request ${icon('arrow')}</button></form>`:''}
    ${unsupported.length?`<div class="unassessed-notice"><strong>Not assessed: ${unsupported.map(esc).join(', ')}.</strong><p>These needs will stay visible. Fee and location matches alone do not confirm them.</p>${missing.length?'':`<button class="btn" type="button" id="showPartialMatches">Show matches for the needs we can check</button>`}</div>`:''}
    </section>`;
  $('#clarifyHeading').focus({preventScroll:true});
}

function setSearchStep(index) {
  const messages=['Reading your request','Looking through the example database','Checking fees and cost periods','Preparing your school matches'];
  $('#searchStatus').textContent=messages[index];
  document.querySelectorAll('.search-step').forEach((el,i)=>{el.classList.toggle('complete',i<index);el.classList.toggle('active',i===index);el.querySelector('.step-state').textContent=i<index?'Done':i===index?'In progress':'Next';});
}

async function startSchoolSearch(text,allowPartial=false,historyMode='push') {
  text=text.trim();
  if(!text){$('#searchError').textContent='Describe the school you’re looking for, or choose an example below.';$('#schoolRequest').focus();return;}
  if(text.length>1200){$('#searchError').textContent='Keep the request within 1,200 characters.';return;}
  const token=++searchGeneration;
  const params=new URLSearchParams({q:text,run:'1'});if(allowPartial)params.set('partial','1');
  const next=location.pathname+'?'+params;
  if(historyMode==='push'&&location.search!==('?'+params))history.pushState({},'',next);else if(historyMode==='replace')history.replaceState({},'',next);
  $('#schoolRequest').value=text;$('#searchError').textContent='';
  searchState='busy';$('#searchResults').setAttribute('aria-busy','true');$('#main').classList.remove('has-results');$('#main').classList.add('is-searching');$('#searchResults').hidden=true;$('#searchStage').hidden=false;$('#runSearch').disabled=true;$('#runSearch span').textContent='Searching…';
  $('#searchStage').innerHTML=`<section class="search-progress"><div class="search-orbit"><img src="${root}assets/scour-guide.svg" width="74" height="74" alt=""></div><h2>Finding your next chapter.</h2><p id="searchStatus" role="status" aria-live="polite" aria-atomic="true">Reading your request</p><ol class="search-steps">${['Your request','School records','Fees and periods','Your options'].map((label,i)=>`<li class="search-step ${i===0?'active':''}"><span class="step-dot">${icon('check')}</span><span>${label}</span><small class="step-state">${i===0?'In progress':'Next'}</small></li>`).join('')}</ol><button id="cancelSchoolSearch" class="btn quiet" type="button">Cancel search</button><small class="progress-disclosure">This sequence demonstrates the search experience using local fictional records.</small></section>`;
  const wait=()=>new Promise(resolve=>setTimeout(resolve,matchMedia('(prefers-reduced-motion: reduce)').matches?0:430));
  try {
    const parsed=interpretSchoolRequest(text);searchInterpretation=parsed;
    await wait();if(token!==searchGeneration)return;
    if(parsed.missing.length||parsed.unsupported.length&&!allowPartial){searchClarify(parsed);return;}
    setSearchStep(1);const result=findSchoolMatches(parsed.q);
    await wait();if(token!==searchGeneration)return;
    setSearchStep(2);
    await wait();if(token!==searchGeneration)return;
    setSearchStep(3);
    await wait();if(token!==searchGeneration)return;
    showSchoolResults(parsed,result);
  } catch(error) {
    if(token!==searchGeneration)return;
    searchState='error';$('#searchResults').removeAttribute('aria-busy');$('#main').classList.remove('is-searching');$('#runSearch').disabled=false;$('#runSearch span').textContent='Try again';
    $('#searchStage').innerHTML='<div class="search-welcome"><h2>We couldn’t complete this search.</h2><p>The example records couldn’t be checked. Your request is still here; try again or return to Explore schools.</p><button type="button" class="btn primary" id="retrySchoolSearch">Try again</button></div>';
  }
}

function showSchoolResults(parsed,result) {
  searchState='results';searchInterpretation=parsed;
  $('#searchResults').removeAttribute('aria-busy');$('#main').classList.remove('is-searching');$('#main').classList.add('has-results');$('#runSearch').disabled=false;$('#runSearch span').textContent='Update search';$('#searchStage').hidden=true;$('#searchResults').hidden=false;
  const {q,unsupported}=parsed,{confirmed,unknown,periodMismatch}=result;
  const summary=[q.level,q.area==='Any'?'Anywhere in Rwanda':q.area,q.mode==='Either'?'Day or boarding':q.mode,q.type==='Any'?'All school types':q.type,q.budget==null?'No budget limit':`${money(q.budget)} / ${q.period}`];
  const title=confirmed.length?`${confirmed.length} ${confirmed.length===1?'school matches':'schools match'} the needs we can check.`:!result.scoped.length?'We don’t have examples for this combination yet.':'No confirmed matches for these needs yet.';
  $('#searchResults').innerHTML=`<section class="search-results-header"><div><span class="search-eyebrow">Your options, made clearer</span><h2 id="searchResultsHeading" tabindex="-1">${title}</h2><p>Fictional examples, ordered by known compulsory cost. No quality score or admission guarantee.</p></div><button class="btn" type="button" id="editSchoolRequest">${icon('edit')} Edit request</button></section>
    <div class="understood-needs">${summary.map(t=>`<span>${esc(t)}</span>`).join('')}</div>
    ${unsupported.length?`<div class="unassessed-notice"><strong>Partial matches only.</strong><p>Still not assessed: ${unsupported.map(esc).join(', ')}. Confirm these needs with each school before deciding.</p></div>`:''}
    ${confirmed.length?`<div class="experience-cards search-match-grid">${confirmed.map(s=>experienceCard(s,q)).join('')}</div>`:`<div class="search-empty"><div class="empty-search-icon">${icon('search')}</div><h3>${result.scoped.length?'Let’s keep your needs and explore the next step.':'Coverage is limited, not your possibilities.'}</h3><p>${result.scoped.length?'We kept your requirements unchanged. You can adjust the request yourself, or review schools with missing information below.':'This preview only has 50 fictional records. No example coverage does not mean no suitable schools exist.'}</p><div class="row"><button class="btn primary" type="button" id="adjustEmptySearch">Adjust my request</button><a href="${url('coverage')}" class="btn">See example coverage</a></div></div>`}
    ${unknown.length?`<section class="unknown-schools"><h2>Worth checking, with facts still missing.</h2><p>These ${unknown.length} ${unknown.length===1?'school has':'schools have'} unknown required fees. They are not confirmed affordable matches.</p><div class="experience-cards">${unknown.map(s=>experienceCard(s,q)).join('')}</div></section>`:''}
    ${periodMismatch?`<p class="period-note">${periodMismatch} ${periodMismatch===1?'example uses':'examples use'} a different cost period. We did not convert annual fees into term fees.</p>`:''}
    <section class="search-next-step"><div>${icon('compare')}<h3>A shortlist is a starting point.</h3><p>Save a few schools, compare their facts, and prepare questions before a visit.</p></div><a class="btn" href="${url('shortlist')}">Open shortlist ${icon('arrow')}</a></section>`;
  sync();
  $('#searchResultsHeading').focus({preventScroll:true});
}

function initSchoolExperience() {
  if(page==='index')$('#homeSearch [name="level"]').addEventListener('change',()=>$('#homeBudgetLabel').textContent=$('#homeSearch [name="level"]').value==='University'?'Budget per year':'Budget per term');
  if(page!=='search')return;
  searchIdle();
  const p=new URLSearchParams(location.search);
  if(p.get('q')&&p.get('run')==='1')startSchoolSearch(p.get('q'),p.get('partial')==='1','replace');
  $('#schoolRequest').addEventListener('input',()=>{if(searchState==='busy')cancelSchoolSearch('Your request changed. Search again when you’re ready.');});
  $('#schoolRequest').addEventListener('keydown',e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();$('#scourSearchForm').requestSubmit();}});
  window.addEventListener('popstate',()=>{++searchGeneration;const p=new URLSearchParams(location.search);$('#schoolRequest').value=p.get('q')||'';searchIdle();if(p.get('q')&&p.get('run')==='1')startSchoolSearch(p.get('q'),p.get('partial')==='1','none');});
  document.addEventListener('click',e=>{
    const example=e.target.closest('[data-search-example]');
    if(example){$('#schoolRequest').value=example.dataset.searchExample;$('#schoolRequest').focus();return;}
    const b=e.target.closest('button');if(!b)return;
    if(b.id==='cancelSchoolSearch'){cancelSchoolSearch('Search cancelled. Your request is here whenever you’re ready.');$('#schoolRequest').focus();}
    if(['editSchoolRequest','adjustEmptySearch'].includes(b.id)){$('#schoolRequest').focus();$('#schoolRequest').scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});}
    if(b.id==='retrySchoolSearch')startSchoolSearch($('#schoolRequest').value);
    if(b.id==='showPartialMatches')startSchoolSearch(searchInterpretation.text,true);
  });
  document.addEventListener('submit',e=>{
    if(e.target.id==='scourSearchForm'){e.preventDefault();startSchoolSearch($('#schoolRequest').value);}
    if(e.target.id==='clarifySearchForm'){
      e.preventDefault();const f=e.target,d=Object.fromEntries(new FormData(f));
      const amount=d.budget.trim().replaceAll(',','');
      if(!d.unlimited&&(!amount||!/^\d+$/.test(amount)||!Number.isSafeInteger(Number(amount)))){$('#clarifyError').textContent='Enter a whole non-negative RWF amount, or choose no budget limit.';return;}
      const q={...d,budget:d.unlimited?null:Number(amount)};
      const original=searchInterpretation.text.split('Additional needs to confirm:').pop().trim();
      const extra=searchInterpretation.unsupported.length?' Additional needs to confirm: '+original:'';
      const text=querySentence(q)+extra;
      if(extra){const parsed=interpretSchoolRequest(querySentence(q));parsed.text=text;parsed.unsupported=searchInterpretation.unsupported;searchInterpretation=parsed;$('#schoolRequest').value=text;history.replaceState({},'',location.pathname+'?'+new URLSearchParams({q:text,run:'1'}));searchClarify(parsed);}
      else startSchoolSearch(text);
    }
  });
}

