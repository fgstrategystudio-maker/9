#!/usr/bin/env python3
"""Mette la scena WebGL nelle quattro home. Si puo' rilanciare: non duplica nulla.

I testi delle aree vengono dalla sezione Servizi e il payoff dal footer della stessa
pagina: qui non si scrive nessuna frase nuova, tranne il bottone per chi ha le
animazioni spente nel sistema."""
import io, re, sys

V = '20270107a'
MOTO = {'it': 'Attiva le animazioni', 'en': 'Turn animations on', 'es': 'Activar las animaciones', 'pt': 'Ativar as animações'}

for lang, f in (('it', 'index.html'), ('en', 'en/index.html'), ('es', 'es/index.html'), ('pt', 'pt/index.html')):
    s = io.open(f, encoding='utf-8').read()

    def uno(vecchio, nuovo):
        global s
        n = s.count(vecchio)
        if n != 1:
            sys.exit('%s: trovato %d volte: %s' % (f, n, vecchio[:70]))
        s = s.replace(vecchio, nuovo)

    if '/scena.css' not in s:
        aree = re.findall(r'<a class="area reveal"[^>]*><h3>(.*?)</h3><p>(.*?)</p>', s)[:4]
        payoff = re.search(r'class="payoff">([^<]*)', s).group(1)
        assert len(aree) == 4
        voci = ''.join('        <div class="conv-voce" style="--v:%d"><p class="conv-nome">%s</p><p class="conv-cosa">%s</p></div>\n' % (i, n, c)
                       for i, (n, c) in enumerate(aree))
        uno('<main>\n', '<main>\n  <section class="conv passo reveal-only" id="aree" aria-label="%s">\n    <div class="wrap conv-palco">\n'
            '      <div class="conv-voci">\n%s      </div>\n      <div class="conv-fine"><div class="conv-segno"><img src="/assets/brand/fg-simbolo.svg" alt="" width="200" height="200" loading="lazy"></div>'
            '<p class="conv-payoff">%s</p></div>\n    </div>\n  </section>\n' % (' · '.join(a[0] for a in aree), voci, payoff))
        uno('<header class="hero">', '<header class="hero passo">')
        s, n = re.subn(r'<section class="block( alt)?" id="', lambda m: '<section class="block%s passo" id="' % (m.group(1) or ''), s)
        assert n == 6, (f, n)
        uno('<section class="cta" id="contatti">', '<section class="cta passo" id="contatti">')
        s, n = re.subn(r'<div class="results">(.*?</div></div>)</div>', r'<div class="results"><div class="results-palco"><div class="ris-figura" aria-hidden="true"></div>\1</div></div>', s, count=1)
        assert n == 1
        s, n = re.subn(r'(<div class="cta-intro reveal">.*?)(\n\s*</div>)', r'\1' + '\n      <div class="cta-segno" aria-hidden="true"></div>' + r'\2', s, count=1, flags=re.S)
        assert n == 1
        s, n = re.subn(r'(<div class="ctas fade-in".*?)(\n\s*</div>)', lambda m: m.group(1) + '\n          <button class="accendi-moto" type="button">%s</button>' % MOTO[lang] + m.group(2), s, count=1, flags=re.S)
        assert n == 1
        s = re.sub(r'(<link rel="stylesheet" href="/home\.css[^>]*>)', r'\1' + '\n  <link rel="stylesheet" href="/scena.css?v=%s" />' % V, s)
        s = re.sub(r'(<script src="/home\.js[^>]*></script>)', r'\1' + '\n<script src="/scena.js?v=%s" defer></script>' % V, s)
    s = re.sub(r'/(scena\.(?:css|js)|home\.css)\?v=\w+', r'/\1?v=' + V, s)
    io.open(f, 'w', encoding='utf-8').write(s)
    print('ok', f)
