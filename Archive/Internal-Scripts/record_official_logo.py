from pathlib import Path
import shutil
import re

brand = Path('outputs/Scour_Brand')
project = Path(r'C:\Users\user\Downloads\scour')
official = brand / 'Scour_Official_Logo.png'
shutil.copy2(brand / 'Scour_H_Emblem_Concept.png', official)
for filename in ('Scour_Official_Logo.png', 'README.md'):
    shutil.copy2(brand / filename, project / 'Docs/Design/Brand' / filename)

Path('HANDOFF.md').write_text('''# HANDOFF

## Current Task
Record founder approval of Scour's official logo. Development remains on hold.

## Status
Solved. Founder officially approved H (hand supporting seed) on 6 October 2026. Approved transparent PNG reference saved under Scour_Official_Logo.png. Vector master and production variants remain future work.

## Progress
- [x] Explore logo directions and show selected H on branded applications.
- [x] Record official approval and create a clearly named unchanged PNG copy.
- [x] Update brand README and both project handoffs; verify mirrored assets.
- [ ] Prepare vector master/export variants when requested.

## Working Notes
Current workspace: C:\\Users\\user\\OneDrive\\Documents\\ChatGPT\\Scout. Full SDLC project: C:\\Users\\user\\Downloads\\scour. Official mark: navy open hand supporting cobalt seed, formerly option H. Use outputs/Scour_Brand/Scour_Official_Logo.png and brand README; identical copies in original Docs/Design/Brand. It stands alone without mandatory side-by-side text. Earlier concepts are superseded, not alternatives to keep proposing. Two H application sheets and generation prompts remain saved. Logo identity is officially approved; existing files are raster references, not vector masters. No application implementation, campaign publication or print order. Next step: wait for requested work; preserve H and accepted v2 application direction. Development remains on hold.

## Recently Completed
- 6 October 2026: Founder officially approved H as Scour logo; official reference and README saved.
- 6 October 2026: H shirts, billboard, website/mobile, ad concepts and outreach mockups delivered.
- 5 October 2026: Accepted v2 application design; development on hold.
''', encoding='utf-8')

handoff = project / 'HANDOFF.md'
text = handoff.read_text(encoding='utf-8-sig')
text = re.sub(r'Next exact step:.*?(?=## Recently Completed)', 'Next exact step: founder officially approved H as Scour logo on 6 October 2026. Official transparent raster reference and README in Docs/Design/Brand and current workspace outputs/Scour_Brand. Preserve this mark; earlier concepts are superseded. Vector master/export variants remain future work if requested. Development remains on hold.\n\n', text, flags=re.S)
text = text.replace('## Recently Completed', '## Recently Completed\n- 6 October 2026: Founder officially approved H as Scour logo; official unchanged PNG reference and README saved.')
handoff.write_text(text, encoding='utf-8')

assert official.read_bytes() == (brand / 'Scour_H_Emblem_Concept.png').read_bytes()
assert official.read_bytes() == (project / 'Docs/Design/Brand/Scour_Official_Logo.png').read_bytes()
assert 'officially approved H' in handoff.read_text(encoding='utf-8')
print('Official logo approval recorded; PNG copies verified. Development remains on hold.')
