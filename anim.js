// Pagine interne: testata in vetro e menu. Le animazioni dei contenuti stanno in vita.js.
(function () {
  var bar = document.querySelector('.topbar');
  if (bar) {
    var onScroll = function () { bar.classList.toggle('scrolled', window.scrollY > 8); };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    var btn = bar.querySelector('.tb-menu');
    if (btn) btn.addEventListener('click', function () {
      var open = bar.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  // Menu Servizi: apertura al clic (tastiera e touch), chiusura con Esc o clic fuori
  document.querySelectorAll('.has-mega').forEach(function (m) {
    var t = m.querySelector('.mega-trigger');
    t.addEventListener('click', function (ev) {
      ev.stopPropagation();
      var open = !m.classList.contains('open');
      document.querySelectorAll('.has-mega.open').forEach(function (o) { o.classList.remove('open'); o.querySelector('.mega-trigger').setAttribute('aria-expanded', 'false'); });
      m.classList.toggle('open', open); t.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    m.addEventListener('mouseleave', function () { m.classList.remove('open'); t.setAttribute('aria-expanded', 'false'); });
  });
  document.addEventListener('click', function (ev) {
    document.querySelectorAll('.has-mega.open').forEach(function (m) { if (!m.contains(ev.target)) { m.classList.remove('open'); m.querySelector('.mega-trigger').setAttribute('aria-expanded', 'false'); } });
  });
  document.addEventListener('keydown', function (ev) {
    if (ev.key !== 'Escape') return;
    document.querySelectorAll('.has-mega.open').forEach(function (m) { m.classList.remove('open'); var t = m.querySelector('.mega-trigger'); t.setAttribute('aria-expanded', 'false'); t.focus(); });
  });

  // L'evento "generate_lead" sta in form.js, che e' l'unico posto da
  // cui parte: qui, in home.js e in script.js c'erano tre ascoltatori
  // diversi sullo stesso invio, e insieme alla pagina grazie contavano
  // ogni richiesta due o tre volte.

  // La comparsa dei contenuti sta in vita.js.
})();
