#!/usr/bin/env python3
"""Collega vita.js e vita.css a tutte le pagine pubbliche. Si puo' rilanciare: non duplica.

Una riga in testa mette html.vita solo se le animazioni sono accese, prima che la pagina
si disegni: cosi' il contenuto non lampeggia. Nelle home va solo vita.js, per le copertine."""
import glob, io, re

V = '20270102a'
RIGA = "<script>matchMedia('(prefers-reduced-motion: reduce)').matches||!('IntersectionObserver' in window)||document.documentElement.classList.add('vita')</script>"
# Il carattere sta nel sito e si chiede per primo: da Google arrivava dopo, e la pagina cambiava faccia
FACCIA = "@font-face{font-family:Geist;font-weight:300 600;font-display:block;src:url(/assets/font/geist-%s.woff2) format('woff2');unicode-range:%s}"
CARATTERE = ('<link rel="preload" href="/assets/font/geist-latin.woff2" as="font" type="font/woff2" crossorigin><style>'
             + FACCIA % ('latin', 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD')
             + FACCIA % ('latin-ext', 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C4,U+2113,U+2C60-2C7F,U+A720-A7FF')
             + '</style>')
# Home: la versione animata si accende prima del primo disegno, senno' si vede per un attimo quella ferma.
# Se scena.js non arriva entro 5 secondi si torna alla ferma, che mostra tutto.
ACCESA = "<script>!function(h){if(matchMedia('(prefers-reduced-motion: reduce)').matches)return h.classList.add('ferma');if(!window.WebGLRenderingContext)return h.classList.add('ferma','senza-gl');h.classList.add('viva');window.__scena=setTimeout(function(){h.classList.remove('viva');h.classList.add('ferma')},5e3)}(document.documentElement)</script>"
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
    pezzo = '\n  <!-- vita -->' + (ACCESA if home else RIGA) + '<link rel="stylesheet" href="/vita.css?v=%s"><script src="/vita.js?v=%s" defer></script><!-- /vita -->' % (V, V)
    s = re.sub(r'[ \t]*<link rel="preconnect" href="https://fonts\.(?:googleapis|gstatic)\.com"[^>]*>\n?', '', s)
    s = re.sub(r'<link href="https://fonts\.googleapis\.com/css2\?family=Geist[^>]*>', lambda m: CARATTERE, s)
    s = re.sub(r'<link rel="preload" href="/assets/font/.*?</style>', lambda m: CARATTERE, s, flags=re.S)
    assert s.count(CARATTERE) == 1, f
    s, k = re.subn(r'\s*</head>', lambda m: pezzo + '\n</head>', s, count=1)
    assert k == 1, f
    io.open(f, 'w', encoding='utf-8').write(s)
    n += 1
print(n, 'pagine')
