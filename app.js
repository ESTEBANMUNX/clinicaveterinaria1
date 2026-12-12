// Número de WhatsApp de la clínica en formato internacional, sin "+" ni espacios (ej. "573001234567").
// Mientras esté vacío, el formulario muestra el mensaje listo para dictarlo por teléfono.
const WHATSAPP = "573105581478";

// Hora actual en Bogotá para el indicador "abiertos ahora"
(function(){
  const el = document.getElementById('now');
  const fmt = new Intl.DateTimeFormat('es-CO',{hour:'numeric',minute:'2-digit',timeZone:'America/Bogota'});
  const tick = () => { el.textContent = `Son las ${fmt.format(new Date())} en Bogotá y estamos abiertos`; };
  tick(); setInterval(tick, 30000);
})();

// Solicitud de cita
const form = document.getElementById('cita-form');
const msg = document.getElementById('form-msg');
function setError(input, text){
  input.setAttribute('aria-invalid', text ? 'true' : 'false');
  document.getElementById('e-' + input.name).textContent = text;
}
form.nombre.addEventListener('input', () => setError(form.nombre, ''));
form.tel.addEventListener('input', () => setError(form.tel, ''));
form.datos.addEventListener('change', () => setError(form.datos, ''));
form.addEventListener('submit', e => {
  e.preventDefault();
  const nombre = form.nombre.value.trim(), tel = form.tel.value.trim();
  const digitos = tel.replace(/\D/g, '');
  setError(form.nombre, nombre ? '' : 'Escribe tu nombre.');
  setError(form.tel, !tel ? 'Escribe tu celular.' : (digitos.length < 7 ? 'Revisa el número: le faltan dígitos.' : ''));
  setError(form.datos, form.datos.checked ? '' : 'Para enviar la solicitud, marca la autorización de datos.');
  const primero = form.querySelector('[aria-invalid="true"]');
  if (primero) { msg.hidden = true; primero.focus(); return; }
  const texto = `Hola, quiero pedir una cita.\nNombre: ${nombre}\nCelular: ${tel}\nMascota: ${form.mascota.value.trim() || '—'} (${form.especie.value})\nMotivo: ${form.motivo.value.trim() || '—'}`;
  msg.hidden = false;
  if (WHATSAPP) {
    window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texto)}`, '_blank', 'noopener');
    msg.textContent = 'Abrimos WhatsApp con tu solicitud. Envía el mensaje y te confirmamos la hora.';
  } else {
    msg.innerHTML = 'Llámanos al <a href="tel:+576016881334"><strong>(601) 688 1334</strong></a> y te damos la hora en la misma llamada.';
  }
});

// Barra fija del celular: solo cuando los botones del inicio ya no se ven
(function(){
  const bar = document.querySelector('.callbar');
  new IntersectionObserver(([en]) => bar.classList.toggle('hide', en.isIntersecting))
    .observe(document.querySelector('.hero .actions'));
})();

// Bordes líquidos: cada onda se asienta una vez al entrar en pantalla
(function(){
  // Same command structure in every path so the browser can interpolate them
  const wave = (a,b,c,d,e) => `M0,${a} C240,${b} 480,${b} 720,${c} S1200,${d} 1440,${e} L1440,60 L0,60 Z`;
  const rest = [
    wave(34,8,30,52,22), wave(24,48,30,6,36),
    wave(30,10,36,54,20), wave(40,14,24,50,28)
  ];
  const swell = [
    wave(58,-4,46,60,2), wave(4,60,44,-6,58),
    wave(56,-6,50,60,0), wave(60,0,40,60,6)
  ];
  const NS = 'http://www.w3.org/2000/svg';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canMorph = !reduce && CSS.supports('d', 'path("M0 0")');
  const io = canMorph && new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      io.unobserve(en.target);
      const i = +en.target.dataset.liquid % rest.length;
      en.target.querySelector('.liquid path').animate(
        [{ d: `path("${swell[i]}")` }, { d: `path("${rest[i]}")` }],
        { duration: 1100, easing: 'cubic-bezier(0.77, 0, 0.175, 1)' }
      );
    });
  }, { rootMargin: '0px 0px -12% 0px' });
  document.querySelectorAll('[data-liquid]').forEach(sec => {
    const i = +sec.dataset.liquid % rest.length;
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'liquid');
    svg.setAttribute('viewBox', '0 0 1440 60');
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS(NS, 'path');
    path.setAttribute('d', rest[i]);   // static resting shape: what reduced-motion and Safari show
    svg.appendChild(path);
    sec.prepend(svg);
    if (io) io.observe(sec);
  });
})();

// Guía de urgencia: cualquier señal marcada cambia la respuesta a "llama ya"
(function(){
  const box = document.getElementById('urg-result');
  if (!box) return;
  const inputs = [...document.querySelectorAll('#urgencia input[name="senal"]')];
  const update = () => { box.dataset.state = inputs.some(i => i.checked) ? 'urgent' : 'none'; };
  inputs.forEach(i => i.addEventListener('change', update));
  update();
})();

// Menú: marcar la sección visible
(function(){
  const links = [...document.querySelectorAll('.nav ul a')];
  const map = new Map(links.map(a => [a.getAttribute('href').slice(1), a]));
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      links.forEach(a => { a.classList.remove('active'); a.removeAttribute('aria-current'); });
      const a = map.get(en.target.id);
      if (a) { a.classList.add('active'); a.setAttribute('aria-current', 'true'); }
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  document.querySelectorAll('main > section').forEach(el => io.observe(el));
})();

// Fotos: si no cargan, se quitan y queda el color de fondo (reemplaza los onerror en línea)
document.querySelectorAll('img[data-fallback]').forEach(img => {
  const drop = () => img.remove();
  if (img.complete && img.naturalWidth === 0) drop();
  else img.addEventListener('error', drop, { once: true });
});

// Photos: follow the cursor on desktop, the phone's tilt on mobile
(function(){
  const els = [...document.querySelectorAll('[data-tilt]')];
  if (!els.length || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const clamp = v => Math.max(-1, Math.min(1, v));
  const set = (el, x, y) => { el.style.setProperty('--mx', x.toFixed(3)); el.style.setProperty('--my', y.toFixed(3)); };

  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    els.forEach(el => {
      let raf = 0;
      el.addEventListener('pointermove', e => {
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => {
          const r = el.getBoundingClientRect();
          el.classList.add('tilting');
          set(el, clamp((e.clientX - r.left) / r.width * 2 - 1), clamp((e.clientY - r.top) / r.height * 2 - 1));
        });
      });
      el.addEventListener('pointerleave', () => { cancelAnimationFrame(raf); el.classList.remove('tilting'); set(el, 0, 0); });
    });
    return;
  }

  // Touch: reveal tile colors when a tile reaches the middle of the screen
  const live = new IntersectionObserver(es => es.forEach(en => en.target.classList.toggle('is-live', en.isIntersecting)),
    { rootMargin: '-30% 0px -30% 0px' });
  document.querySelectorAll('.swatch').forEach(s => live.observe(s));

  const visible = new Set();
  const seen = new IntersectionObserver(es => es.forEach(en => {
    if (en.isIntersecting) visible.add(en.target); else { visible.delete(en.target); set(en.target, 0, 0); }
  }));
  els.forEach(el => seen.observe(el));

  let base = null, raf = 0, x = 0, y = 0;
  const onTilt = e => {
    if (e.beta == null || e.gamma == null) return;
    const turned = Math.abs((screen.orientation && screen.orientation.angle) || window.orientation || 0) === 90;
    const b = turned ? e.gamma : e.beta, g = turned ? e.beta : e.gamma;
    if (!base) base = { b, g };
    base.b += (b - base.b) * 0.02; base.g += (g - base.g) * 0.02; // slowly re-center to how the phone is held
    x = clamp((g - base.g) / 18); y = clamp((b - base.b) / 18);
    if (!raf) raf = requestAnimationFrame(() => { raf = 0; visible.forEach(el => { el.classList.add('tilting'); set(el, x, y); }); });
  };
  const DOE = window.DeviceOrientationEvent;
  if (DOE && typeof DOE.requestPermission === 'function') {
    // iPhone: the motion sensors need permission, and Safari only shows the prompt after a tap.
    const btn = document.getElementById('tilt-ask');
    let on = false;
    const start = () => { if (on) return; on = true; addEventListener('deviceorientation', onTilt); off(); };
    const off = () => { ['touchend', 'click'].forEach(t => document.removeEventListener(t, onTap, true)); if (btn) btn.hidden = true; };
    const ask = () => DOE.requestPermission().then(r => {
      if (r === 'granted') start();
      else { sessionStorage.setItem('tilt', 'denied'); off(); }
    }).catch(() => {});
    const onTap = e => { if (e.target.closest('#tilt-ask') || !e.target.closest('a,button,input,select,textarea,label')) ask(); };
    if (sessionStorage.getItem('tilt') !== 'denied') {
      // Allowed before in this browser: starts right away, without a tap or a button
      DOE.requestPermission().then(r => { if (r === 'granted') start(); else if (btn) btn.hidden = false; })
        .catch(() => { if (btn && !on) btn.hidden = false; });
      ['touchend', 'click'].forEach(t => document.addEventListener(t, onTap, true));
    }
  } else if (DOE) {
    addEventListener('deviceorientation', onTilt);
  }
})();

// Map: load Google Maps only when asked (it is the heaviest thing on the page)
(function(){
  const cover = document.querySelector('.map-cover');
  if (!cover) return;
  cover.querySelector('.map-load').addEventListener('click', e => {
    e.preventDefault();
    const f = document.createElement('iframe');
    f.src = cover.dataset.src; f.title = cover.dataset.title;
    f.referrerPolicy = 'no-referrer-when-downgrade'; f.allowFullscreen = true;
    cover.replaceWith(f); f.focus();
  });
})();
