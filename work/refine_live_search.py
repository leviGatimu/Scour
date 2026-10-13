from pathlib import Path
p=Path('Docs/03-Design/Prototype/experience.js')
s=p.read_text(encoding='utf-8').replace("$('#main').removeAttribute('aria-busy')", "$('#searchResults').removeAttribute('aria-busy')").replace("$('#main').setAttribute('aria-busy','true')", "$('#searchResults').setAttribute('aria-busy','true')")
p.write_text(s,encoding='utf-8')
print('Live progress remains outside the busy result region.')
