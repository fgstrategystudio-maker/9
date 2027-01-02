#!/usr/bin/env python3
"""Collega modulo.js e modulo.css alle pagine con un modulo contatti. Si puo' rilanciare.

Va dopo _build_consenso.py. Mette anche a posto il modulo di riserva: la citta' e'
facoltativa dappertutto, come dice la privacy policy, e l'informativa e' sempre linkata."""
import glob, io, re
V = '20270103a'
n = 0
for f in sorted(glob.glob('*.html') + glob.glob('e[ns]/*.html') + glob.glob('pt/*.html')):
    s = io.open(f, encoding='utf-8').read()
    if 'api.web3forms.com' not in s or 'name="Cognome"' not in s:
        continue
    s = re.sub(r'(<input\b[^>]*name="Città"[^>]*?) required( ?/?>)', r'\1\2', s)
    if 'data-info' not in s.split('name="Privacy"')[1].split('</label>')[0]:
        s, k = re.subn(r'(name="Privacy".*?)(\.?)(</label>)', r'\1 (<a data-info href="/privacy" target="_blank" rel="noopener">Privacy policy</a>).\3', s, count=1, flags=re.S)
        assert k == 1 and f == 'contatti.html', f
    if f.startswith('es/'):   # due voci erano rimaste in italiano; il valore inviato non cambia
        s = s.replace('>Redazione articoli SEO</option>', '>Redacción SEO</option>').replace('>Controllo di gestione</option>', '>Control de gestión</option>')
    s = re.sub(r'\n?[ \t]*<link rel="stylesheet" href="/modulo\.css[^>]*>', '', s)
    s = re.sub(r'<script src="/modulo\.js[^>]*></script>\n?', '', s)
    s, a = re.subn(r'\s*</head>', '\n  <link rel="stylesheet" href="/modulo.css?v=%s">\n</head>' % V, s, count=1)
    s, b = re.subn(r'(<script src="/form\.js)', r'<script src="/modulo.js?v=%s" defer></script>\n\1' % V, s, count=1)
    assert a == b == 1, f
    io.open(f, 'w', encoding='utf-8').write(s)
    n += 1
print(n, 'pagine con il modulo')
