// ── Il modulo in tre domande ──
//
// Nella pagina c'e' un modulo normale: senza questo file si vede e funziona
// quello. Qui si rimontano gli stessi campi, con gli stessi nomi, in tre
// domande una alla volta. A ogni risposta si traccia una delle tre linee del
// marchio: la terza, quella di bronzo che sale, parte con l'invio.
// In testa c'e' scritto che cos'e' e quali sono i tre passi: la prima domanda da
// sola, senza un campo da riempire, non sembrava un modulo per scrivere.
// Spedire resta compito di form.js; qui si controlla prima che ci sia tutto.
(function () {
  'use strict';
  var D = document, L = (D.documentElement.lang || 'it').slice(0, 2);
  var T = {
    it: { titolo: 'Contattami', sotto: 'Tre domande, poi ti rispondo io.', passi: ['Cosa ti serve', 'Chi sei', 'I tuoi recapiti'], dom: ['Su cosa vuoi lavorare?', 'Con chi parlo?', 'Dove ti rispondo?'], nome: '{n}, dove ti rispondo?', avanti: 'Avanti', indietro: 'Indietro', invia: 'Invia richiesta', opt: 'facoltativo',
      campi: { Nome: 'Nome', Cognome: 'Cognome', Azienda: 'Azienda', 'Città': 'Città', Email: 'Email', Telefono: 'Telefono', Messaggio: 'Di cosa hai bisogno?' },
      manca: 'Qui manca la risposta', email: 'Controlla l’indirizzo email', scegli: 'Scegli un’area per andare avanti', ok: 'Mi serve il tuo consenso per risponderti' },
    en: { titolo: 'Contact me', sotto: 'Three questions, then I get back to you.', passi: ['What you need', 'About you', 'Your details'], dom: ['What do you want to work on?', 'Who am I talking to?', 'Where can I reach you?'], nome: '{n}, where can I reach you?', avanti: 'Next', indietro: 'Back', invia: 'Send request', opt: 'optional',
      campi: { Nome: 'First name', Cognome: 'Last name', Azienda: 'Company', 'Città': 'City', Email: 'Email', Telefono: 'Phone', Messaggio: 'What do you need?' },
      manca: 'This one is missing', email: 'Check the email address', scegli: 'Pick an area to continue', ok: 'I need your consent to reply' },
    es: { titolo: 'Contáctame', sotto: 'Tres preguntas y te respondo yo.', passi: ['Qué necesitas', 'Quién eres', 'Tus datos'], dom: ['¿En qué quieres trabajar?', '¿Con quién hablo?', '¿Dónde te respondo?'], nome: '{n}, ¿dónde te respondo?', avanti: 'Siguiente', indietro: 'Atrás', invia: 'Enviar solicitud', opt: 'opcional',
      campi: { Nome: 'Nombre', Cognome: 'Apellido', Azienda: 'Empresa', 'Città': 'Ciudad', Email: 'Email', Telefono: 'Teléfono', Messaggio: '¿Qué necesitas?' },
      manca: 'Falta esta respuesta', email: 'Revisa la dirección de email', scegli: 'Elige un área para continuar', ok: 'Necesito tu consentimiento para responderte' },
    pt: { titolo: 'Fale comigo', sotto: 'Três perguntas e eu respondo.', passi: ['Do que precisa', 'Quem é você', 'Seus contatos'], dom: ['Em que você quer trabalhar?', 'Com quem eu falo?', 'Onde eu respondo?'], nome: '{n}, onde eu respondo?', avanti: 'Avançar', indietro: 'Voltar', invia: 'Enviar pedido', opt: 'opcional',
      campi: { Nome: 'Nome', Cognome: 'Sobrenome', Azienda: 'Empresa', 'Città': 'Cidade', Email: 'Email', Telefono: 'Telefone', Messaggio: 'Do que você precisa?' },
      manca: 'Falta esta resposta', email: 'Confira o endereço de email', scegli: 'Escolha uma área para continuar', ok: 'Preciso do seu consentimento para responder' }
  };
  var t = T[L] || T.it, AUTO = { Nome: 'given-name', Cognome: 'family-name', Azienda: 'organization', 'Città': 'address-level2', Email: 'email', Telefono: 'tel' };
  var FRECCIA = ' <span class="mod-fr" aria-hidden="true">→</span>';
  var dito = matchMedia('(hover: none), (pointer: coarse)').matches, serie = 0;

  function el(tag, classe, testo) { var e = D.createElement(tag); if (classe) e.className = classe; if (testo) e.textContent = testo; return e; }

  function monta(f) {
    var c = {}, id = 'mod' + (++serie), i;
    for (i = 0; i < f.elements.length; i++) if (f.elements[i].name) c[f.elements[i].name] = f.elements[i];
    var scelta = c['Servizio richiesto'];
    if (!c.Nome || !c.Cognome || !c.Azienda || !c.Email || !c.Privacy || !scelta || scelta.tagName !== 'SELECT') return;

    // il testo del consenso resta quello della pagina
    var riga = c.Privacy.closest('label'), consenso = el('span');
    [].slice.call((riga.querySelector('span:last-child a') ? riga.querySelector('span') : riga).childNodes).forEach(function (n) { if (n !== c.Privacy) consenso.appendChild(n.cloneNode(true)); });
    [].slice.call(consenso.querySelectorAll('.req, span')).forEach(function (s) { if (s.textContent.trim() === '*') s.remove(); });
    if (consenso.firstChild && consenso.firstChild.nodeType === 3) consenso.firstChild.nodeValue = consenso.firstChild.nodeValue.replace(/^\s+/, '');

    function errore(dove, nome) { var e = el('em', 'mod-err'); e.id = id + '-e-' + nome; e.setAttribute('role', 'alert'); dove.appendChild(e); return e; }
    function campo(nome, largo) {
      var v = c[nome]; if (!v) return null;
      var l = el('label', 'mod-campo' + (largo ? ' largo' : '')), n = nome === 'Messaggio' ? D.createElement('textarea') : v;
      if (n !== v) { n.name = nome; n.value = v.value; n.rows = 1; if (v.id) n.id = v.id; }
      n.removeAttribute('style'); n.removeAttribute('class'); n.placeholder = ' ';
      if (AUTO[nome]) n.setAttribute('autocomplete', AUTO[nome]);
      if (nome === 'Telefono') n.type = 'tel';
      var s = el('span', 'mod-et', t.campi[nome]); if (!n.required) s.appendChild(el('small', '', ' (' + t.opt + ')'));
      l.appendChild(n); l.appendChild(s); l.appendChild(el('i', 'mod-filo')); errore(l, serie + nome.replace(/\W/g, ''));
      n.setAttribute('aria-describedby', l.querySelector('.mod-err').id);
      return l;
    }

    var passi = [0, 1, 2].map(function (k) {
      var p = el('fieldset', 'mod-passo'), q = el('legend', 'mod-dom', t.dom[k]); q.tabIndex = -1; p.appendChild(q); return p;
    });
    // 1: le aree
    var aree = el('div', 'mod-aree');
    [].forEach.call(scelta.options, function (o) {
      if (o.disabled || !o.value) return;
      var l = el('label', 'mod-area'), r = D.createElement('input'); r.type = 'radio'; r.name = scelta.name; r.value = o.value; r.required = true;
      r.setAttribute('aria-describedby', id + '-e-area');
      if (o.selected) r.checked = true;
      l.appendChild(r); l.appendChild(el('span', '', o.textContent)); aree.appendChild(l);
    });
    passi[0].appendChild(aree); errore(passi[0], 'area');
    // 2 e 3
    [['Nome', 'Cognome', 'Azienda', 'Città'], ['Email', 'Telefono', 'Messaggio']].forEach(function (g, k) {
      var b = el('div', 'mod-campi'); g.forEach(function (n) { var x = campo(n, n === 'Messaggio'); if (x) b.appendChild(x); }); passi[k + 1].appendChild(b);
    });
    var ok = el('label', 'mod-ok'); c.Privacy.removeAttribute('style'); ok.appendChild(c.Privacy); ok.appendChild(consenso); passi[2].appendChild(ok);
    c.Privacy.setAttribute('aria-describedby', id + '-e-ok'); errore(passi[2], 'ok');

    var testa = el('div', 'mod-testa'), dice = el('div', 'mod-dice'), titolo = el('div', 'mod-titolo', t.titolo);
    titolo.id = id + '-t'; titolo.setAttribute('role', 'heading'); titolo.setAttribute('aria-level', '3'); f.setAttribute('aria-labelledby', titolo.id);
    dice.appendChild(titolo); dice.appendChild(el('p', 'mod-sotto', t.sotto));
    var tappe = el('ol', 'mod-tappe'); t.passi.forEach(function (x) { tappe.appendChild(el('li', '', x)); });
    testa.innerHTML = '<svg viewBox="8 2 84 98" aria-hidden="true"><g class="sotto"><path d="M50 56 18 94"/><path d="M50 56 82 94"/><path d="M50 56V8"/></g><g class="sopra"><path pathLength="1" d="M18 94 50 56"/><path pathLength="1" d="M82 94 50 56"/><path pathLength="1" d="M50 56V8"/></g></svg>';
    testa.appendChild(dice);
    var pila = el('div', 'mod-pila'); passi.forEach(function (p) { pila.appendChild(p); });
    var piede = el('div', 'mod-piede'), dietro = el('button', 'mod-dietro', t.indietro), avanti = el('button', 'mod-vai'), invia = el('button', 'mod-vai');
    dietro.type = avanti.type = 'button'; invia.type = 'submit'; avanti.innerHTML = t.avanti + FRECCIA; invia.innerHTML = t.invia + FRECCIA;
    piede.appendChild(dietro); piede.appendChild(avanti); piede.appendChild(invia);

    var tieni = [].filter.call(f.elements, function (x) { return x.type === 'hidden' || x.name === 'botcheck'; });
    f.textContent = ''; tieni.forEach(function (x) { f.appendChild(x); });
    f.appendChild(testa); f.appendChild(tappe); f.appendChild(pila); f.appendChild(piede);
    f.removeAttribute('style'); f.classList.remove('form', 'lead-form'); f.classList.add('mod'); f.noValidate = true;

    var qui = 0;
    function campiDi(k) { return [].slice.call(passi[k].querySelectorAll('input,textarea')); }
    function segna(x, testo) {
      var e = D.getElementById(x.getAttribute('aria-describedby')); if (e && e.textContent !== testo) e.textContent = testo;
      if (testo) x.setAttribute('aria-invalid', 'true'); else x.removeAttribute('aria-invalid');
    }
    function controlla(k) {   // primo campo che non va, o null
      var male = null;
      campiDi(k).forEach(function (x) {
        if (x.value.trim() === '' && x.required && x.type !== 'radio' && x.type !== 'checkbox') x.value = '';
        var buono = x.validity.valid;
        if (x.type === 'radio') { if (!buono && !male) { male = x; segna(x, t.scegli); } return; }
        segna(x, buono ? '' : x.type === 'checkbox' ? t.ok : x.validity.valueMissing ? t.manca : t.email);
        if (!buono && !male) male = x;
      });
      return male;
    }
    function mostra(k, verso) {
      qui = k; f.setAttribute('data-passo', k); f.setAttribute('data-verso', verso < 0 ? 'su' : 'giu');
      passi.forEach(function (p, i) { p.classList.toggle('qui', i === k); p.classList.toggle('fatto', i < k); p.inert = i !== k; });
      [].forEach.call(tappe.children, function (x, i) { x.classList.toggle('fatta', i < k); if (i === k) x.setAttribute('aria-current', 'step'); else x.removeAttribute('aria-current'); });
      dietro.hidden = !k; avanti.hidden = k === 2; invia.hidden = k !== 2;
      if (k === 2) { var n = f.elements.Nome.value.trim().split(/\s+/)[0]; passi[2].firstChild.textContent = n && n.length < 16 ? t.nome.replace('{n}', n) : t.dom[2]; }
    }
    function vai(k, verso) {
      mostra(k, verso);
      // col dito non si apre da sola la tastiera: si porta l'attenzione sulla domanda
      var x = k && !dito && verso > 0 ? campiDi(k)[0] : passi[k].firstChild;
      setTimeout(function () { x.focus({ preventScroll: true }); }, 60);
      if (verso > 0) f.dispatchEvent(new CustomEvent('modulo:passo', { bubbles: true, detail: k }));
    }
    function prosegui() { var male = controlla(qui); if (male) { male.focus({ preventScroll: true }); return false; } if (qui < 2) vai(qui + 1, 1); return true; }

    avanti.addEventListener('click', prosegui);
    dietro.addEventListener('click', function () { vai(qui - 1, -1); });
    f.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.isComposing && e.target.tagName === 'INPUT' && qui < 2) { e.preventDefault(); prosegui(); } });
    f.addEventListener('input', function (e) {
      var x = e.target; if (x.getAttribute('aria-invalid') || x.type === 'radio') { if (x.validity.valid) { segna(x, ''); if (x.type === 'radio') [].forEach.call(aree.querySelectorAll('input'), function (r) { r.removeAttribute('aria-invalid'); }); } }
      if (x.tagName === 'TEXTAREA') { x.style.height = 'auto'; x.style.height = Math.min(x.scrollHeight, 96) + 'px'; }
    });
    // un tocco su un'area porta avanti; con le frecce della tastiera si sceglie e basta
    var attesa; aree.addEventListener('click', function (e) { if (e.target.tagName !== 'INPUT' || !(e.detail || dito || ultimoPuntatore > Date.now() - 900)) return; clearTimeout(attesa); attesa = setTimeout(function () { if (qui === 0) prosegui(); }, 420); });
    var ultimoPuntatore = 0; aree.addEventListener('pointerdown', function () { ultimoPuntatore = Date.now(); });

    f.__prova = function () {   // chiamata prima di form.js: true = si puo' spedire
      for (var k = 0; k < 3; k++) { var male = controlla(k); if (male) { if (k !== qui) mostra(k, k - qui); male.focus({ preventScroll: true }); return false; } }
      f.classList.add('partito'); f.dispatchEvent(new CustomEvent('modulo:passo', { bubbles: true, detail: 3 }));
      return true;
    };
    mostra(0, 1);
  }

  // Sulla finestra, in cattura: passa prima di form.js, che ascolta sul documento
  addEventListener('submit', function (e) { var f = e.target; if (f.__prova && !f.__prova()) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  // tornando indietro dal "grazie" il browser puo' mostrare la pagina com'era rimasta
  addEventListener('pageshow', function (e) { if (e.persisted) [].forEach.call(D.querySelectorAll('.mod.partito'), function (f) { location.reload(); }); });

  [].forEach.call(D.querySelectorAll('form[action*="api.web3forms.com"]'), monta);
})();
