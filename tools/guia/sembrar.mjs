// Datos de EJEMPLO para las capturas de la Guía de uso (entorno local
// simulado). Ver los pasos en capturas.mjs. Guarda los ids en
// <tmp>/undying-guia/ids.json para que capturas.mjs abra los pedidos.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
const API = 'http://localhost:54331/api';
const ADMIN = 'dev:admin@undying.test';
const L = (fecha, hora) => new Date(`${fecha}T${String(hora).padStart(2, '0')}:00:00-06:00`).toISOString();
const consentimiento = { privacidad: true, terminos: true, reglamento: true };

async function api(m, ruta, cuerpo, token) {
  const r = await fetch(API + ruta, { method: m, headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: cuerpo ? JSON.stringify(cuerpo) : undefined });
  const t = await r.text();
  const d = t.startsWith('{') || t.startsWith('[') ? JSON.parse(t) : t;
  if (!r.ok) throw new Error(`${m} ${ruta} → ${r.status} ${t.slice(0, 300)}`);
  return d;
}
const adm = (m, ruta, cuerpo) => api(m, ruta, cuerpo, ADMIN);
async function pagar(url, accion = 'tarjeta') {
  const r = await fetch(`${url}/${accion}`, { method: 'POST', redirect: 'manual' });
  if (r.status !== 303) throw new Error('pago ' + r.status);
}
async function web(cliente, carrito, datos = {}, accion = 'tarjeta') {
  const r = await api('POST', '/pedidos', { carrito, cliente, consentimiento, datos });
  if (accion) await pagar(r.url, accion);
  const v = await api('GET', `/pedidos/${r.pedido}?t=${encodeURIComponent(r.token)}`);
  return { ...r, v };
}
const salida = {};

// ---------- Usuarios ----------
for (const u of [
  { correo: 'diego@undying.test', nombre: 'Diego Ramírez', rol: 'ingeniero' },
  { correo: 'andres@undying.test', nombre: 'Andrés Molina', rol: 'ingeniero' },
  { correo: 'lucia@undying.test', nombre: 'Lucía Torres', rol: 'postproduccion' },
  { correo: 'carla@undying.test', nombre: 'Carla Núñez', rol: 'operacion' },
]) await adm('PUT', '/admin/usuarios', { ...u, activo: true });

// ---------- Ajustes de ejemplo ----------
const aj = await adm('GET', '/admin/ajustes');
await adm('PUT', '/admin/ajustes/avisos', { ...aj.avisos, correosEquipo: ['equipo@ejemplo.test'], correosEspacio: { estudio: ['estudio@ejemplo.test'], foro: ['foro@ejemplo.test'] }, resenaUrl: 'https://g.page/r/ejemplo/review' });

// ---------- (a) Estudio con ingeniero + productor + mezcla, tarjeta ----------
const A = await web({ nombre: 'Valeria Ruiz', correo: 'valeria@ejemplo.test', telefono: '5511112222' },
  { espacioId: 'estudio', sesiones: [{ bloqueId: 'estudio-3h', modalidadId: 'estudio-ing', inicio: L('2026-12-08', 12) }], productos: [{ id: 'productor', cantidad: 1, sesion: 0 }, { id: 'mezcla', cantidad: 1 }] },
  { proyecto: 'Luz de neón (EP)', notas: 'Grabamos voz y guitarra acústica.' });
await adm('POST', `/admin/pedidos/${A.pedido}/sesion`, { sesion: A.v.sesiones[0].id, ingenieroAsignado: 'Diego Ramírez', notas: 'Llegan 15 min antes', avisarCliente: true });
await api('POST', '/cliente/material-sesion', { t: A.token, linea: A.v.enSesion[0].id, enlace: 'https://drive.google.com/ejemplo-demos', referencias: 'Natalia Lafourcade, Hello Seahorse!', notas: 'Tonalidad en Re' });
await adm('POST', `/admin/pedidos/${A.pedido}/linea`, { linea: A.v.enSesion[0].id, asignado: 'Andrés Molina', avisarCliente: true });
salida.A = A;

// ---------- (f) Foro 12 h con cambio de color, tarjeta ----------
const B = await web({ nombre: 'Fernanda Gil', correo: 'fernanda@ejemplo.test', telefono: '5522223333', empresa: 'Producciones Faro' },
  { espacioId: 'foro', sesiones: [{ bloqueId: 'foro-12h', modalidadId: 'foro-renta', inicio: L('2026-12-15', 8), extras: [{ id: 'foro-color', opcion: 'verde' }] }], productos: [] },
  { proyecto: 'Comercial de temporada' });
await api('POST', '/cliente/invitados', { t: B.token, pedido: B.pedido, sesion: B.v.sesiones[0].id, nombres: ['Fernanda Gil', 'Óscar Peña (director)', 'Rita Salas (foto)', 'Hugo León (gaffer)', 'Ana Paula Ríos (talento)'] });
salida.B = B;

// Foro 6 h sin color, mañana pasado (para Hoy/Agenda)
const B2 = await web({ nombre: 'Marco Díaz', correo: 'marco@ejemplo.test', telefono: '5533334444' },
  { espacioId: 'foro', sesiones: [{ bloqueId: 'foro-6h', modalidadId: 'foro-renta', inicio: L('2026-12-05', 10) }], productos: [] }, { proyecto: 'Sesión de fotos' });
salida.B2 = B2;

// ---------- (b) OXXO pendiente ----------
const C = await web({ nombre: 'Iván Herrera', correo: 'ivan@ejemplo.test', telefono: '5544445555' },
  { espacioId: 'estudio', sesiones: [{ bloqueId: 'estudio-6h', modalidadId: 'estudio-dry', inicio: L('2026-12-10', 14) }], productos: [] }, { proyecto: 'Demo de banda' }, 'oxxo');
salida.C = C;

// ---------- (c) Mastering ×2 sin sesión ----------
const D = await web({ nombre: 'Kevin Soto', correo: 'kevin@ejemplo.test', telefono: '5555556666' },
  { espacioId: 'estudio', sesiones: [], productos: [{ id: 'master', cantidad: 2 }] }, { proyecto: 'Ciudad dormida' });
const [d1, d2] = D.v.trabajos;
await api('POST', '/cliente/trabajo', { t: D.token, trabajo: d1.id, accion: 'material', titulo: 'Ciudad dormida', materialUrl: 'https://wetransfer.com/ejemplo-1', referencias: 'Volumen parecido a Bad Bunny – Monaco' });
await adm('POST', `/admin/trabajos/${d1.id}`, { encargado: 'Lucía Torres', estado: 'en_proceso' });
await adm('POST', `/admin/trabajos/${d1.id}`, { estado: 'entregado', entregaUrl: 'https://drive.google.com/ejemplo-master-1' });
await api('POST', '/cliente/trabajo', { t: D.token, trabajo: d2.id, accion: 'material', titulo: 'Noche larga', materialUrl: 'https://wetransfer.com/ejemplo-2' });
await adm('POST', `/admin/trabajos/${d2.id}`, { encargado: 'Diego Ramírez' });
salida.D = D;

// Mezcla ×2: una en revisión y otra aprobada; y una esperando material
const P = await web({ nombre: 'Paola Ríos', correo: 'paola@ejemplo.test', telefono: '5566667777' },
  { espacioId: 'estudio', sesiones: [], productos: [{ id: 'mezcla', cantidad: 3 }] }, { proyecto: 'Raíces' });
const [p1, p2] = P.v.trabajos;
for (const [t, titulo] of [[p1, 'Raíces'], [p2, 'Volver']]) {
  await api('POST', '/cliente/trabajo', { t: P.token, trabajo: t.id, accion: 'material', titulo, materialUrl: 'https://drive.google.com/ejemplo-' + titulo });
  await adm('POST', `/admin/trabajos/${t.id}`, { encargado: 'Lucía Torres', estado: 'entregado', entregaUrl: 'https://drive.google.com/entrega-' + titulo });
}
await api('POST', '/cliente/trabajo', { t: P.token, trabajo: p1.id, accion: 'revision', notas: 'Subir un poco la voz en el coro y menos reverb en la caja.' });
await api('POST', '/cliente/trabajo', { t: P.token, trabajo: p2.id, accion: 'aprobar' });
salida.P = P;

// ---------- (e) Músico en línea ----------
const E = await web({ nombre: 'Sofía Méndez', correo: 'sofia@ejemplo.test', telefono: '5577778888' },
  { espacioId: 'estudio', sesiones: [], productos: [{ id: 'musico-linea', cantidad: 1, datos: [{ instrumento: 'Bajo eléctrico' }] }] }, { proyecto: 'Mar adentro' });
await api('POST', '/cliente/trabajo', { t: E.token, trabajo: E.v.trabajos[0].id, accion: 'material', titulo: 'Mar adentro', materialUrl: 'https://drive.google.com/ejemplo-mar', notas: 'Bajo con púa, estilo funk.' });
salida.E = E;

// ---------- (i) Cambio de fecha y cancelación por el cliente ----------
const G = await web({ nombre: 'Jorge Paredes', correo: 'jorge@ejemplo.test', telefono: '5588889999' },
  { espacioId: 'estudio', sesiones: [{ bloqueId: 'estudio-3h', modalidadId: 'estudio-ing', inicio: L('2026-12-18', 16) }], productos: [] }, { proyecto: 'Podcast Ruta 66' });
await api('POST', '/cliente/cambiar-fecha', { t: G.token, pedido: G.pedido, sesion: G.v.sesiones[0].id, inicio: L('2026-12-19', 16) });
await adm('POST', `/admin/pedidos/${G.pedido}/sesion`, { sesion: G.v.sesiones[0].id, ingenieroAsignado: 'Diego Ramírez', avisarCliente: false });
salida.G = G;
const H = await web({ nombre: 'Luis Vega', correo: 'luis@ejemplo.test', telefono: '5599990000' },
  { espacioId: 'estudio', sesiones: [{ bloqueId: 'estudio-3h', modalidadId: 'estudio-dry', inicio: L('2026-12-22', 12) }], productos: [] });
await api('POST', '/cliente/cancelar', { t: H.token, pedido: H.pedido, motivo: 'Se movió la gira' });
salida.H = H;

// ---------- (j) Pedidos del panel ----------
const crearPanel = (cuerpo) => adm('POST', '/admin/pedidos', { libre: true, ...cuerpo });
const I = await crearPanel({ carrito: { espacioId: 'estudio', sesiones: [{ bloqueId: 'estudio-3h', modalidadId: 'estudio-dry', inicio: L('2026-12-01', 16) }], productos: [] },
  cliente: { nombre: 'Roberto Lara', correo: 'roberto@ejemplo.test', telefono: '5510101010' }, datos: { proyecto: 'Sencillo "Norte"' }, accion: 'pago_manual', pagoManual: { metodo: 'transferencia', referencia: 'SPEI 482913' } });
const Iv = await adm('GET', `/admin/pedidos/${I.pedidoId}`);
await adm('POST', `/admin/pedidos/${I.pedidoId}/hora-extra`, { sesion: Iv.sesiones[0].id, horas: 1, cobro: { modo: 'pendiente' } });
salida.I = I;
const J = await crearPanel({ carrito: { espacioId: 'estudio', sesiones: [{ bloqueId: 'estudio-3h', modalidadId: 'estudio-ing', inicio: L('2026-12-02', 11) }], productos: [] },
  cliente: { nombre: 'Mariana Cruz', correo: 'mariana@ejemplo.test', telefono: '5520202020' }, datos: { proyecto: 'Audiolibro' }, accion: 'enlace', apartadoHoras: 24 });
salida.J = J;
const K = await crearPanel({ carrito: { espacioId: 'estudio', sesiones: [{ bloqueId: 'estudio-6h', modalidadId: 'estudio-ing', inicio: L('2026-12-02', 15) }], productos: [] },
  cliente: { nombre: 'Tomás Aguilar', correo: 'tomas@ejemplo.test', telefono: '5530303030' }, datos: { proyecto: 'Banda Los Faroles' }, accion: 'pago_manual', pagoManual: { metodo: 'efectivo', referencia: 'Recibo 0042' } });
salida.K = K;

// ---------- (g) Visita ----------
const vis = await api('POST', '/visitas', { espacio: 'estudio', nombre: 'Daniela Ortiz', correo: 'daniela@ejemplo.test', telefono: '5540404040', inicio: L('2026-12-03', 17), notas: 'Quiero grabar un EP en enero.', consentimiento });
salida.vis = vis;

// ---------- (h) Solicitudes y cotización compartida ----------
await api('POST', '/solicitudes', { nombre: 'Agencia Ejemplo', correo: 'contacto@ejemplo.test', telefono: '5550505050', espacio: 'estudio', descripcion: 'Necesitamos un jingle de 30 segundos para una campaña de radio, con locución y música original.', consentimiento });
await api('POST', '/solicitudes', { nombre: 'Charlas de Barrio', correo: 'charlas@ejemplo.test', telefono: '5560606060', descripcion: 'Queremos grabar nuestro podcast en video con 3 cámaras.', carrito: { espacioId: 'estudio', sesiones: [{ bloqueId: 'estudio-3h', modalidadId: 'estudio-ing', inicio: null, extras: [{ id: 'estudio-video' }] }], productos: [] }, consentimiento });
const cot = await api('POST', '/cotizaciones', { carrito: { espacioId: 'estudio', sesiones: [{ bloqueId: 'estudio-6h', modalidadId: 'estudio-ing', inicio: null }], productos: [{ id: 'mezcla', cantidad: 3 }, { id: 'master', cantidad: 3 }] } });
await fetch(`${API}/cotizaciones/${cot.codigo}`);
salida.cot = cot;

// ---------- Bloqueos, días especiales y cupón ----------
await adm('POST', '/admin/bloqueos', { espacio: 'estudio', inicio: L('2026-12-04', 10), fin: L('2026-12-04', 14), nota: 'Mantenimiento de consola' });
await adm('POST', '/admin/bloqueos', { espacio: 'estudio', inicio: L('2026-12-03', 11), fin: L('2026-12-03', 16), nota: 'Reserva por WhatsApp: Grupo Ejemplo' });
await adm('POST', '/admin/excepciones', { espacio: 'estudio', fecha: '2026-12-25', cerrado: true, ventanas: [], nota: 'Navidad' });
await adm('POST', '/admin/excepciones', { espacio: 'estudio', fecha: '2026-12-24', cerrado: false, ventanas: [{ abre: 600, cierra: 960 }], nota: 'Nochebuena' });
await adm('PUT', '/admin/catalogo/cupones', { codigo: 'BIENVENIDA10', descripcion: 'Primera reserva', tipo: 'porcentaje', valor: 10, espacioId: null, desde: null, hasta: null, usosMax: 50, activo: true });

const ids = JSON.stringify(Object.fromEntries(Object.entries(salida).map(([k, v]) => [k, { pedido: v.pedido ?? v.pedidoId, token: v.token, numero: v.numero, visita: v.visita, codigo: v.codigo }])), null, 1);
mkdirSync(join(tmpdir(), 'undying-guia'), { recursive: true });
writeFileSync(join(tmpdir(), 'undying-guia', 'ids.json'), ids);
console.log(ids);
