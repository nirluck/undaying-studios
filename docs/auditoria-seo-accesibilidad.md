# Auditoría SEO, accesibilidad y medición · undyingstudios.mx

Revisión del 1 de diciembre de 2026 sobre el sitio publicado (build del 24 de
noviembre) y el código de `main` (e8fadde). No se cambió nada en el sitio ni
en el repositorio salvo este documento.

**Cómo se midió**

- Códigos de estado, redirecciones y cabeceras: `curl` contra el sitio en vivo
  (48 URLs, incluidas todas las del WordPress anterior).
- HTML tal como llega (sin JavaScript) y página ya renderizada en un Pixel 7
  emulado (Playwright).
- Lighthouse 12.8 en móvil (red 4G lenta simulada, CPU 4× más lenta) y
  escritorio, desde una computadora en CDMX. Son datos de laboratorio: Google
  todavía no tiene datos de campo (CrUX) para un sitio con este tráfico.
- axe-core 4 (el mismo motor de Lighthouse) sobre las páginas, con el widget
  de reserva abierto y en Mis reservas.
- Prueba de teclado en el widget del estudio en vivo (sin enviar nada).

**Resumen en una línea:** el sitio está técnicamente sano (rápido, indexable,
redirecciones correctas, JSON-LD válido). Lo que falta es lo que necesitan
las campañas (no hay ninguna medición), contenido en la portada, que el texto
de las landings venga en el HTML, y arreglar el foco del widget de reserva
con teclado.

---

## Prioridades

| # | Prioridad | Tema | Esfuerzo |
|---|---|---|---|
| 1 | Crítico | No hay medición de visitas ni conversiones | 1–2 días |
| 2 | Crítico | El token de acceso de Mis reservas va en la URL: se filtraría a Google y Meta al poner etiquetas | 1–2 h (antes del punto 1) |
| 3 | Crítico | El aviso de privacidad no cubre analítica ni publicidad con Google y Meta | Redacción + revisión legal |
| 4 | Alto | La portada tiene 33 palabras visibles y 2 enlaces; antes era la página del foro y posicionaba | 0.5–1 día + copy del cliente |
| 5 | Alto | El widget de reserva pierde el foco del teclado al elegir cualquier opción | 2–4 h |
| 6 | Alto | Botones naranjas principales con contraste 3.26:1 (mínimo 4.5:1) | 30 min + decisión de marca |
| 7 | Alto | 70–75 % del texto de estudio y foro lo arma JavaScript; 15–17 enlaces son `href="#"` en el HTML | 1–2 días |
| 8 | Alto | La portada en celular descarga 4.9 MB de video al entrar | 2–4 h |
| 9 | Alto | Carruseles y cintas que se mueven solos sin forma de pausarlos | 2–3 h |
| 10 | Alto | Perfil de Empresa de Google y horarios sin confirmar (sitio, JSON-LD y panel no coinciden) | Cliente |
| 11 | Medio | JSON-LD: calificación autoasignada, logo SVG blanco, entidades sin enlazar | 1 h |
| 12 | Medio | Nombres accesibles que no incluyen el texto visible (portada, clips, WhatsApp) | 30 min |
| 13 | Medio | Pestañas y opciones sin navegación con flechas; errores del formulario sin ligar al campo | 3–4 h |
| 14 | Medio | Páginas nuevas para búsquedas concretas (podcast, videoclip, ciclorama, mezcla) | Material del cliente |
| 15 | Bajo | Detalles técnicos: sitemap con fecha fija, duplicados `/index.html`, `favicon.ico`, ancla `#ciclorama`, doble salto con www | 1 h |
| 16 | Bajo | Imágenes que pueden pesar menos (~240 KB en estudio móvil) y mapa de Google cargado aunque no se use | 2 h |

---

## 1. SEO técnico

### Lo que está bien (verificado en vivo)

- HTTPS y dominio sin www: `http://`, `https://www.` y `http://www.` llegan a
  `https://undyingstudios.mx/…` con 301.
- Todas las redirecciones del WordPress funcionan: `/reservacion-3|6|12-horas/`
  → `/foro/#tarifas`, `/agendar-recorrido/` → `/foro/#scouting`,
  `/privacy-policy/` → `/aviso-de-privacidad/`, los tres sitemaps viejos →
  `/sitemap.xml`, los tres PDF con URL antigua → `/foro/documentos/…`, y
  `/wp-admin/`, `/wp-login.php`, `/xmlrpc.php`, `/wp-content/…`, `/wp-json/`
  responden 410.
- `/no-existe/` responde 404 con `noindex`. `/estudio/prueba-reserva/` ya no
  está publicada (404). `/admin/` y `/reservas/` llevan `noindex, nofollow`.
- `robots.txt` permite todo y apunta al sitemap; el sitemap trae las 5 páginas
  públicas.
- Cada página pública tiene un solo `h1`, `lang="es-MX"`, canonical absoluto,
  title de 37–55 caracteres y description de 125–156.
- Open Graph con imagen 1200×630 (89–106 KB) y `twitter:card` en las tres
  páginas principales.
- Brotli, HSTS, `nosniff`, `X-Frame-Options`, caché de un año en `assets/` y
  HTML con `must-revalidate`. El `.htaccess` de producción está activo.
- `hreflang` no hace falta: hay un solo idioma y una sola región.

### Hallazgos

**[Alto] Texto y enlaces que arma JavaScript.** Medido en vivo:

| Página | Palabras en el HTML | Palabras ya renderizado | Enlaces `href="#"` en el HTML |
|---|---|---|---|
| `/estudio/` | 550 | 2,468 | 17 |
| `/foro/` | 406 | 1,341 | 15 |

Salas, equipo, tarifas, postproducción, servicios legales, reseñas, preguntas
frecuentes, galería y producciones se pintan en el navegador
(`estudio/src/main.js:176-697`, `foro/src/main.js:181-349`). Los enlaces a
WhatsApp, a los términos, al reglamento, al aviso de privacidad y al foro
desde el pie del estudio (`estudio/index.html:380`, `387-388`) llevan `#` hasta
que corre el script. Las 11 fotos de los dos carruseles del foro no tienen
`src` en el HTML (`foro/index.html:155-182`); el script pone la primera al
cargar y las demás al avanzar.

Google sí ejecuta JavaScript, pero lo hace en una segunda pasada; Bing lo hace
de forma parcial, y los rastreadores de vistas previas y de asistentes de IA
casi nunca. **Propuesta:** generar esas secciones al compilar con un plugin de
Vite que use los mismos `data.js` (el JS del navegador solo agrega la
interacción). Es el paso F9 de `docs/publicacion-produccion.md`. Los precios
del panel ya se leen al compilar, así que también saldrían en el HTML.

**[Medio] Datos estructurados (JSON-LD).** Válidos, con estos puntos:

- *Calificación 5.0 de 25 reseñas* en `RecordingStudio` y en `LocalBusiness`
  (`estudio/vite.config.js:31`, `foro/vite.config.js:107`). Google no muestra
  estrellas cuando un negocio califica su propia ficha (reseñas
  "autoasignadas"), así que hoy no aporta. No penaliza. Además las dos
  entidades declaran las mismas 25 reseñas. Propuesta: quitar
  `aggregateRating` de las dos y dejar las reseñas visibles en la página.
- *Logo del estudio:* apunta a `/estudio/brand/monograma-blanco.svg`, blanco
  sobre transparente; en fondos claros no se ve. Usar
  `https://undyingstudios.mx/icon-512.png`, que ya usa la organización.
- *Entidades sin enlazar:* `parentOrganization` del estudio y del foro repite
  nombre y URL en vez de `{"@id": "https://undyingstudios.mx/#organizacion"}`,
  que es el `@id` declarado en la portada. Con el `@id` Google une las tres.
- *Horario del foro:* `openingHours: "Mo-Su 09:00-18:00"`
  (`foro/vite.config.js:104`), igual que el pie del foro, pero el panel dice
  8:00–20:00 y los dos están "por confirmar". El estudio no publica horario
  (`estudio/src/data.js:513`, "Con cita previa"). Debe coincidir con el Perfil
  de Empresa de Google.
- *FAQPage:* desde 2023 Google solo muestra resultados de preguntas
  frecuentes en sitios de gobierno y salud, así que no habrá resultado
  enriquecido. No estorba y lo leen otros buscadores; se puede quedar.
- *Ofertas:* las 22 del estudio y 3 del foro están bien formadas. No generan
  resultados enriquecidos por sí solas (no son productos), pero sirven de
  contexto.
- La Prueba de resultados enriquecidos de Google se corre en
  search.google.com/test/rich-results con cada URL. Con los cambios de arriba
  debe salir "Fragmentos de reseñas: no aplica" y "Breadcrumb: válido".

**[Bajo] Detalles.**

- `sitemap.xml` tiene `lastmod` 2026-10-31 escrito a mano
  (`home/public/sitemap.xml`), aunque el sitio se actualizó el 24 de
  noviembre. Generarlo al compilar con la fecha del build.
- `/index.html` y `/foro/index.html` responden 200 con el mismo contenido.
  El canonical lo resuelve; una regla 301 en `.htaccess` lo deja limpio.
- `/reservacion-12-horas-recolor/` redirige a `/foro/#ciclorama`, pero esa
  ancla no existe en el foro. Cambiar la regla a `#tarifas` o poner
  `id="ciclorama"` en la tarjeta de 12 horas.
- `/favicon.ico` da 404 (y descarga la página 404 de 17 KB cada vez que un
  navegador o rastreador lo pide). Copiar `favicon-32.png` como `favicon.ico`.
- `http://www.undyingstudios.mx/…` hace dos saltos (primero a https con www,
  luego sin www). Lo hace Hostinger antes del `.htaccess`; no afecta.
- Títulos con dos puntos en el foro ("Dimensiones del foro:", "Amenidades
  Disponibles:") y el `h3` "Horarios De Atención" en el pie: vienen del
  WordPress; se dejan por migración fiel salvo que el cliente quiera ajustarlos.

---

## 2. SEO de contenido y local

**[Alto] La portada.** En el WordPress, `/` era la página del foro y es la
que posicionaba para "renta de foro audiovisual CDMX". Hoy `/` es el selector:
33 palabras visibles en celular, 2 enlaces, sin dirección, teléfono, reseñas
ni enlace al aviso de privacidad. Los `aria-label` de los paneles ayudan, pero
no sustituyen contenido. Google tiene que trasladar ese posicionamiento a
`/foro/`, y eso suele tardar semanas.

Qué hacer:

1. **Primero medir:** en Search Console → Rendimiento, filtrar por página `/`
   y por las consultas "foro", "renta de foro", "estudio de grabación" para
   ver si la portada perdió posiciones desde la publicación y si `/foro/` ya
   las está tomando.
2. Si perdió, agregar debajo del selector una sección de texto (sin tocar la
   animación de arriba): qué es cada espacio en dos o tres líneas, a quién va
   dirigido, dirección y teléfono, tres reseñas, enlaces a tarifas, visita y
   preguntas frecuentes, y un pie con aviso de privacidad y redes. Se arma con
   textos que el cliente ya aprobó en las landings; lo que sea nuevo lo tiene
   que aprobar el cliente.

**Palabras clave por página (intención de búsqueda).**

| Página | Búsquedas principales | Estado |
|---|---|---|
| `/foro/` | renta de foro audiovisual CDMX, foro de grabación, foro para videoclip, foro para podcast, foro para fotografía, renta de ciclorama | Title y h1 bien. "Ciclorama" casi no aparece como texto propio; "videoclip" y "podcast" solo en la cinta de usos y las FAQ. |
| `/estudio/` | estudio de grabación CDMX, renta de estudio de grabación, grabar una canción, mezcla y masterización, Dry Hire | Title, h1 y description bien. |
| `/` | Undying Studios, foro y estudio de grabación en Naucalpan | Title genérico pero correcto para la marca. |

Nota sobre ubicación: el estudio está en Naucalpan (Estado de México) y las
páginas apuntan a "CDMX". Es correcto para lo que la gente busca, pero en el
mapa de Google la cercanía pesa: para búsquedas de gente en el sur de la
ciudad el Perfil de Empresa competirá peor. Las campañas pueden compensarlo.

**[Alto] Perfil de Empresa de Google y NAP.** Nombre, dirección y teléfono
son iguales en todo el sitio (Arrayanes 13, Lomas de San Mateo, 53200
Naucalpan de Juárez; +52 55 1743 2034). El correo cambia por espacio
(`music@` en el estudio, `foro@` en el foro), lo cual está bien. Para el
cliente:

- Confirmar si hay uno o dos perfiles. Google permite perfiles separados
  para áreas de un mismo negocio solo si atienden de forma distinta; si no,
  conviene uno con categorías principal y secundarias.
- Que el horario del perfil sea el mismo que el del sitio y el panel.
- Enlace del perfil hacia `/foro/` o `/estudio/` (no a `/`), con
  `?utm_source=google&utm_medium=organic&utm_campaign=perfil-empresa` para
  verlo en Analytics.
- Servicios con precio, fotos recientes de los dos espacios, respuesta a cada
  reseña y una publicación al mes.

**[Medio] Páginas nuevas (con material del cliente, sin inventar).**

| Página propuesta | Búsqueda | Qué hace falta del cliente |
|---|---|---|
| `/foro/ciclorama/` | renta de ciclorama, fondo infinito CDMX | Medidas del ciclorama y del piso, colores disponibles y cómo se cobra el cambio, fotos del ciclorama con luz |
| `/foro/videoclip/` | foro para videoclip | Ya existen los videoclips grabados ahí; faltan qué incluye la renta para un rodaje (planta de luz, carga y descarga, estacionamiento) |
| `/foro/podcast/` o `/estudio/podcast/` | estudio de podcast CDMX, foro para podcast | Decidir en cuál espacio vive el podcast (hoy aparece en los dos y competirían entre sí), equipo, paquetes, fotos del set |
| `/estudio/mezcla-y-master/` | mezcla y masterización, máster analógico | Los precios ya están; faltan ejemplos (antes y después, o tracks con permiso del artista) |

Cada una sirve también como landing de anuncios para esa búsqueda.

**Imágenes.** Todas las imágenes tienen `alt`. Los `alt` del foro vienen del
WordPress y repiten "foro para foto y video de Undying Studios"; se dejan por
migración fiel, pero conviene que el cliente apruebe versiones más
descriptivas. Formato WebP con `srcset` en casi todo; los logos de artistas
son PNG (`bomba-estereo.png` pesa 25 KB para mostrarse a 31 px de alto).

---

## 3. Rendimiento y Core Web Vitals (móvil)

Lighthouse en vivo, 1 de diciembre:

| Página | Rendimiento | FCP | LCP | TBT | CLS | Peso total |
|---|---|---|---|---|---|---|
| `/` móvil | 93 | 1.0 s | 1.5 s | 150 ms | 0 | **5,015 KiB** |
| `/estudio/` móvil | 99 | 1.4 s | 1.8 s | 60 ms | 0.011 | 3,913 KiB |
| `/foro/` móvil | 99 | 1.5 s | 1.8 s | 90 ms | 0 | 2,012 KiB |
| `/reservas/` móvil | 95 | 0.9 s | 0.9 s | 0 ms | **0.144** | 86 KiB |
| `/aviso-de-privacidad/` móvil | 100 | 0.9 s | 0.9 s | 0 ms | 0.014 | 78 KiB |
| `/`, `/estudio/`, `/foro/` escritorio | 100 / 100 / 99 | — | 0.4–0.5 s | 0 ms | ≤0.005 | 7,003 / 5,354 / 4,182 KiB |

LCP y CLS están muy por debajo de los límites de Google (2.5 s y 0.1). INP no
se mide en laboratorio; con un TBT de 60–150 ms debería salir bien. Para
tener el dato real, enviar Core Web Vitals a Analytics cuando se instale
(ver sección 5).

**[Alto] Video en celular.** El peso viene casi todo del video:

- Portada: descarga **los dos** videos móviles al entrar (`hero-mobile.mp4`
  3.3 MB y `foro-mobile.mp4` 1.7 MB). Speed Index 5.7 s.
- Estudio: `hero-mobile.mp4` 3.3 MB. Foro: `foro-mobile.mp4` 1.7 MB.

Con tráfico de anuncios en datos móviles esto cuesta saldo al visitante y
puede bajar la calidad de la página de destino. Propuesta:

1. Recomprimir los videos móviles a ~1 MB (540p, H.264 a menor bitrate o
   AV1/WebM con respaldo MP4; los loops de portada no necesitan más).
2. Empezar a bajar el video hasta después del evento `load` y solo si el
   panel está a la vista; mientras, se ve el póster (que ya es la imagen LCP).
3. En la portada en celular, reproducir solo el panel que se está viendo.

**[Bajo]** `/reservas/` mueve el pie al cargar (CLS 0.144): reservar alto
mínimo para `<main>`. Ahorros de imagen: ~240 KB en estudio móvil
(`sizes` de las tarjetas de público y miniaturas de salas), 65 KB en
`terraza-800.webp` del foro. El mapa de Google del foro baja ~450 KB de
JavaScript en escritorio; se puede mostrar una imagen del mapa y cargar el
iframe al hacer clic (de paso, Google no pone cookies hasta ese clic).
Las fuentes (Wix Madefor, Montserrat, Norwester) ya son locales, precargadas y
en WOFF2.

---

## 4. Accesibilidad (WCAG 2.1 AA)

Lighthouse da 95–100, pero solo revisa lo automático. Con teclado y con axe
sobre el widget abierto salen estos puntos:

**[Alto] El widget de reserva pierde el foco.** Probado en vivo en
`/estudio/`: al elegir "Sin ingeniero" con Enter, o al sumar un servicio con
"+", el foco pasa al `<body>`. Quien usa teclado o lector de pantalla pierde
su lugar y tiene que volver a recorrer el diálogo desde arriba. Causa:
`cambio()` llama a `pintar()`, que reemplaza todo el contenido con
`innerHTML` (`shared/reservas/widget.ts:140-147`, `222-243`). Arreglo: antes
de repintar, guardar qué control tenía el foco (por sus atributos `data-*`) y
devolvérselo después. Lo demás del diálogo está bien: es un `<dialog>` con
`showModal()`, título ligado, foco inicial en "Cerrar", Escape cierra y el
foco vuelve al botón que lo abrió.

Otros puntos del widget:

- El campo de cupón solo tiene `placeholder="Código"`, sin etiqueta
  (`widget.ts:511`).
- Los mensajes de error (`.rv-error`) no están ligados al campo ni se
  anuncian, salvo el general con `role="alert"`. Agregar `aria-invalid` y
  `aria-describedby` al campo correspondiente.
- El resumen tiene `aria-live="polite"` y se repinta completo con cada cambio:
  el lector lee el resumen entero cada vez. Mejor anunciar solo el total.
- Contraste: textos secundarios de las opciones 4.28:1 (`.rv-op span`,
  `.rv-bloque span`, `#a29d97` sobre `#3e3834`), ayuda de extras 2.73:1,
  días de la semana y leyenda del calendario 4.21:1 (`#95908a` sobre
  `#2b3034`) (`shared/reservas/reservas.css:81,105,132,135`).
- Las opciones (`role="radio"`) son cada una una parada de Tab y no responden
  a las flechas, como se espera en un grupo de opciones.

**[Alto] Contraste de los botones naranjas.** Texto `#fff6f0` sobre `#c97438`
= 3.26:1 en todos los "Reservar sesión", "Reservar foro", "Agendar visita" y
los CTA de la portada (16 px, peso 600: necesita 4.5:1). Al pasar el mouse
(`#eb9050`) baja a 2.28:1 (`shared/styles/base.css:125-127`). Lighthouse no
lo marca en estudio y foro (probablemente el brillo animado del botón le
impide calcular el fondo), pero el cálculo directo de los dos colores falla. Opciones: fondo `#a55a27` con el mismo texto
(4.81:1), o texto oscuro `#1b1f21` sobre el naranja actual (4.78:1; en hover
6.83:1). Es decisión de marca.

**[Alto] Contenido que se mueve solo.** Los dos carruseles de fotos del foro
avanzan cada 5 s (`foro/src/main.js:171`), la cinta de usos del foro cada
2.5 s (`foro/src/main.js:141`), la de artistas del estudio corre sin parar, y
los videos de portada están en bucle. Solo se detienen al pasar el mouse o con "reducir
movimiento" del sistema. WCAG 2.2.2 pide un control para pausar lo que se
mueve más de 5 segundos. Propuesta: un botón de pausa discreto en carruseles
y cintas, y que el carrusel se detenga cuando recibe el foco.

**[Medio] Nombre accesible distinto del texto visible** (WCAG 2.5.3: quien
usa control por voz dice lo que ve):

- Paneles de la portada: el nombre es "Renta de foro audiovisual en CDMX" pero
  se ve "Entrar al foro" (`home/index.html:44,71`). Propuesta: "Entrar al
  foro: renta de foro audiovisual en CDMX" (y su equivalente del estudio).
- Videoclips del foro: `aria-label="Ver …"` en 12 botones; quitar el
  `aria-label` y dejar que el título visible sea el nombre
  (`foro/src/main.js:285`).
- Botón flotante de WhatsApp del estudio: se ve "¿Dudas? Escríbenos" y el
  nombre es "Escríbenos por WhatsApp" (`estudio/index.html:420`).

**[Medio] Pestañas.** Salas y equipo usan `role="tab"` pero sin flechas ni
`tabindex` itinerante; las pestañas de sala del equipo no tienen
`aria-controls`, y un mismo `tabpanel` lo comparten dos listas
(`estudio/src/main.js:228-336`). El selector "Con ingeniero / Dry Hire" de
tarifas (`role="radio"`) tiene lo mismo.

**[Bajo]**

- Carrusel de reseñas del estudio: se desplaza pero no se puede enfocar con
  teclado (`#reviews`, axe "scrollable-region-focusable"). Agregar
  `tabindex="0"` y `role="region"`.
- Estrellas: `aria-label` sobre un `<p>` no se lee en varios lectores; usar
  `role="img"`.
- Mis reservas: todo `<main>` es `aria-live` (`home/reservas/index.html:24`),
  así que el lector lee la página completa con cada cambio. Mejor mover el
  foco al `h1` después de pintar.
- Barra de progreso del reproductor: solo funciona con mouse
  (`estudio/src/main.js:499`); los botones de pista sí funcionan con teclado.
- El modal viejo de Prospex (`#modal`, `div role="dialog"`) sigue en el HTML
  sin trampa de foco; ya no se usa con el widget activo. Quitarlo cuando se
  apaguen los calendarios de Prospex.

**Lo que está bien:** enlace "Ir al contenido", foco visible naranja en todo
el sitio (5.97:1), `lang` correcto, formularios de Mis reservas y de datos del
widget con `<label>` y `autocomplete`, objetivos táctiles de 24 px o más,
movimiento reducido respetado, videos decorativos con `aria-hidden`, iframes
de mapa y YouTube con `title`, lightbox con Escape y retorno de foco.

---

## 5. Campañas y medición

**Estado actual (verificado):** no hay Google Analytics, Tag Manager, etiqueta
de Google Ads, Meta Pixel ni ningún otro script de medición, ni en el código
ni en las páginas publicadas. Los únicos dominios externos que cargan son
Supabase (la API), Google Maps y, al hacer clic en un video, YouTube sin
cookies. Hoy no hay forma de saber cuántas reservas trae un anuncio.

**[Crítico] Antes de poner cualquier etiqueta: el token de la URL.** Los
enlaces de Mis reservas y la página de confirmación llevan el acceso del
cliente en la URL: `/reservas/?pedido=…&t=…` (`shared/reservas/mis-reservas.ts:15-16`,
`284-286`), y la página de cancelación de pago vuelve a
`/estudio/?pago=cancelado&pedido=…&t=…` (`shared/reservas/landing.ts:59-61`).
Analytics y el Pixel mandan la URL completa en cada visita, así que el token
llegaría a Google y a Meta. Hay que quitar `t` (y `cotizacion`) de la URL que
se reporta, o reemplazarla con `history.replaceState` antes de que cargue
cualquier etiqueta. `/reservas/` ya tiene `referrer: no-referrer`, eso está
bien.

**Eventos propuestos** (nombres de GA4; los mismos se mandan a Google Ads y
Meta):

| Evento | Cuándo | Datos | Conversión |
|---|---|---|---|
| `abrir_reserva` | Se abre el widget | espacio, origen (tarifas, cotizador, visita) | No (embudo) |
| `begin_checkout` | Se manda a pagar a Stripe | valor, moneda MXN, espacio | No (embudo) |
| `purchase` | Pedido pagado en `/reservas/?pedido=…` | `transaction_id` = número de pedido, valor | **Principal** |
| `generate_lead` | Se envía una solicitud de cotización o proyecto | espacio, tipo | **Sí** |
| `agendar_visita` | Se agenda el scouting | espacio | **Sí** |
| `contacto_whatsapp` | Clic en cualquier enlace a WhatsApp | ubicación del botón | Secundaria |
| `como_llegar` / `correo` | Clic en mapa o correo | — | No |

Cómo hacer que la venta cuente siempre:

- En el navegador, `purchase` se manda una sola vez por pedido (se recuerda en
  `localStorage`) y solo si el estado es pagado.
- Los pagos en OXXO se confirman horas después y el cliente puede no volver a
  la página. Para esos, y como respaldo de todos, mandar la venta desde el
  webhook de Stripe en la función de Supabase: GA4 Measurement Protocol, Meta
  Conversions API y Google Ads (conversiones mejoradas o importación). Con el
  mismo número de pedido como identificador, cada plataforma descarta el
  duplicado.
- En GA4, marcar `checkout.stripe.com` como referencia no deseada para que la
  venta no se atribuya a Stripe.

**Herramientas.** Propuesta: Google Tag Manager con Consent Mode v2, GA4,
etiqueta de conversiones de Google Ads y Meta Pixel, todos alimentados por un
`dataLayer` que el sitio llena con los eventos de arriba (un módulo
`shared/medicion.ts`). Si nadie de marketing va a mover etiquetas por su
cuenta, se puede usar `gtag.js` directo y ahorrar ~80 KB.

**UTM.** Todas las URLs de anuncios con `utm_source`, `utm_medium` y
`utm_campaign` (por ejemplo `?utm_source=meta&utm_medium=cpc&utm_campaign=foro-videoclip`).
Google Ads con etiquetado automático (`gclid`). WhatsApp no deja medir qué pasa
después del clic; si el cliente quiere saber qué anuncio trajo cada mensaje,
se puede agregar al texto prellenado una referencia corta (cambio de copy, lo
aprueba el cliente).

**[Crítico] Consentimiento y aviso de privacidad.** La LFPDPPP no exige un
banner de aceptación previa como en Europa, pero sí que el aviso de privacidad
diga qué tecnologías de rastreo se usan, para qué, con quién se comparten los
datos y cómo desactivarlas, y que haya una advertencia visible al entrar. Hoy
el aviso (`home/aviso-de-privacidad/index.html:82-84`) dice que el sitio usa
cookies "para medir la efectividad de nuestras campañas", pero:

- no nombra a Google ni a Meta, y la sección de transferencias solo menciona
  Stripe, almacenamiento y contabilidad;
- las finalidades secundarias no incluyen publicidad ni medición de anuncios;
- dice "www.undyingstudios.mx" (el sitio vive sin www).

Si se mandan correo o teléfono cifrados a Google o Meta (conversiones
mejoradas, Conversions API), eso también debe estar en el aviso. Propuesta: un
banner sencillo abajo ("Usamos cookies para medir visitas y anuncios"
con Aceptar y Rechazar), Consent Mode v2 con todo en "denegado" hasta que la
persona acepte, y un enlace "Preferencias de cookies" en el pie. La redacción
final del aviso la debe revisar el abogado del cliente.

**Landings para anuncios.** `/foro/` y `/estudio/` sirven como destino:
cargan rápido, el h1 dice lo que se busca y el botón de reserva está arriba.
Lo que les falta para anuncios:

- El precio no se ve en el primer pantallazo (está en Tarifas). Un "desde
  $2,000 por 3 horas" junto al botón ayuda a que el anuncio y la página
  digan lo mismo (copy del cliente).
- La portada no sirve como destino de anuncios: no tiene precio, contacto ni
  aviso de privacidad.
- Para campañas por tema (videoclip, podcast, ciclorama), las páginas
  propuestas en la sección 2 sirven como landings específicas.

---

## Decisiones que necesito

**Del usuario**

1. ¿Genero al compilar el contenido de estudio y foro (punto 7, 1–2 días)?
2. ~~¿Hago ya el arreglo de foco del widget y las correcciones pequeñas?~~
   Hecho (ver la última sección).
3. Medición: ¿GTM o `gtag.js` directo? ¿Quién va a manejar las campañas
   (ustedes o una agencia)? Necesito los IDs de GA4, Google Ads y Meta cuando
   existan.
4. ¿Conversiones del lado del servidor desde el webhook de Stripe (GA4, Meta
   y Google Ads)? Implica guardar tokens de Meta y Google en los secretos de
   Supabase y desplegar la función (con tu permiso).

**Del cliente**

5. Portada: ¿se agrega una sección de contenido debajo del selector? (después
   de revisar Search Console).
6. Botones naranjas (y la pestaña de equipo seleccionada): ¿fondo más
   oscuro `#a55a27` o texto oscuro sobre el naranja actual?
7. Horarios reales del foro y del estudio (sitio, JSON-LD, panel y Perfil de
   Empresa).
8. Perfil de Empresa: ¿uno o dos? ¿Quién tiene acceso?
9. ¿Se quita la calificación 5.0 de los datos estructurados?
10. Videos: ¿se pueden recomprimir y que en celular la portada reproduzca
    solo el panel visible?
11. ¿Botón de pausa visible en carruseles y cintas?
12. Aviso de privacidad: aprobar la actualización con Google y Meta (con su
    abogado) y decidir si el banner pide aceptar antes de medir.
13. Páginas nuevas: cuáles hacer y el material para cada una (tabla de la
    sección 2). Y en cuál espacio vive el podcast.

---

## Aplicado el 1 de diciembre (sin publicar)

Cambios en el código, compilados y probados en local. Todavía no están en
Hostinger ni en un commit.

- **Foco del widget** (`shared/reservas/widget.ts`): antes de repintar se
  guarda qué control tenía el foco (atributos `data-*` y `name`, dentro de su
  sesión) y después se le devuelve al equivalente. Si quedó deshabilitado,
  pasa al otro botón del mismo servicio; si ya no existe (se quitó la sesión),
  pasa al título del diálogo (`tabindex="-1"`). Funciona igual al repintar el
  resumen. Verificado con teclado: al elegir modalidad o bloque, al sumar y
  restar servicios y al quitar una sesión, el foco se queda dentro del
  diálogo.
- **Cupón** con `aria-label="Código de descuento"`.
- **Contraste del widget** (`shared/reservas/reservas.css`): textos
  secundarios de opciones y bloques a `#b0aba5` (5.06:1 sobre la opción
  elegida), días de la semana y leyenda del calendario a `--ink-3`
  (4.96:1). axe ya no marca contraste en el widget del estudio. Queda la
  ayuda de extras no disponibles del foro (`.rv-extra.is-off`, opacidad 0.6);
  WCAG exime a los controles inactivos.
- **Portada** (`home/index.html`): se quitaron `aria-label` y
  `aria-describedby` de los dos paneles. Así el nombre de cada enlace es su
  texto visible ("Foro audiovisual · Foro · Filma, fotografía y transmite… ·
  Entrar al foro"); con un `aria-label` más corto, axe lo seguía marcando
  porque no incluía todo el texto visible. La animación sigue con
  `aria-hidden`. axe sin errores en la portada.
- **Videoclips del foro** sin `aria-label`: el nombre es el título y artista
  que se ven.
- **WhatsApp flotante del estudio**: "¿Dudas? Escríbenos por WhatsApp".
- **Reseñas del estudio**: el carrusel es `role="region"` con
  `tabindex="0"`; las estrellas (estudio y foro) llevan `role="img"`.
- **Mis reservas**: sin `aria-live` en `<main>`; cuando una vista reemplaza
  todo el contenido y el foco se pierde, pasa al `h1`. `.mr` ya tenía
  `min-height: 70vh`, así que el salto del pie (CLS 0.144) no viene de ahí y
  queda pendiente de investigar.
- **JSON-LD**: logo de estudio y foro = `icon-512.png`; `parentOrganization`
  = `{"@id": "https://undyingstudios.mx/#organizacion"}`.
- **`.htaccess`**: `/reservacion-12-horas-recolor/` → `/foro/#tarifas`.
- **`favicon.ico`** de 16, 32 y 48 px, hecho desde `icon-512.png`.

Pruebas: `npm run test:reservas` 39/39, `npm run check:reservas` sin
errores, `node tools/qa-site.mjs` sin problemas salvo los avisos de CORS
esperados en local.

Hallazgo nuevo al verificar: la pestaña de equipo seleccionada
(`.gtab[aria-selected="true"]`, `shared/styles/base.css:289`) es blanco
sobre el mismo naranja (3.48:1). Entra en la decisión 6.
