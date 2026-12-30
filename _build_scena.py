#!/usr/bin/env python3
"""Mette la scena WebGL nelle quattro home. Si puo' rilanciare: non duplica nulla.

I testi delle correnti vengono dalla sezione Servizi e il payoff dal footer della
stessa pagina: qui non si scrive nessuna frase nuova, tranne il bottone per chi
ha le animazioni spente nel sistema."""
import io, re, sys

V = '20261230'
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
        voci = ''
        for nome, cosa in aree:
            lettere = ''.join('<i style="--k:%d">%s</i>' % (k, c) for k, c in enumerate(nome))
            voci += ('      <div class="conv-voce"><p class="conv-nome" style="--n:%d"><span class="tile-sr">%s</span>'
                     '<span aria-hidden="true">%s</span></p><p class="conv-cosa">%s</p></div>\n' % (len(nome), nome, lettere, cosa))
        blocco = ('<main>\n  <section class="conv scuro" id="correnti" aria-label="%s">\n    <div class="conv-palco">\n%s'
                  '      <div class="conv-fine"><img src="/assets/brand/fg-simbolo-negativo-t.svg" alt="" width="120" height="120" loading="lazy">'
                  '<p class="conv-payoff">%s</p></div>\n      <div class="conv-luce" aria-hidden="true"></div>\n    </div>\n  </section>\n'
                  % (' · '.join(a[0] for a in aree), voci, payoff))
        uno('<main>\n', blocco)
        uno('<div class="nav">', '<div class="nav su-scuro">')
        uno('<header class="hero">\n  <div class="aura" aria-hidden="true"><i></i><i></i></div>', '<header class="hero scuro">')
        uno('<section class="block alt" id="risultati">', '<section class="block scuro" id="risultati">')
        uno('<section class="cta" id="contatti">', '<section class="cta scuro" id="contatti">')
        s, n = re.subn(r'<div class="results">(.*?</div></div>)</div>', r'<div class="results"><div class="results-palco">\1</div></div>', s, count=1)
        assert n == 1
        s, n = re.subn(r'(<div class="ctas fade-in".*?)(\n\s*</div>)', lambda m: m.group(1) + '\n          <button class="accendi-moto" type="button">%s</button>' % MOTO[lang] + m.group(2), s, count=1, flags=re.S)
        assert n == 1
        tema = '<meta name="theme-color" content="#0E0D0C" />'
        if 'name="theme-color"' in s:
            s = re.sub(r'<meta name="theme-color"[^>]*>', tema, s)
        else:
            s = s.replace('<link rel="canonical"', tema + '\n<link rel="canonical"', 1)
        s = re.sub(r'(<link rel="stylesheet" href="/home\.css[^>]*>)', r'\1' + '\n  <link rel="stylesheet" href="/scena.css?v=%s" />' % V, s)
        s = re.sub(r'(<script src="/home\.js[^>]*></script>)', r'\1' + '\n<script src="/scena.js?v=%s" defer></script>' % V, s)
    s = re.sub(r'/(scena\.(?:css|js)|home\.css)\?v=\w+', r'/\1?v=' + V, s)
    io.open(f, 'w', encoding='utf-8').write(s)
    print('ok', f)
