from pathlib import Path
from copy import deepcopy
import re, zipfile, json
from docx import Document
from docx.shared import Pt, RGBColor
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

ROOT = Path(__file__).resolve().parents[1]
BASE = ROOT / 'Docs/03-Design'
FILES = [
    BASE/'Editable-Text/Scour_Application_Design_Blueprint_v2.md',
    BASE/'Editable-Text/Scour_Design_Research_and_Direction_v2.md',
    BASE/'Technical-Background/Editable-Text/Scour_System_Architecture_and_Flows.md',
    BASE/'Technical-Background/Editable-Text/Scour_Database_and_API_Design.md',
]
snapshot = ROOT/'Archive/Package-Snapshots/Scour_Design_Documents_before_UI_Alignment_2026-10-06.zip'
if not snapshot.exists():
    with zipfile.ZipFile(snapshot, 'w', zipfile.ZIP_DEFLATED) as z:
        for p in FILES:
            for f in [p, p.parent.parent/'Word'/p.with_suffix('.docx').name]:
                z.write(f, f.relative_to(ROOT))

def section(text, heading, replacement):
    pattern = r'(?m)^' + re.escape(heading) + r'\n.*?(?=^## |\Z)'
    updated, n = re.subn(pattern, replacement.rstrip()+'\n\n', text, flags=re.S)
    assert n == 1, (heading, n)
    return updated

blue = FILES[0].read_text(encoding='utf-8-sig')
blue = blue.replace('Version 0.2 draft | 5 October 2026', 'Version 0.3 design revision | 6 October 2026')
blue = blue.replace('Version 2 is a connected HTML interaction prototype: 25 application routes and 50 individual fictional school URLs.', 'The current connected HTML prototype has 26 application routes and 50 individual fictional school URLs, including the dedicated /search/ page.')
blue = blue.replace('public discovery | index: home; discover: results and filters; assistant: conversation;', 'public discovery | index: home; search: editable request, progress, clarification and explained results; discover: results and filters; assistant: conversation;')
# The table begins with capital Public.
blue = blue.replace('| Public discovery | index: home; discover: results and filters; assistant: conversation;', '| Public discovery | index: home; search: editable request, progress, clarification and explained results; discover: results and filters; assistant: conversation;')
blue = blue.replace('### What this design must achieve', '''### Current approved experience

The founder approved the cream, teal and coral website direction and D mascot on 6 October 2026. The mascot is named Skoo. The redesigned prototype applies this direction across every page family, with a sentence-based home entry, editable search workspace, explained results, rich school pages and distinct operator workspaces. This revision replaces the earlier cobalt palette and home-to-filter-only flow. It preserves factual matching and publication safeguards.

The founder has praised the visual direction. This is design acceptance, not evidence that Rwanda usability studies, production accessibility or live data checks are complete. Development remains on hold.

### What this design must achieve''')
blue = blue.replace('Search URLs preserve non-personal supported filters; private learner information does not belong in a shared URL.', 'Production search URLs may preserve supported non-personal filters or a safe search reference; learner details and raw private requests must stay out of shareable URLs. The demo currently stores its editable sentence in q, with run and partial flags. Use fictional requests only: browser history and a server log can retain this URL. Do not copy that raw-text URL contract into production.')
blue = blue.replace('- Home or deep link → select education level and area → guided needs or conversation.', '- Home sentence, preset controls or education-stage link → /search/ with an editable request. Direct discovery and guided needs remain alternatives.')
blue = blue.replace('- Review interpreted needs → run validated matching → see confirmed, unknown and known failure groups.', '- Review or clarify interpreted needs; explicitly agree before evaluating only a supported subset. Show truthful progress → evaluated matches, missing required facts and exclusion/coverage explanations.')
blue = blue.replace('Primary job: help a visitor enter the right education journey immediately. Use a clear headline, level/area search, visible AI alternative, education-stage links and a few mixed institution examples. Include free/guest access and coverage links. Examples are editorial starting points, not paid ranks, complete coverage or testimonials. The image establishes an education context; it does not claim the pictured campus belongs to an institution.', '''Primary job: let a visitor describe the school they need without an account. The centered headline is “Find the right school for you.” The supporting line is “Your needs. Your school.” A prominent sentence input and coral Search button sit above compact location, budget and level controls. Cream space, layered teal landscape and Skoo make the entry welcoming without obscuring the task.

The sentence is carried to /search/ and remains editable. “Use these needs” converts preset selections into a readable request; it is not a fixed category search. University presets use a year; other current demo presets use a term. The period remains visible and can be corrected. An empty sentence uses an example in this prototype; production must clearly identify that example or ask for needs rather than imply the user supplied it.

Below the hero: three illustrative school cards, links for all five education stages, a sentence-search invitation and the find → compare → visit explanation. Show free exploration, public/private scope and guest access. Featured cards are starting points, not ranks or complete coverage. Demo schools and stock photos remain labeled fictional/illustrative.''')
blue = blue.replace('### Guided needs / fit-profile\n\nUse level-specific fields and visible labels.', '### Guided needs / fit-profile\n\nThe current form groups its eight fields into three visible fieldsets: “Where your next chapter starts”, “Budget and everyday life” and “What else matters”. Submit opens a review dialog; it does not jump directly to results. The visitor confirms the summary and uses “Explore evaluated example matches” to open discovery. Additional preference/programme context remains visibly unassessed. These are grouped fields on one page, not a implemented three-screen wizard.\n\nProduction must use level-specific fields and visible labels.')
blue = blue.replace('### AI / assistant', '''### Editable search page

The primary AI-style entry is /search/. Its request box stays editable before, during and after evaluation. An example fills the box; the visitor may change it. Ctrl/Cmd plus Enter submits; ordinary Enter adds a line. Empty or overly long requests receive an actionable error. The demo accepts at most 1,200 characters; production limits require service and language evaluation.

Search shows a centered Skoo progress area with four named stages: reading the request, looking through the example database, checking fees and cost periods, preparing options. Cancel retains the request. Editing while busy cancels the older run; late callbacks must not overwrite newer input. Browser back restores the prior request and state, and a canceled run stays idle on reload.

Missing level, area, budget/limit, period or mode leads to clarification. Unsupported or unfamiliar needs remain visible. The explicit “Show matches for the needs we can check” action authorizes partial evaluation; it does not certify the additional needs. After clarification, rerun the current request rather than using a stale summary.

Results replace the central progress stage with a needs summary, explained cards, unknown-fee group when relevant, and links to profiles, shortlist and comparison. The result heading receives focus. No-match, no-coverage and service-error states each retain the request and offer a useful next action. Result groups are not a quality ranking.

### Search transition contract

| Trigger | Visible response | Protection |
| --- | --- | --- |
| Submit current request | Named progress stages and cancel | Bound work and prevent duplicate submission. |
| Missing essential detail | Clarification fields | Do not guess the missing value. |
| Unsupported need | Unassessed notice and explicit partial action | Keep that need in the summary. |
| Edit or cancel during work | Stop old run and keep editable text | Invalidate older results. |
| Valid evaluation completes | Needs summary and result groups | Explain only returned facts. |
| Dependency fails | Error and retry or guided alternative | Preserve input; invent no result. |

### AI conversation page

The older assistant route remains a separate conversational exploration in the prototype. It is not the primary homepage search path. Both interaction styles must use the same production matching contract.

### Conversation workspace''')
blue = blue.replace('The header identifies institution type, location, mode and applicable level; includes save and compare. A gallery', 'The identity header appears before the gallery and identifies institution type, location, mode and applicable level; includes save and compare. A gallery')
blue = blue.replace('A persistent contextual cost/contact area helps users act after understanding the facts.', 'On wide screens a contextual cost/contact panel sits beside the content. On phones it stacks in reading order. Section tabs expose overview, fees, academics, life, location and evidence through linkable state; changing tabs must update the visible content. A small Skoo note encourages a useful visit without endorsing the school.')
blue = blue.replace('A place to hold useful options while exploring.', 'A place to hold useful options while exploring. A contextual journey rail links search, discovery, shortlist, comparison and visit tools; on phones it stacks without hiding actions. Empty lists show Skoo, explain what is missing and link to discovery.')
blue = blue.replace('A library of useful school-choice content with dedicated readable article pages, section navigation and links to matching/visit tools.', 'A library of useful school-choice content with dedicated readable article pages, section navigation and links to matching/visit tools. Guides, articles, visit, coverage, privacy and report pages use a shared contextual navigation rail with a distinct main content area. Institution entry pages instead offer claim/workspace/data links.')
blue = blue.replace('A focused task centre for the approved institution/campus.', 'A focused task centre for the approved institution/campus. Use a scoped sidebar/local navigation, task-oriented heading, visible role context and publication tasks. The demo displays a role-preview badge and explicit simulated-access notice. Public visitor navigation must not be confused with real operator permission.')
blue = section(blue, '## Visual system and page composition', '''## Visual system and page composition

### Approved design direction

Warm cream surfaces, layered teal landscapes, coral primary actions and dark navy text define the current Scour experience. Rounded Nunito headings and Manrope body text keep the application friendly and readable. D is the approved identity; Skoo is the character name. H and the earlier cobalt system are historical references.

| Token | Value and use |
| --- | --- |
| Main surface and hero | #FFFCF4 page; #FFF6E3 warm hero/mascot cream. |
| Brand and hover | #087F75 teal; #075E59 dark teal. |
| Text and secondary text | #102E43 ink; #506561 muted text. |
| Primary action | #FF6348 coral with #242D36 dark text; never assume white text passes. |
| Supporting surface | #E4F2ED pale green for helpful/context areas. |
| Typography | Nunito 800–900 headings; Manrope body/forms; resilient sans-serif fallbacks. |
| Spacing and targets | 4/8px spacing rhythm; readable gutters; primary targets at least 44px; visible keyboard focus. |

These are current prototype values, not a complete audited production token library. Verify contrast for each text, control, hover, disabled and focus combination. Do not communicate a status through color alone.

### Different compositions for different tasks

| Page family | Structure |
| --- | --- |
| Home | Centered search hero, landscape/Skoo, three examples and education-stage paths. |
| Search | Editable request, central progress/clarification, then explained result groups. |
| Discovery | Needs/filter panel with school cards and missing-fact explanations. |
| School profile | Identity before gallery, section tabs, rich facts and contextual contact/visit panel. |
| Choice and guidance | Page heading, contextual journey rail and task-specific content. |
| Guided needs | Three semantic fieldsets, validation and confirmation dialog. |
| School and review workspaces | Scoped navigation, role context, drafts/review history and tables. |

### Skoo identity and expression use

Preserve Skoo’s cream loop shape, top-right tuft, unequal cream eyes, navy pupils, coral right eyelid and flexible pointing arm. The neutral SVG is the logo master. A clean redraw and original D reference are stored in Branding/Official. Two sheets in Branding/Mascot contain 24 still expressions/reactions; they are not animation or transparent individual exports. Generated proportions vary and need cleanup before production asset use.

Use welcoming for first entry, curiosity for questions, thinking/searching for real progress, explaining beside reasons, listening beside editable needs, comparing for shortlists and reassurance for recovery. Celebrate completing a useful step, never imply admission or guaranteed suitability. Sad/frustrated poses must not shame people for grades, budget, leaving or missing a streak. A strongly determined retry pose needs softening if used with an error. Keep operator decoration restrained.

The prototype currently uses the neutral Skoo SVG in headers, progress, helper notes and empty states. The 24-expression library is available design work, not integrated behavior. Animation, blinking and expression switching remain future implementation. Provide text status independently; decorative Skoo has empty alternative text, while meaningful standalone illustrations need useful alternatives.

### Photography and icons

Use consistent stroke SVG controls. Meaningful images have descriptive alternatives; decorative icons are hidden from assistive technology. Stock imagery is explicitly illustrative. Production needs permitted accurate school assets and appropriate handling of people pictured. Do not imply the stock campus belongs to a named fictional school.

### Content voice

Simple English, useful verbs, clear next actions and no invented metrics. “Confirmed evaluated needs” describes only evaluated facts. A claim is not factual verification; submit is not publish; a checklist is not a booking. Skoo guides the decision without making it for the user.''')
blue = blue.replace('Desktop: full navigation, search/filter sidebar, multi-column cards and contextual school contact panel. Tablet: fewer columns, filters above results, collapsible operator navigation. Phone: accessible menu, search first, one school card per row, full school-page sections and a labelled scrollable comparison table.', 'Desktop: full navigation, multi-column discovery, contextual journey rails, school contact panel and scoped workspace sidebar. Tablet: fewer columns and responsive task stacking. Phone: accessible menu, compact/stacked home controls, one school card per row, identity before profile photos, stacked contact/actions and locally scrollable tabs, workspace navigation and comparison tables. These local scroll areas must not create whole-page overflow.')
blue = blue.replace('| Loading | Name the action; prevent duplicate submission; keep prior confirmed needs; bound timeout. |', '| Loading | Keep the request editable, name actual progress, offer cancel and prevent duplicate work; bound timeout. |')
blue = blue.replace('### Validation limits', '''### Motion and perceived speed

Use a restrained search orbit/stage entrance and short result reveal; give immediate visible feedback when a control is used. Respect prefers-reduced-motion by removing animation and staged waits. The demo uses artificial stage delays to show the concept. Production must show actual service progress; do not introduce mandatory waiting or false claims that database work has occurred. Expression sheets are not animated in the current prototype.

### Validation limits''')
blue = blue.replace('The accompanying verification record lists the browser/route checks actually run.', 'Current evidence records 449 browser checks: 42 search checks, 91 search audit checks and 316 redesign checks. The redesign suite exercises all 76 routes at 360px and 1440px, with 24 screenshots across 12 phone/desktop examples. Representative screenshots were visually reviewed. The reports are in outputs/D-Brand-Redesign. These are browser checks, not completed parent/student usability studies.')
blue = blue.replace('Open Scour_Prototype_v2/index.html through the local preview server or a modern browser. Use the screen directory to inspect all 25 application routes. The school catalogue contains 50 fictional URLs.', 'Serve Docs/03-Design/Prototype and open http://127.0.0.1:8766/. Use the screen directory to inspect all 26 application routes and 50 fictional school URLs. Design-System/MASTER.md and its page notes describe the current layers; Branding/Mascot holds Skoo sheets and usage notes. The previous prototype and pre-revision documents are dated archive snapshots.')

research = FILES[1].read_text(encoding='utf-8-sig').replace('Version 0.2 draft | 5 October 2026', 'Version 0.3 design revision | 6 October 2026')
research = research.replace('It improves scope and information architecture before decoration.', 'It improves scope and information architecture before decoration. The 6 October revision records the founder-approved D website direction, the mascot name Skoo and the implemented home/search/whole-application redesign. The earlier rejected preview and palette remain historical context.')
research = research.replace('Its specific font/palette choices were not adopted blindly; readable sans typography and cobalt/navy were chosen for this product.', 'The initial v2 design used cobalt/navy and Manrope. The later founder-approved D website reference supersedes that palette: cream, teal, coral, Nunito headings and Manrope body text. Automated palette suggestions remain advisory; the accepted reference and readable interaction states govern current design.')
research = research.replace('Photos load from images.unsplash.com; Manrope loads from Google Fonts with a resilient fallback.', 'Photos load from images.unsplash.com; Nunito and Manrope load from Google Fonts with resilient sans-serif fallbacks.')
research = research.replace('The HTML does not submit school/learner forms to a backend.', 'The HTML does not submit school/learner forms to a backend. The demo search sentence appears in the URL query and browser history, so use fictional requests. Production must keep personal text out of shareable URLs and document processing, retention and redaction before real use.')
research += '''
## Current design decisions and evidence

### Why this direction was selected

The founder preferred the D brand application website: a warm search-led entry with cream space, teal landscape, coral action and an expressive guide. The current design adopts that direction across the application, rather than recoloring the homepage alone. Discovery, school profiles, choice tools, guidance and scoped workspaces retain different compositions suited to their tasks.

Retaining the existing HTML routes and behavior behind shared brand-design.css/js was chosen over rebuilding the prototype in a new framework. This made the full revision reviewable while preserving matching, cost periods, clarification and publication behavior. These layers are prototype organization; production should use maintainable components against the approved shared API.

### Workflows now demonstrated

- A sentence, home preset or education-level link opens an editable /search/ request. Category presets provide starting wording, not fixed search constraints.
- Search shows named progress, cancellation, clarification and explicit partial-evaluation consent before explained results. Editing invalidates older work; keyboard submission and browser back are supported.
- Guided needs groups fields into three sections and opens a review dialog before discovery.
- Individual school identity appears before photos; linked tabs and a contact/visit panel support detailed investigation.
- Contextual rails connect choice/guidance tasks. School and reviewer workspaces retain separate navigation, simulated-role disclosures and draft-to-review-to-publication distinctions.

### Skoo and character continuity

Skoo is the founder-approved name for D. His neutral cream loop silhouette, tuft, unequal eyes, navy pupils, coral eyelid and pointing arm define continuity. Imagegen produced two sheets containing 24 labeled still emotions/reactions. They are available references, not live animation or individually cleaned production sprites. The current prototype uses the neutral SVG. Motion and expression switching must later be tested for comprehension and reduced-motion handling.

### What the evidence supports

The founder accepted the visual direction. Three browser suites passed 449 checks; the redesign suite covered 76 routes at phone and desktop widths. Twenty-four screenshots capture 12 page examples, with representative screenshots reviewed. This supports connected prototype behavior and responsive layout; it does not prove adoption, conversion, learning outcomes, live model quality, accessibility certification or completed local user research.

### Next validation

Observe parents/students and school operators completing the actual journeys, including unclear budgets, unknown fees, no coverage, partial evaluation, returning from a school profile and phone comparison. Test reviewed local language, slower connectivity and assistive technology. Record task completion and mistaken assumptions before production design is frozen. Development remains on hold.
'''

arch = FILES[2].read_text(encoding='utf-8-sig').replace('Version 0.1 draft | 5 October 2026', 'Version 0.2 design revision | 6 October 2026')
arch = arch.replace('- 1. Visitor opens search without an account. Show actual supported coverage and language.', '- 1. Visitor enters a sentence, presets or an education-stage path from home; open /search/ with an editable request. Direct catalogue and guided needs remain alternatives. No account or payment is required; show actual supported coverage and language.')
arch = arch.replace('- 3. For AI, validate extracted fields and show the interpreted needs. Ask about ambiguous or missing essential details. A request ID prevents duplicate submission confusion.', '- 3. Validate extracted fields and show interpreted needs. Ask about missing/ambiguous essentials. Retain unsupported needs visibly and require an explicit action before partial evaluation. A request ID prevents duplicate submission confusion.')
arch = arch.replace('- 4. Server normalises units and periods, checks supported coverage, queries published applicable offerings and evaluates essential constraints.', '- 4. Show truthful, accessible work status while the server validates units/periods, checks coverage and evaluates published offerings. Allow cancel; editing creates a new need version and invalidates older results. Demo delays must not become production waiting.')
arch = arch.replace('## School and operational flows', '''## Client interaction and status boundary

The implemented static prototype has 26 application routes and 50 fictional school pages. It uses local matching and staged progress, not a live AI/server. A sentence/preset → editable search → progress or clarification → explicit partial consent when needed → explained results → school profile → shortlist/compare → confirmation and visit is the primary demonstrated journey. The separate assistant conversation is an alternate route.

Guided needs shows three fieldsets on one page, then a confirmation dialog and discovery. Profiles put identity before gallery, keep linked sections and context actions; supporting pages have journey navigation. School/review workspaces use scoped navigation and visible simulated-role disclosures. These layout changes do not alter authorisation boundaries.

Production progress must reflect actual work, with bounded requests and a need-version/request identity on responses. Cancellation prevents a response from updating the client; server work cancellation depends on provider support. Do not promise refund or instant server termination. A response is accepted only for the current request/version. Store private raw text outside URLs; the demo q query is for fictional inputs only.

Skoo is the named D guide. Neutral SVG placements are implemented; 24 expression/reaction references are available, but animation and expression switching are not. Keep meaningful status text independent of mascot motion, respect reduced motion and avoid celebratory claims of admission or guaranteed fit.

## School and operational flows''')
api = FILES[3].read_text(encoding='utf-8-sig').replace('Version 0.1 draft | 5 October 2026', 'Version 0.2 design revision | 6 October 2026')
api = api.replace('Unsupported/ambiguous needs return clarification instead of guessed matches.', 'Unsupported/ambiguous needs return clarification instead of guessed matches. Retain unsupportedNeeds and any explicit partial-evaluation acknowledgement tied to the current needVersion. Editing needs invalidates earlier acknowledgement; consent is never inferred from a model response or a URL flag.')
api = api.replace('bounded results/cursor and service status.', 'bounded results/cursor and service status. Include unassessedNeeds and evaluated scope so the client can explain a partial result. The server must enforce evaluated-scope rules and must not label unsupported essentials as confirmed.')
api = api.replace('### Public and assistant routes', '''### Editable search and client state

The primary UI is /search/ with a sentence that can be edited before, during and after work. Extraction and guided forms must resolve to the same typed needs and matching contract. Use requestId and needVersion to associate status and results with the latest request. Changes/cancellation invalidate client results for older versions; retries have explicit identity/idempotency semantics. Final timeout, turn, text and request limits require service testing; the demo 1,200-character text cap is only a prototype value.

Progress may use ordinary request state or a bounded polling/event channel if service duration warrants it. Choose after measurement; no new streaming endpoint is approved by the visual design alone. Report actual stages or a simple truthful “Searching” status. Do not invent percentages, internal work or compulsory waits. Screen-reader announcements and reduced motion are client responsibilities.

The demo q/run/partial URL parameters are not production API contracts. Private request text belongs in a bounded POST body with approved handling, not query strings, analytics or share links. A production share link may contain safe filters or a suitably access-controlled opaque reference; retention and access rules remain to be decided.

### Public and assistant routes''')
api = api.replace('Production', 'Production')

UPDATED = [blue, research, arch, api]
for p, s in zip(FILES, UPDATED):
    # Preserve body content; normalize headings to descriptive words for Word.
    s = re.sub(r'(?m)^(#{1,3}) (.+)$', lambda m:m[1]+' '+re.sub(r'[^\w\s]', ' ', m[2]).replace('  ',' ').strip(),s)
    p.write_text(s,encoding='utf-8')

def inline(paragraph, text):
    # Existing sources use plain text, inline code and occasional bold.
    for piece in re.split(r'(\*\*.*?\*\*|`[^`]+`)',text):
        run=paragraph.add_run(piece[2:-2] if piece.startswith('**') else piece.strip('`') if piece.startswith('`') else piece)
        if piece.startswith('**'): run.bold=True

def build(md, target):
    d=Document(target)
    body=d._element.body
    for child in list(body):
        if child.tag != qn('w:sectPr'): body.remove(child)
    d.styles['Title'].font.color.rgb=RGBColor(0,0,0)
    d.styles['Title'].font.size=Pt(26)
    for name in ['Heading 1','Heading 2','Heading 3']:
        d.styles[name].font.color.rgb=RGBColor.from_string('075E59')
        d.styles[name].paragraph_format.keep_with_next=True
    d.styles['Normal'].font.size=Pt(11)
    d.styles['Normal'].paragraph_format.space_after=Pt(6)
    lines=md.splitlines(); i=0
    while i<len(lines):
        line=lines[i].strip();i+=1
        if not line: continue
        if line.startswith('|'):
            rows=[line]
            while i<len(lines) and lines[i].strip().startswith('|'):
                rows.append(lines[i].strip());i+=1
            values=[[x.strip() for x in row.strip('|').split('|')] for row in rows if not re.fullmatch(r'[| :\-]+',row)]
            table=d.add_table(rows=1,cols=len(values[0]));table.style='Table Grid'
            for j,vals in enumerate(values):
                cells=table.rows[0].cells if j==0 else table.add_row().cells
                for c,value in zip(cells,vals):
                    inline(c.paragraphs[0],value)
                    c.paragraphs[0].paragraph_format.space_after=Pt(4)
                    c.paragraphs[0].paragraph_format.space_before=Pt(4)
                    for r in c.paragraphs[0].runs:
                        r.font.size=Pt(10)
                        if j==0:r.bold=True
                    if j==0:
                        shade=OxmlElement('w:shd');shade.set(qn('w:fill'),'E4F2ED');c._tc.get_or_add_tcPr().append(shade)
                if j==0:
                    repeat=OxmlElement('w:tblHeader');table.rows[0]._tr.get_or_add_trPr().append(repeat)
                avoid=OxmlElement('w:cantSplit');table.rows[j]._tr.get_or_add_trPr().append(avoid)
            d.add_paragraph().paragraph_format.space_after=Pt(2)
        elif line.startswith('# '): inline(d.add_paragraph(style='Title'),line[2:])
        elif line.startswith('## '): inline(d.add_paragraph(style='Heading 1'),line[3:])
        elif line.startswith('### '): inline(d.add_paragraph(style='Heading 2'),line[4:])
        elif line.startswith('- '): inline(d.add_paragraph(style='List Bullet'),line[2:])
        else:
            text=line
            while i<len(lines) and lines[i].strip() and not re.match(r'^(#|\||- )',lines[i].strip()):
                text+=' '+lines[i].strip();i+=1
            inline(d.add_paragraph(),text)
    d.core_properties.title=md.splitlines()[0].lstrip('# ')
    d.core_properties.subject='Scour Phase 3 current UI and workflow design'
    d.core_properties.author='Scour'
    d.save(target)

for p,s in zip(FILES,UPDATED):
    build(p.read_text(encoding='utf-8'),p.parent.parent/'Word'/p.with_suffix('.docx').name)

# Align current supporting notes rather than keep contradictory old instructions.
p=BASE/'Design-System/pages/Search-Experience.md'
s=p.read_text(encoding='utf-8-sig')
s=re.sub(r'## Direction\n.*?(?=## Journey)', '''## Direction

Current direction is the founder-approved D reference: cream surface, teal landscape, coral action with dark text, navy ink, Nunito headings and Manrope body. The mascot is Skoo. Home sentence input, editable presets and education-stage links lead to /search/. This supersedes the old H hand-and-seed identity and cobalt styling. Keep predictable feedback and easy iteration; do not copy another product’s identity.

UI/UX Pro Max and Frontend Design guidance supported progress, recovery and reduced motion. Magic component tools were unavailable. Current brand-design.css/js extend the existing static prototype; matching behavior remains in app.js and experience.js.

''',s,flags=re.S)
s=s.replace('1. Home selections become an editable request at `/search/`.', '1. Home sentence, preset selections or education-stage link become an editable request at `/search/`. Presets provide starting text, not a fixed category.')
s=s.replace('Query parameters preserve the submitted request.', 'Demo query parameters preserve the submitted sentence, including q/run/partial. Use fictional inputs only; URLs can remain in history and logs. Production must keep private text out of query strings and use safe filters or an appropriate opaque reference.')
s=re.sub(r'## Assets and maintenance\n.*', '''## Assets and maintenance

Current identity uses assets/scour-guide.svg and scour-icon.svg, mirroring the clean D redraw/app tile in Branding/Official. The old scour-logo.png/H mark is historical. Skoo’s 24 still expression references in Branding/Mascot are not yet integrated or animated. Stock images and fonts remain external and illustrative.

Both pre-search and pre-D snapshots are preserved in Archive/Package-Snapshots. Current reports and screenshots are in outputs/D-Brand-Redesign: 449 checks passed across three suites. The two main Word/Markdown design documents now record the current visual and workflow revision; architecture/API drafts include search version, partial evaluation and privacy boundaries. Production remains on hold.
''',s,flags=re.S)
p.write_text(s,encoding='utf-8')
p=BASE/'Design-System/MASTER.md'
s=p.read_text(encoding='utf-8-sig').replace('D as logo/mascot','D / Skoo as logo/mascot').replace('Earlier Word blueprints remain baselines; this system and its amendment record current styling.', 'The Word blueprints and editable sources now align with the current visual and workflow revision. Branding/Mascot contains 24 still expression references; these are not integrated animation.')
p.write_text(s,encoding='utf-8')
p=BASE/'Design-System/pages/D-Brand-Redesign.md'
s=p.read_text(encoding='utf-8-sig')+'\n## Document alignment\n\nThe main design blueprint and research/direction documents are updated to version 0.3 on 6 October 2026 in both Word and editable text. Architecture/API drafts are version 0.2 and include editable-search state, partial evaluation and URL privacy boundaries. Skoo is the accepted mascot name; 24 still expressions are available references, not implemented motion.\n'
p.write_text(s,encoding='utf-8')
p=BASE/'README.md'
s=p.read_text(encoding='utf-8-sig').replace('describe the new flow and boundaries.', 'describe the current flow and boundaries. The main Word/Markdown documents are aligned to version 0.3; technical architecture/API drafts are aligned to version 0.2. [Skoo expression library](Branding/Mascot/README.md) records the available still character poses.')
s=s.replace('Technical-Background retains the earlier architecture/flows and database/API drafts for reference; their production decisions remain subject to review.', 'Technical-Background holds the updated production architecture/flows and database/API drafts. Their search contracts reflect the new UI, while provider, security, data and launch decisions remain subject to review.')
p.write_text(s,encoding='utf-8')
print('Updated four Markdown/Word document pairs and supporting design notes; originals archived.')
