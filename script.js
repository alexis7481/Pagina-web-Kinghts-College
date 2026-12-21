(() => {
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const calma = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Cabecera, progreso e indicador de sección
const cab = $('.cabecera'), nav = $('nav'), links = $$('a', nav), menu = $('.menu');
const secciones = links.map(a => $(a.hash));
function alDesplazar() {
  const max = document.documentElement.scrollHeight - innerHeight;
  $('.progreso').style.transform = `scaleX(${max ? scrollY / max : 0})`;
  cab.classList.toggle('compacta', scrollY > 30);
  const i = max && scrollY >= max - 2 ? links.length - 1 : secciones.findLastIndex(s => s.getBoundingClientRect().top < innerHeight * .4);
  links.forEach((a, n) => a.classList.toggle('activo', n === i));
  const ind = $('.indicador');
  ind.style.width = i < 0 ? '0' : links[i].offsetWidth + 'px';
  if (i >= 0) ind.style.translate = links[i].offsetLeft + 'px';
}
addEventListener('scroll', alDesplazar, { passive: true });
addEventListener('resize', alDesplazar);
alDesplazar();
const abrirMenu = v => { nav.classList.toggle('abierto', v); menu.setAttribute('aria-expanded', v); };
menu.onclick = () => abrirMenu(!nav.classList.contains('abierto'));
links.forEach(a => a.addEventListener('click', () => abrirMenu(false)));

// Pestañas
const rasgos = $$('.rasgo'), barra = $('.pestanas');
const tabs = rasgos.map((r, i) => {
  const b = document.createElement('button');
  b.textContent = $('h3', r).textContent;
  b.setAttribute('role', 'tab');
  b.onclick = () => elegir(i);
  b.onkeydown = e => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (d) { const n = (i + d + tabs.length) % tabs.length; elegir(n); tabs[n].focus(); }
  };
  barra.append(b);
  return b;
});
function elegir(i) {
  rasgos.forEach((r, n) => { r.hidden = n !== i; tabs[n].setAttribute('aria-selected', n === i); });
}
elegir(0);

// Aparición escalonada
const obs = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  e.target.classList.add('visible');
  obs.unobserve(e.target);
  setTimeout(() => e.target.style.setProperty('--d', '0s'), 1200);
}), { threshold: .12 });
$$('.seccion h2, .personaje, .captura, .ficha').forEach(el => {
  el.classList.add('revela');
  el.style.setProperty('--d', ([...el.parentNode.children].indexOf(el) % 3) * .12 + 's');
  obs.observe(el);
});

// Inclinación 3D de las cartas
if (!calma && matchMedia('(pointer: fine)').matches) {
  $$('.personaje').forEach(c => {
    c.onpointermove = e => {
      const r = c.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      c.style.setProperty('--ry', (x - .5) * 10 + 'deg');
      c.style.setProperty('--rx', (.5 - y) * 8 + 'deg');
      c.style.setProperty('--x', x * 100 + '%');
      c.style.setProperty('--y', y * 100 + '%');
    };
    c.onpointerleave = () => ['--rx', '--ry'].forEach(p => c.style.setProperty(p, '0deg'));
  });
  const mazo = $('.mazo');
  addEventListener('pointermove', e => {
    mazo.style.setProperty('--mx', (e.clientX / innerWidth - .5) * 30);
    mazo.style.setProperty('--my', (e.clientY / innerHeight - .5) * 20);
  });
}

// Visor de personajes y capturas
const dlg = $('dialog'), visor = $('.visor', dlg);
let grupo = [], actual = 0;
function pintar() {
  const f = grupo[actual], img = $('img', f), cap = $('figcaption', f);
  $('img', visor).src = img.src;
  $('img', visor).alt = img.alt;
  $('div', visor).innerHTML = cap ? cap.innerHTML : '';
  visor.classList.toggle('solo', !cap);
  dlg.style.borderColor = getComputedStyle(f).getPropertyValue('--c');
}
function mover(d) {
  actual = (actual + d + grupo.length) % grupo.length;
  document.startViewTransition && !calma ? document.startViewTransition(pintar) : pintar();
}
function abrir(f) {
  grupo = $$(':scope > figure', f.parentNode).filter(x => $('img', x));
  actual = grupo.indexOf(f);
  if (actual < 0) return;
  pintar();
  dlg.showModal();
}
$$('.personaje, .captura').forEach(f => {
  f.tabIndex = 0;
  f.setAttribute('role', 'button');
  f.onclick = () => abrir(f);
  f.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrir(f); } };
});
$$('.naipe').forEach(n => n.onclick = () => abrir($(`.personaje img[alt="${n.dataset.ver}"]`).closest('figure')));
$('[data-ant]').onclick = () => mover(-1);
$('[data-sig]').onclick = () => mover(1);
$('[data-cerrar]').onclick = () => dlg.close();
dlg.onclick = e => { if (e.target === dlg) dlg.close(); };
dlg.onkeydown = e => { if (e.key === 'ArrowLeft') mover(-1); if (e.key === 'ArrowRight') mover(1); };

// Fondo animado: pequeñas cartas flotando
const lienzo = $('#polvo'), g = lienzo.getContext('2d');
let cartas = [];
function medir() {
  lienzo.width = innerWidth; lienzo.height = innerHeight;
  cartas = Array.from({ length: Math.min(40, innerWidth / 35) }, () => ({
    x: Math.random() * innerWidth, y: Math.random() * innerHeight,
    s: 4 + Math.random() * 9, v: .12 + Math.random() * .3, a: Math.random() * 6
  }));
}
function animar() {
  g.clearRect(0, 0, lienzo.width, lienzo.height);
  g.strokeStyle = 'rgba(212,174,87,.28)';
  for (const c of cartas) {
    c.y -= c.v; c.a += .004;
    if (c.y < -20) c.y = lienzo.height + 20;
    g.save(); g.translate(c.x, c.y); g.rotate(c.a);
    g.strokeRect(-c.s / 2, -c.s * .7, c.s, c.s * 1.4);
    g.restore();
  }
  requestAnimationFrame(animar);
}
if (!calma) { addEventListener('resize', medir); medir(); animar(); }
})();
