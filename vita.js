/* Il movimento delle pagine interne: servizi, blog, chi sono, progetti, contatti...
   Nelle home fa una cosa sola (le copertine che si disegnano): il resto e' in scena.js.

   Qui si scorre normale, perche' si legge. Regole:
   - ogni cosa entra quando la si ha davanti, una volta, in meno di un secondo;
   - si muovono solo opacita' e posizione;
   - se questo file non parte, la pagina si vede tutta lo stesso (vedi vita.css);
   - MAI toccare .style di un elemento della pagina: site.css riconosce i colori dal testo esatto
     dell'attributo (style*="background:var(--ink)"), e basta una setProperty perche' il browser lo
     riscriva con gli spazi e la regola non valga piu'. Qui si usano classi, o elementi nuovi. */
(function () {
  'use strict';
  var html = document.documentElement, D = document, main = D.querySelector('main');
  var home = !!D.querySelector('.passo');
  if (!main || !('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) { html.classList.remove('vita'); return; }
  if (!home && !html.classList.contains('vita')) return;
  var mouse = matchMedia('(hover: hover) and (pointer: fine)').matches;
  function blocca(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }

  /* ---------- Le copertine si disegnano ----------
     Sono SVG: sopra l'immagine se ne mette una copia senza grana, si tracciano linee e barre,
     poi torna l'immagine vera e la copia si toglie. */
  var testi = {}, inCorso = 0, SVG = 'http://www.w3.org/2000/svg';
  function eCopertina(im) { return im.tagName === 'IMG' && /\/img\/cover\/[^?]+\.svg/.test(im.src); }
  function testo(im) { return testi[im.src] = testi[im.src] || fetch(im.src).then(function (r) { if (!r.ok) throw 0; return r.text(); }); }
  // si scaricano una schermata prima, cosi' il disegno parte subito
  var prepara = new IntersectionObserver(function (v) { v.forEach(function (e) { if (e.isIntersecting) { prepara.unobserve(e.target); testo(e.target).catch(function () {}); } }); }, { rootMargin: '900px 0px' });
  function disegna(im) {
    if (im._disegna || inCorso > 4) return; im._disegna = true; inCorso++;   // scorrendo in fretta non se ne disegnano dieci insieme
    var fine = function () { inCorso--; im._disegna = false; im.classList.remove('coperta', 'scopre'); };
    im.classList.add('coperta');
    // se in un quarto di secondo non c'e', si mostra l'immagine e basta
    Promise.race([testo(im), new Promise(function (ok, no) { setTimeout(no, 250); })]).then(function (t) {
      var s = D.importNode(new DOMParser().parseFromString(t, 'image/svg+xml').documentElement, true);
      if (s.namespaceURI !== SVG || s.nodeName !== 'svg') throw 0;
      var id = 'c' + Math.random().toString(36).slice(2, 7), forme = [];
      s.querySelectorAll('script,foreignObject').forEach(function (e) { e.remove(); });
      s.querySelectorAll('[filter]').forEach(function (e) { e.remove(); });
      s.querySelectorAll('[id]').forEach(function (e) { e.id = id + e.id; });
      s.querySelectorAll('*').forEach(function (e) {
        ['fill', 'stroke', 'clip-path', 'mask'].forEach(function (a) { var v = e.getAttribute(a); if (v && v.indexOf('url(#') === 0) e.setAttribute(a, v.replace('url(#', 'url(#' + id)); });
        if (/^(rect|circle|line|path|polyline|polygon|ellipse|text)$/.test(e.nodeName) && !(e.closest('defs')) && !(e.getAttribute('width') === '1600')) forme.push(e);
      });
      var passo = Math.min(70, 950 / forme.length);
      forme.forEach(function (e, i) {
        var f = e.getAttribute('fill'), vuoto = e.nodeName === 'line' || f === 'none', tipo = 'affiora';
        if (vuoto && e.getAttribute('stroke') && !e.getAttribute('stroke-dasharray')) { tipo = 'traccia'; e.setAttribute('pathLength', '1'); }
        else if (!e.getAttribute('transform') && !e.parentNode.getAttribute('transform')) {
          if (e.nodeName === 'circle') tipo = 'sboccia';
          if (e.nodeName === 'rect') tipo = +e.getAttribute('height') > +e.getAttribute('width') ? 'cresce' : 'allunga';
        }
        e.setAttribute('class', 'd-' + tipo); e.style.animationDelay = Math.round(i * passo) + 'ms';
      });
      s.removeAttribute('width'); s.removeAttribute('height'); s.setAttribute('preserveAspectRatio', 'xMidYMid slice'); s.setAttribute('aria-hidden', 'true');
      s.setAttribute('class', 'disegno');
      // il riferimento e' sempre il genitore diretto: con offsetParent cambiava a entrata finita, e il disegno saltava
      var padre = im.parentNode; if (getComputedStyle(padre).position === 'static') padre.classList.add('tiene');
      s.style.cssText = 'left:' + im.offsetLeft + 'px;top:' + im.offsetTop + 'px;width:' + im.offsetWidth + 'px;height:' + im.offsetHeight + 'px;border-radius:' + getComputedStyle(im).borderRadius;
      padre.insertBefore(s, im.nextSibling);
      setTimeout(function () { im.classList.add('scopre'); setTimeout(function () { s.remove(); fine(); }, 520); }, 950 + 750);
    }).catch(fine);
  }
  function ridisegna(im) {   // passandoci sopra col mouse si ridisegna
    prepara.observe(im);
    if (!mouse) return;
    (im.closest('a,.blog-card,.blog-row') || im).addEventListener('pointerenter', function () { disegna(im); });
  }

  if (home) {
    var vede = new IntersectionObserver(function (v) { v.forEach(function (e) { if (e.isIntersecting) { vede.unobserve(e.target); disegna(e.target); } }); }, { threshold: .45 });
    [].filter.call(main.querySelectorAll('img'), eCopertina).forEach(function (im) { vede.observe(im); ridisegna(im); });
    return;
  }

  /* ---------- Cosa si anima: si legge la pagina com'e', senza classi da mettere a mano ---------- */
  var articolo = D.querySelector('.article-wrap, .container.article');
  var testata = articolo ? null : D.querySelector('.hero, .page-hero') || main.querySelector('section');
  var BLOCCO = 'p,li,h3,h4,h5,h6,a,button,img,figure,picture,video,iframe,details,form,table,blockquote,dl,span,strong,small,label,svg,hr,' +
    '.blog-row,.blog-card,.blog-featured,.service-card,.project-card,.project-row,.inst-service-card,.audience-card,.soft-card,.compare-item,.feature,.area,.res,.post,.case,.author-box,.callout-box';
  var SALTA = 'script,style,noscript,template,.aura,.logo-marquee,.marquee-track,[aria-hidden="true"],.article-sidebar.fixed';
  var cose = [];
  function guarda(el) {
    if (el.matches(SALTA)) return;
    if (/^H[12]$/.test(el.tagName) && !el.closest('a')) { cose.push(el); el._t = 1; return; }
    if (el.matches(BLOCCO)) { cose.push(el); return; }
    var st = getComputedStyle(el);
    if (st.display === 'none' || st.position === 'fixed' || st.position === 'absolute') return;
    if (el.tagName !== 'SECTION' && el !== main) {
      var bordo = parseFloat(st.borderLeftWidth) && parseFloat(st.borderTopWidth), fondo = st.backgroundColor !== 'rgba(0, 0, 0, 0)' && st.backgroundColor !== 'transparent';
      if ((bordo || (fondo && parseFloat(st.borderTopLeftRadius))) && el.offsetHeight < innerHeight * 1.2) { cose.push(el); return; }   // una scheda
      if ([].some.call(el.childNodes, function (n) { return n.nodeType === 3 && n.data.trim(); }) || !el.children.length) { cose.push(el); return; }
    }
    [].forEach.call(el.children, guarda);
  }
  if (testata && !main.contains(testata)) guarda(testata);
  guarda(main);

  function parole(h) {
    var i = 0, giro = D.createTreeWalker(h, NodeFilter.SHOW_TEXT), nodi = [], n;
    while ((n = giro.nextNode())) if (n.data.trim()) nodi.push(n);
    nodi.forEach(function (n) {
      var f = D.createDocumentFragment();
      n.data.split(/(\s+)/).forEach(function (w) {
        if (!w) return;
        if (!w.trim()) { f.appendChild(D.createTextNode(' ')); return; }
        var a = D.createElement('span'), b = D.createElement('span'); a.className = 'parola'; b.textContent = w; b.style.setProperty('--i', Math.min(i++, 14)); a.appendChild(b); f.appendChild(a);
      });
      n.parentNode.replaceChild(f, n);
    });
  }
  // Numeri grandi che salgono da zero (200, ~40, 20+): non i passi 01, 02, 03
  function numero(el) {
    var m = /^([~+]?)(\d{1,4})([+%]?)$/.exec(el.textContent.trim());
    if (!m || el.children.length || el.hasAttribute('data-count') || m[2][0] === '0' || parseFloat(getComputedStyle(el).fontSize) < 28) return;
    var t0 = 0, testo = el.textContent, n = D.createElement('span'); n.style.cssText = 'display:inline-block;min-width:' + el.getBoundingClientRect().width + 'px'; el.textContent = ''; el.appendChild(n);
    (function su(t) { if (!t0) t0 = t; var p = blocca((t - t0) / 1200); n.textContent = m[1] + Math.round(m[2] * (1 - Math.pow(1 - p, 3))) + m[3]; if (p < 1) requestAnimationFrame(su); else el.textContent = testo; })(0);
  }

  cose.forEach(function (el) {
    if (el._t) { parole(el); el.classList.add('titolo'); }
    else {
      var im = el.tagName === 'IMG' ? el : el.querySelector('img');
      el._c = [].filter.call(el.tagName === 'IMG' ? [el] : el.querySelectorAll('img'), eCopertina);
      if (el._c.length) el._c.forEach(ridisegna);
      if (el === im && !el._c.length && el.offsetWidth > 260) el.classList.add('foto');
      if (getComputedStyle(el).display === 'inline') el.classList.add('solo-luce');   // gli elementi in linea non si spostano
    }
    el.classList.add('attesa');
  });
  function entra(el, i) {
    var r = 'r' + Math.min(i, 9);
    el.classList.remove('attesa'); el.classList.add('entra', r);
    if (el._c && el._c.length) el._c.forEach(function (im) { setTimeout(function () { disegna(im); }, Math.min(i, 9) * 65); });
    if (!el._t) { numero(el); el.querySelectorAll('div,span,strong,b').forEach(numero); }
    // finita l'entrata non resta niente addosso: gli effetti al passaggio del mouse tornano liberi
    setTimeout(function () { el.classList.remove('entra', 'foto', r); }, 1100 + Math.min(i, 9) * 65 + (el._t ? 1000 : 0));
  }
  var occhio = new IntersectionObserver(function (v) {
    var i = 0;
    v.forEach(function (e) { if (e.isIntersecting) { occhio.unobserve(e.target); entra(e.target, i++); } });
  }, { rootMargin: articolo ? '0px 0px -4% 0px' : '0px 0px -9% 0px' });
  html.classList.add('pronta');
  cose.forEach(function (el) { occhio.observe(el); });
  // In fondo alla pagina non si scorre piu': quello che resta va mostrato comunque
  addEventListener('scroll', function () { if (scrollY + innerHeight > html.scrollHeight - 4) cose.forEach(function (el) { if (el.classList.contains('attesa') && el.getBoundingClientRect().top < innerHeight) { occhio.unobserve(el); entra(el, 0); } }); }, { passive: true });

  if (articolo) leggi(articolo); else if (testata) correnti(testata);

  /* ---------- Leggere un articolo ---------- */
  function leggi(art) {
    // il testo si accende quando arriva all'altezza degli occhi; le parole chiave si evidenziano
    var righe = [].filter.call(art.querySelectorAll('p,li'), function (p) { return !p.closest('.author-box,.vertical-cta,.related-services,.article-sidebar,aside') && !p.matches('.eyebrow,.reading-meta,.vertical-cta,.related-services'); });
    righe.forEach(function (p) { p.classList.add('riga'); });
    var luce = new IntersectionObserver(function (v) { v.forEach(function (e) { if (e.isIntersecting || e.boundingClientRect.top < 0) { luce.unobserve(e.target); e.target.classList.add('letta'); } }); }, { rootMargin: '0px 0px -26% 0px' });
    righe.forEach(function (p) { luce.observe(p); });

    var barra = D.createElement('div'); barra.className = 'lettura'; barra.setAttribute('aria-hidden', 'true'); D.body.appendChild(barra);
    var titoli = [].filter.call(art.querySelectorAll('h2'), function (h) { return !h.closest('aside,.article-sidebar'); });
    titoli.forEach(function (h) { var f = D.createElement('i'); f.className = 'filo'; f.setAttribute('aria-hidden', 'true'); h.insertBefore(f, h.firstChild); });

    // indice a lato, solo se c'e' posto davvero
    var TIT = { it: 'In questo articolo', en: 'In this article', es: 'En este artículo', pt: 'Neste artigo' }, indice = null, voci = [], linea;
    if (titoli.length > 2) {
      indice = D.createElement('nav'); indice.className = 'indice'; indice.setAttribute('aria-label', TIT[(html.lang || 'it').slice(0, 2)] || TIT.it);
      var t = D.createElement('p'); t.textContent = indice.getAttribute('aria-label'); indice.appendChild(t);
      var ol = D.createElement('ol'); linea = D.createElement('i'); linea.setAttribute('aria-hidden', 'true'); ol.appendChild(linea);
      titoli.forEach(function (h, i) {
        if (!h.id) h.id = 'sezione-' + (i + 1);
        var li = D.createElement('li'), a = D.createElement('a'); a.href = '#' + h.id; a.textContent = h.textContent.trim(); li.appendChild(a); ol.appendChild(li); voci.push(a);
      });
      indice.appendChild(ol); D.body.appendChild(indice);
    }
    var primo = art.querySelector('h1'), chiesto = false;
    function posto() {
      if (!indice) return;
      var x = primo.getBoundingClientRect().left, w = Math.min(220, x - 28 - 40);
      indice.style.display = w < 150 ? 'none' : ''; indice.style.width = w + 'px'; indice.style.left = Math.max(28, x - 40 - 220) + 'px';
    }
    function segna() {
      chiesto = false; posto();   // script.js puo' spostare l'articolo per far posto alla colonna
      var r = art.getBoundingClientRect(), p = blocca((innerHeight * .5 - r.top) / Math.max(1, r.height - innerHeight * .3));
      barra.style.transform = 'scaleX(' + p.toFixed(4) + ')';
      if (!indice || indice.style.display === 'none') return;
      var q = -1, dopo = 0;
      titoli.forEach(function (h, i) { if (h.getBoundingClientRect().top < innerHeight * .42) q = i; });
      if (q >= 0) { var a = titoli[q].getBoundingClientRect().top, b = titoli[q + 1] ? titoli[q + 1].getBoundingClientRect().top : r.bottom; dopo = blocca((innerHeight * .42 - a) / Math.max(1, b - a)); }
      voci.forEach(function (v, i) { v.classList.toggle('qui', i === q); v.classList.toggle('fatta', i < q); });
      linea.style.transform = 'scaleY(' + (q < 0 ? 0 : (q + dopo) / titoli.length).toFixed(4) + ')';
      indice.classList.toggle('vista', q >= 0 && r.bottom > innerHeight * .7);
    }
    function chiedi() { if (!chiesto) { chiesto = true; requestAnimationFrame(segna); } }
    addEventListener('scroll', chiedi, { passive: true }); addEventListener('resize', chiedi, { passive: true }); addEventListener('load', chiedi);
    segna();
  }

  /* ---------- Le quattro correnti in testata: le stesse della home, in piccolo ---------- */
  function correnti(casa) {
    var c = D.createElement('canvas'), x = c.getContext('2d'); if (!x) return;
    c.className = 'correnti'; c.setAttribute('aria-hidden', 'true'); casa.classList.add('testata'); casa.insertBefore(c, casa.firstChild);
    var W, H, k, tinte, px = 0, py = 0, tx = 0, ty = 0, T = 7, nato = 0, vista = true, prima = 0, FILI = innerWidth < 780 ? 6 : 10;
    var RGB = ['18,17,16', '138,111,78', '98,95,88', '176,138,92'];
    function misura() {
      W = casa.clientWidth; H = casa.clientHeight; k = Math.min(devicePixelRatio || 1, 1.5); c.width = W * k; c.height = H * k;
      var stretto = W < 780;
      tinte = RGB.map(function (v, g) { var s = x.createLinearGradient(0, 0, W, 0), a = (g ? .42 : .34) * (stretto ? .45 : 1); s.addColorStop(0, 'rgba(' + v + ',0)'); s.addColorStop(stretto ? .3 : .46, 'rgba(' + v + ',' + (a * .12).toFixed(3) + ')'); s.addColorStop(.82, 'rgba(' + v + ',' + a.toFixed(3) + ')'); s.addColorStop(1, 'rgba(' + v + ',' + (a * .8).toFixed(3) + ')'); return s; });
    }
    function giro(t) {
      if (!vista || D.hidden) { prima = 0; return; }
      requestAnimationFrame(giro);
      var dt = prima ? Math.min(.05, (t - prima) / 1000) : .016; prima = t; T += dt; nato += dt;
      px += (tx - px) * .05; py += (ty - py) * .05;
      var fin = 1 - Math.pow(1 - blocca(nato / 2), 3), n = 46, x0 = W * .22, w = W * .80;
      x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, W, H); x.lineWidth = .8;
      for (var g = 0; g < 4; g++) {
        x.strokeStyle = tinte[g]; x.beginPath();
        for (var j = 0; j < FILI; j++) {
          var l = j / (FILI - 1) * 2 - 1;
          for (var i = 0; i <= n; i++) {
            var u = i / n * fin, largo = .03 + .20 * Math.pow(.5 + .5 * Math.sin(u * 5 + g * 2.1 + T * .16), 1.6);
            var y = .5 + .24 * Math.sin(u * 4.2 + g * 1.5 + T * .14) + .12 * Math.sin(u * 8.3 - g * 2.1 + T * .2) + l * largo * Math.cos(u * 3.6 + g * 1.7 + T * .2) + py * .05 * u;
            var X = x0 + u * w + px * 14 * (g - 1.5) * u, Y = y * H;
            if (i) x.lineTo(X, Y); else x.moveTo(X, Y);
          }
        }
        x.stroke();
      }
    }
    misura(); addEventListener('resize', misura, { passive: true });
    if (mouse) casa.addEventListener('pointermove', function (e) { tx = e.clientX / W * 2 - 1; ty = e.clientY / H * 2 - 1; }, { passive: true });
    function via() { if (!prima) requestAnimationFrame(giro); }
    new IntersectionObserver(function (v) { vista = v[v.length - 1].isIntersecting; if (vista) via(); }).observe(casa);
    D.addEventListener('visibilitychange', function () { if (!D.hidden && vista) via(); });
  }
})();
