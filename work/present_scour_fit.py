from pathlib import Path
import sys
import xml.etree.ElementTree as ET

root=Path(__file__).resolve().parents[1]
folder=root/'Docs/03-Design/Branding/Explorations/Find-Your-Fit'
symbol=ET.parse(folder/'scour-fit-v2.svg').getroot()
paths=[p.attrib['d'] for p in symbol if p.tag.endswith('path')]
def mark(x,y,size,main='#000000',accent=None):
    return f'<g transform="translate({x} {y}) scale({size/256})">'+''.join(f'<path fill="{main if i==0 else accent or main}" d="{d}"/>' for i,d in enumerate(paths))+'</g>'
board='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 620" width="1000" height="620"><rect width="1000" height="620" fill="#f7f5ef"/>'
board+='<text x="60" y="54" font-family="Arial,sans-serif" font-size="22" fill="#242335">SCOUR / FIND YOUR FIT</text>'
board+='<rect x="60" y="96" width="400" height="400" rx="88" fill="#4335ff"/>'
board+=mark(104,140,312,'#fff8ee','#ddff59')
board+=mark(612,128,232)
board+=mark(622,420,64)+mark(728,436,32)+mark(818,444,16)
board+='<text x="60" y="555" font-family="Arial,sans-serif" font-size="18" fill="#242335">A bold S. A match that finds its place.</text><text x="60" y="587" font-family="Arial,sans-serif" font-size="13" fill="#686578">New concept for review — colour is exploratory</text></svg>'
(folder/'Concept.svg').write_text(board,encoding='utf8')
