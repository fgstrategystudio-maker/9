#!/usr/bin/env python3
"""Consenso, piede e moduli: un solo testo per tutte le pagine pubbliche.

Scrive in testa a ogni pagina il blocco <!-- consenso -->, che e' l'unico punto
in cui Analytics e il pixel possono partire. Finche' nel browser non c'e' un si'
valido non si scarica niente da Google ne' da OpenAI: niente script, niente
preconnect, niente "ping senza cookie". E' il Consent Mode di base.

Aggiunge al piede il rimando alle preferenze, manda tutti i moduli a Web3Forms
e mette il collegamento all'informativa accanto alla casella del consenso.
Si puo' rilanciare quante volte si vuole.
"""
import glob
import re

V = '20270102a'

TESTA = """<!-- consenso --><script>!function(w,d){var G='G-BDW0NNT2XH',P='TPh7S38n3afeCFQCzq5nxM',S='fg_consent_pref',ANNO=31536e6;
w.dataLayer=w.dataLayer||[];w.gtag=function(){w.dataLayer.push(arguments)};
gtag('consent','default',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
var q=w.oaiq=function(){q.q.push(arguments)};q.q=[];
function carica(u){var j=d.createElement('script');j.async=1;j.src=u;d.head.appendChild(j)}
w.fgLeggi=function(){try{var s=w.localStorage,v=s.getItem(S),p=v&&JSON.parse(v);if(p&&Date.now()-p.t<ANNO)return{a:!!p.a,m:!!p.m,t:p.t};if(!v&&s.getItem('fg_consent')==='denied')return{a:false,m:false,t:0}}catch(e){}return null};
w.fgLoadGA=function(){if(w.__fgGA||w.__fgInterno)return;w.__fgGA=1;gtag('consent','update',{analytics_storage:'granted'});gtag('js',new Date());gtag('config',G,{allow_google_signals:false,allow_ad_personalization_signals:false,cookie_expires:31536000});carica('https://www.googletagmanager.com/gtag/js?id='+G)};
w.fgLoadAds=function(){if(w.__fgAds)return;w.__fgAds=1;q.q=[];oaiq('consent',true);oaiq('init',{pixelId:P});carica('https://bzrcdn.openai.com/sdk/oaiq.min.js')};
var c=w.fgLeggi();if(c){if(c.a)w.fgLoadGA();if(c.m)w.fgLoadAds()}}(window,document)</script><!-- /consenso -->"""

PREF = {'it': 'Preferenze cookie', 'en': 'Cookie preferences', 'es': 'Preferencias de cookies', 'pt': 'Preferências de cookies'}
INFO = {'it': ('/privacy', 'Privacy policy'), 'en': ('/en/privacy', 'Privacy policy'),
        'es': ('/es/privacy', 'Política de privacidad'), 'pt': ('/pt/privacy', 'Política de privacidade')}
NOTA = ('<p data-nota-privacy style="font-size:13px;line-height:1.5;color:var(--muted);width:100%;margin:-20px 0 0;">Uso la tua email solo per mandarti la newsletter. '
        'Puoi cancellarti quando vuoi. <a href="/privacy" target="_blank" rel="noopener" style="color:inherit;">Privacy policy</a></p>')
PIVA = {'it': 'P. IVA 18099931000', 'en': 'VAT IT18099931000', 'es': 'NIF-IVA IT18099931000', 'pt': 'IVA IT18099931000'}
FUORI = {'escludimi.html', 'firma.html', 'google643280b504548f64.html', 'includimi.html', 'notrack.html'}


def pulisci_testa(s):
    s = re.sub(r'[ \t]*<!-- consenso -->.*?<!-- /consenso -->\n?', '', s, flags=re.S)
    s = re.sub(r'[ \t]*<script async src="https://www\.googletagmanager\.com/gtag/js[^>]*></script>\n?', '', s)
    s = re.sub(r'[ \t]*<!-- Google tag \(gtag\.js\) -->\n?', '', s)
    s = re.sub(r'[ \t]*<!-- ChatGPT Ads pixel[^>]*-->\n?', '', s)
    s = re.sub(r'[ \t]*<link rel="(?:preconnect|dns-prefetch)" href="https://www\.(?:googletagmanager|google-analytics)\.com"[^>]*>\n?', '', s)

    def via(m):
        t = m.group(1)
        vecchio = ("gtag('config'" in t or "gtag('consent','default'" in t or 'bzrcdn' in t)
        return '' if vecchio else m.group(0)
    return re.sub(r'[ \t]*<script>((?:(?!</script>).)*)</script>\n?', via, s, flags=re.S)


def modulo(f, lang):
    """FormSubmit -> Web3Forms, lo stesso servizio degli altri moduli e dell'informativa."""
    if 'formsubmit.co' not in f:
        return f
    sogg = re.search(r'name="_subject" value="([^"]*)"', f).group(1)
    dove = '/' + ('' if lang == 'it' else lang + '/') + 'grazie'
    f = re.sub(r'action="https://formsubmit\.co/[^"]*"', 'action="https://api.web3forms.com/submit"', f)
    f = re.sub(r'\s*<input type="hidden" name="_[a-z]+"[^>]*>', '', f)
    nuovi = ('\n    <input type="hidden" name="access_key" value="5432da80-1229-4940-8bcd-cafbb17b98d1">'
             '<input type="hidden" name="subject" value="%s"><input type="hidden" name="redirect" value="https://francescogizzi.com%s">'
             '<input type="checkbox" name="botcheck" style="display:none" tabindex="-1" autocomplete="off">' % (sogg, dove))
    f = re.sub(r'(<form[^>]*>)', lambda m: m.group(1) + nuovi, f, count=1)
    return f.replace('name="Privacy" required', 'name="Privacy" value="Accettato" required')


def main():
    n = 0
    for pag in [f for d in ('', 'en/', 'es/', 'pt/') for f in sorted(glob.glob(d + '*.html'))]:
        if pag in FUORI:
            continue
        lang = pag[:2] if '/' in pag else 'it'
        pre = '' if lang == 'it' else '/' + lang
        s0 = s = open(pag, encoding='utf-8').read()
        s = pulisci_testa(s)
        # subito dopo lo snippet di esclusione, che deve girare per primo
        s, k = re.subn(r"(<script>!function\(\)\{var K='fg_notrack'.*?</script>\n)", lambda m: m.group(1) + '  ' + TESTA + '\n', s, count=1, flags=re.S)
        assert k == 1, pag
        s = s.replace("?';domain=.francescogizzi.com':''", "?';domain=.francescogizzi.com;secure':''")

        # la codifica va dichiarata nei primi 1024 byte, quindi prima degli snippet
        s = re.sub(r'[ \t]*<meta charset="[^"]*"\s*/?>\n?', '', s, flags=re.I)
        s = re.sub(r'<head>\n?', '<head>\n  <meta charset="utf-8" />\n', s, count=1)

        # piede
        s = re.sub(r'<a href="[^"]*" data-cookie-prefs>[^<]*</a>', '', s)
        if lang == 'es':
            s = s.replace('href="/privacy"', 'href="/es/privacy"').replace('href="/cookie-policy"', 'href="/es/cookie-policy"')
        s, k = re.subn(r'(<nav[^>]*aria-label="Footer">.*?<a href="%s/cookie-policy">[^<]*</a>)' % pre,
                       lambda m: m.group(1) + '<a href="%s/cookie-policy#scelte" data-cookie-prefs>%s</a>' % (pre, PREF[lang]), s, count=1, flags=re.S)
        assert k == 1, pag

        s = re.sub(r'<span data-piva[^>]*>[^<]*</span>', '', s)
        s, k = re.subn(r'(<footer.*?<span class="payoff">[^<]*</span>)',
                       lambda m: m.group(1) + '<span data-piva style="display:block;margin-top:7px;font-size:12.5px;">%s</span>' % PIVA[lang], s, count=1, flags=re.S)
        assert k == 1, pag

        # moduli
        s = re.sub(r'<form.*?</form>', lambda m: modulo(m.group(0), lang), s, flags=re.S)
        u, t = INFO[lang]

        def consenso(m):
            corpo = re.sub(r' \(<a [^>]*data-info[^>]*>[^<]*</a>\)', '', m.group(0)).rstrip()
            link = ' (<a data-info href="%s" target="_blank" rel="noopener">%s</a>)' % (u, t)
            return re.sub(r'\.?</span></label>$', lambda _: link + '.</span></label>', corpo)
        s = re.sub(r'<label class="consent[^"]*">(?:(?!</label>).)*</label>', consenso, s, flags=re.S)
        s = re.sub(r'\n?[ \t]*<p data-nota-privacy.*?</p>', '', s, flags=re.S)
        s = re.sub(r'(value="Iscrizione newsletter(?:(?!</form>).)*</form>)', lambda m: m.group(1) + '\n      ' + NOTA, s, flags=re.S)
        if 'api.web3forms.com' in s and 'form.js' not in s:
            s = re.sub(r'(<script src="/consent\.js[^"]*"></script>)', r'\1\n<script src="/form.js" defer></script>', s)
        s = re.sub(r'/consent\.js(?:\?v=\w+)?', '/consent.js?v=' + V, s)
        assert 'formsubmit' not in s and s.count('googletagmanager.com') == 1 and s.count('bzrcdn') - ('cookie-policy' in pag) == 1, pag
        if s != s0:
            open(pag, 'w', encoding='utf-8').write(s)
            n += 1
    print(n, 'pagine cambiate')


if __name__ == '__main__':
    main()
