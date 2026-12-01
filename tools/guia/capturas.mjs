// Capturas de la Guía de uso del panel, con datos de EJEMPLO (entorno local
// simulado; nunca contra la base real). Pasos:
//   1. Borra tools/reservas/.datos y levanta la API:
//        PUERTO_API=54331 node tools/reservas/servidor.ts --sitio http://localhost:4180
//   2. Compila contra ella y sirve el sitio:
//        VITE_RESERVAS_API=http://localhost:54331/api VITE_SUPABASE_URL= VITE_SUPABASE_ANON_KEY= npm run build
//        npx vite preview --config home/vite.config.js --port 4180 --strictPort
//   3. node tools/guia/sembrar.mjs   (crea usuarios, pedidos y trabajos de ejemplo)
//   4. Para la pantalla de entrada con contraseña, compila el panel con un
//      Supabase de ejemplo en la carpeta temporal:
//        VITE_RESERVAS_API=http://localhost:54331/api VITE_SUPABASE_URL=https://ejemplo.supabase.co VITE_SUPABASE_ANON_KEY=ejemplo
//        npx vite build --config admin/vite.config.js --outDir <tmp>/undying-guia/admin-sb --emptyOutDir
//   5. node tools/guia/capturas.mjs [nombre1,nombre2]   (sin nombres, todas)
// Las imágenes quedan en admin/public/guia/ en WebP. Las fechas de los datos
// de ejemplo están fijas en sembrar.mjs: ajústalas a fechas futuras.
import { chromium } from 'playwright';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const SCR = join(tmpdir(), 'undying-guia');
const OUT = fileURLToPath(new URL('../../admin/public/guia/', import.meta.url));
const SITIO = 'http://localhost:4180';
const API = 'http://localhost:54331/api';
mkdirSync(OUT, { recursive: true });
const ids = JSON.parse(readFileSync(join(SCR, 'ids.json'), 'utf8'));
const solo = process.argv[2] ? new Set(process.argv[2].split(',')) : null;
const quiero = (n) => !solo || solo.has(n);

const navegador = await chromium.launch();
const conv = await (await navegador.newContext()).newPage();
const pesos = {};

/** PNG → WebP con el navegador (ancho máximo y calidad). Acepta varias imágenes lado a lado. */
async function guardar(nombre, pngs, { ancho = 1100, q = 0.72, sep = 16 } = {}) {
  const arr = Array.isArray(pngs) ? pngs : [pngs];
  const url = await conv.evaluate(async ({ b64s, ancho, q, sep }) => {
    const imgs = await Promise.all(b64s.map(async (b) => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); return i; }));
    const w0 = imgs.reduce((s, i) => s + i.width, 0) + sep * (imgs.length - 1);
    const h0 = Math.max(...imgs.map((i) => i.height));
    const k = Math.min(1, ancho / w0);
    const c = document.createElement('canvas');
    c.width = Math.round(w0 * k); c.height = Math.round(h0 * k);
    const x = c.getContext('2d');
    x.fillStyle = '#1b1f21'; x.fillRect(0, 0, c.width, c.height);
    x.imageSmoothingQuality = 'high';
    let px = 0;
    for (const i of imgs) { x.drawImage(i, px * k, 0, i.width * k, i.height * k); px += i.width + sep; }
    return c.toDataURL('image/webp', q);
  }, { b64s: arr.map((b) => b.toString('base64')), ancho, q, sep });
  const buf = Buffer.from(url.split(',')[1], 'base64');
  writeFileSync(join(OUT, nombre + '.webp'), buf);
  pesos[nombre] = Math.round(buf.length / 1024);
  console.log(nombre, pesos[nombre] + ' KB');
}

async function panel(correo, ancho = 1280, alto = 860) {
  const ctx = await navegador.newContext({ viewport: { width: ancho, height: alto }, locale: 'es-MX', timezoneId: 'America/Mexico_City' });
  await ctx.addInitScript((t) => { try { sessionStorage.setItem('panel-dev', t); } catch {} }, `dev:${correo}`);
  const p = await ctx.newPage();
  return p;
}
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
async function ir(p, hash, listo) {
  await p.goto(`${SITIO}/admin/#${hash}`);
  await p.waitForSelector(listo ?? '.principal h1', { timeout: 15000 });
  await espera(500);
}
const vista = (p) => p.screenshot();
const pagina = (p) => p.screenshot({ fullPage: true });
const elem = (p, sel) => p.locator(sel).first().screenshot();

// ================= Panel: administrador =================
const a = await panel('admin@undying.test');
if (quiero('hoy')) { await ir(a, '/', '.kpi'); await guardar('hoy', await pagina(a)); }
if (quiero('agenda')) { await ir(a, '/agenda', '.agenda'); await guardar('agenda', await vista(a)); }
if (quiero('agenda-hueco')) {
  await ir(a, '/agenda', '.agenda');
  const col = a.locator('.agenda .col').nth(5).locator('> div').nth(1);
  const box = await col.boundingBox();
  await a.mouse.click(box.x + box.width / 2, box.y + 5 * 60 * 0.9 + 10);
  await a.waitForSelector('dialog[open]');
  await espera(300);
  await guardar('agenda-hueco', await elem(a, 'dialog[open]'), { ancho: 640 });
  await a.keyboard.press('Escape');
}
if (quiero('pedidos')) { await ir(a, '/pedidos', '.tabla tbody tr'); await guardar('pedidos', await vista(a)); }
if (quiero('pedido')) { await ir(a, `/pedidos/${ids.A.pedido}`, '.badge'); await guardar('pedido', await pagina(a), { ancho: 1100, q: 0.7 }); }
if (quiero('pedido-productor')) { await ir(a, `/pedidos/${ids.A.pedido}`, '.badge'); await guardar('pedido-productor', await elem(a, 'section.card:has(h2:text-is("Productor y músicos"))'), { ancho: 900 }); }
if (quiero('pedido-sesion')) { await ir(a, `/pedidos/${ids.A.pedido}`, '.badge'); await guardar('pedido-sesion', await elem(a, 'section.card:has(h2:text-is("Sesiones"))'), { ancho: 900 }); }
async function modal(p, hash, boton, nombre, ancho = 620) {
  await ir(p, hash, '.badge');
  await p.getByRole('button', { name: boton, exact: true }).first().click();
  await p.waitForSelector('dialog[open]');
  await espera(600);
  await guardar(nombre, await elem(p, 'dialog[open]'), { ancho });
  await p.keyboard.press('Escape');
}
if (quiero('pedido-acciones')) { await ir(a, `/pedidos/${ids.I.pedido}`, '.badge'); await guardar('pedido-acciones', await a.locator('.cabecera').first().screenshot(), { ancho: 1000 }); }
if (quiero('pedido-pago')) await modal(a, `/pedidos/${ids.I.pedido}`, 'Registrar pago', 'pedido-pago');
if (quiero('pedido-enlace')) await modal(a, `/pedidos/${ids.I.pedido}`, 'Mandar enlace de pago', 'pedido-enlace');
if (quiero('pedido-cargo')) await modal(a, `/pedidos/${ids.B.pedido}`, 'Agregar cargo', 'pedido-cargo');
if (quiero('pedido-hora-extra')) await modal(a, `/pedidos/${ids.K.pedido}`, 'Hora extra', 'pedido-hora-extra');
if (quiero('pedido-reembolso')) await modal(a, `/pedidos/${ids.K.pedido}`, 'Reembolsar', 'pedido-reembolso');
if (quiero('pedido-cancelar')) await modal(a, `/pedidos/${ids.K.pedido}`, 'Cancelar', 'pedido-cancelar');
if (quiero('pedido-fecha')) await modal(a, `/pedidos/${ids.G.pedido}`, 'Cambiar fecha', 'pedido-fecha');
if (quiero('pedido-historial')) { await ir(a, `/pedidos/${ids.G.pedido}`, '.badge'); await guardar('pedido-historial', await elem(a, 'section.card:has(h2:text-is("Historial"))'), { ancho: 900 }); }
if (quiero('nuevo-pedido')) {
  await ir(a, '/pedidos/nuevo', '.principal h2');
  await a.locator('label.campo:has-text("Nombre") input').first().fill('Cliente de ejemplo');
  await a.locator('label.campo:has-text("Correo") input').first().fill('cliente@ejemplo.test');
  await a.locator('input[type=date]').first().fill('2026-12-12');
  await espera(800);
  await a.locator('.card .btn.chico:has-text(":00")').nth(2).click().catch(() => {});
  await espera(500);
  await guardar('nuevo-pedido', await pagina(a));
}
if (quiero('postproduccion')) {
  const w = await panel('admin@undying.test', 1720, 760);
  await ir(w, '/postproduccion', '.tablero');
  await guardar('postproduccion', await w.screenshot({ clip: { x: 0, y: 0, width: 1720, height: 430 } }), { ancho: 1300 });
  await w.locator('.tarjeta:has-text("Noche larga")').click();
  await w.waitForSelector('dialog[open]');
  await espera(400);
  await guardar('postproduccion-pieza', await elem(w, 'dialog[open]'), { ancho: 620 });
  await w.context().close();
}
if (quiero('solicitudes')) {
  await ir(a, '/solicitudes', '.tabla tbody tr');
  await a.locator('.tabla tbody tr').nth(1).click();
  await espera(400);
  await guardar('solicitudes', await vista(a));
  await a.getByRole('button', { name: 'Cotizaciones compartidas' }).click();
  await espera(400);
  await guardar('cotizaciones', await a.locator('.principal').screenshot(), { ancho: 1000 });
}
if (quiero('clientes')) { await ir(a, '/clientes', '.tabla tbody tr'); await guardar('clientes', await vista(a)); }
if (quiero('cliente')) {
  await ir(a, '/clientes', '.tabla tbody tr');
  await a.locator('.tabla tbody tr:has-text("Valeria")').click();
  await a.waitForSelector('h2:text-is("Saldo a favor")');
  await espera(400);
  await guardar('cliente', await vista(a));
}
if (quiero('catalogo')) {
  await ir(a, '/catalogo', '.tabla tbody tr');
  await guardar('catalogo', await vista(a));
  await a.getByRole('button', { name: 'Servicios', exact: true }).click();
  await espera(300);
  await guardar('catalogo-servicios', await vista(a));
  await a.locator('.tabla tbody tr:has-text("Split Sheet")').click();
  await a.waitForSelector('dialog[open]');
  await espera(400);
  await guardar('catalogo-servicio', await elem(a, 'dialog[open]'), { ancho: 620 });
  await a.keyboard.press('Escape');
  await a.getByRole('button', { name: 'Bloques y precios' }).click();
  await a.locator('.tabla tbody tr').nth(1).click();
  await a.waitForSelector('dialog[open]');
  await espera(400);
  await guardar('catalogo-bloque', await elem(a, 'dialog[open]'), { ancho: 620 });
  await a.keyboard.press('Escape');
  await a.getByRole('button', { name: 'Cupones' }).click();
  await espera(300);
  await guardar('catalogo-cupones', await a.locator('.principal').screenshot(), { ancho: 1000 });
}
if (quiero('catalogo-extras')) {
  await ir(a, '/catalogo', '.tabla tbody tr');
  await a.locator('.cabecera select').selectOption('foro');
  await a.getByRole('button', { name: 'Extras', exact: true }).click();
  await espera(400);
  await guardar('catalogo-extras', await a.locator('.principal').screenshot(), { ancho: 1000 });
}
if (quiero('horarios')) { await ir(a, '/horarios', '.tabla'); await espera(500); await guardar('horarios', await pagina(a)); }
if (quiero('reglas')) { await ir(a, '/espacios', 'label.campo'); await guardar('reglas', await pagina(a)); }
if (quiero('correos')) {
  await ir(a, '/correos', '.tabla tbody tr');
  await a.locator('.tabla tbody tr:has-text("Trabajo entregado")').click();
  await a.waitForSelector('iframe');
  await espera(800);
  await guardar('correos', await vista(a));
  await a.getByRole('button', { name: 'Enviados' }).click();
  await espera(600);
  await guardar('correos-enviados', await vista(a));
}
if (quiero('reportes')) { await ir(a, '/reportes', '.kpi'); await espera(400); await guardar('reportes', await pagina(a)); }
if (quiero('usuarios')) { await ir(a, '/usuarios', '.tabla tbody tr'); await guardar('usuarios', await a.locator('.principal').screenshot(), { ancho: 1100 }); }
if (quiero('ajustes')) { await ir(a, '/ajustes', 'label.campo'); await guardar('ajustes', await pagina(a)); }

// ================= Menú por rol =================
if (quiero('menu-roles')) {
  const capturas = [];
  for (const c of ['admin@undying.test', 'carla@undying.test', 'lucia@undying.test', 'diego@undying.test']) {
    const p = await panel(c, 1280, 920);
    await ir(p, '/mi-agenda', '.principal h1');
    capturas.push(await p.locator('nav.lateral').screenshot());
    await p.context().close();
  }
  await guardar('menu-roles', capturas, { ancho: 1000, sep: 20 });
}

// ================= Ingeniero =================
if (quiero('mi-agenda')) {
  const d = await panel('diego@undying.test');
  await ir(d, '/', '.principal h2');
  await espera(500);
  await guardar('mi-agenda', await pagina(d));
  await d.context().close();
}

// ================= Entrada con contraseña (compilación con Supabase de ejemplo) =================
if (quiero('entrar') && existsSync(join(SCR, 'admin-sb/index.html'))) {
  const ctx = await navegador.newContext({ viewport: { width: 900, height: 640 }, locale: 'es-MX' });
  await ctx.route('**/admin-sb/**', (r) => {
    const ruta = new URL(r.request().url()).pathname.replace(/^\/admin-sb\/?/, '') || 'index.html';
    const f = join(SCR, 'admin-sb', ruta);
    if (!existsSync(f)) return r.continue();
    const tipo = f.endsWith('.js') ? 'text/javascript' : f.endsWith('.css') ? 'text/css' : f.endsWith('.html') ? 'text/html' : f.endsWith('.woff2') ? 'font/woff2' : 'application/octet-stream';
    r.fulfill({ body: readFileSync(f), contentType: tipo });
  });
  await ctx.route('https://ejemplo.supabase.co/**', (r) => r.fulfill({ status: 401, body: '{}' }));
  const p = await ctx.newPage();
  await p.goto(`${SITIO}/admin-sb/index.html`);
  await p.waitForSelector('form');
  await espera(800);
  await p.evaluate(() => document.querySelectorAll('main .err').forEach((e) => e.remove()));
  const m = p.locator('main');
  const uno = await m.screenshot();
  await p.getByRole('button', { name: /Olvidé mi contraseña/ }).click();
  await espera(300);
  await p.evaluate(() => document.querySelectorAll('main .err').forEach((e) => e.remove()));
  const dos = await m.screenshot();
  await guardar('entrar', [uno, dos], { ancho: 900, sep: 24 });
  await ctx.close();
}

// ================= Sitio: widget, confirmación y Mis reservas =================
async function sitio(ancho = 1280, alto = 860) {
  const ctx = await navegador.newContext({ viewport: { width: ancho, height: alto }, locale: 'es-MX', timezoneId: 'America/Mexico_City' });
  return ctx.newPage();
}
if (quiero('widget-estudio')) {
  const p = await sitio();
  await p.goto(`${SITIO}/estudio/`);
  await espera(2500);
  await p.evaluate(() => document.querySelector('[data-book="6-ing"], [data-book]:not([data-book="scouting"])').click());
  await p.waitForSelector('.rv__panel');
  await p.waitForSelector('.cal__dia.is-libre', { timeout: 15000 });
  await espera(600);
  await p.locator('.cal__dia[data-fecha="2026-12-11"]').first().click();
  await espera(800);
  await p.locator('.cal__hora').first().click();
  await espera(800);
  await guardar('widget-hora', await p.locator('.rv__panel').screenshot());
  await p.locator('.rv__resumen [data-continuar]').first().click();
  await espera(800);
  await guardar('widget-datos', await p.locator('.rv__panel').screenshot());
  await p.context().close();
}
if (quiero('widget-foro')) {
  const p = await sitio();
  await p.goto(`${SITIO}/foro/`);
  await espera(2500);
  await p.evaluate(() => { const b = document.querySelector('[data-book="12h"]'); b.dataset.book = '12h-color'; b.click(); });
  await p.waitForSelector('.rv__panel');
  await p.waitForSelector('.cal__dia.is-libre', { timeout: 15000 });
  await p.locator('.cal__dia[data-fecha="2026-12-12"]').first().click();
  await espera(800);
  await guardar('widget-foro', await p.locator('.rv__panel').screenshot());
  await p.context().close();
}
if (quiero('widget-visita')) {
  const p = await sitio();
  await p.goto(`${SITIO}/estudio/`);
  await espera(2500);
  await p.evaluate(() => document.querySelector('[data-book="scouting"]').click());
  await p.waitForSelector('.cal__dia.is-libre', { timeout: 15000 });
  await espera(500);
  await guardar('widget-visita', await p.locator('.rv__panel').screenshot());
  await p.context().close();
}
async function reservas(nombre, query, { listo = 'h1', alto = 900, ancho = 900 } = {}) {
  const p = await sitio(1100, alto);
  await p.goto(`${SITIO}/reservas/${query}`);
  await p.waitForSelector(listo, { timeout: 15000 });
  await espera(1200);
  await guardar(nombre, await p.screenshot({ fullPage: true }), { ancho });
  await p.context().close();
}
const t = (k) => encodeURIComponent(ids[k].token);
if (quiero('confirmacion')) await reservas('confirmacion', `?pedido=${ids.A.pedido}&t=${t('A')}`, { listo: '.mr-acciones' });
if (quiero('oxxo')) await reservas('oxxo', `?pedido=${ids.C.pedido}&t=${t('C')}`);
if (quiero('mr-entrar')) await reservas('mr-entrar', '', { listo: 'form' });
if (quiero('mr-sesion')) await reservas('mr-sesion', `?t=${t('A')}`, { listo: '.mr-card' });
if (quiero('mr-entrega')) await reservas('mr-entrega', `?t=${t('D')}`, { listo: '.mr-card' });
if (quiero('mr-mezcla')) await reservas('mr-mezcla', `?t=${t('P')}`, { listo: '.mr-card' });

// ================= Correos =================
if (quiero('correos-ejemplo')) {
  const p = await sitio(700, 900);
  await p.goto(`${API}/dev/correos`);
  const lista = await p.evaluate(() => [...document.querySelectorAll('nav a')].map((a, i) => ({ i, asunto: a.querySelector('b').textContent, para: a.querySelector('small').textContent })));
  writeFileSync(join(SCR, 'correos.json'), JSON.stringify(lista, null, 1));
  const busca = (re, para) => lista.find((c) => re.test(c.asunto) && (!para || c.para.includes(para)));
  const elegir = [
    ['correo-confirmado', busca(/UND-1001/, 'valeria')],
    ['correo-entregado', busca(/listo/i, 'kevin')],
    ['correo-equipo', busca(/Nueva reserva.*UND-1001/)],
    ['correo-asignada', busca(/./, 'diego')],
  ];
  for (const [nombre, c] of elegir) {
    if (!c) { console.log('sin correo para', nombre); continue; }
    const html = await p.evaluate((i) => document.getElementById('m' + i).textContent, c.i);
    const q = await sitio(680, 200);
    await q.setContent(html);
    await espera(400);
    await guardar(nombre, await q.screenshot({ fullPage: true }), { ancho: 620, q: 0.7 });
    await q.context().close();
  }
}

await navegador.close();
console.log('Total', Object.values(pesos).reduce((s, x) => s + x, 0), 'KB');
