// Prueba rápida de la página: node tests/smoke.cjs
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const path = require('node:path');

const page_url = pathToFileURL(path.join(__dirname, '..', 'index.html')).href;
let failed = 0;
const check = (ok, name) => { console.log(`${ok ? 'ok  ' : 'FALLA'} ${name}`); if (!ok) failed++; };

(async () => {
const browser = await chromium.launch();
for (const [label, viewport] of [['escritorio', { width: 1440, height: 900 }], ['celular', { width: 390, height: 844 }]]) {
  console.log(`\n${label}`);
  const ctx = await browser.newContext({ viewport });
  // Sin red externa: la prueba no depende de Google
  await ctx.route(/^https?:\/\//, r => r.abort());
  const page = await ctx.newPage();
  // Registrar la dirección que se abriría, sin abrir la ventana
  await page.addInitScript(() => { window.__opened = []; window.open = url => { window.__opened.push(url); return null; }; });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(page_url);

  const tels = await page.$$eval('a[href^="tel:"]', as => as.map(a => a.getAttribute('href')));
  check(tels.length > 0 && tels.every(h => h === 'tel:+576016881334'), 'todos los enlaces de llamada van al (601) 688 1334');
  check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'sin scroll horizontal');
  const callBtn = await page.locator('.hero .btn-fill').boundingBox();
  check(callBtn && callBtn.y + callBtn.height <= viewport.height, 'el botón Llamar del inicio se ve sin hacer scroll');

  const urg = () => page.getAttribute('#urg-result', 'data-state');
  check((await urg()) === 'none', 'la guía de urgencia empieza en "puedes pedir cita"');
  await page.locator('#urgencia .sign').first().click();
  check((await urg()) === 'urgent' && await page.locator('#urg-result .btn-fill').isVisible(), 'al marcar una señal dice "llama ya" con el botón de llamar');
  await page.locator('#urgencia .sign').first().click();
  check((await urg()) === 'none', 'al desmarcar vuelve a "puedes pedir cita"');
  check((await page.getAttribute('.wa-direct a', 'href')).startsWith('https://wa.me/573105581478'), 'el botón de WhatsApp va al 310 558 1478');

  await page.click('#cita-form button[type=submit]');
  check((await page.textContent('#e-nombre')) !== '', 'pide el nombre');
  check((await page.textContent('#e-tel')) !== '', 'pide el celular');
  check((await page.textContent('#e-datos')) !== '', 'pide la autorización de datos');

  await page.fill('#f-nombre', 'Prueba');
  await page.fill('#f-tel', '300 123 4567');
  await page.check('#f-datos');
  await page.click('#cita-form button[type=submit]');
  const wa = (await page.evaluate(() => window.__opened[0])) || '';
  check(wa.startsWith('https://wa.me/573105581478?text='), 'abre WhatsApp al 310 558 1478');
  check(decodeURIComponent(wa).includes('Nombre: Prueba'), 'el mensaje lleva los datos del formulario');

  check(errors.length === 0, `sin errores de JavaScript${errors.length ? ': ' + errors.join(' | ') : ''}`);
  await ctx.close();
}
await browser.close();
console.log(failed ? `\n${failed} prueba(s) fallaron` : '\nTodo bien');
process.exit(failed ? 1 : 0);
})();
