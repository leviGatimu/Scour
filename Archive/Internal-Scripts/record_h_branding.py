from pathlib import Path

current = Path('HANDOFF.md')
text = current.read_text(encoding='utf-8-sig')
start = text.index('## Status')
end = text.index('## Progress', start)
text = text[:start] + '## Status\nFounder selected H (hand supporting seed). Requested brand mockups delivered: isolated transparent PNG, shirts, billboard, website, mobile/icon, Google search/display ad concepts, tote and outreach materials. Images and prompts saved and inspected. Production vector artwork still pending. Development remains on hold.\n\n' + text[end:]
start = text.index('Next step:')
end = text.index('## Recently Completed', start)
text = text[:start] + 'Next step: wait for feedback on selected H applications, then refine vector/monochrome/small-size assets if requested. Current files in outputs/Scour_Brand: Scour_H_Emblem_Concept.png, Scour_H_Brand_Applications_01.png, Scour_H_Brand_Applications_02.png, Scour_H_Brand_Applications_Notes.md. All mirrored to original project Docs/Design/Brand. Mockups are illustrative, not live ads, website edits, actual school data or manufactured products. Do not substitute rejected marks or start development.\n\n' + text[end:]
text = text.replace('## Recently Completed', '## Recently Completed\n- 6 October 2026: Founder chose H; two brand application sheets and transparent emblem delivered.')
current.write_text(text, encoding='utf-8')
original = Path(r'C:\Users\user\Downloads\scour\HANDOFF.md')
text = original.read_text(encoding='utf-8-sig')
start = text.index('Next exact step:')
end = text.index('## Recently Completed', start)
text = text[:start] + 'Next exact step: founder selected H (hand supporting seed) on 6 October 2026. Transparent emblem and two application sheets saved in Docs/Design/Brand and current workspace outputs/Scour_Brand. Wait for application feedback, then refine selected H into vector artwork if requested. Earlier concepts 01-04 rejected. No development, live ads or print orders started.\n\n' + text[end:]
text = text.replace('## Recently Completed', '## Recently Completed\n- 6 October 2026: Founder chose H; shirts, billboard, website, mobile/icon, Google ad concepts, tote and outreach mockups saved.')
original.write_text(text, encoding='utf-8')
assert 'Founder selected H' in current.read_text(encoding='utf-8')
assert 'founder selected H' in original.read_text(encoding='utf-8')
print('Both handoffs reflect selected H and completed mockups.')
