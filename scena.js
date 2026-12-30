/* La scena della home.

   Un solo canvas WebGL, fisso dietro la pagina. Le sezioni chiare sono opache e lo
   coprono; quelle scure (.scuro) sono finestre che lo lasciano vedere. Le stesse
   particelle fanno tutta la storia:
     1. quattro correnti aggrovigliate: marketing, dati, vendite, strategia;
     2. scorrendo si ordinano, una alla volta;
     3. convergono nel marchio;
     4. nei risultati compongono le cifre;
     5. ai contatti tornano marchio.
   Le posizioni si calcolano tutte nella scheda grafica: da qui partono solo pochi numeri.

   Senza WebGL, senza JavaScript o con "riduci movimento" la pagina resta leggibile:
   le stesse informazioni in elenco, su un'immagine ferma. */
(function () {
  'use strict';
  var html = document.documentElement;
  var conv = document.querySelector('.conv'), ris = document.querySelector('.results'), cta = document.querySelector('.cta'), hero = document.querySelector('.hero');
  if (!conv || !ris || !cta || !hero) return;

  var ridotto = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  function blocca(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function tratto(x, a, b) { x = blocca((x - a) / (b - a)); return x * x * (3 - 2 * x); }

  /* ---------- Barra del menu: chiara sullo scuro, scura sul chiaro ---------- */
  var nav = document.querySelector('.nav'), scuri = [].slice.call(document.querySelectorAll('.scuro')), luceAperta = false;
  function tintaNav() {
    var su = scuri.some(function (s) { var r = s.getBoundingClientRect(); return r.top <= 40 && r.bottom > 40; });
    if (conv.getBoundingClientRect().top <= 40 && luceAperta && conv.getBoundingClientRect().bottom > 40) su = false;
    if (window.scrollY < 10) su = true;
    nav.classList.toggle('su-scuro', su);
  }

  /* ---------- Shader ---------- */
  var VS = [
    'attribute vec4 aSeme;',            // u lungo il filo, posto nel nastro, corrente 0-3, caso
    'attribute vec4 aDa; attribute vec4 aA;', // forma di partenza e di arrivo: xyz + tono
    'precision highp float;uniform float uLinea,uT,uAsp,uCaos,uMorf,uDaForma,uFoc,uFocQ,uPx,uVelo,uVeloV,uAlfa,uEntra,uPersi;',
    'uniform vec4 uPosDa,uPosA;',       // spostamento xy, scala, pulsazione
    'uniform vec2 uRot; uniform vec3 uPunta; uniform vec4 uOnda;',
    'varying vec4 vC;',
    'const float PI=3.14159265;',
    'vec3 tinta(float g){',
    '  vec3 c0=vec3(.957,.945,.918),c1=vec3(.80,.72,.61),c2=vec3(.78,.64,.45),c3=vec3(.60,.47,.32);',
    '  return g<.5?c0:g<1.5?c1:g<2.5?c2:c3; }',
    'void main(){',
    '  float g=aSeme.z, r=aSeme.w, lane=aSeme.y;',
    '  float u=mix(fract(aSeme.x+uT*(.010+.004*g)),aSeme.x,uLinea);',
    '  float foc=uFocQ*(1.-clamp(abs(g-uFoc),0.,1.));',
    '  float a=uCaos;',
    // il nastro: un fascio di fili che si torce nello spazio
    '  float th=u*(3.5+g*.8)+uT*.16+g*1.7;',
    '  float largo=mix(.10+.18*foc, .05+.34*pow(.5+.5*sin(u*5.2+g*2.1+uT*.13),1.6), a);',
    '  float yo=(1.5-g)*.40*(1.+.5*uFocQ)+.035*sin(u*7.+uT*.45+g*1.3)+(u-.5)*.55*(1.-uFocQ);',
    '  yo-=(1.5-uFoc)*.60*uFocQ+.40*uFocQ;',
    '  float yc=.46*sin(u*4.4+g*1.9+uT*.11)+.30*sin(u*8.7-g*2.3+uT*.17)+.05;',
    '  float x=mix(-1.35,1.35,u)*uAsp+a*.20*sin(u*6.6+g*1.35+uT*.10)*min(uAsp,1.4)+a*lane*largo*.55*sin(u*3.1+g*1.1+uT*.12);',
    '  float torsione=mix(.55+.35*sin(u*4.+g+uT*.2),cos(th),a);',
    '  vec3 n=vec3(x, mix(yo,yc,a)+lane*largo*torsione, a*.55*sin(u*5.1+g*2.4+uT*.09)+lane*largo*sin(th)*.9);',
    '  float sciolto=step(.93,r)*(1.-uLinea);',     // qualche granello fuori dal fascio
    '  n+=sciolto*.16*vec3(sin(r*913.+uT*.3),sin(r*517.+uT*.21),sin(r*331.));',
    '  vec3 fDa=vec3(aDa.xy*uPosDa.z+uPosDa.xy,aDa.z), fA=vec3(aA.xy*uPosA.z+uPosA.xy,aA.z);',
    '  vec3 da=mix(n,fDa,uDaForma);',
    // ogni granello parte quando tocca a lui
    '  float m=clamp(uMorf*1.7-r*.7,0.,1.); m=m*m*(3.-2.*m);',
    '  float arco=sin(PI*m);',
    '  vec3 p=mix(da,fA,m);',
    '  float ang=r*6.283*7.+uT*.2;',
    '  p+=arco*vec3(cos(ang)*.30,sin(ang)*.24,sin(ang*1.7)*.55);',
    '  p.xy+=uPersi*vec2(cos(ang),sin(ang))*(.4+r);',
    '  float inForma=max(m,uDaForma*(1.-m));',
    '  p.xy+=inForma*.0035*vec2(sin(uT*1.3+r*90.),cos(uT*1.1+r*70.));',
    // rotazione lenta col puntatore
    '  float cy=cos(uRot.x),sy=sin(uRot.x),cx=cos(uRot.y),sx=sin(uRot.y);',
    '  p=vec3(p.x*cy+p.z*sy,p.y,-p.x*sy+p.z*cy); p=vec3(p.x,p.y*cx-p.z*sx,p.y*sx+p.z*cx);',
    '  float w=max(1.-p.z*.42,.25); vec2 q=p.xy/w;',
    // il puntatore apre un varco, il tocco manda un\'onda
    '  vec2 d=q-uPunta.xy; float l=length(d)+1e-4; float spinta=uPunta.z*exp(-l*l*14.);',
    '  q+=d/l*spinta*.13; q+=vec2(-d.y,d.x)/l*spinta*.05;',
    '  vec2 e=q-uOnda.xy; float k=length(e)+1e-4; float anello=uOnda.w*exp(-pow((k-uOnda.z)*7.,2.)); q+=e/k*anello*.14;',
    '  gl_Position=vec4(q.x/uAsp,q.y,0.,1.);',
    '  float grana=fract(r*57.31);',
    '  float vicino=clamp(1./w,.6,2.6);',
    '  gl_PointSize=uPx*(.75+.9*grana*grana+.5*foc)*vicino*(1.+1.2*spinta+1.6*anello);',
    '  vec3 cN=tinta(g)*(1.-.25*step(.5,foc)); cN=mix(cN,vec3(.96,.86,.69),foc*.55);',
    '  vec3 avorio=vec3(.957,.945,.918),bronzo=vec3(.86,.68,.45);',
    '  vec3 cDa=mix(cN,mix(avorio,bronzo,aDa.w),uDaForma), cA=mix(avorio,bronzo,aA.w);',
    '  vec3 c=mix(cDa,cA,m);',
    '  float al=mix(.15,.62,grana)*(1.-.80*uFocQ*(1.-step(.01,foc)))*(1.+.7*foc);',
    '  al*=mix(1.,.80+.75*pow(.5+.5*sin(p.y*5.-uT*1.8),6.),inForma*uPosA.w);',
    // dove c\'e\' testo la corrente si abbassa
    '  float velo=mix(1.,mix(.10,1.,smoothstep(-.15,.75,q.x/uAsp)),uVelo);',
    '  velo*=mix(1.,.15+.85*smoothstep(.60,1.10,abs(q.y+.05)),uVeloV);',
    '  al*=velo*uAlfa*smoothstep(0.,.18,uEntra*1.2-aSeme.x*.9-.1*r+.0);',
    // i fili: sottili, con impulsi di luce che corrono lungo la corrente
    '  float corsa=pow(.5+.5*sin(u*9.-uT*(.7+.15*g)+r*6.283),14.);',
    '  float sheen=pow(.5+.5*sin(th*1.0+lane*2.2),3.);',
    '  al=mix(al,velo*uAlfa*(.10+.26*sheen+.55*corsa)*(1.+.9*foc)*(1.-.86*uFocQ*(1.-step(.01,foc)))*smoothstep(0.,.12,uEntra*1.15-u),uLinea);',
    '  al*=smoothstep(.25,.5,w)*mix(1.,.75,clamp(-p.z,0.,1.));',
    '  vC=vec4(c+anello*.4,al);',
    '}'].join('\n');
  var FS = 'precision highp float;varying vec4 vC;uniform float uLinea;void main(){if(uLinea>.5){gl_FragColor=vC;return;}vec2 d=gl_PointCoord-.5;float a=smoothstep(.5,.12,length(d));gl_FragColor=vec4(vC.rgb,vC.a*a);}';

  var tela, gl, prog, U = {}, bufSeme, bufFili, bufIndici, nIndici, forme = {}, N, NMAX, dpr, W, H, asp;

  function shader(tipo, src) {
    var s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }
  function buffer(dati) { var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, dati, gl.STATIC_DRAW); return b; }

  function prepara() {
    tela = document.createElement('canvas');
    tela.className = 'scena-tela'; tela.setAttribute('aria-hidden', 'true');
    gl = tela.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' });
    if (!gl) return false;
    prog = gl.createProgram();
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FS));
    ['aSeme', 'aDa', 'aA'].forEach(function (n, i) { gl.bindAttribLocation(prog, i, n); });
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
    gl.useProgram(prog);
    'uLinea uT uAsp uCaos uMorf uDaForma uFoc uFocQ uPx uVelo uVeloV uAlfa uEntra uPersi uPosDa uPosA uRot uPunta uOnda'.split(' ').forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });
    NMAX = N = window.innerWidth < 780 ? 34000 : 84000;
    var s = new Float32Array(NMAX * 4), FILI = 30;
    for (var i = 0; i < NMAX; i++) {
      s[i * 4] = Math.random();
      s[i * 4 + 1] = (Math.floor(Math.random() * FILI) / (FILI - 1)) * 2 - 1;
      s[i * 4 + 2] = i % 4; s[i * 4 + 3] = Math.random();
    }
    bufSeme = buffer(s);
    // I fili continui: stessa formula, disegnata a linee invece che a granelli
    var nf = window.innerWidth < 780 ? 30 : 64, seg = 200, f = new Float32Array(nf * 4 * (seg + 1) * 4), ix = new Uint16Array(nf * 4 * seg * 2), a = 0, b = 0;
    for (var g = 0; g < 4; g++) for (var j = 0; j < nf; j++) {
      var caso = Math.random();
      for (var k = 0; k <= seg; k++) {
        if (k < seg) { ix[b++] = a / 4; ix[b++] = a / 4 + 1; }
        f[a++] = k / seg; f[a++] = j / (nf - 1) * 2 - 1; f[a++] = g; f[a++] = caso;
      }
    }
    nIndici = b; bufFili = buffer(f);
    bufIndici = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bufIndici); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW);
    for (i = 0; i < 3; i++) gl.enableVertexAttribArray(i);
    forme.segno = segno();
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    gl.clearColor(14 / 255, 13 / 255, 12 / 255, 1);
    document.body.insertBefore(tela, document.body.firstChild);
    tela.addEventListener('webglcontextlost', function (e) { e.preventDefault(); spegni(); });
    return true;
  }

  // Il marchio: le stesse tre linee del file SVG, disegnate a fili come le correnti
  function segno() {
    var tr = [[18, 91, 50, 53, 6, 0], [82, 91, 50, 53, 6, 0], [50, 53, 50, 5, 8, 1]], d = new Float32Array(NMAX * 4);
    var peso = [.29, .58, 1];
    for (var i = 0; i < NMAX; i++) {
      var k = Math.random(), t = tr[k < peso[0] ? 0 : k < peso[1] ? 1 : 2];
      var dx = t[2] - t[0], dy = t[3] - t[1], L = Math.sqrt(dx * dx + dy * dy), nx = -dy / L, ny = dx / L;
      var c = Math.round((Math.random() * 2 - 1) * 5) / 5, tondo = Math.sqrt(1 - c * c) * t[4] / 2;
      var q = t[5] ? Math.random() * (L + tondo) : Math.random() * (L + tondo) - tondo; // niente doppio strato sul vertice
      var x = t[0] + dx / L * q + nx * c * t[4] / 2, y = t[1] + dy / L * q + ny * c * t[4] / 2;
      d[i * 4] = (x - 50) / 50; d[i * 4 + 1] = (50 - y) / 50;
      d[i * 4 + 2] = (Math.random() - .5) * .10; d[i * 4 + 3] = t[5];
    }
    return { buf: buffer(d), w: 1.4, h: 1.8 };
  }

  // Una cifra: si scrive con il carattere del sito e si raccolgono i punti dentro le lettere
  function cifra(testo) {
    var c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), pz = 300;
    var font = '300 ' + pz + 'px Geist, "Helvetica Neue", Arial, sans-serif';
    x.font = font; if ('letterSpacing' in x) x.letterSpacing = '-10px';
    var w = Math.ceil(x.measureText(testo).width) + 40, h = 380;
    c.width = w; c.height = h; x.font = font; if ('letterSpacing' in x) x.letterSpacing = '-10px';
    x.textBaseline = 'alphabetic';
    var px = 20, i, j;
    testo.split(/(→)/).forEach(function (p) {
      x.fillStyle = p === '→' ? '#f00' : '#fff'; x.fillText(p, px, 300); px += x.measureText(p).width;
    });
    var d = x.getImageData(0, 0, w, h).data, punti = [], minX = w, maxX = 0;
    for (j = 0; j < h; j++) for (i = 0; i < w; i++) { var o = (j * w + i) * 4; if (d[o + 3] > 110) { punti.push(i, j, d[o + 1] > 90 ? 0 : 1); if (i < minX) minX = i; if (i > maxX) maxX = i; } }
    var out = new Float32Array(NMAX * 4), n = punti.length / 3, larg = maxX - minX, cx = (minX + maxX) / 2;
    if (!n) return null;
    for (i = 0; i < NMAX; i++) {
      var k = Math.floor(Math.random() * n) * 3;
      out[i * 4] = (punti[k] + Math.random() - cx) / larg * 2;
      out[i * 4 + 1] = (193 - punti[k + 1] - Math.random()) / larg * 2;
      out[i * 4 + 2] = (Math.random() - .5) * .07; out[i * 4 + 3] = punti[k + 2];
    }
    return { buf: buffer(out), w: 2, h: 215 / larg * 2 };
  }

  function misura() {
    W = html.clientWidth; H = window.innerHeight; asp = W / H;
    tela.width = Math.round(W * dpr); tela.height = Math.round(H * dpr);
    gl.viewport(0, 0, tela.width, tela.height);
  }

  /* ---------- Regia: dallo scorrimento ai numeri per lo shader ---------- */
  var voci = [].slice.call(conv.querySelectorAll('.conv-voce')), fineConv = conv.querySelector('.conv-fine'), luce = conv.querySelector('.conv-luce');
  var righe = [].slice.call(ris.querySelectorAll('.res')), figure = [], intro = cta.querySelector('.cta-intro');
  var st = { conv: 0, ris: 0, cta: 0 }, primo = true, scena = 'A';

  function avanz(el) { var r = el.getBoundingClientRect(); return -r.top / Math.max(1, r.height - H); }

  function regia(dt) {
    var rc = conv.getBoundingClientRect(), rr = ris.getBoundingClientRect(), sez = ris.closest('section').getBoundingClientRect(), rt = cta.getBoundingClientRect();
    var nuova = rt.top < H ? 'C' : (sez.top < H && sez.bottom > 0) ? 'R' : 'A';
    var visibile = nuova !== 'A' || rc.bottom > 0;
    var obConv = -rc.top / (rc.height - H), obRis = -rr.top / (rr.height - H), obCta = 1 - rt.top / H;
    var molla = primo || nuova !== scena ? 1 : 1 - Math.exp(-dt * 7);
    st.conv += (obConv - st.conv) * molla; st.ris += (obRis - st.ris) * molla; st.cta += (obCta - st.cta) * molla;
    scena = nuova; primo = false;
    if (nuova !== 'A') nav.classList.remove('via');

    var stretto = asp < .9;
    var v = { caos: 1, morf: 0, daForma: 0, foc: 0, focQ: 0, velo: 0, veloV: 0, alfa: 1, persi: 0, da: 'segno', a: 'segno', posDa: [0, 0, 1, 0], posA: [0, 0, 1, 0], rot: 1 };
    if (nuova === 'A') {
      var p = st.conv, entrata = tratto(p, -.12, .10);
      v.caos = 1 - entrata;
      v.velo = stretto ? 0 : 1 - tratto(p, -.10, .02);
      v.veloV = stretto ? 1 - tratto(p, -.10, .02) : 0;
      v.focQ = tratto(p, .06, .12) * (1 - tratto(p, .50, .56));
      // da una corrente alla successiva: sosta, poi scatto
      var f = blocca((p - .08) / .44) * 4 - .5, base = Math.floor(f), dec = f - base;
      v.foc = Math.max(0, Math.min(3, base + tratto(dec, .25, .75)));
      v.morf = blocca((p - .52) / .17);
      v.a = 'segno';
      v.posA = [0, .13, stretto ? Math.min(.54, asp * 1.05) : .54, 1];
      v.alfa = 1 - tratto(p, .83, .86);
      var qt = [.08, .19, .30, .41, .52];
      voci.forEach(function (el, i) {
        var dentro = tratto(p, qt[i], qt[i] + .035), fuori = tratto(p, qt[i + 1] - .03, qt[i + 1] + .005);
        el.style.setProperty('--in', dentro.toFixed(3)); el.style.setProperty('--out', fuori.toFixed(3));
        el.style.visibility = dentro > 0 && fuori < 1 ? 'visible' : 'hidden';
      });
      fineConv.style.setProperty('--in', tratto(p, .64, .70).toFixed(3));
      var ap = blocca((p - .74) / .085); ap = ap * ap;
      luce.style.setProperty('--r', (ap * 125).toFixed(2) + '%');
      luceAperta = ap > .36;
      nav.classList.toggle('via', ap > .02 && ap < .62 && !nav.classList.contains('open'));
    } else if (nuova === 'R') {
      var n = figure.length, q = st.ris, passo = 1 / n;
      v.caos = .32; v.rot = .6;
      var ing = blocca((q + .10) / .13);          // dalla corrente alla prima cifra
      if (ing < 1 || !n) { v.morf = ing; v.a = 0; v.alfa = .55 + .45 * ing; v.veloV = stretto ? 1 - ing : 0; v.velo = stretto ? 0 : 1 - ing; }
      else {
        var k = Math.min(n - 1, Math.floor(q / passo)), loc = q / passo - k;
        v.daForma = 1; v.da = k; v.a = Math.min(n - 1, k + 1);
        v.morf = k < n - 1 ? blocca((loc - .62) / .38) : 0;
      }
      if (!stretto) v.alfa *= 1 + .75 * ing; // cifre grandi: piu' luce per granello
      [['posDa', v.da], ['posA', v.a]].forEach(function (c) {
        var fg = figure[c[1]]; if (!fg) return;
        var s = Math.min(asp * (stretto ? .86 : .74), .52 / (fg.h / 2) * (stretto ? .6 : 1));
        v[c[0]] = [0, .10, s, 0];
      });
      righe.forEach(function (el, i) {
        var c = q / passo - i, dentro = i === 0 ? tratto(q, -.06, .02) : tratto(c, -.14, .06), fuori = i === n - 1 ? 0 : tratto(c, .66, .84);
        el.style.setProperty('--in', dentro.toFixed(3)); el.style.setProperty('--out', fuori.toFixed(3));
        el.style.setProperty('--p', blocca(c).toFixed(3));
      });
    } else {
      var z = st.cta;
      v.caos = 1 - tratto(z, .1, .8) * .75;
      if (stretto || W < 980) { v.alfa = .30; v.caos = .7; }
      else {
        // Il marchio sta nello spazio libero sotto il testo, qualunque sia l'altezza dello schermo
        var ri = intro.getBoundingClientRect(), libero = rt.bottom - ri.bottom - 90, lato = Math.min(libero, H * .42, 420);
        v.a = 'segno'; v.morf = tratto(z, .35, 1.0); v.velo = 0;
        v.alfa = lato < 170 ? .35 : 1;
        if (lato < 170) v.morf = 0;
        v.posA = [((ri.left + Math.min(ri.width, 420) / 2) / W * 2 - 1) * asp, 1 - (ri.bottom + 50 + lato / 2) / H * 2, lato / H / .9, 1];
      }
    }
    return visibile ? v : null;
  }

  /* ---------- Puntatore e onda ---------- */
  var pt = { x: 0, y: 0, tx: 0, ty: 0, f: 0, tf: 0 }, onda = { x: 0, y: 0, t: 9 };
  function segui() {
    if (fine) {
      window.addEventListener('pointermove', function (e) { pt.tx = (e.clientX / W * 2 - 1) * asp; pt.ty = 1 - e.clientY / H * 2; pt.tf = 1; }, { passive: true });
      document.addEventListener('mouseleave', function () { pt.tf = 0; });
    }
    window.addEventListener('pointerdown', function (e) {
      if (e.target.closest('a,button,input,select,textarea,label')) return;
      onda = { x: (e.clientX / W * 2 - 1) * asp, y: 1 - e.clientY / H * 2, t: 0 };
    }, { passive: true });
  }

  /* ---------- Ciclo ---------- */
  var vivo = false, ultimo = 0, T = 11, nato = 0, lenti = 0, visti = 0, legati = {};
  function lega(pos, f) { if (legati[pos] === f) return; legati[pos] = f; gl.bindBuffer(gl.ARRAY_BUFFER, f.buf); gl.vertexAttribPointer(pos, 4, gl.FLOAT, false, 0, 0); }
  function forma(k) { return typeof k === 'number' ? figure[k] || forme.segno : forme[k]; }

  function disegna(v, dt) {
    pt.x += (pt.tx - pt.x) * (1 - Math.exp(-dt * 9)); pt.y += (pt.ty - pt.y) * (1 - Math.exp(-dt * 9)); pt.f += (pt.tf - pt.f) * (1 - Math.exp(-dt * 4));
    onda.t += dt;
    lega(1, forma(v.da)); lega(2, forma(v.a));
    gl.uniform1f(U.uT, T); gl.uniform1f(U.uAsp, asp); gl.uniform1f(U.uCaos, v.caos); gl.uniform1f(U.uMorf, v.morf); gl.uniform1f(U.uDaForma, v.daForma);
    gl.uniform1f(U.uFoc, v.foc); gl.uniform1f(U.uFocQ, v.focQ); gl.uniform1f(U.uPersi, v.persi);
    gl.uniform1f(U.uPx, dpr * Math.max(1.15, H / 640)); gl.uniform1f(U.uVelo, v.velo); gl.uniform1f(U.uVeloV, v.veloV);
    gl.uniform1f(U.uEntra, vivo ? 1 - Math.pow(1 - blocca(nato / 2.6), 3) : 1);
    gl.uniform4fv(U.uPosDa, v.posDa); gl.uniform4fv(U.uPosA, v.posA);
    var lento = Math.sin(T * .22) * .05;
    gl.uniform2f(U.uRot, (pt.x / asp * .16 * pt.f + lento) * v.rot, -pt.y * .09 * pt.f * v.rot);
    gl.uniform3f(U.uPunta, pt.x, pt.y, pt.f);
    gl.uniform4f(U.uOnda, onda.x, onda.y, onda.t * 1.5, onda.t < 2 ? Math.exp(-onda.t * 1.8) : 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    var fili = (1 - v.daForma) * (1 - blocca(v.morf * 1.6));
    if (fili > .01) {
      gl.uniform1f(U.uLinea, 1); gl.uniform1f(U.uMorf, 0); gl.uniform1f(U.uDaForma, 0); gl.uniform1f(U.uAlfa, v.alfa * fili * .85);
      gl.disableVertexAttribArray(1); gl.disableVertexAttribArray(2);
      gl.bindBuffer(gl.ARRAY_BUFFER, bufFili); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
      gl.drawElements(gl.LINES, nIndici, gl.UNSIGNED_SHORT, 0);
      gl.enableVertexAttribArray(1); gl.enableVertexAttribArray(2);
      gl.uniform1f(U.uMorf, v.morf); gl.uniform1f(U.uDaForma, v.daForma);
    }
    // con meno granelli ognuno conta di piu'
    gl.uniform1f(U.uLinea, 0); gl.uniform1f(U.uAlfa, v.alfa * Math.min(1.8, Math.sqrt(84000 / N)) * .92);
    gl.bindBuffer(gl.ARRAY_BUFFER, bufSeme); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.POINTS, 0, N);
  }

  function giro(t) {
    if (!vivo) return;
    requestAnimationFrame(giro);
    var vero = (t - ultimo) / 1000, dt = Math.min(.05, vero); ultimo = t;
    T += dt; nato += dt;
    tintaNav(); scorri();
    var v = regia(dt);
    if (!v) { visti = lenti = 0; return; }
    disegna(v, dt);
    // Se la scheda grafica fatica si tolgono granelli, non fluidita'
    if (vero < .25) { visti++; if (vero > .024) lenti++; }
    if (visti >= 50) {
      if (lenti > 22 && N > 11000) { N = Math.max(11000, Math.floor(N * .68)); if (dpr > 1.25) { dpr = Math.max(1, dpr * .8); misura(); } }
      visti = lenti = 0;
    }
  }

  function spegni() { vivo = false; html.classList.remove('viva'); html.classList.add('ferma'); if (tela) tela.style.display = 'none'; }

  /* ---------- Il resto della pagina, legato allo scorrimento ---------- */
  var parole = [], metodo = document.querySelector('.method'), casi = [].slice.call(document.querySelectorAll('.case-img'));
  function spezza(el) {
    var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), nodi = [], n;
    while ((n = w.nextNode())) nodi.push(n);
    nodi.forEach(function (nodo) {
      var f = document.createDocumentFragment();
      nodo.nodeValue.split(/(\s+)/).forEach(function (s) {
        if (!s.trim()) { f.appendChild(document.createTextNode(s)); return; }
        var e = document.createElement('span'); e.className = 'par'; e.textContent = s; f.appendChild(e); parole.push(e);
      });
      nodo.parentNode.replaceChild(f, nodo);
    });
  }
  function scorri() {
    if (parole.length) {
      var a = parole[0].getBoundingClientRect().top, b = parole[parole.length - 1].getBoundingClientRect().bottom;
      if (a < H * 1.1 && b > -50) {
        var testa = blocca((H * .86 - a) / (b - a + H * .28)) * (parole.length + 14);
        for (var i = 0; i < parole.length; i++) { var o = blocca((testa - i) / 14); if (parole[i]._o !== o) { parole[i]._o = o; parole[i].style.opacity = (.16 + .84 * o).toFixed(3); } }
      }
    }
    if (metodo) { var m = metodo.getBoundingClientRect(); metodo.style.setProperty('--p', blocca((H * .88 - m.top) / (H * .5)).toFixed(4)); }
    casi.forEach(function (c) { var r = c.getBoundingClientRect(); if (r.top < H && r.bottom > 0) { c.style.setProperty('--apri', tratto((H - r.top) / H, .05, .75).toFixed(4)); c.style.setProperty('--par', ((r.top + r.height / 2 - H / 2) / H).toFixed(4)); } });
  }

  function abbellisci() {
    document.querySelectorAll('.about-text > p').forEach(spezza);
    // Le tessere dei clienti arrivano sparse e trovano posto nella griglia
    document.querySelectorAll('.logos .logo').forEach(function (el, i) {
      var a = i * 2.399, r = 90 + (i * 53) % 170;
      el.style.setProperty('--dx', Math.round(Math.cos(a) * r) + 'px'); el.style.setProperty('--dy', Math.round(80 + Math.abs(Math.sin(a)) * r) + 'px');
      el.style.setProperty('--rz', Math.round(Math.sin(a * 1.7) * 26) + 'deg');
    });
    if (!fine) return;
    // Servizi: l'inchiostro si apre da dove entra il puntatore
    document.querySelectorAll('.areas .area').forEach(function (el) {
      el.addEventListener('pointermove', function (e) { var r = el.getBoundingClientRect(); el.style.setProperty('--mx', (e.clientX - r.left) + 'px'); el.style.setProperty('--my', (e.clientY - r.top) + 'px'); }, { passive: true });
    });
    // Bottoni con un po' di calamita
    document.querySelectorAll('.hero .btn, .nav .pill').forEach(function (b) {
      b.addEventListener('pointermove', function (e) { var r = b.getBoundingClientRect(); b.style.translate = ((e.clientX - r.left - r.width / 2) * .22).toFixed(1) + 'px ' + ((e.clientY - r.top - r.height / 2) * .32).toFixed(1) + 'px'; });
      b.addEventListener('pointerleave', function () { b.style.translate = ''; });
    });
  }

  function accendi() {
    html.classList.remove('ferma'); html.classList.add('viva');
    tela.classList.remove('giu'); primo = true; vivo = true; nato = 0; misura(); abbellisci(); segui();
    var L = 0;
    window.addEventListener('resize', function () { if (html.clientWidth !== W || Math.abs(window.innerHeight - H) > 120 || fine) { L = 0; misura(); } }, { passive: true });
    // Le cifre si disegnano col carattere vero: si aspetta che sia arrivato
    var testi = righe.map(function (r) { return r.querySelector('.fig').getAttribute('aria-label').replace(/\s/g, ''); });
    function cifre() { figure = testi.map(cifra).filter(Boolean); legati = {}; if (figure.length !== righe.length) { figure = []; spegni(); } }
    cifre();
    if (document.fonts && document.fonts.load) document.fonts.load('300 300px Geist', '0123456789+%→').then(function () { if (vivo) cifre(); }, function () {});
    // Chi arriva con un'ancora nell'indirizzo va riportato al punto giusto: le altezze sono cambiate
    if (location.hash.length > 1) { var m = document.getElementById(location.hash.slice(1)); if (m) m.scrollIntoView({ behavior: 'instant' }); }
    ultimo = performance.now(); requestAnimationFrame(giro);
  }

  window.addEventListener('scroll', function () {
    if (vivo) return;
    tintaNav(); if (tela) tela.classList.toggle('giu', window.scrollY > window.innerHeight * .5);
  }, { passive: true });
  tintaNav();

  dpr = Math.min(window.devicePixelRatio || 1, window.innerWidth < 780 ? 2 : 1.6);
  var pronta = false;
  try { pronta = prepara(); } catch (e) { pronta = false; }
  if (!pronta) { html.classList.add('ferma', 'senza-gl'); if (tela && tela.parentNode) tela.remove(); return; }

  if (ridotto) {
    // Chi ha chiesto meno movimento vede un'immagine ferma, e un bottone se cambia idea
    html.classList.add('ferma', 'chiesto');
    var ferma = function () { misura(); disegna({ caos: 1, morf: 0, daForma: 0, foc: 0, focQ: 0, velo: asp < .9 ? 0 : 1, veloV: asp < .9 ? 1 : 0, alfa: .8, persi: 0, da: 'segno', a: 'segno', posDa: [0, 0, 1, 0], posA: [0, 0, 1, 0], rot: 0 }, 0); };
    ferma(); window.addEventListener('resize', function () { if (!vivo) ferma(); }, { passive: true });
    var b = document.querySelector('.accendi-moto');
    if (b) b.addEventListener('click', function () { html.classList.add('moto'); html.classList.remove('chiesto'); accendi(); });
  } else accendi();
})();
