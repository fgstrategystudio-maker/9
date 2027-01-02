// ── Consenso cookie (GDPR / Consent Mode v2) ──
//
// Tre categorie: necessari (sempre attivi), analitici (Google Analytics) e
// marketing (pixel ChatGPT Ads). Chi carica davvero gli script e' il blocco
// <!-- consenso --> nella <head> (vedi _build_consenso.py): senza un si' non
// parte nessuna richiesta verso Google ne' verso OpenAI.
//
// Una sola chiave: fg_consent_pref {"a":bool,"m":bool,"v":3,"t":data}.
// Vale 12 mesi, poi si richiede. La vecchia fg_consent si legge ancora solo se
// diceva di no; un vecchio si' senza categorie non basta piu' e si richiede.
//
// Lo stile sta qui dentro e non nei fogli del sito: il banner nasce da
// questo script, e averlo scritto in quattro CSS diversi voleva dire
// quattro banner leggermente diversi sulla stessa cosa, che per
// un'informativa e' il posto sbagliato dove avere varianti.
(function () {
  'use strict';

  var VECCHIA = 'fg_consent';
  var DETT = 'fg_consent_pref';
  // true: Accetta e Rifiuta identici, come chiedono le linee guida del Garante.
  // false: Accetta in risalto.
  var PARI = false;
  var NIENTE = { a: false, m: false };

  var lang = (document.documentElement.getAttribute('lang') || 'it').slice(0, 2);
  if (!/^(it|en|es|pt)$/.test(lang)) lang = 'it';

  var radice = lang === 'it' ? '' : '/' + lang;

  var T = {
    it: {
      testo: 'Usiamo cookie tecnici e, solo col tuo consenso, cookie analitici e di marketing. Se rifiuti o chiudi con la X restano attivi solo quelli tecnici e il sito funziona lo stesso.',
      privacy: 'Privacy policy', cookie: 'Cookie policy',
      pers: 'Personalizza', rif: 'Rifiuta', acc: 'Accetta',
      titolo: 'Preferenze cookie',
      rifT: 'Rifiuta tutto', accT: 'Accetta tutto', salva: 'Salva', rifX: 'Chiudi senza accettare', chiudi: 'Chiudi senza cambiare', on: 'attivi', off: 'spenti', mai: 'Non hai ancora scelto: è attivo solo ciò che è necessario.', del: 'scelta del',
      cat: [
        ['Necessari', 'Fanno funzionare il sito e ricordano questa scelta. Non si possono disattivare.'],
        ['Analitici', 'Google Analytics, per capire quali pagine servono davvero. I dati sono aggregati.'],
        ['Marketing', 'Il pixel di ChatGPT Ads, per misurare le campagne pubblicitarie.']
      ]
    },
    en: {
      testo: 'We use technical cookies and, only with your consent, analytics and marketing cookies. Decline or close with the X and only the technical ones stay on: the site works just the same.',
      privacy: 'Privacy policy', cookie: 'Cookie policy',
      pers: 'Customise', rif: 'Decline', acc: 'Accept',
      titolo: 'Cookie preferences',
      rifT: 'Decline all', accT: 'Accept all', salva: 'Save', rifX: 'Close without accepting', chiudi: 'Close without changing', on: 'on', off: 'off', mai: 'You have not chosen yet: only what is necessary is active.', del: 'chosen on',
      cat: [
        ['Necessary', 'They make the site work and remember this choice. They cannot be switched off.'],
        ['Analytics', 'Google Analytics, to see which pages actually earn their place. The data is aggregated.'],
        ['Marketing', 'The ChatGPT Ads pixel, to measure advertising campaigns.']
      ]
    },
    es: {
      testo: 'Usamos cookies técnicas y, solo con tu consentimiento, cookies analíticas y de marketing. Si las rechazas o cierras con la X, solo quedan activas las técnicas y el sitio funciona igual.',
      privacy: 'Política de privacidad', cookie: 'Política de cookies',
      pers: 'Personalizar', rif: 'Rechazar', acc: 'Aceptar',
      titolo: 'Preferencias de cookies',
      rifT: 'Rechazar todo', accT: 'Aceptar todo', salva: 'Guardar', rifX: 'Cerrar sin aceptar', chiudi: 'Cerrar sin cambiar', on: 'activas', off: 'desactivadas', mai: 'Aún no has elegido: solo está activo lo necesario.', del: 'elección del',
      cat: [
        ['Necesarias', 'Hacen funcionar el sitio y recuerdan esta elección. No se pueden desactivar.'],
        ['Analíticas', 'Google Analytics, para saber qué páginas sirven de verdad. Los datos son agregados.'],
        ['Marketing', 'El píxel de ChatGPT Ads, para medir las campañas publicitarias.']
      ]
    },
    pt: {
      testo: 'Usamos cookies técnicos e, apenas com o seu consentimento, cookies analíticos e de marketing. Se recusar ou fechar no X, só os técnicos ficam ativos e o site funciona do mesmo jeito.',
      privacy: 'Política de privacidade', cookie: 'Política de cookies',
      pers: 'Personalizar', rif: 'Recusar', acc: 'Aceitar',
      titolo: 'Preferências de cookies',
      rifT: 'Recusar tudo', accT: 'Aceitar tudo', salva: 'Salvar', rifX: 'Fechar sem aceitar', chiudi: 'Fechar sem alterar', on: 'ativos', off: 'desativados', mai: 'Ainda não escolheu: só está ativo o que é necessário.', del: 'escolha de',
      cat: [
        ['Necessários', 'Fazem o site funcionar e guardam esta escolha. Não podem ser desativados.'],
        ['Analíticos', 'Google Analytics, para entender quais páginas realmente servem. Os dados são agregados.'],
        ['Marketing', 'O pixel do ChatGPT Ads, para medir as campanhas publicitárias.']
      ]
    }
  }[lang];

  // ── memoria ──────────────────────────────────────────────────────────

  function leggi() { return window.fgLeggi ? window.fgLeggi() : null; }

  function scrivi(p) {
    try {
      localStorage.setItem(DETT, JSON.stringify({ a: p.a, m: p.m, v: 3, t: Date.now() }));
      localStorage.removeItem(VECCHIA);
      return true;
    } catch (e) { return false; }
  }

  // Chi dice di no, o lo cambia in un no, non deve ritrovarsi in casa i cookie
  // di prima: si cancellano su ogni livello del dominio, perche' non si sa su
  // quale li abbia scritti chi li ha messi.
  function togli(quali) {
    var h = location.hostname.split('.'), dom = [''];
    while (h.length > 1) { dom.push(';domain=' + h.join('.'), ';domain=.' + h.join('.')); h.shift(); }
    document.cookie.split(';').forEach(function (c) {
      var n = c.split('=')[0].trim();
      if (!quali.test(n)) return;
      dom.forEach(function (d) { document.cookie = n + '=;path=/;max-age=0' + d; });
    });
    try {
      Object.keys(localStorage).forEach(function (k) { if (quali.test(k)) localStorage.removeItem(k); });
    } catch (e) {}
  }
  function pulisci(p) {
    if (!p.a) togli(/^_(ga|gid|gat|gcl)/);
    if (!p.m) togli(/^(__opp|__obr|_?oaiq)/);
  }

  // Lo stato con cui la pagina e' partita: serve per sapere se, dopo la
  // scelta, quello che sta girando nella pagina e' ancora quello giusto.
  var iniziale = leggi();
  var base = iniziale || NIENTE;
  pulisci(base);
  // Un no dato al banner vecchio resta un no, e da oggi ha una data.
  if (iniziale && !iniziale.t) scrivi(iniziale);

  // ── stile ────────────────────────────────────────────────────────────

  var CSS = [
    '#fg-cookie{position:fixed;left:16px;right:16px;bottom:16px;z-index:9999;max-width:540px;margin-left:auto;',
    'background:#121212;color:#C9C6BF;border-radius:14px;padding:18px 20px;box-shadow:0 18px 50px rgba(18,18,18,.28);',
    'font:400 14px/1.55 "Geist","Helvetica Neue",Arial,sans-serif;transform:translateY(160%);',
    'transition:transform .5s cubic-bezier(.2,.7,.1,1)}',
    '#fg-cookie.fgc-on{transform:none}',
    '#fg-cookie p{margin:0 0 14px}',
    '#fg-cookie a{color:#F7F6F2;text-underline-offset:3px}',
    '#fg-cookie [hidden]{display:none}',
    '.fgc-barra{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}',
    '.fgc-dx{display:flex;align-items:center;gap:10px;margin-left:auto}',
    '.fgc-sx{margin-left:0}',
    '.fgc-b{font:inherit;font-weight:500;line-height:1;border:1px solid transparent;border-radius:999px;padding:13px 20px;',
    'cursor:pointer;white-space:nowrap}',
    '.fgc-dx .fgc-b{min-width:98px}.fgc-sx .fgc-b{min-width:0}',
    '.fgc-si{background:#F7F6F2;color:#121212}',
    '.fgc-si:hover{background:#E8DFD2}',
    '.fgc-no{background:transparent;color:#F7F6F2;border-color:rgba(247,246,242,.5)}',
    '.fgc-no:hover{border-color:#F7F6F2}',
    '.fgc-link{background:none;border:0;color:rgba(247,246,242,.74);font:inherit;font-size:13px;line-height:1;cursor:pointer;',
    'padding:14px 2px;text-decoration:underline;text-underline-offset:3px;white-space:nowrap}',
    '.fgc-link:hover{color:#F7F6F2}',
    '#fg-cookie :focus-visible{outline:2px solid #D9BE9A;outline-offset:2px;border-radius:4px}',
    '.fgc-x{position:absolute;top:4px;right:4px;width:44px;height:44px;padding:0;border:0;background:none;color:#C9C6BF;cursor:pointer}',
    '.fgc-x:hover{color:#F7F6F2}.fgc-x svg{display:block;margin:auto}',
    '#fg-cookie [data-vista]>p:first-child{padding-right:30px}',
    '#fg-cookie [data-vista]:focus{outline:0}',
    '.fgc-tit{margin:0 0 10px!important;color:#F7F6F2;font-weight:500}',
    '.fgc-cat{list-style:none;margin:0 0 16px;padding:0}',
    '.fgc-cat li{border-top:1px solid rgba(247,246,242,.13)}',
    '.fgc-cat label{display:flex;gap:12px;align-items:flex-start;padding:11px 0;cursor:pointer}',
    '.fgc-cat b{display:block;color:#F7F6F2;font-weight:500;font-size:13.5px;margin-bottom:2px}',
    '.fgc-cat span{display:block;font-size:12.5px;line-height:1.5;color:rgba(247,246,242,.72)}',
    '.fgc-sw{appearance:none;-webkit-appearance:none;flex:0 0 auto;margin:1px 0 0;width:34px;height:20px;',
    'border-radius:999px;background:rgba(247,246,242,.34);position:relative;cursor:pointer;transition:background .25s}',
    '.fgc-sw::after{content:"";position:absolute;top:3px;left:3px;width:14px;height:14px;border-radius:50%;',
    'background:#F7F6F2;transition:transform .25s}',
    '.fgc-sw:checked{background:#8A6F4E}',
    '.fgc-sw:checked::after{transform:translateX(14px)}',
    '.fgc-sw:disabled{opacity:.45;cursor:default}',
    '@media(max-width:560px){#fg-cookie{left:10px;right:10px;bottom:10px;padding:16px;font-size:13.5px}',
    '.fgc-b{padding:13px 16px;font-size:13.5px}.fgc-dx{gap:8px}}',
    '@media(max-height:620px){#fg-cookie{max-height:calc(100vh - 20px);overflow:auto}}',
    '@media(prefers-reduced-motion:reduce){#fg-cookie{transition:none}}'
  ].join('');

  function stile() {
    if (document.getElementById('fg-cookie-css')) return;
    var s = document.createElement('style');
    s.id = 'fg-cookie-css';
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  // ── banner ───────────────────────────────────────────────────────────

  var box = null;

  function esc(t) {
    return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  }

  function interruttore(k, acceso, bloccato) {
    return '<input type="checkbox" class="fgc-sw"' + (k ? ' data-cat="' + k + '"' : '') +
      (acceso ? ' checked' : '') + (bloccato ? ' disabled' : '') + '>';
  }

  function costruisci() {
    stile();
    box = document.createElement('div');
    box.id = 'fg-cookie';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', esc(T.titolo));

    var voci = T.cat.map(function (c, i) {
      var k = i === 1 ? 'a' : i === 2 ? 'm' : '';
      var acceso = i === 0 ? true : (i === 1 ? base.a : base.m);
      return '<li><label>' + interruttore(k, acceso, i === 0) +
        '<span><b>' + esc(c[0]) + '</b><span>' + esc(c[1]) + '</span></span></label></li>';
    }).join('');

    box.innerHTML =
      '<button type="button" class="fgc-x" data-az="chiudi"><svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M2 2l10 10M12 2L2 12" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>' +
      '<div data-vista="banner">' +
        '<p>' + esc(T.testo) + ' <a href="' + radice + '/privacy">' + esc(T.privacy) + '</a>' +
        ' &middot; <a href="' + radice + '/cookie-policy">' + esc(T.cookie) + '</a>.</p>' +
        '<div class="fgc-barra">' +
          '<button type="button" class="fgc-link" data-az="apri">' + esc(T.pers) + '</button>' +
          '<span class="fgc-dx">' +
            '<button type="button" class="fgc-b ' + (PARI ? 'fgc-si' : 'fgc-no') + '" data-az="rifiuta">' + esc(T.rif) + '</button>' +
            '<button type="button" class="fgc-b fgc-si" data-az="accetta">' + esc(T.acc) + '</button>' +
          '</span>' +
        '</div>' +
      '</div>' +
      '<div data-vista="pannello" hidden tabindex="-1">' +
        '<p class="fgc-tit">' + esc(T.titolo) + '</p>' +
        '<ul class="fgc-cat">' + voci + '</ul>' +
        '<div class="fgc-barra">' +
          '<span class="fgc-dx fgc-sx">' +
            '<button type="button" class="fgc-b fgc-no" data-az="rifiuta">' + esc(T.rifT) + '</button>' +
            '<button type="button" class="fgc-b fgc-no" data-az="accetta">' + esc(T.accT) + '</button>' +
          '</span>' +
          '<button type="button" class="fgc-b fgc-si" data-az="salva">' + esc(T.salva) + '</button>' +
        '</div>' +
      '</div>';

    // in cima alla pagina: con la tastiera e' la prima cosa che si incontra
    document.body.insertBefore(box, document.body.firstChild);
    box.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && leggi()) chiudi();
    });
    box.addEventListener('click', function (e) {
      var b = e.target.closest('[data-az]');
      if (!b) return;
      var az = b.getAttribute('data-az');
      if (az === 'apri') return vista('pannello');
      if (az === 'accetta') return decidi({ a: true, m: true });
      // la X lascia tutto com'e': chi non ha ancora scelto resta ai soli necessari
      if (az === 'chiudi') return leggi() ? chiudi() : decidi({ a: false, m: false });
      if (az === 'rifiuta') return decidi({ a: false, m: false });
      if (az === 'salva') return decidi(scelte());
    });
    return box;
  }

  function scelte() {
    var p = { a: false, m: false };
    box.querySelectorAll('.fgc-sw[data-cat]').forEach(function (i) {
      p[i.getAttribute('data-cat')] = i.checked;
    });
    return p;
  }

  function vista(quale) {
    box.querySelectorAll('[data-vista]').forEach(function (v) {
      v.hidden = v.getAttribute('data-vista') !== quale;
    });
    if (quale === 'pannello') box.querySelector('[data-vista="pannello"]').focus();
  }

  function mostra(quale) {
    if (!box) costruisci();
    // Gli interruttori ripartono sempre dalla scelta in vigore, cosi'
    // riaprendo il pannello si vede davvero cosa e' attivo adesso.
    var ora = leggi() || NIENTE;
    box.querySelectorAll('.fgc-sw[data-cat]').forEach(function (i) {
      i.checked = ora[i.getAttribute('data-cat')];
    });
    var x = box.querySelector('.fgc-x');
    x.setAttribute('aria-label', leggi() ? T.chiudi : T.rifX);
    vista(quale);
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { box.classList.add('fgc-on'); });
    });
  }

  var daDove = null;

  function chiudi() {
    var b = box;
    if (!b) return;
    box = null;
    b.classList.remove('fgc-on');
    setTimeout(function () { b.remove(); }, 500);
    if (daDove) { daDove.focus(); daDove = null; }
  }

  function decidi(p) {
    var salvata = scrivi(p);
    chiudi();
    stato();
    if (p.a === base.a && p.m === base.m) return;

    // Si spegne subito quello che e' stato tolto, senza aspettare la ricarica.
    if (base.a && !p.a) {
      window['ga-disable-G-BDW0NNT2XH'] = true;
      gtag('consent', 'update', { analytics_storage: 'denied' });
    }
    if (base.m && !p.m) { try { oaiq('consent', false); } catch (e) {} }
    pulisci(p);

    if (!salvata) {        // memoria bloccata: vale per questa pagina sola
      if (p.a) window.fgLoadGA();
      if (p.m) window.fgLoadAds();
      base = p;
      return;
    }
    // Poi si ricarica, cosi' la pagina riparte pulita con la scelta nuova. Gli
    // script accettati partono li' e non qui, o la visita si conterebbe due volte.
    try {
      if (/[?&]cookie=1/.test(location.search)) history.replaceState(null, '', location.pathname);
    } catch (e) {}
    setTimeout(function () { location.reload(); }, 520);
  }

  // La riga della cookie policy che dice cosa e' attivo adesso e da quando.
  function stato() {
    var p = leggi();
    document.querySelectorAll('[data-cookie-stato]').forEach(function (e) {
      if (!p) { e.textContent = T.mai; return; }
      e.textContent = T.cat[1][0] + ': ' + (p.a ? T.on : T.off) + ' · ' + T.cat[2][0] + ': ' + (p.m ? T.on : T.off) +
        (p.t ? ' · ' + T.del + ' ' + new Date(p.t).toLocaleDateString(lang, { day: 'numeric', month: 'long', year: 'numeric' }) : '');
    });
  }
  stato();

  // Per tornarci sopra dopo: il rimando nel piede di ogni pagina, il bottone
  // della cookie policy, o ?cookie=1.
  window.fgCookiePrefs = function () { mostra('pannello'); };
  document.addEventListener('click', function (e) {
    var l = e.target.closest && e.target.closest('[data-cookie-prefs]');
    if (!l) return;
    e.preventDefault();
    daDove = l;
    mostra('pannello');
  });

  if (/[?&]cookie=1/.test(location.search)) return mostra('pannello');
  if (iniziale) return;
  setTimeout(function () { mostra('banner'); }, 1200);
})();

// ── Targhetta "visite non conteggiate" ──
//
// L'esclusione dalle statistiche e' una voce nel localStorage che lo
// snippet in testa a ogni pagina legge per spegnere Analytics. Funziona,
// ma non si vede: senza un segnale non si sa se e' accesa, e si finisce
// per non fidarsi dei numeri o per accorgersi tardi di essersi contati.
// Qui si dice, con il rimando alla pagina che la spegne. La vede solo
// chi l'ha accesa, cioe' praticamente solo il proprietario del sito.
(function () {
  var acceso = false;
  try { acceso = localStorage.getItem('fg_notrack') === '1'; } catch (e) {}
  if (!acceso) acceso = /(^|;\s*)fg_notrack=1/.test(document.cookie);
  if (!acceso) return;

  function monta() {
    if (document.getElementById('fg-notrack')) return;
    var s = document.createElement('style');
    s.textContent =
      '#fg-notrack{position:fixed;left:14px;z-index:9998;background:#121212;' +
      'bottom:calc(14px + env(safe-area-inset-bottom,0px));' +
      'color:#C9C6BF;border-radius:999px;padding:7px 15px;opacity:.82;' +
      'font:400 12px/1.3 "Geist","Helvetica Neue",Arial,sans-serif;' +
      'box-shadow:0 6px 20px rgba(18,18,18,.22)}' +
      '#fg-notrack:hover{opacity:1}' +
      '#fg-notrack a{color:#F7F6F2;text-underline-offset:3px}';
    document.head.appendChild(s);
    var d = document.createElement('div');
    d.id = 'fg-notrack';
    d.innerHTML = 'Visite non conteggiate &middot; <a href="/notrack">cambia</a>';
    document.body.appendChild(d);
  }

  if (document.body) monta();
  else document.addEventListener('DOMContentLoaded', monta);
})();
