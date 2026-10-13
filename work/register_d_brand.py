from pathlib import Path
import xml.etree.ElementTree as ET
import re

root=Path(__file__).resolve().parents[1]
proto=root/'Docs/03-Design/Prototype'
official=root/'Docs/03-Design/Branding/Official'
ns='http://www.w3.org/2000/svg'
ET.register_namespace('',ns)
source=ET.parse(official/'Scour_D_Logo_Mascot.svg').getroot()
icon=ET.Element(f'{{{ns}}}svg',{'viewBox':'0 0 320 320','width':'320','height':'320','role':'img','aria-labelledby':'title'})
ET.SubElement(icon,f'{{{ns}}}title',{'id':'title'}).text='Scour app icon'
ET.SubElement(icon,f'{{{ns}}}rect',{'width':'320','height':'320','rx':'72','fill':'#087f75'})
group=ET.SubElement(icon,f'{{{ns}}}g',{'transform':'translate(20 20)'})
for child in source:
    if child.tag.endswith('path') or child.tag.endswith('circle') or child.tag.endswith('ellipse'):group.append(child)
markup=ET.tostring(icon,encoding='unicode')
(official/'Scour_D_App_Icon.svg').write_text(markup,encoding='utf-8')
(proto/'assets/scour-icon.svg').write_text(markup,encoding='utf-8')
for file in proto.rglob('*.html'):
    content=file.read_text(encoding='utf-8-sig')
    prefix=re.search(r'href="([^"]*)styles.css"',content).group(1)
    if 'scour-icon.svg' not in content:content=content.replace('</head>',f'<link rel="icon" type="image/svg+xml" href="{prefix}assets/scour-icon.svg"></head>')
    file.write_text(content,encoding='utf-8')
readme=root/'README.md'
content=readme.read_text(encoding='utf-8-sig').replace('Docs/03-Design/Branding/Official/Scour_Official_Logo.png','Docs/03-Design/Branding/Official/Scour_D_Logo_Mascot.svg').replace('The official hand-and-seed logo is approved; a production vector master is still future work.','D / The Guide is the approved logo and mascot direction. The prototype uses a clean vector redraw; the original approved reference is preserved in Branding/Official. Final brand production and similarity checks remain open.')
readme.write_text(content,encoding='utf-8')
print('Registered D mascot/logo and favicon across all routes; updated root navigation in place.')
