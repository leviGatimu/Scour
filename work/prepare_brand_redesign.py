from pathlib import Path
import zipfile

root=Path(__file__).resolve().parents[1]
proto=root/'Docs/03-Design/Prototype'
snapshot=root/'Archive/Package-Snapshots/Scour_Prototype_before_D_Redesign_2026-10-06.zip'
if not snapshot.exists():
    with zipfile.ZipFile(snapshot,'w',zipfile.ZIP_DEFLATED) as archive:
        for file in proto.rglob('*'):
            if file.is_file(): archive.write(file,file.relative_to(proto))
for file in proto.rglob('*.html'):
    content=file.read_text(encoding='utf-8-sig')
    import re
    prefix=re.search(r'href="([^"]*)styles.css"',content).group(1)
    if 'brand-design.css' not in content:
        content=content.replace(f'<link rel="stylesheet" href="{prefix}experience.css">',f'<link rel="stylesheet" href="{prefix}experience.css"><link rel="stylesheet" href="{prefix}brand-design.css">')
        content=content.replace(f'<script src="{prefix}app.js" defer>',f'<script src="{prefix}brand-design.js" defer></script><script src="{prefix}app.js" defer>')
    content=re.sub(r'https://fonts.googleapis.com/css2\?family=Manrope[^" ]*', 'https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&amp;family=Nunito:wght@700;800;900&amp;display=swap',content)
    file.write_text(content,encoding='utf-8')
app=proto/'app.js'
content=app.read_text(encoding='utf-8-sig')
if 'installScourDesign(views);' not in content:
    content=content.replace("$('#app').innerHTML=header()", "installScourDesign(views);\n$('#app').innerHTML=header()")
    content=content.replace('sync();initSchoolExperience();','sync();initSchoolExperience();refineScourStructure();')
app.write_text(content,encoding='utf-8')
experience=proto/'experience.js'
content=experience.read_text(encoding='utf-8-sig').replace('assets/scour-logo.png','assets/scour-guide.png')
experience.write_text(content,encoding='utf-8')
print('Preserved baseline and connected brand design to',len(list(proto.rglob('*.html'))),'HTML routes')
