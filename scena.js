/* La scena della home.

   Regola: uno scorrimento, una sezione. Nessuna animazione aspetta che si scorra:
   parte quando la sezione arriva e finisce da sola in poco piu' di un secondo.

   Un solo canvas WebGL, fisso dietro la pagina, dello stesso avorio delle sezioni.
   Si vede in quattro punti: l'apertura (quattro correnti libere), le aree (le correnti
   partono dai quattro nomi e arrivano nel marchio), i risultati (compongono le cifre),
   i contatti (di nuovo il marchio). Dove non si vede non si disegna.

   Senza WebGL, senza JavaScript o con "riduci movimento" la pagina scorre normale. */
(function () {
  'use strict';
  var html = document.documentElement, D = document;
  var hero = D.querySelector('.hero'), conv = D.querySelector('.conv'), ris = D.querySelector('.results'), cta = D.querySelector('.cta');
  if (!hero || !conv || !ris || !cta) return;
  var ridotto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  function blocca(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }

  /* ---------- Shader ---------- */
  var VS = [
    'precision highp float;',
    'attribute vec4 aSeme;',                  // u lungo il filo, posto nel nastro, corrente 0-3, caso
    'attribute vec4 aDa; attribute vec4 aA;', // forma di partenza e di arrivo: xyz + tono
    'uniform float uLinea,uT,uAsp,uMorf,uFascio,uPx,uVelo,uVeloV,uAlfa,uEntra;',
    'uniform vec4 uPosDa,uPosA;',             // xy, scala, quota di granelli che ne fa parte
    'uniform vec4 uRighe; uniform vec3 uF;',  // altezza dei quattro nomi; da x, a x, altezza d\'arrivo
    'uniform vec2 uRot; uniform vec3 uPunta; uniform vec4 uOnda;',
    'varying vec4 vC;',
    'const float PI=3.14159265;',
    'vec3 tinta(float g){ return g<.5?vec3(.09,.085,.08):g<1.5?vec3(.54,.435,.306):g<2.5?vec3(.36,.33,.29):vec3(.69,.54,.36); }',
    'void main(){',
    '  float g=aSeme.z, r=aSeme.w, lane=aSeme.y;',
    '  float u=mix(fract(aSeme.x+uT*(.012+.004*g)),aSeme.x,uLinea);',
    // correnti libere: fasci di fili che si torcono nello spazio
    '  float th=u*(3.5+g*.8)+uT*.16+g*1.7;',
    '  float largo=.05+.34*pow(.5+.5*sin(u*5.2+g*2.1+uT*.13),1.6);',
    '  float yc=.46*sin(u*4.4+g*1.9+uT*.11)+.30*sin(u*8.7-g*2.3+uT*.17)+.05;',
    '  float x=mix(-1.35,1.35,u)*uAsp+.20*sin(u*6.6+g*1.35+uT*.10)*min(uAsp,1.4)+lane*largo*.55*sin(u*3.1+g*1.1+uT*.12);',
    '  vec3 n=vec3(x,yc+lane*largo*cos(th),.55*sin(u*5.1+g*2.4+uT*.09)+lane*largo*sin(th)*.9);',
    '  n+=step(.93,r)*(1.-uLinea)*.16*vec3(sin(r*913.+uT*.3),sin(r*517.+uT*.21),sin(r*331.));',
    // correnti allineate: ognuna parte dal suo nome e tutte arrivano nel marchio
    '  float riga=g<.5?uRighe.x:g<1.5?uRighe.y:g<2.5?uRighe.z:uRighe.w;',
    '  float s=u*u*(3.-2.*u);',
    '  vec3 f=vec3(mix(uF.x,uF.y,u), mix(riga,uF.z,s)+lane*mix(.050,.006,s)*(1.+.35*sin(u*7.+uT*.6+g*2.))+.022*sin(u*6.5+uT*.5+g*1.4)*(1.-s), .05*lane*(1.-s));',
    '  float k=clamp(uFascio*1.45-r*.45,0.,1.); k=k*k*(3.-2.*k);',
    '  n=mix(n,f,k);',
    '  float sorte=fract(r*91.7);',
    '  float inDa=step(sorte,uPosDa.w), inA=step(sorte,uPosA.w);',
    '  vec3 da=mix(n,vec3(aDa.xy*uPosDa.z+uPosDa.xy,aDa.z*uPosDa.z),inDa), a=mix(n,vec3(aA.xy*uPosA.z+uPosA.xy,aA.z*uPosA.z),inA);',
    '  float m=clamp(uMorf*1.55-r*.55,0.,1.); m=m*m*(3.-2.*m);',
    '  float arco=sin(PI*m)*max(inDa,inA), ang=r*44.+uT*.2;',
    '  vec3 p=mix(da,a,m)+arco*vec3(cos(ang)*.20,sin(ang)*.17,sin(ang*1.7)*.4);',
    '  float forma=mix(inDa,inA,m);',
    '  p.xy+=forma*.0028*vec2(sin(uT*1.3+r*90.),cos(uT*1.1+r*70.));',
    '  float cy=cos(uRot.x),sy=sin(uRot.x),cx=cos(uRot.y),sx=sin(uRot.y);',
    '  p=vec3(p.x*cy+p.z*sy,p.y,-p.x*sy+p.z*cy); p=vec3(p.x,p.y*cx-p.z*sx,p.y*sx+p.z*cx);',
    '  float w=max(1.-p.z*.42,.25); vec2 q=p.xy/w;',
    // il puntatore apre un varco, il tocco manda un\'onda
    '  vec2 d=q-uPunta.xy; float l=length(d)+1e-4, spinta=uPunta.z*exp(-l*l*16.);',
    '  q+=d/l*spinta*.12+vec2(-d.y,d.x)/l*spinta*.045;',
    '  vec2 e=q-uOnda.xy; float ke=length(e)+1e-4, anello=uOnda.w*exp(-pow((ke-uOnda.z)*7.,2.)); q+=e/ke*anello*.12;',
    '  gl_Position=vec4(q.x/uAsp,q.y,0.,1.);',
    '  float grana=fract(r*57.31);',
    '  gl_PointSize=uPx*(.8+.8*grana*grana)*clamp(1./w,.6,2.4)*(1.+spinta+anello);',
    '  vec3 inch=vec3(.075,.07,.066), bronzo=vec3(.57,.45,.30);',
    '  vec3 c=mix(mix(tinta(g),mix(inch,bronzo,aDa.w),inDa),mix(tinta(g),mix(inch,bronzo,aA.w),inA),m);',
    '  float velo=mix(1.,mix(.05,1.,smoothstep(-.10,.70,q.x/uAsp)),uVelo*(1.-k));',
    '  velo*=mix(1.,.13+.87*smoothstep(.55,1.1,abs(q.y)),uVeloV*(1.-k));',
    '  velo*=mix(1.,smoothstep(.0,.16,u)*(1.-.5*smoothstep(.9,1.,u)),k);',
    '  float corsa=pow(.5+.5*sin(u*9.-uT*(.9+.15*g)+r*6.283),14.), sheen=pow(.5+.5*sin(th+lane*2.2),3.);',
    '  float punti=mix(mix(.10,.42,grana)*velo,mix(.30,.85,grana),forma);',
    '  float al=mix(punti,velo*(.10+.22*sheen+.42*corsa+.12*k),uLinea);',
    '  al*=uAlfa*smoothstep(0.,.16,uEntra*1.16-u)*smoothstep(.25,.5,w)*mix(1.,.7,clamp(-p.z,0.,1.));',
    '  vC=vec4(c,al);',
    '}'].join('\n');
  var FS = 'precision highp float;varying vec4 vC;uniform float uLinea;void main(){if(uLinea>.5){gl_FragColor=vC;return;}float a=smoothstep(.5,.15,length(gl_PointCoord-.5));gl_FragColor=vec4(vC.rgb,vC.a*a);}';

  var tela, gl, U = {}, bufSeme, bufFili, nIndici, bufSegno, N, NMAX, dpr, W, H, V, asp;
  function shader(tipo, src) { var s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
  function buffer(dati) { var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, dati, gl.STATIC_DRAW); return b; }

  function prepara() {
    tela = D.createElement('canvas'); tela.className = 'scena-tela'; tela.setAttribute('aria-hidden', 'true');
    gl = tela.getContext('webgl', { alpha: false, antialias: false, depth: false });
    if (!gl) return false;
    var prog = gl.createProgram(), i, g, j, k;
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FS));
    ['aSeme', 'aDa', 'aA'].forEach(function (n, i) { gl.bindAttribLocation(prog, i, n); });
    gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
    gl.useProgram(prog);
    'uLinea uT uAsp uMorf uFascio uPx uVelo uVeloV uAlfa uEntra uPosDa uPosA uRighe uF uRot uPunta uOnda'.split(' ').forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });
    var piccolo = innerWidth < 780;
    NMAX = N = piccolo ? 18000 : 42000;
    var s = new Float32Array(NMAX * 4);
    for (i = 0; i < NMAX; i++) { s[i * 4] = Math.random(); s[i * 4 + 1] = Math.floor(Math.random() * 30) / 14.5 - 1; s[i * 4 + 2] = i % 4; s[i * 4 + 3] = Math.random(); }
    bufSeme = buffer(s);
    var nf = piccolo ? 26 : 56, seg = 180, a = 0, b = 0, f = new Float32Array(nf * 4 * (seg + 1) * 4), ix = new Uint16Array(nf * 4 * seg * 2);
    for (g = 0; g < 4; g++) for (j = 0; j < nf; j++) { var caso = Math.random(); for (k = 0; k <= seg; k++) { if (k < seg) { ix[b++] = a / 4; ix[b++] = a / 4 + 1; } f[a++] = k / seg; f[a++] = j / (nf - 1) * 2 - 1; f[a++] = g; f[a++] = caso; } }
    nIndici = b; bufFili = buffer(f);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW);
    bufSegno = segno();
    gl.enableVertexAttribArray(0);
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(247 / 255, 246 / 255, 242 / 255, 1);
    D.body.insertBefore(tela, D.body.firstChild);
    tela.addEventListener('webglcontextlost', function (e) { e.preventDefault(); spegni(); });
    return true;
  }

  // Il marchio: le stesse tre linee del file SVG
  function segno() {
    var tr = [[18, 91, 50, 53, 6, 0], [82, 91, 50, 53, 6, 0], [50, 53, 50, 5, 8, 1]], d = new Float32Array(NMAX * 4);
    for (var i = 0; i < NMAX; i++) {
      var k = Math.random(), t = tr[k < .29 ? 0 : k < .58 ? 1 : 2], dx = t[2] - t[0], dy = t[3] - t[1], L = Math.sqrt(dx * dx + dy * dy);
      var c = Math.random() * 2 - 1, tondo = Math.sqrt(1 - c * c) * t[4] / 2;
      var q = t[5] ? Math.random() * (L + tondo) : Math.random() * (L + tondo) - tondo;
      d[i * 4] = (t[0] + dx / L * q - dy / L * c * t[4] / 2 - 50) / 50; d[i * 4 + 1] = (50 - t[1] - dy / L * q - dx / L * c * t[4] / 2) / 50;
      d[i * 4 + 2] = (Math.random() - .5) * .10; d[i * 4 + 3] = t[5];
    }
    return buffer(d);
  }
  // Una cifra: si scrive col carattere del sito e si raccolgono i punti dentro le lettere
  function cifra(testo) {
    var c = D.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), font = '400 300px Geist, "Helvetica Neue", Arial, sans-serif', i, j;
    x.font = font; var w = c.width = Math.ceil(x.measureText(testo).width) + 40, h = c.height = 380, px = 20;
    x.font = font;
    testo.split(/(→)/).forEach(function (p) { x.fillStyle = p === '→' ? '#f00' : '#fff'; x.fillText(p, px, 300); px += x.measureText(p).width; });
    var d = x.getImageData(0, 0, w, h).data, pt = [], x0 = w, x1 = 0, y0 = h, y1 = 0;
    for (j = 0; j < h; j++) for (i = 0; i < w; i++) { var o = (j * w + i) * 4; if (d[o + 3] > 110) { pt.push(i, j, d[o + 1] > 90 ? 0 : 1); x0 = Math.min(x0, i); x1 = Math.max(x1, i); y0 = Math.min(y0, j); y1 = Math.max(y1, j); } }
    if (!pt.length) return null;
    var out = new Float32Array(NMAX * 4), n = pt.length / 3, l = x1 - x0;
    for (i = 0; i < NMAX; i++) { var k = Math.floor(Math.random() * n) * 3; out[i * 4] = (pt[k] + Math.random() - (x0 + x1) / 2) / l * 2; out[i * 4 + 1] = ((y0 + y1) / 2 - pt[k + 1] - Math.random()) / l * 2; out[i * 4 + 2] = (Math.random() - .5) * .06; out[i * 4 + 3] = pt[k + 2]; }
    return { buf: buffer(out), h: (y1 - y0) / l * 2 };
  }
  function misura() { var barra = D.querySelector('.nav'); if (barra && vivo) html.style.setProperty('--nav-h', Math.min(110, barra.offsetHeight) + 'px'); W = html.clientWidth; V = innerHeight;
    // il foglio e' alto quanto lo schermo senza le barre del browser (100lvh): sul telefono e' piu' della parte visibile
    H = tela.clientHeight || V; asp = W / H; tela.width = Math.round(W * dpr); tela.height = Math.round(H * dpr); gl.viewport(0, 0, tela.width, tela.height); }

  /* ---------- Dove stanno le forme: seguono il loro posto nella pagina ---------- */
  var voci = [].slice.call(conv.querySelectorAll('.conv-voce')), postoSegno = conv.querySelector('.conv-segno'), postoCifra = ris.querySelector('.ris-figura'), postoCta = cta.querySelector('.cta-segno');
  var righe = [].slice.call(ris.querySelectorAll('.res')), figure = [];
  if (voci.length !== 4 || !postoSegno || !postoCifra || !postoCta || !righe.length) return;
  function mx(px) { return (px / W * 2 - 1) * asp; } function my(py) { return 1 - py / H * 2; }
  function posto(k) {
    if (k === null) return [0, 0, 1, 0];
    if (typeof k === 'number') { var c = postoCifra.getBoundingClientRect(), s = Math.min(c.width / H, c.height / H * 2 / figure[k].h); return [mx(c.left + c.width / 2), my(c.top + c.height / 2), s, 1]; }
    var r = (k === 'aree' ? postoSegno : postoCta).getBoundingClientRect(), z = Math.min(r.width, r.height) / H * 2 / 1.9;
    return [mx(r.left + r.width / 2), my(r.top + r.height / 2) - .05 * z, z, k === 'aree' ? .55 : 1];
  }
  function buf(k) { return typeof k === 'number' ? figure[k].buf : bufSegno; }

  /* ---------- Regia: ogni sezione chiede una forma, il tempo fa il resto ---------- */
  var ora = null, passa = null, fascio = 0, DURATA = 1.15;
  var scene = [['hero', hero], ['aree', conv], ['cifre', ris.closest('section')], ['cta', cta]];
  function sezione() {
    var c = V / 2, q = null;
    if (viaggio && viaggio.entra) { scene.forEach(function (s) { if (s[1] === viaggio.entra) q = s[0]; }); return q; }
    scene.forEach(function (s) { var r = s[1].getBoundingClientRect(); if (r.top <= c && r.bottom > c) q = s[0]; });
    return q;
  }
  function inVista(el) { var r = el.getBoundingClientRect(); return r.top < H && r.bottom > 0; }

  var attiva = 0, giroT = 0, giri = 0, scelto = false, entrato = false;
  function mostra(i) { attiva = i; giroT = 0; righe.forEach(function (r, k) { r.classList.toggle('attiva', k === i); }); }
  function cifre(dt, dentro) {
    if (!dentro) { if (entrato) { entrato = false; } return; }
    if (!entrato) { entrato = true; giri = 0; scelto = false; mostra(0); }
    if (scelto || giri >= righe.length) return;     // un giro solo, poi si ferma
    giroT += dt;
    if (giroT > 2.7) { giri++; mostra((attiva + 1) % righe.length); }
  }

  /* ---------- Arrivi: l'animazione parte quando la sezione e' davanti, non mentre arriva ----------
     Uscita del tutto dallo schermo si riarma, cosi' tornandoci la si rivede. */
  var chi = D.getElementById('chi-sono'), clienti = D.getElementById('clienti'), quanti = null;
  var altre = ['servizi', 'institutional', 'blog'].map(function (i) { return D.getElementById(i); });
  var arrivi = [conv, chi, clienti].concat(altre).filter(Boolean);
  function arrivate() {
    hero.classList.toggle('lontano', !inVista(hero));
    arrivi.forEach(function (s) {
      var r = s.getBoundingClientRect(), c = s.classList;
      if (r.bottom <= 0 || r.top >= V) c.remove('arrivata');
      else if (viaggio && viaggio.entra === s && eta() * viaggio.dur < RITARDO) return;
      else if (!c.contains('arrivata') && r.top < V * .62 && r.bottom > V * .4) { c.add('arrivata'); if (s === clienti) conta(); }
    });
  }
  // "25+" sale da zero; il posto che occupa resta quello del numero finale
  function conta() {
    if (!quanti) return;
    var fine = parseInt(quanti.dataset.n, 10), t0 = performance.now();
    (function passo(t) {
      var p = blocca((t - t0) / 1100);
      quanti.textContent = Math.round(fine * (1 - Math.pow(1 - p, 3))) + '+';
      if (p < 1) requestAnimationFrame(passo);
    })(t0);
  }
  function monta() {
    [chi, clienti].concat(altre).forEach(function (s) {
      var h = s && s.querySelector('h2'); if (!h) return;
      var parole = h.textContent.trim().split(/\s+/); h.textContent = '';
      parole.forEach(function (w, i) {
        var a = D.createElement('span'), b = D.createElement('span');
        a.className = 'parola'; b.textContent = w; b.style.setProperty('--i', i); a.appendChild(b);
        if (i) h.appendChild(D.createTextNode(' ')); h.appendChild(a);
        if (s === clienti && !i && /^\d+\+$/.test(w)) {
          quanti = b; b.dataset.n = w; a.style.minWidth = (a.getBoundingClientRect().width / parseFloat(getComputedStyle(h).fontSize)).toFixed(3) + 'em';
        }
      });
    });
    altre.forEach(function (s) { if (s) s.querySelectorAll('.areas > *, .related-links > *, .cases > *, .posts > *').forEach(function (e) { e.style.setProperty('--i', [].indexOf.call(e.parentNode.children, e)); }); });
    if (chi) chi.querySelectorAll('.about-text > *, .method > div').forEach(function (e) { var i = [].indexOf.call(e.parentNode.children, e); e.style.setProperty('--i', i); });
    var griglia = clienti && clienti.querySelector('.logos'); if (!griglia) return;
    clienti.querySelectorAll('.sectors > *').forEach(function (e, i) { e.style.setProperty('--i', i); });
    var luce = D.createElement('i'); luce.className = 'luce'; luce.setAttribute('aria-hidden', 'true'); luce.appendChild(D.createElement('b')); griglia.appendChild(luce);
    // ogni marchio parte sparso intorno alla griglia; arrivano a onda, in diagonale
    var tutti = griglia.querySelectorAll('.logo'), colonne = getComputedStyle(griglia).gridTemplateColumns.split(' ').length, k = innerWidth < 780 ? .45 : 1;
    tutti.forEach(function (el, i) {
      var a = i * 2.399, r = (130 + (i * 53) % 170) * k, onda = i % colonne + Math.floor(i / colonne);
      el.style.setProperty('--dx', Math.round(Math.cos(a) * r) + 'px'); el.style.setProperty('--dy', Math.round(Math.sin(a) * r) + 'px');
      el.style.setProperty('--gira', Math.round(Math.sin(i * 1.7) * 16) + 'deg'); el.style.setProperty('--onda', onda);
    });
  }

  /* ---------- Il cambio col dito o con la barra: chi esce sfuma, chi entra affiora ----------
     Dipende solo da dove si trova la sezione. Da ferma non resta nessuno stile addosso: il testo
     torna nitido. Sul telefono, dove il browser lo sa fare, ci pensa scena.css (animation-timeline),
     che lavora insieme allo scorrimento e non un fotogramma dopo. */
  var dalCss = !fine && window.CSS && CSS.supports && CSS.supports('animation-timeline: view()');
  var passiTutti = [].slice.call(D.querySelectorAll('.passo')).map(function (p) { return { el: p, figli: [].slice.call(p.children), ultimo: p === cta, mosso: false }; });
  function dolce(x) { x = blocca(x); return x * x * (3 - 2 * x); }
  function cambio() {
    if (dalCss || (viaggio && viaggio.entra)) return;
    var libero = V * .02, modulo = cta.contains(D.activeElement);
    passiTutti.forEach(function (p) {
      var r = p.el.getBoundingClientRect(), esce = 0, entra = 0;
      if (r.bottom > 0 && r.top < V) {
        if (r.top > libero) entra = r.top / V;
        else if (r.bottom < V - libero && !p.ultimo) esce = 1 - r.bottom / V;
      }
      if (p.ultimo && modulo) entra = 0;
      if (!entra && !esce) { if (p.mosso) { p.mosso = false; p.figli.forEach(function (f) { f.style.opacity = f.style.willChange = ''; }); } return; }
      var o = entra ? 1 - dolce((entra - .12) / .75) : 1 - dolce(esce / .84);
      p.figli.forEach(function (f) {
        if (!p.mosso) f.style.willChange = 'opacity';
        f.style.opacity = o.toFixed(3);
      });
      p.mosso = true;
    });
  }

  /* ---------- Disegno ---------- */
  var pt = { x: 0, y: 0, tx: 0, ty: 0, f: 0, tf: 0 }, onda = { x: 0, y: 0, t: 9 }, T = 11, nato = 0;
  function attributi(pos, b) { gl.enableVertexAttribArray(pos); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.vertexAttribPointer(pos, 4, gl.FLOAT, false, 0, 0); }
  function disegna(da, a, m, dt, fermo) {
    var e = 1 - Math.exp(-dt * 9), stretto = W < 980;
    pt.x += (pt.tx - pt.x) * e; pt.y += (pt.ty - pt.y) * e; pt.f += (pt.tf - pt.f) * e * .6; onda.t += dt;
    var sg = postoSegno.getBoundingClientRect();
    var rr = voci.map(function (v, i) { if (stretto) return my(sg.top + sg.height * (.04 + i * .15)); var r = v.getBoundingClientRect(); return my(r.top + r.height / 2); });
    var ps = posto('aree'), lista = conv.querySelector('.conv-voci').getBoundingClientRect();
    gl.uniform1f(U.uT, T); gl.uniform1f(U.uAsp, asp); gl.uniform1f(U.uMorf, m); gl.uniform1f(U.uFascio, fascio);
    gl.uniform1f(U.uPx, dpr * Math.max(1.2, H / 620));
    gl.uniform1f(U.uVelo, stretto ? 0 : 1); gl.uniform1f(U.uVeloV, stretto ? 1 : 0);
    gl.uniform1f(U.uEntra, fermo ? 1 : 1 - Math.pow(1 - blocca(nato / 1.8), 3));
    gl.uniform4fv(U.uPosDa, posto(da)); gl.uniform4fv(U.uPosA, posto(a));
    gl.uniform4fv(U.uRighe, rr); gl.uniform3f(U.uF, stretto ? asp * 1.22 : mx(lista.right + 20), ps[0], ps[1] - .06 * ps[2]);
    gl.uniform2f(U.uRot, (pt.x / asp * .12 * pt.f + Math.sin(T * .22) * .04) * (1 - fascio * .8), -pt.y * .07 * pt.f * (1 - fascio * .8));
    gl.uniform3f(U.uPunta, pt.x, pt.y, pt.f); gl.uniform4f(U.uOnda, onda.x, onda.y, onda.t * 1.6, onda.t < 2 ? Math.exp(-onda.t * 2) : 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    // i fili ci sono finche' ci sono correnti: nelle cifre e ai contatti spariscono
    var qa = a === null || a === 'aree' ? 1 : 0, qd = da === null || da === 'aree' ? 1 : 0, fili = qd + (qa - qd) * m;
    if (fili > .01) {
      gl.uniform1f(U.uLinea, 1); gl.uniform1f(U.uMorf, 0); gl.uniform4f(U.uPosDa, 0, 0, 1, -1); gl.uniform4f(U.uPosA, 0, 0, 1, -1); gl.uniform1f(U.uAlfa, fili);
      gl.disableVertexAttribArray(1); gl.disableVertexAttribArray(2); attributi(0, bufFili);
      gl.drawElements(gl.LINES, nIndici, gl.UNSIGNED_SHORT, 0);
      gl.uniform1f(U.uMorf, m); gl.uniform4fv(U.uPosDa, posto(da)); gl.uniform4fv(U.uPosA, posto(a));
    }
    gl.uniform1f(U.uLinea, 0); gl.uniform1f(U.uAlfa, Math.min(1.5, Math.sqrt(NMAX / N)));
    attributi(0, bufSeme); attributi(1, buf(da === null ? 'aree' : da)); attributi(2, buf(a === null ? 'aree' : a));
    gl.drawArrays(gl.POINTS, 0, N);
  }

  // Dove c'e' da leggere il fondo si spegne piano, invece di essere tagliato dal bordo di una sezione
  var luceFondo = 1;
  function fondo(dove, dt) {
    if (!fine) return 1;
    var meta = !dove || (dove === 'cta' && W < 981) ? 0 : 1, prima = luceFondo;
    if (meta > prima && viaggio && viaggio.entra && eta() * viaggio.dur < .36) return prima;   // prima esce chi c'era
    luceFondo = meta > prima ? Math.min(1, prima + dt / .7) : Math.max(0, prima - dt / .38);
    if (luceFondo !== prima) tela.style.opacity = dolce(luceFondo).toFixed(3);
    return luceFondo;
  }

  /* Dove c'e' solo testo non c'e' niente da disegnare: il giro si ferma, e il passaggio lo porta
     avanti la scheda grafica da sola. Lo risvegliano lo scorrimento, un gesto, o i tempi di sfuma(). */
  var vivo = false, sveglio = false, ultimo = 0, visti = 0, lenti = 0;
  function sveglia() { if (!vivo || sveglio) return; sveglio = true; visti = lenti = 0; ultimo = performance.now(); requestAnimationFrame(giro); }
  function giro(t) {
    if (!vivo) { sveglio = false; return; }
    var ancora = false;
    try { ancora = quadro(t); } finally { if (ancora) requestAnimationFrame(giro); else sveglio = false; }
  }
  function quadro(t) {   // true se serve anche il prossimo fotogramma
    var vero = Math.max(0, t - ultimo) / 1000, dt = Math.min(.05, vero); ultimo = t;
    muovi(vero); arrivate(); cambio();
    var dove = sezione();
    cifre(dt, dove === 'cifre');
    if (dove) {
      var vuole = dove === 'hero' ? null : dove === 'aree' ? 'aree' : dove === 'cta' ? 'cta' : attiva;
      var meta = dove === 'aree' ? 1 : 0;
      fascio += Math.max(-dt / 1.0, Math.min(dt / 1.0, meta - fascio));
      if (passa) { passa.t += dt / DURATA * (passa.a !== vuole ? 3 : 1); if (passa.t >= 1) { ora = passa.a; passa = null; } }
      // ai contatti il marchio affiora gia' composto: i granelli non attraversano il testo
      if (vuole === 'cta' && ora !== 'cta' && fine) { ora = 'cta'; passa = null; luceFondo = 0; tela.style.opacity = 0; }
      if (!passa && ora !== vuole) passa = { da: ora, a: vuole, t: 0 };
    }
    if (!fondo(dove, dt) || !(inVista(hero) || inVista(conv) || inVista(ris) || inVista(cta))) { visti = lenti = 0; return !!(viaggio && !viaggio.entra) || (fine && (!!dove || luceFondo > 0)); }
    T += dt; nato += dt;
    // Se la scheda grafica fatica si tolgono granelli, non fluidita'.
    // Prima di disegnare: cambiare misura svuota la tela, e dopo resterebbe nera per un fotogramma
    if (vero < .25) { visti++; if (vero > .022) lenti++; }
    if (visti >= 40) { if (lenti > 16 && N > 9000) { N = Math.max(9000, Math.floor(N * .65)); if (dpr > 1) { dpr = Math.max(1, dpr * .8); misura(); } } visti = lenti = 0; }
    if (passa) disegna(passa.da, passa.a, blocca(passa.t), dt); else disegna(ora, ora, 1, dt);
    return true;
  }
  function spegni() { vivo = false; posa(); viaggio = null; html.classList.remove('sfuma'); passiTutti.forEach(function (p) { p.figli.forEach(function (f) { f.style.opacity = f.style.willChange = ''; }); }); html.classList.remove('viva'); html.classList.add('ferma'); if (tela) tela.style.display = 'none'; }

  /* ---------- Uno scorrimento, una sezione ----------
     Rotella e trackpad: un gesto porta alla sezione dopo. Se una sezione e' piu' alta
     dello schermo prima la si scorre tutta, normalmente. Col dito ci pensa il CSS
     (scroll-snap). Barra laterale, Tab, ancore e zoom restano quelli del browser. */
  function passi() {
    var fine = html.scrollHeight - innerHeight, y = scrollY;
    return [].slice.call(D.querySelectorAll('.passo')).map(function (p, i) {
      var r = p.getBoundingClientRect(), su = i ? Math.min(fine, Math.round(r.top + y - (viaggio && viaggio.esce === p ? spostata(p) : 0))) : 0, h = r.height - innerHeight;
      return { su: su, giu: h > 12 ? Math.min(fine, Math.round(su + h)) : su };
    }).concat([{ su: fine, giu: fine }]);
  }
  /* Due modi di muoversi.
     SCORRE: pochi pixel dentro una sezione alta, o il piede della pagina. Scorrimento vero.
     SFUMA: da una sezione all'altra. Spostare una schermata intera sembrava spostare un masso, a
     qualunque velocita'. Qui la pagina e' gia' arrivata al primo fotogramma; la sezione di prima
     resta dov'era, si scioglie riga per riga, e quella nuova affiora dalla stessa parte. Ogni pezzo
     fa pochi pixel, e li muove la scheda grafica (Web Animations), non questo script. */
  var viaggio = null, RITARDO = .11;
  var STRATI = '.eyebrow,h1,h2,.hero-foot,.stats,.hero-proof,.conv-voce,.conv-fine,.head>p,.head>.ctas,.about-text,.method,.logos,.sectors,.ris-figura,.res,.area,.related-links,.case,.press,.post,.cta-intro>p,.cta-intro>.link,.cta-segno,.form,.mod';
  function strati(sez, verso) { var l = [].slice.call(sez.querySelectorAll(STRATI)); return verso > 0 ? l : l.reverse(); }
  function posa() {   // fine del passaggio: via ogni stile, il testo torna nitido
    if (!viaggio || !viaggio.entra) return;
    viaggio.esce.style.transform = viaggio.esce.style.pointerEvents = '';
    viaggio.moti.forEach(function (m) { m.cancel(); });
    if (arrivi.indexOf(viaggio.esce) >= 0) { if (!inVista(viaggio.esce)) viaggio.esce.classList.remove('arrivata'); strati(viaggio.esce, 1).forEach(function (e) { e.style.animation = ''; }); }
  }
  function sfuma(y, esce, entra, verso) {
    var da = scrollY, moti = [], giu = strati(esce, verso), passo = Math.min(16, 100 / giu.length);
    // chi esce fa presto e chi entra parte subito dietro: niente attimo vuoto in mezzo, niente testi uno sull'altro
    var attesa = RITARDO * 1000; passo = Math.min(6, 50 / giu.length);
    posa();
    // da fuori schermo puo' restarle addosso un'opacita' zero (cambio): a dissolvenza finita sparirebbe
    passiTutti.forEach(function (p) { if (p.el === entra) { p.mosso = false; p.figli.forEach(function (f) { f.style.opacity = f.style.willChange = ''; }); } });
    // un'entrata gia' finita ma ancora attaccata al pezzo lo terrebbe fuori dalla scheda grafica
    giu.concat(strati(entra, verso)).forEach(function (e) { e.getAnimations().forEach(function (a) { if (a.playState === 'finished') a.cancel(); }); });
    if (arrivi.indexOf(esce) >= 0) giu.forEach(function (e) { e.style.animation = 'none'; });   // posa() lo rimette, a sezione ormai fuori
    scrollTo({ top: y, behavior: 'instant' });
    esce.style.transform = 'translate3d(0,' + (scrollY - da) + 'px,0)'; esce.style.pointerEvents = 'none';
    giu.forEach(function (e, i) {
      var o = { delay: i * passo, fill: 'forwards' };
      moti.push(e.animate({ opacity: 0 }, Object.assign({ duration: 240, easing: 'cubic-bezier(.2,.2,.6,1)' }, o)));
      moti.push(e.animate({ transform: 'translate3d(0,' + -verso * (44 + i * 5) + 'px,0)' }, Object.assign({ duration: 480, easing: 'cubic-bezier(.3,.25,.7,.75)' }, o)));
    });
    // e con loro i filetti e i bordi dei contenitori, che altrimenti resterebbero fermi sopra la sezione nuova
    [].forEach.call(esce.children, function (e) { moti.push(e.animate({ opacity: 0 }, { duration: 290, fill: 'forwards', easing: 'cubic-bezier(.6,0,.9,.6)' })); });
    [].forEach.call(entra.children, function (e) {
      moti.push(e.animate({ opacity: [0, 1] }, { duration: 520, delay: attesa, fill: 'backwards', easing: 'cubic-bezier(.25,.25,.5,1)' }));
      moti.push(e.animate({ transform: ['translate3d(0,' + verso * 64 + 'px,0)', 'none'] }, { duration: 1050, delay: attesa, fill: 'backwards', easing: 'cubic-bezier(.16,.8,.24,1)' }));
    });
    // le sezioni senza un'entrata loro arrivano comunque a strati, non in un pezzo
    if (arrivi.indexOf(entra) < 0) strati(entra, verso).forEach(function (e, i) {
      moti.push(e.animate({ transform: ['translate3d(0,' + verso * (10 + i * 9) + 'px,0)', 'none'] }, { duration: 1050, delay: attesa, fill: 'backwards', easing: 'cubic-bezier(.16,.8,.24,1)' }));
    });
    viaggio = { meta: y, t0: performance.now(), dur: 1.3, esce: esce, entra: entra, moti: moti };
    if (entra === cta) alModulo = viaggio.t0;
    // il movimento va da solo sulla scheda grafica: qui ci si sveglia solo quando c'e' da decidere
    [RITARDO, viaggio.dur * .6, viaggio.dur].forEach(function (q) { setTimeout(sveglia, q * 1000 + 8); });
  }
  function dentro(y) {   // quale sezione riempie lo schermo quando la pagina e' a questa altezza
    var q = passiTutti[0].el, d = scrollY;
    passiTutti.forEach(function (p) { var r = p.el.getBoundingClientRect(), su = r.top + d - (viaggio && viaggio.esce === p.el ? spostata(p.el) : 0); if (su <= y + V * .45) q = p.el; });
    return q;
  }
  // il browser riscrive il valore con uno spazio dopo la virgola: senza \s* risultava sempre zero, e si scambiavano le sezioni
  function spostata(el) { var m = /,\s*(-?[\d.]+)px/.exec(el.style.transform); return m ? +m[1] : 0; }
  function vai(y) {
    var da = viaggio ? viaggio.meta : scrollY, quanto = Math.abs(y - da);
    if (quanto < 1) { if (viaggio && !viaggio.entra) viaggio = null; return; }
    var esce = dentro(da), entra = dentro(y);
    if (esce !== entra && fine && esce.animate) return sfuma(y, esce, entra, y > da ? 1 : -1);
    posa();
    viaggio = { da: scrollY, meta: y, t: 0, dur: Math.min(1, .6 + .5 * quanto / innerHeight) }; sveglia();
  }
  function eta() { return viaggio.entra ? (performance.now() - viaggio.t0) / 1000 / viaggio.dur : viaggio.t; }   // 0..1
  function muovi(dt) {
    if (!viaggio) return;
    if (viaggio.entra) viaggio.t = eta(); else viaggio.t += Math.min(dt, .07) / viaggio.dur;
    if (!viaggio.entra) scrollTo({ top: viaggio.da + (viaggio.meta - viaggio.da) * dolce(Math.pow(blocca(viaggio.t), .7)), behavior: 'instant' });
    if (viaggio.t >= 1) { var poi = viaggio.poi; posa(); viaggio = null; if (poi) avanza(poi, 0); }
    else if (viaggio.poi && viaggio.entra && !inCorsa()) avanza(viaggio.poi, 0);
  }
  function inCorsa() { return viaggio && eta() < (viaggio.entra ? .6 : .86); }

  /* Il modulo e' l'arrivo: una rotella che gira ancora non deve scavalcarlo e finire al piede.
     Al piede si va solo con un gesto nuovo, a modulo fermo e dopo una pausa vera. */
  var alModulo = -1e4;
  function fermaQui(pausa) {
    if (viaggio && viaggio.entra === cta) return true;
    var p = passi()[passiTutti.length - 1]; if ((viaggio ? viaggio.meta : scrollY) < p.giu - 4 || scrollY > p.giu + 4) return false;
    return pausa < 450 || performance.now() - alModulo < 2000;
  }

  // Ritorna true se il gesto e' stato preso in carico
  function avanza(verso, quanto) {
    var y = viaggio ? viaggio.meta : scrollY, ps = passi(), i;
    for (i = 0; i < ps.length; i++) {
      var p = ps[i];
      if (p.giu > p.su && (verso > 0 ? y >= p.su - 2 && y < p.giu - 2 : y > p.su + 2 && y <= p.giu + 2)) {
        if (!quanto || (verso > 0 ? y + quanto <= p.giu : y + quanto >= p.su)) return false;  // c'e' ancora da leggere qui
        vai(verso > 0 ? p.giu : p.su); return true;
      }
    }
    if (verso > 0) { for (i = 0; i < ps.length; i++) if (ps[i].su > y + 4) { vai(ps[i].su); return true; } }
    else for (i = ps.length - 1; i >= 0; i--) if (ps[i].giu < y - 4) { vai(ps[i].giu); return true; }
    return true;
  }
  function gesti() {
    var ultimoT = 0, ultimoD = 0, preso = false;
    function occupato() { return D.querySelector('.nav.open, .has-mega.open'); }
    addEventListener('wheel', function (e) {
      if (!vivo || e.ctrlKey || e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || occupato()) return;
      if (e.target.closest && e.target.closest('textarea,select,.mega')) return;
      var d = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? innerHeight : 1), a = Math.abs(d), t = e.timeStamp;
      if (!a) return;
      // nuovo gesto: una pausa vera, una spinta piu' forte, o gli scatti tutti uguali di una rotella.
      // Un trackpad che cala dopo un intoppo e' ancora la coda di prima.
      var buco = t - ultimoT, cala = a < ultimoD, nuovo = buco > 700 || (buco > 380 && !cala) || (buco > 130 && (a > ultimoD * 1.2 + 2 || (a === ultimoD && a >= 20))) || a > ultimoD * 1.5 + 8 || (a >= 60 && a === ultimoD);
      ultimoT = t; ultimoD = a;
      if (d > 0 && fermaQui(buco)) { e.preventDefault(); preso = true; return; }
      if (inCorsa()) {   // un secondo gesto staccato dal primo si mette in fila, non si perde
        e.preventDefault(); if (buco > 250 && a >= 40 && !cala && eta() > .15) viaggio.poi = d > 0 ? 1 : -1; return;
      }
      if (preso && !nuovo) { e.preventDefault(); return; }   // coda d'inerzia del trackpad
      preso = avanza(d > 0 ? 1 : -1, d);
      if (preso) e.preventDefault();
    }, { passive: false });
    addEventListener('keydown', function (e) {
      if (!vivo || e.ctrlKey || e.metaKey || e.altKey || occupato() || (e.target !== D.body && e.target.closest('a,button,input,select,textarea,summary'))) return;
      var v = e.key === 'ArrowDown' || e.key === 'PageDown' || (e.key === ' ' && !e.shiftKey) ? 1 : e.key === 'ArrowUp' || e.key === 'PageUp' || e.key === ' ' ? -1 : 0;
      if (!v) return;
      if (v > 0 && fermaQui(e.repeat ? 0 : 1e4)) { e.preventDefault(); return; }
      if (inCorsa()) { e.preventDefault(); if (!e.repeat) viaggio.poi = v; } else if (avanza(v, 0)) e.preventDefault();
    });
    addEventListener('pointerdown', function (e) { if (viaggio && (!viaggio.entra || e.clientX >= html.clientWidth)) { posa(); viaggio = null; } }, { passive: true });
    // Il menu porta alla sezione nello stesso modo, senza attraversare tutta la pagina
    D.addEventListener('click', function (e) {
      var l = e.target.closest && e.target.closest('a[href^="#"]'); if (!l || !vivo || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey) return;
      var m = D.getElementById(l.getAttribute('href').slice(1)); if (!m || !m.classList.contains('passo')) return;
      var i = passiTutti.map(function (p) { return p.el; }).indexOf(m), p = passi()[i]; if (!p) return;
      e.preventDefault(); if (location.hash !== '#' + m.id) history.pushState(null, '', '#' + m.id);
      vai(p.su); m.setAttribute('tabindex', '-1'); m.focus({ preventScroll: true });
    });
  }

  function interazioni() {
    if (fine) {
      addEventListener('pointermove', function (e) { pt.tx = mx(e.clientX); pt.ty = my(e.clientY); pt.tf = 1; }, { passive: true });
      D.addEventListener('mouseleave', function () { pt.tf = 0; });
      gesti();
    }
    addEventListener('pointerdown', function (e) { if (!e.target.closest('a,button,input,select,textarea,label,.res')) onda = { x: mx(e.clientX), y: my(e.clientY), t: 0 }; }, { passive: true });
    // una risposta data nel modulo: un'onda attraversa il marchio accanto
    D.addEventListener('modulo:passo', function () { var r = postoCta.getBoundingClientRect(); if (r.width) onda = { x: mx(r.left + r.width / 2), y: my(r.top + r.height / 2), t: 0 }; });
    righe.forEach(function (r, i) { ['pointerenter', 'click'].forEach(function (ev) { r.addEventListener(ev, function (e) { if (ev === 'pointerenter' && e.pointerType !== 'mouse') return; if (viaggio) return; scelto = true; if (attiva !== i) mostra(i); }); }); });
  }

  // Le immagini si scaricano e si decodificano a pagina ferma, non mentre ci si arriva sopra
  function prepara_immagini() {
    if (navigator.connection && navigator.connection.saveData) return;
    var fila = [].slice.call(D.querySelectorAll('main img[loading="lazy"]')), calma = window.requestIdleCallback || function (f) { setTimeout(f, 60); };
    function una() {
      var im = fila.shift(); if (!im) return;
      im.loading = 'eager';
      (im.decode ? im.decode() : Promise.resolve()).catch(function () {}).then(function () { calma(una); });
    }
    function via() { calma(una); }
    if (D.readyState === 'complete') via(); else addEventListener('load', via);
  }

  function accendi() {
    clearTimeout(window.__scena); html.classList.remove('ferma'); html.classList.add('viva');
    vivo = true; nato = 0; if (fine) html.classList.add('sfuma'); misura(); interazioni(); monta(); mostra(0);
    addEventListener('resize', function () { V = innerHeight; if (html.clientWidth !== W || Math.abs((tela.clientHeight || V) - H) > 2 || fine) misura(); }, { passive: true });
    var testi = righe.map(function (r) { return r.querySelector('.fig').getAttribute('aria-label').replace(/\s/g, ''); });
    function scrivi() { var f = testi.map(cifra); if (f.every(Boolean)) figure = f; else spegni(); }
    scrivi();
    if (D.fonts && D.fonts.load) D.fonts.load('400 300px Geist', '0123456789+%→').then(function () { if (vivo) scrivi(); }, function () {});
    // Chi arriva con un'ancora va riportato al punto giusto: le altezze sono cambiate
    if (location.hash.length > 1) { var m = D.getElementById(location.hash.slice(1)); if (m) m.scrollIntoView({ behavior: 'instant' }); }
    ['scroll', 'resize', 'load'].forEach(function (n) { addEventListener(n, sveglia, { passive: true }); });
    sveglia();
    prepara_immagini();
  }

  dpr = Math.min(devicePixelRatio || 1, innerWidth < 780 ? 1.75 : 1.5);
  var pronta = false;
  try { pronta = prepara(); } catch (e) { pronta = false; }
  if (!pronta) { clearTimeout(window.__scena); html.classList.remove('viva'); html.classList.add('ferma', 'senza-gl'); if (tela && tela.parentNode) tela.remove(); return; }
  if (ridotto) {
    // Chi ha chiesto meno movimento vede un'immagine ferma nell'apertura, e un bottone se cambia idea
    html.classList.add('ferma', 'chiesto');
    var ferma = function () { if (!vivo) { misura(); disegna(null, null, 1, 0, true); } };
    ferma(); addEventListener('resize', ferma, { passive: true });
    var b = D.querySelector('.accendi-moto');
    if (b) b.addEventListener('click', function () { html.classList.add('moto'); html.classList.remove('chiesto'); accendi(); });
  } else accendi();
})();
