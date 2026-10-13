from pathlib import Path
root=Path('.').resolve()
p=root/'Docs/03-Design/README.md'
s=p.read_text(encoding='utf-8').replace('25 application pages and 50 fictional school pages','26 application pages and 50 fictional school pages')
s=s.replace('## Current design','## Current design\n\nThe home/search UX was revised on 6 October 2026 to follow the founder\'s selected mockup. [Search experience notes](Design-System/pages/Search-Experience.md) describe the new flow and boundaries.')
p.write_text(s,encoding='utf-8')
p=root/'Docs/03-Design/Prototype/README.md'
s=p.read_text(encoding='utf-8').replace('25 application pages plus 50 fictional school pages','26 application pages plus 50 fictional school pages')
s=s.replace('The prototype itself has not been redesigned during the folder cleanup, and the approved H mark has not been integrated into its interface yet.', 'The home and /search/ screens now follow the founder\'s selected brand mockup, and the official H mark is integrated into the shared header/footer. Search uses an editable natural-language request, progress, clarification and explained results; interpretation remains simulated. The approved PNG is referenced through assets/scour-logo.png, a hard link to the branding source.')
p.write_text(s,encoding='utf-8')
p=root/'README.md'
s=p.read_text(encoding='utf-8').replace('`outputs/Organization` contains this cleanup\'s reports and relocation manifest.', '`outputs/Organization` contains folder-cleanup reports and the relocation manifest; `outputs/Search-Experience` contains current design screenshots and verification.')
p.write_text(s,encoding='utf-8')
p=root/'outputs/Organization/Folder_Map.md'
s=p.read_text(encoding='utf-8').replace('25 app pages + 50 school pages','26 app pages + 50 school pages')
p.write_text(s,encoding='utf-8')
app=root/'Docs/03-Design/Prototype/app.js'
s=app.read_text(encoding='utf-8')
lines=s.splitlines()
for i,line in enumerate(lines):
    if line.startswith('function footer('): lines[i]=line.replace("url('assistant')","url('search')")
app.write_text('\n'.join(lines)+'\n',encoding='utf-8')
print('Current design navigation, prototype instructions and search notes updated.')
