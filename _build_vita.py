#!/usr/bin/env python3
"""Collega vita.js e vita.css a tutte le pagine pubbliche. Si puo' rilanciare: non duplica.

Una riga in testa mette html.vita solo se le animazioni sono accese, prima che la pagina
si disegni: cosi' il contenuto non lampeggia. Nelle home va solo vita.js, per le copertine."""
import glob, io, re

V = '20261230b'
RIGA = "<script>matchMedia('(prefers-reduced-motion: reduce)').matches||!('IntersectionObserver' in window)||document.documentElement.classList.add('vita')</script>"
FUORI = {'firma.html', 'includimi.html', 'notrack.html', 'escludimi.html'}
n = 0
for f in sorted(glob.glob('*.html') + glob.glob('e[ns]/*.html') + glob.glob('pt/*.html')):
    s = io.open(f, encoding='utf-8').read()
    if f in FUORI or 'consent.js' not in s:
        continue
    home = '/scena.js' in s
    # anche i file che vita.js affianca portano la versione: una copia vecchia rimasta nel browser farebbe le animazioni due volte
    s = re.sub(r'((?:src|href)="(?:\.\./|/)?(?:anim\.js|script\.js%s))(?:\?v=\w+)?"' % ('' if home else r'|home\.css'), r'\g<1>?v=%s"' % V, s)
    s = re.sub(r'\n?[ \t]*<!-- vita -->.*?<!-- /vita -->', '', s, flags=re.S)
    pezzo = '\n  <!-- vita -->' + ('' if home else RIGA) + '<link rel="stylesheet" href="/vita.css?v=%s"><script src="/vita.js?v=%s" defer></script><!-- /vita -->' % (V, V)
    s, k = re.subn(r'\s*</head>', lambda m: pezzo + '\n</head>', s, count=1)
    assert k == 1, f
    io.open(f, 'w', encoding='utf-8').write(s)
    n += 1
print(n, 'pagine')
