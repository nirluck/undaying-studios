<script lang="ts">
  // Guía de uso del sistema, para quien opera el panel. Las capturas viven en
  // admin/public/guia/ y son de un entorno local con datos de ejemplo.
  import { onMount, tick } from 'svelte';
  import { sesion, ROL } from '../lib/util.svelte';

  type Seccion = { id: string; titulo: string; grupo: string; roles: string[] };
  const T = ['operacion', 'postproduccion', 'ingeniero'];
  const SECCIONES: Seccion[] = [
    { id: 'entrar', titulo: 'Entrar al panel y cambiar tu contraseña', grupo: 'Para empezar', roles: T },
    { id: 'roles', titulo: 'Tipos de usuario: qué ve y qué puede hacer cada uno', grupo: 'Para empezar', roles: T },
    { id: 'usuarios', titulo: 'Dar de alta, cambiar o desactivar a alguien del equipo', grupo: 'Para empezar', roles: [] },
    { id: 'mis-reservas', titulo: 'Cómo entra el cliente a Mis reservas', grupo: 'Para empezar', roles: T },

    { id: 'hoy', titulo: 'Hoy', grupo: 'Secciones del panel', roles: ['operacion', 'postproduccion'] },
    { id: 'mi-agenda', titulo: 'Mi agenda', grupo: 'Secciones del panel', roles: T },
    { id: 'agenda', titulo: 'Agenda', grupo: 'Secciones del panel', roles: ['operacion'] },
    { id: 'pedidos', titulo: 'Pedidos y la ficha de cada pedido', grupo: 'Secciones del panel', roles: ['operacion', 'postproduccion'] },
    { id: 'nuevo-pedido', titulo: 'Nuevo pedido', grupo: 'Secciones del panel', roles: ['operacion'] },
    { id: 'postproduccion', titulo: 'Postproducción (tablero de piezas)', grupo: 'Secciones del panel', roles: ['operacion', 'postproduccion'] },
    { id: 'solicitudes', titulo: 'Solicitudes y cotizaciones compartidas', grupo: 'Secciones del panel', roles: ['operacion'] },
    { id: 'clientes', titulo: 'Clientes', grupo: 'Secciones del panel', roles: ['operacion', 'postproduccion'] },
    { id: 'catalogo', titulo: 'Precios y catálogo', grupo: 'Secciones del panel', roles: ['operacion'] },
    { id: 'horarios', titulo: 'Horarios y bloqueos', grupo: 'Secciones del panel', roles: ['operacion'] },
    { id: 'reglas', titulo: 'Reglas y políticas', grupo: 'Secciones del panel', roles: [] },
    { id: 'correos', titulo: 'Correos', grupo: 'Secciones del panel', roles: [] },
    { id: 'reportes', titulo: 'Reportes', grupo: 'Secciones del panel', roles: [] },
    { id: 'ajustes', titulo: 'Ajustes', grupo: 'Secciones del panel', roles: [] },

    { id: 'r-estudio', titulo: 'Reserva del estudio con ingeniero, pagada con tarjeta', grupo: 'Recorridos de principio a fin', roles: ['operacion', 'ingeniero'] },
    { id: 'r-oxxo', titulo: 'Pago en OXXO', grupo: 'Recorridos de principio a fin', roles: ['operacion'] },
    { id: 'r-post', titulo: 'Mezcla, máster o edición', grupo: 'Recorridos de principio a fin', roles: T },
    { id: 'r-productor', titulo: 'Productor o músico de sesión', grupo: 'Recorridos de principio a fin', roles: ['operacion', 'ingeniero'] },
    { id: 'r-linea', titulo: 'Músico de sesión en línea', grupo: 'Recorridos de principio a fin', roles: T },
    { id: 'r-foro', titulo: 'Foro con cambio de color del ciclorama e invitados', grupo: 'Recorridos de principio a fin', roles: ['operacion'] },
    { id: 'r-visita', titulo: 'Visita al estudio o al foro', grupo: 'Recorridos de principio a fin', roles: ['operacion'] },
    { id: 'r-solicitud', titulo: 'Solicitud de cotización (algo "por cotizar")', grupo: 'Recorridos de principio a fin', roles: ['operacion'] },
    { id: 'r-cambios', titulo: 'Cambios de fecha y cancelaciones', grupo: 'Recorridos de principio a fin', roles: ['operacion'] },
    { id: 'r-panel', titulo: 'Pedido hecho desde el panel con enlace de pago', grupo: 'Recorridos de principio a fin', roles: ['operacion'] },

    { id: 'automatico', titulo: 'Tareas automáticas', grupo: 'Lo que el sistema hace solo', roles: T },
    { id: 'lista-correos', titulo: 'Todos los correos y cuándo salen', grupo: 'Lo que el sistema hace solo', roles: T },
    { id: 'problemas', titulo: 'Problemas comunes y cómo resolverlos', grupo: 'Dudas frecuentes', roles: T },
  ];

  const rol = sesion.rol;
  const nombreRol = ROL[rol] ?? rol;
  const esAdmin = rol === 'admin';
  let ver = $state<'mio' | 'todo'>(esAdmin ? 'todo' : 'mio');
  let q = $state('');
  let abiertas = $state<Record<string, boolean>>({ entrar: true });
  let textos: Record<string, string> = {};
  let raiz: HTMLElement;

  const normal = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const delRol = (s: Seccion) => esAdmin || s.roles.includes(rol);
  const coincide = (s: Seccion) => {
    const p = normal(q).split(/\s+/).filter(Boolean);
    if (!p.length) return true;
    const t = normal(s.titulo) + ' ' + (textos[s.id] ?? '');
    return p.every((x) => t.includes(x));
  };
  const visibles = $derived(SECCIONES.filter((s) => (q.trim() ? coincide(s) : ver === 'todo' || delRol(s))));
  const grupos = $derived([...new Set(visibles.map((s) => s.grupo))]);

  onMount(() => {
    for (const el of raiz.querySelectorAll<HTMLElement>('[data-seccion]')) textos[el.dataset.seccion!] = normal(el.textContent ?? '');
  });

  // Al buscar se abren las secciones que coinciden.
  $effect(() => {
    if (!q.trim()) return;
    for (const s of visibles) abiertas[s.id] = true;
  });

  async function ir(id: string) {
    abiertas[id] = true;
    await tick();
    document.getElementById('g-' + id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  const todas = (v: boolean) => { for (const s of visibles) abiertas[s.id] = v; };
  async function imprimir() { todas(true); await tick(); setTimeout(() => window.print(), 150); }

  // ---------- Recorridos ----------
  type Paso = { t: string; cliente?: string; equipo?: string; admin?: string; correos?: string[]; img?: [string, string] };
  const RECORRIDOS: Record<string, { intro: string; pasos: Paso[] }> = {
    'r-estudio': {
      intro: 'El caso más común: alguien reserva horas del Estudio A con ingeniero de la casa y paga con tarjeta en el sitio.',
      pasos: [
        { t: 'Arma su reserva en la página del estudio',
          cliente: 'En undyingstudios.mx/estudio/ toca un botón de reservar. Se abre "Arma tu cotización": elige Con ingeniero, las horas (3, 6 o 9), el día (los días con punto naranja tienen horarios) y la hora. Puede agregar postproducción o servicios legales y escribir un cupón en "¿Tienes un cupón?".',
          img: ['widget-hora', 'Paso 1 del cotizador: modalidad, horas, día y hora. A la derecha va el resumen con el total.'] },
        { t: 'Deja sus datos y pasa a pagar',
          cliente: 'En "Tus datos" escribe nombre, correo, WhatsApp, proyecto y notas. Si necesita factura, marca la casilla y llena RFC, razón social, régimen, código postal y uso del CFDI. Acepta términos y aviso de privacidad (las promociones son opcionales) y pasa a la página de pago de Stripe.',
          equipo: 'Mientras paga, el horario queda apartado (unos 35 minutos con tarjeta; se cambia en Reglas y políticas → Pago). En Agenda se ve punteado y en Pedidos aparece como "Apartado". Si no paga, el horario se libera solo.',
          img: ['widget-datos', 'Paso "Tus datos" del cotizador.'] },
        { t: 'El pago entra y el pedido se confirma',
          cliente: 'Vuelve a una página que dice "Tu pedido UND-… está confirmado", con los botones "Ver mis reservas" y "Agregar a mi calendario".',
          equipo: 'El pedido pasa a "Pagado". En Hoy y en la ficha aparece el pendiente "Asignar ingeniero", con fecha límite 48 horas antes de la sesión. Si pidió factura, también aparece "Emitir factura" con sus datos.',
          correos: ['Pedido confirmado → cliente (con archivo de calendario, cómo llegar y botón a Mis reservas)', 'Nuevo pedido → equipo (lista del estudio en Ajustes), con los pendientes'],
          img: ['confirmacion', 'Lo que ve el cliente al terminar de pagar.'] },
        { t: 'Se asigna el ingeniero',
          equipo: 'En Hoy o en la ficha del pedido, escribe el nombre del ingeniero en "Ingeniero asignado" (la lista sugiere a los usuarios del panel) y toca Guardar. El pendiente se marca como hecho solo. Si quieres que el cliente sepa quién lo atiende, marca "Mandar correo al cliente con el nombre de su ingeniero" antes de guardar.',
          correos: ['Sesión asignada → al ingeniero, si es usuario del panel (con archivo de calendario). Además la ve en su Mi agenda', 'Ingeniero asignado → cliente, solo si marcaste la casilla'],
          img: ['pedido-sesion', 'Ingeniero asignado y notas de la sesión, dentro de la ficha del pedido.'] },
        { t: 'Recordatorios antes de la sesión',
          cliente: 'Recibe un recordatorio 48 horas antes y otro 24 horas antes, con hora, dirección e indicaciones de llegada.',
          equipo: 'Todos los días a las 20:00 llega "Agenda de mañana" a la lista general con las sesiones, la modalidad, el ingeniero y los invitados. A esa misma hora, a cada persona asignada a una sesión del día siguiente (ingeniero, productor o músico que sea usuario del panel) le llega su propio recordatorio con los datos de la sesión, el material del cliente y el archivo de calendario.',
          correos: ['Recordatorio de sesión → cliente (48 y 24 h antes)', 'Agenda de mañana → equipo (lista general)', 'Recordatorio de sesión (al ingeniero o productor) → cada persona asignada, la víspera'] },
        { t: 'El día de la sesión',
          equipo: 'La sesión aparece en Hoy. Si se quedan más tiempo, en la ficha usa "Hora extra". Si no llegan, después de la hora de inicio aparece el botón "No se presentó".' },
        { t: 'Después de la sesión',
          cliente: 'Al día siguiente recibe un correo de agradecimiento con el enlace para dejar reseña en Google (se configura en Ajustes).',
          equipo: 'Cuando la sesión ya pasó y no quedan piezas de postproducción abiertas, el pedido cambia solo a "Completado".',
          correos: ['Gracias → cliente (al día siguiente, desde la hora fijada en Ajustes)'] },
      ],
    },
    'r-oxxo': {
      intro: 'OXXO sirve para pagar en efectivo. Como el pago tarda en acreditarse, el horario queda apartado más tiempo.',
      pasos: [
        { t: 'Cuándo aparece OXXO',
          cliente: 'En la página de pago de Stripe aparece OXXO solo si la primera sesión está a 3 días o más y el total no pasa del monto máximo (Reglas y políticas → Pago). Elige OXXO y recibe su ficha con la referencia.' },
        { t: 'Ficha generada: el horario queda apartado',
          cliente: 'Ve "Tu horario está apartado" con el monto, la fecha límite y el botón "Ver ficha de pago".',
          equipo: 'El pedido queda como "OXXO pendiente". En Hoy aparece en "Pagos por recibir" con la fecha en que vence; en Agenda se ve punteado con la leyenda "OXXO pendiente".',
          correos: ['Ficha de pago OXXO → cliente', 'Pago OXXO pendiente → equipo'],
          img: ['oxxo', 'Lo que ve el cliente después de elegir OXXO.'] },
        { t: 'Recordatorio',
          cliente: 'Seis horas antes de que venza la ficha le llega un recordatorio.',
          correos: ['Ficha OXXO por vencer → cliente'] },
        { t: 'Si paga',
          equipo: 'Stripe avisa cuando se acredita (puede tardar hasta un día hábil). El pedido pasa a "Pagado" y de ahí sigue igual que una reserva con tarjeta: pendientes, ingeniero y recordatorios.',
          correos: ['Pedido confirmado → cliente', 'Nuevo pedido → equipo'] },
        { t: 'Si no paga',
          equipo: 'Por la demora de OXXO, el horario se sostiene hasta 36 horas después del vencimiento de la ficha. Después el pedido pasa a "Vencido" y el horario se libera.',
          correos: ['Apartado vencido → cliente (con botón para volver a reservar)', 'Pago OXXO vencido → equipo'] },
        { t: 'Si paga tarde y el horario ya se ocupó',
          equipo: 'Es raro, pero puede pasar. Llega el correo "Pago sin horario", el pedido muestra el aviso y en Pendientes aparece "Pago sin horario". Ofrece otra fecha con "Cambiar fecha" o deja el pago como saldo a favor (Cancelar → Saldo a favor).',
          correos: ['Pago sin horario → equipo'] },
      ],
    },
    'r-post': {
      intro: 'Mezcla, máster, edición y afinación no ocupan calendario. Cada canción es una pieza con su propio estado en el tablero de Postproducción.',
      pasos: [
        { t: 'Compra',
          cliente: 'En el cotizador entra a "Postproducción", elige el servicio y cuántas canciones. Puede comprarlo solo o junto con horas de estudio. Paga con tarjeta u OXXO.',
          equipo: 'Por cada canción aparece una tarjeta en la columna "Esperando material" del tablero.' },
        { t: 'Confirmación y aviso de mandar material',
          cliente: 'La página de confirmación dice que el siguiente paso es mandar su material y tiene el botón "Mandar mi material". El correo de confirmación trae el mismo botón.',
          correos: ['Pedido confirmado (sin sesión) → cliente, si el pedido no trae horas', 'Pedido confirmado → cliente, si sí trae horas', 'Nuevo pedido → equipo'] },
        { t: 'El cliente manda su material',
          cliente: 'Sube sus archivos a Drive, WeTransfer o Dropbox. En Mis reservas, dentro de Postproducción, escribe el título de la canción, pega el enlace, agrega referencias y notas, y toca "Mandar material". Puede corregirlo mientras la pieza esté en "Esperando material" o "En cola".',
          equipo: 'La pieza pasa sola a "En cola" y se calcula la fecha de entrega con los días hábiles del servicio (Precios y catálogo → Servicios).',
          correos: ['Material recibido → equipo', 'Recordatorio de material → cliente, a los 3 y 7 días si no lo ha mandado'],
          img: ['mr-mezcla', 'Mis reservas: una pieza en revisión, una aprobada y otra esperando material.'] },
        { t: 'Se asigna al encargado',
          equipo: 'En el tablero abre la tarjeta y escribe el nombre en "Encargado" (la lista sugiere a los usuarios del panel). Guarda. Si el encargado es usuario del panel, le llega un correo y la pieza aparece en su Mi agenda.',
          correos: ['Postproducción asignada → encargado'],
          img: ['postproduccion-pieza', 'Ventana de una pieza en el tablero.'] },
        { t: 'Se trabaja',
          equipo: 'El encargado cambia el estado a "En proceso", desde el tablero o desde Mi agenda. Desde aquí el cliente ya no puede cambiar el material por su cuenta. Un día antes de la fecha de entrega, y el mismo día, llega un aviso si la pieza sigue abierta.',
          correos: ['Entrega por vencer → equipo y encargado de la pieza'] },
        { t: 'Entrega',
          equipo: 'Pega el enlace de la entrega y cambia el estado a "Entregado". Sin enlace no deja marcarla como entregada.',
          cliente: 'Recibe un correo con "Escuchar la entrega" y "Aprobar o pedir revisión", y cuántas revisiones le quedan.',
          correos: ['Trabajo entregado → cliente'],
          img: ['correo-entregado', 'Correo que recibe el cliente al entregar una pieza.'] },
        { t: 'El cliente aprueba o pide revisión',
          cliente: 'En Mis reservas toca "Aprobar" o "Pedir revisión" y escribe qué quiere cambiar. Cuando ya usó las revisiones incluidas, el botón de revisión desaparece y se le pide escribir para cotizar una adicional.',
          equipo: 'Si pide revisión, la pieza pasa a "En revisión" y llega un correo con sus notas. Al terminar, pega el enlace nuevo y vuelve a marcarla "Entregado": el cliente recibe otra vez el correo de entrega. Una revisión adicional se cobra con "Agregar cargo" en el pedido.',
          correos: ['Revisión pedida → equipo'],
          img: ['mr-entrega', 'Mis reservas con una entrega lista para escuchar, aprobar o pedir revisión.'] },
        { t: 'Aprobado',
          equipo: 'La pieza pasa a "Aprobado" cuando el cliente la aprueba, o sola si pasan 14 días sin respuesta después de la entrega (se cambia en Ajustes). Para que no ocupe el tablero, ábrela y da clic en "Archivar", o usa "Archivar todas" arriba de la columna. Lo archivado queda en el botón "Archivados", desde donde se puede restaurar o, solo un administrador, eliminar para siempre (el cliente deja de verla en Mis reservas). Lo aprobado o cancelado hace más de 30 días se archiva solo. Arriba del tablero puedes ordenar las tarjetas por fecha del pedido o por fecha de entrega.' },
      ],
    },
    'r-productor': {
      intro: 'El productor musical y el músico de sesión trabajan durante una sesión de estudio. No van al tablero de postproducción: se ven en la ficha del pedido, en la sección "Productor y músicos".',
      pasos: [
        { t: 'Compra',
          cliente: 'Los agrega en el cotizador junto con horas de estudio (solos no se pueden comprar). Si el pedido tiene varias sesiones, elige en cuál. Para cada músico se le pide el instrumento.',
          equipo: 'Aparece el pendiente "Confirmar productor" o "Confirmar músico de sesión", con fecha límite 72 horas antes de la sesión.' },
        { t: 'El cliente manda demos y referencias',
          cliente: 'El correo de confirmación le pide compartir demos, tracks y referencias. En Mis reservas, en "Para tu sesión", pega el enlace, escribe referencias y notas, y toca "Mandar demos y referencias".',
          correos: ['Material para la sesión → equipo'],
          img: ['mr-sesion', 'Mis reservas de un pedido con sesión, productor y una mezcla.'] },
        { t: 'Se asigna a la persona',
          equipo: 'En la ficha del pedido, en "Productor y músicos", escribe quién lo atiende y toca Guardar. El pendiente se marca como hecho solo. Si es usuario del panel, le llega el aviso con el archivo de calendario y la sesión aparece en su Mi agenda, con el enlace a los demos. Marca la casilla si quieres avisarle al cliente.',
          cliente: 'En Mis reservas ve "Te atiende: (nombre)".',
          correos: ['Sesión asignada → productor o músico, si es usuario del panel', 'Productor o músico asignado → cliente, solo si marcaste la casilla'],
          img: ['pedido-productor', 'Sección "Productor y músicos" en la ficha del pedido.'] },
      ],
    },
    'r-linea': {
      intro: 'El músico de sesión en línea graba a distancia: el cliente manda su canción y recibe las pistas listas para mezclar. Funciona igual que una mezcla.',
      pasos: [
        { t: 'Compra',
          cliente: 'Elige "Músico de sesión en línea" en Postproducción, sin necesidad de horas de estudio. Escribe el instrumento de cada canción y paga.',
          equipo: 'Aparece una tarjeta en "Esperando material" y el pendiente "Confirmar músico de sesión".',
          correos: ['Pedido confirmado (sin sesión) → cliente', 'Nuevo pedido → equipo'] },
        { t: 'Material',
          cliente: 'En Mis reservas manda el título, el enlace a su canción, referencias y notas.',
          equipo: 'La pieza pasa a "En cola" con su fecha de entrega.',
          correos: ['Material recibido → equipo'] },
        { t: 'Asignación y entrega',
          equipo: 'En el tablero escribe al músico como "Encargado". Ese campo no cierra el pendiente "Confirmar músico de sesión": márcalo como Hecho en Hoy o en la ficha. El músico (o quien opere el tablero) pega el enlace de las pistas y marca "Entregado".',
          cliente: 'Recibe el correo de entrega y en Mis reservas aprueba o pide revisión (incluye 1, según el catálogo).',
          correos: ['Postproducción asignada → músico, si es usuario del panel', 'Trabajo entregado → cliente'] },
      ],
    },
    'r-foro': {
      intro: 'El foro se reserva por bloques de 3, 6 o 12 horas. En la jornada de 12 horas se puede pedir el cambio de color del ciclorama.',
      pasos: [
        { t: 'Reserva con color',
          cliente: 'En undyingstudios.mx/foro/ elige el bloque. En 12 horas puede marcar "Cambio de color del ciclorama" y escoger verde croma, azul croma u otro color (escribe nombre, HEX o Pantone). Solo se ofrecen fechas con al menos 72 horas de anticipación y con el foro libre los 2 días anteriores; los demás días se ven tachados. Acepta términos, aviso de privacidad y reglamento, y paga.',
          img: ['widget-foro', 'Cotizador del foro con el cambio de color marcado.'] },
        { t: 'Se apartan los días de pintura',
          equipo: 'Al confirmarse el pago, el sistema bloquea los 2 días anteriores como "Pintura del ciclorama" (en Agenda se ve rayado en verde) y crea el pendiente "Pintar ciclorama" con el color. Tres días antes de pintar llega un recordatorio.',
          correos: ['Pedido confirmado → cliente', 'Nuevo pedido → equipo (lista del foro)', 'Pintura del ciclorama → equipo, al confirmarse y 3 días antes'] },
        { t: 'Lista de invitados',
          cliente: 'En Mis reservas toca "Invitados" y escribe los nombres de su equipo e invitados, uno por línea (el aforo se ve ahí mismo). Puede cambiarla hasta que termine la sesión.',
          equipo: 'Los nombres aparecen en la ficha del pedido, el número en Hoy y la lista en "Agenda de mañana".' },
        { t: 'Cargos después de la sesión',
          equipo: 'Si llegan personas sin registro, queda basura o hay daños, en la ficha usa "Agregar cargo": elige el tipo (invitado sin registro, limpieza, pintura por daños, daños u otro) y cómo se cobra: dejarlo como saldo pendiente, mandar enlace de pago o registrarlo como pagado. La hora extra funciona igual que en el estudio.',
          cliente: 'Recibe el correo con el monto y un botón para pagar; en Mis reservas aparece "Pagar saldo".',
          correos: ['Saldo pendiente → cliente'],
          img: ['pedido-cargo', 'Ventana "Agregar cargo" en un pedido del foro.'] },
        { t: 'Cambio de fecha con color',
          cliente: 'Si cambia la fecha desde Mis reservas, la nueva tiene que cumplir las reglas del color (anticipación y días libres para pintar).',
          equipo: 'Desde el panel sí se puede mover aunque no las cumpla. Los días de pintura se mueven con la sesión y, si marcas avisar, sale de nuevo el aviso de pintura al equipo.' },
      ],
    },
    'r-visita': {
      intro: 'La visita es gratuita y sirve para conocer el espacio. Dura 30 minutos (Reglas y políticas → Visitas).',
      pasos: [
        { t: 'El cliente agenda',
          cliente: 'En la página del estudio o del foro toca el botón de agendar visita, elige día y hora, deja nombre, correo, WhatsApp y su proyecto, y toca "Agendar visita".',
          correos: ['Visita agendada → cliente (con archivo de calendario y enlace para cancelar)', 'Nueva visita → equipo'],
          img: ['widget-visita', 'Calendario de visitas.'] },
        { t: 'Antes de la visita',
          cliente: '24 horas antes recibe un recordatorio. Si no puede ir, cancela desde el enlace del correo; para cambiarla, cancela y agenda otra.',
          equipo: 'La visita aparece en Hoy y en Agenda en verde. Ocupa el espacio, pero sin hora de margen.',
          correos: ['Recordatorio de visita → cliente'] },
        { t: 'Después',
          equipo: 'En Agenda, toca la visita y marca "Asistió" o "No asistió". "Cancelar y avisar" la cancela y le manda correo al cliente.',
          correos: ['Visita cancelada → cliente, si la cancelas desde el panel'] },
      ],
    },
    'r-solicitud': {
      intro: 'Cuando el cliente elige algo sin precio (por ejemplo, Equipo de video para podcast) o un proyecto a la medida, no paga: manda una solicitud.',
      pasos: [
        { t: 'El cliente manda la solicitud',
          cliente: 'Al llegar a "Tus datos", el formulario le pide "Cuéntanos de tu proyecto" y el botón cambia a "Enviar solicitud".',
          equipo: 'El contador naranja de Solicitudes sube en uno.',
          correos: ['Solicitud recibida → cliente', 'Nueva solicitud → equipo (lista general), con lo que armó y botón al panel'] },
        { t: 'Se atiende',
          equipo: 'En Solicitudes ábrela: ahí están su correo y su WhatsApp (los dos son enlaces), la descripción y lo que armó en el cotizador. Escribe notas y cambia el estado a "En proceso".',
          img: ['solicitudes', 'Solicitud abierta en el panel.'] },
        { t: 'Se convierte en pedido',
          equipo: 'Toca "Crear pedido con esto": se abre Nuevo pedido con sus datos y lo que eligió. Quita lo que dice "se cotiza" y agrégalo en "Conceptos con precio libre" con el precio acordado. Elige "Mandar enlace de pago" y crea el pedido. Después cambia la solicitud a "Convertida en pedido"; si no procede, a "Descartada".',
          correos: ['Enlace de pago (pedido del equipo) → cliente'] },
      ],
    },
    'r-cambios': {
      intro: 'El cliente puede mover o cancelar por su cuenta dentro de las reglas de cada espacio. El equipo puede hacerlo siempre desde el panel, y queda registrado en el historial del pedido.',
      pasos: [
        { t: 'El cliente cambia la fecha',
          cliente: 'En Mis reservas toca "Cambiar fecha" junto a la sesión, elige día y hora y confirma con "Cambiar a esta fecha". El botón solo aparece si falta más del plazo de cambio (48 horas con las reglas de inicio; se cambia en Reglas y políticas). Fuera de plazo tiene que escribirle al equipo.',
          equipo: 'La agenda se actualiza sola. Los pendientes cambian su fecha límite.',
          correos: ['Cambio de fecha → cliente (con el calendario nuevo)', 'Cambio o cancelación → equipo'] },
        { t: 'El cliente cancela',
          cliente: 'En Mis reservas toca "Cancelar pedido". Antes de confirmar se le explica qué pasa con su pago según la política del espacio (con las reglas de inicio, las cancelaciones no son reembolsables). Confirma con "Sí, cancelar". Si la sesión ya empezó, no puede cancelar en línea.',
          equipo: 'Se libera el horario, las piezas que no se han empezado se cancelan y los pendientes se cierran.',
          correos: ['Cancelación → cliente', 'Cambio o cancelación → equipo'] },
        { t: 'El equipo cambia la fecha',
          equipo: 'En la ficha del pedido, junto a la sesión, toca "Cambiar fecha". Se ven los horarios libres; con "Hora libre" puedes poner cualquier hora aunque esté fuera de horario o sin anticipación. Decide si se avisa al cliente.',
          img: ['pedido-fecha', 'Ventana "Cambiar fecha" en la ficha del pedido.'] },
        { t: 'El equipo cancela',
          equipo: 'En la ficha toca "Cancelar". Si el pedido no estaba pagado, solo se libera el horario. Si estaba pagado, elige qué pasa con el pago: según la política, saldo a favor, reembolso o sin devolución, y el monto. Escribe el motivo (lo ve el cliente) y decide si se le avisa.',
          admin: 'El saldo a favor se aplica solo en la siguiente reserva que el cliente haga con el mismo correo, y 15 días antes de vencer se le recuerda.',
          correos: ['Cancelación → cliente, si marcaste avisar', 'Reembolso → cliente, si elegiste reembolso'],
          img: ['pedido-cancelar', 'Ventana "Cancelar pedido".'] },
      ],
    },
    'r-panel': {
      intro: 'Sirve para reservas que llegan por WhatsApp o en persona: armas el pedido y el cliente lo paga con un enlace.',
      pasos: [
        { t: 'Armar el pedido',
          equipo: 'En Nuevo pedido elige espacio, horas, modalidad, fecha y hora, servicios y, si hace falta, conceptos con precio libre o un descuento. Busca al cliente si ya existe o escribe sus datos.',
          img: ['nuevo-pedido', 'Nuevo pedido armado desde el panel.'] },
        { t: 'Mandar el enlace',
          equipo: 'En Cobro elige "Mandar enlace de pago al cliente (Stripe)" y por cuántas horas se aparta el horario. Toca "Crear y mandar enlace". El pedido queda "Apartado" y aparece en Hoy, en "Pagos por recibir".',
          cliente: 'Recibe un correo con el resumen y el botón para pagar con tarjeta (u OXXO, si cumple las reglas).',
          correos: ['Enlace de pago (pedido del equipo) → cliente'] },
        { t: 'Si necesita más tiempo o se perdió el correo',
          equipo: 'En la ficha toca "Mandar enlace de pago" para reenviarlo y, si quieres, ampliar las horas de apartado.',
          img: ['pedido-enlace', 'Ventana "Mandar enlace de pago".'] },
        { t: 'Paga',
          equipo: 'Al entrar el pago sigue igual que una reserva del sitio: confirmación, pendientes y recordatorios. Si no paga a tiempo, el pedido vence y el horario se libera. Si paga por transferencia o en efectivo, usa "Registrar pago": eso confirma el pedido y manda la confirmación.',
          correos: ['Pedido confirmado → cliente', 'Nuevo pedido → equipo'],
          img: ['pedido-pago', 'Ventana "Registrar pago".'] },
      ],
    },
  };

  const CORREOS: [string, string, string][] = [
    ['Pedido confirmado', 'Cliente', 'Al recibir el pago'],
    ['Pedido confirmado (sin sesión)', 'Cliente', 'Al recibir el pago de un pedido sin fecha: mezcla, máster, edición o músico en línea'],
    ['Ficha de pago OXXO', 'Cliente', 'Al elegir pagar en OXXO'],
    ['Ficha OXXO por vencer', 'Cliente', '6 horas antes de que venza la ficha'],
    ['Apartado vencido', 'Cliente', 'Cuando vence un apartado sin pago'],
    ['Enlace de pago (pedido del equipo)', 'Cliente', 'Cuando el equipo arma un pedido o reenvía el enlace'],
    ['Recordatorio de sesión', 'Cliente', '48 y 24 horas antes'],
    ['Cambio de fecha', 'Cliente', 'Al cambiar la fecha'],
    ['Cancelación', 'Cliente', 'Al cancelar un pedido'],
    ['Reembolso', 'Cliente', 'Al hacer un reembolso'],
    ['Saldo pendiente', 'Cliente', 'Al agregar un cargo u hora extra con cobro'],
    ['Recordatorio de material', 'Cliente', '3 y 7 días después del pedido si no ha llegado el material'],
    ['Trabajo entregado', 'Cliente', 'Al entregar mezcla, máster o edición'],
    ['Ingeniero asignado', 'Cliente', 'Cuando el equipo lo avisa desde el panel'],
    ['Productor o músico asignado', 'Cliente', 'Cuando el equipo lo avisa desde el panel'],
    ['Visita agendada', 'Cliente', 'Al agendar una visita'],
    ['Recordatorio de visita', 'Cliente', '24 horas antes de la visita'],
    ['Visita cancelada', 'Cliente', 'Al cancelar una visita'],
    ['Gracias', 'Cliente', 'Al día siguiente de la sesión'],
    ['Saldo a favor por vencer', 'Cliente', '15 días antes de que venza'],
    ['Enlace de acceso', 'Cliente', 'Cuando el cliente pide entrar a Mis reservas'],
    ['Solicitud recibida', 'Cliente', 'Al recibir una solicitud de cotización'],
    ['Nuevo pedido', 'Equipo', 'Al recibir un pago'],
    ['Pintura del ciclorama', 'Equipo', 'Al confirmar un cambio de color y 3 días antes de pintar'],
    ['Pago OXXO pendiente', 'Equipo', 'Al generar una ficha OXXO'],
    ['Pago OXXO vencido', 'Equipo', 'Al vencer una ficha sin pago'],
    ['Cambio o cancelación', 'Equipo', 'Al cambiar de fecha o cancelar'],
    ['Pago sin horario', 'Equipo', 'Cuando llega un pago y el horario ya se ocupó'],
    ['Nueva solicitud', 'Equipo', 'Al recibir una solicitud de cotización'],
    ['Nueva visita', 'Equipo', 'Al agendar una visita'],
    ['Material recibido', 'Equipo', 'Cuando el cliente manda material'],
    ['Sesión asignada', 'Ingeniero, productor o músico', 'Cuando se le asigna una sesión'],
    ['Postproducción asignada', 'Encargado', 'Cuando se le asigna una pieza'],
    ['Material para la sesión', 'Equipo', 'Cuando el cliente manda demos y referencias para el productor o músico'],
    ['Revisión pedida', 'Equipo', 'Cuando el cliente pide una revisión'],
    ['Entrega por vencer', 'Equipo y encargado de la pieza', 'Un día antes y el día de la entrega'],
    ['Recordatorio de sesión (al ingeniero o productor)', 'Cada persona asignada a la sesión', 'La víspera, a la hora del resumen (20:00 de inicio)'],
    ['Agenda de mañana', 'Equipo', 'Todos los días a la hora configurada (20:00 de inicio)'],
    ['Resumen semanal', 'Equipo', 'Cada lunes'],
    ['Problema con un pago', 'Equipo', 'Disputas o pagos fallidos en Stripe'],
  ];
</script>

{#snippet fig(src: string, pie: string, chica = false)}
  <figure class="g-fig" class:chica>
    <a href={`./guia/${src}.webp`} target="_blank" rel="noopener" title="Abrir la imagen completa"><img src={`./guia/${src}.webp`} alt={pie} loading="lazy" /></a>
    <figcaption>{pie}</figcaption>
  </figure>
{/snippet}

{#snippet recorrido(id: string)}
  {@const r = RECORRIDOS[id]}
  <p>{r.intro}</p>
  <ol class="g-pasos">
    {#each r.pasos as p}
      <li>
        <h4>{p.t}</h4>
        {#if p.cliente}<p class="g-quien"><span class="g-etq cli">Cliente</span>{p.cliente}</p>{/if}
        {#if p.equipo}<p class="g-quien"><span class="g-etq eq">Equipo</span>{p.equipo}</p>{/if}
        {#if p.admin}<p class="g-quien"><span class="g-etq adm">Administración</span>{p.admin}</p>{/if}
        {#if p.correos}
          <ul class="g-correos">{#each p.correos as c}<li>{c}</li>{/each}</ul>
        {/if}
        {#if p.img}{@render fig(p.img[0], p.img[1], true)}{/if}
      </li>
    {/each}
  </ol>
{/snippet}

{#snippet contenido(id: string)}
  {#if id === 'entrar'}
    <p>El panel está en <b>undyingstudios.mx/admin/</b>. Se entra con el correo que te dieron de alta y tu contraseña.</p>
    <ol>
      <li>Escribe tu correo y tu contraseña y toca <b>Entrar</b>.</li>
      <li>Si olvidaste la contraseña o todavía no tienes una, toca <b>Olvidé mi contraseña o no tengo una</b>, escribe tu correo y toca <b>Mandarme el enlace</b>. Abre el enlace del correo en el mismo navegador.</li>
      <li>Ya dentro, abajo del menú está <b>Cambiar contraseña</b>: escribe la nueva (mínimo 8 caracteres) y toca Guardar. La próxima vez entras con tu correo y esa contraseña.</li>
      <li>Para cerrar la sesión toca <b>Salir</b>, abajo del menú. En el celular el menú se abre con el botón <b>Menú</b> de arriba.</li>
    </ol>
    {@render fig('entrar', 'Pantalla de entrada. A la derecha, después de tocar "Olvidé mi contraseña o no tengo una".')}
    <p class="mute">Si aparece "Tu correo no tiene acceso al panel", ese correo no está dado de alta o está desactivado en Usuarios. Pídele a un administrador que lo revise.</p>

  {:else if id === 'roles'}
    <p>Cada persona ve en el menú solo lo que le toca. Si alguien intenta abrir una sección que no le corresponde, el sistema no lo deja.</p>
    <div class="desplazable">
      <table class="tabla g-tabla">
        <thead><tr><th>Tipo de usuario</th><th>Qué ve en el menú</th><th>Qué puede hacer</th></tr></thead>
        <tbody>
          <tr><td><b>Administrador</b></td><td>Todo</td><td>Todo. Es el único que cambia precios (salvo cupones), reglas y políticas, el horario semanal, los textos de los correos, usuarios y ajustes; el único que ve reportes, hace reembolsos con el botón "Reembolsar" y da saldo a favor desde la ficha del cliente.</td></tr>
          <tr><td><b>Operación</b></td><td>Hoy, Mi agenda, Agenda, Pedidos, Nuevo pedido, Postproducción, Solicitudes, Clientes, Precios y catálogo, Horarios y bloqueos</td><td>Atiende la operación diaria: crea pedidos, registra pagos, manda enlaces de pago, agrega cargos y horas extra, cambia fechas, cancela, asigna ingenieros, productores y músicos, mueve piezas en el tablero y edita clientes. En Precios y catálogo solo maneja cupones. En Horarios y bloqueos agrega días especiales y bloqueos; el horario semanal lo puede ver, no cambiar.</td></tr>
          <tr><td><b>Postproducción</b></td><td>Hoy, Mi agenda, Pedidos, Postproducción, Clientes</td><td>Maneja el tablero de postproducción completo (estado, encargado, fecha y enlace de entrega). Pedidos y clientes los puede consultar, sin botones de cobro ni de cambios. Puede marcar pendientes como hechos.</td></tr>
          <tr><td><b>Ingeniero</b></td><td>Solo Mi agenda</td><td>Ve las sesiones donde lo asignaron (como ingeniero, productor o músico) y sus piezas de postproducción. Cambia el estado de sus piezas, pega el enlace de entrega y tiene su calendario personal para Google Calendar.</td></tr>
        </tbody>
      </table>
    </div>
    {@render fig('menu-roles', 'Menú de cada tipo de usuario, de izquierda a derecha: Administrador, Operación, Postproducción e Ingeniero.')}

  {:else if id === 'usuarios'}
    <p>Dar de alta a alguien tiene dos partes: crear su acceso en Supabase (donde viven las contraseñas) y darle un rol en el panel.</p>
    <h4>1. Crear el acceso en Supabase</h4>
    <ol>
      <li>Entra a supabase.com con la cuenta del proyecto y abre el proyecto de Undying.</li>
      <li>Ve a <b>Authentication → Users</b> y toca <b>Add user → Create new user</b>.</li>
      <li>Escribe su correo y una contraseña temporal. Marca <b>Auto Confirm User</b> y toca <b>Create user</b>.</li>
    </ol>
    <h4>2. Darle rol en el panel</h4>
    <ol>
      <li>En el panel abre <b>Usuarios</b>.</li>
      <li>En "Agregar usuario" escribe el mismo correo, su nombre y elige el rol. Toca <b>Agregar e invitar</b>.</li>
      <li>Pásale su correo y su contraseña temporal, y pídele que la cambie en "Cambiar contraseña" la primera vez que entre.</li>
    </ol>
    {@render fig('usuarios', 'Usuarios del panel. Nombre, rol y activo se guardan al cambiarlos.')}
    <p><b>El nombre importa.</b> Cuando alguien escribe un nombre en "Ingeniero asignado", "Encargado" o "Quién lo atiende", el sistema lo busca entre los usuarios activos por nombre o por correo. Si coincide, a esa persona le llega el aviso y lo ve en su Mi agenda. Si escribes otro nombre (por ejemplo, alguien externo), solo se guarda el texto.</p>
    <p><b>Cambiar el rol o desactivar.</b> En la lista de Usuarios cambia el rol en el selector o quita la palomita de "Activo"; se guarda al momento. Una persona desactivada ya no puede entrar, pero su historial se conserva. El nombre también se puede corregir ahí.</p>
    <p><b>ADMIN_CORREOS.</b> Es una lista de correos de respaldo que se configura en Supabase (Edge Functions → api → Secrets). Esos correos siempre entran como administradores aunque no estén en Usuarios; sirve si un día nadie puede entrar. Si un correo de esa lista también está en Usuarios, manda el rol que tenga en Usuarios. Cambiarla requiere acceso técnico a Supabase.</p>
    <p class="mute">Si agregas a alguien en Usuarios sin crear antes su acceso en Supabase, el sistema le pide a Supabase que le mande una invitación por correo. Con el acceso creado a mano no hace falta.</p>

  {:else if id === 'mis-reservas'}
    <p>El cliente no tiene contraseña. Entra a "Mis reservas" con un enlace personal que le llega por correo.</p>
    <ul>
      <li><b>Desde cualquier correo</b> de su pedido, con el botón "Ver mis reservas" (o "Mandar material", "Aprobar o pedir revisión", etc.).</li>
      <li><b>Desde undyingstudios.mx/reservas/</b>: escribe el correo con el que reservó y toca "Mandarme el enlace". Le llega el correo "Enlace de acceso", que funciona durante 7 días.</li>
    </ul>
    <p>Ahí puede ver sus pedidos, pagos y saldo a favor; agregar la sesión a su calendario; cambiar la fecha o cancelar dentro de las reglas; registrar invitados; mandar material, demos y referencias; escuchar entregas, aprobarlas o pedir revisión, y pagar un saldo pendiente.</p>
    {@render fig('mr-entrar', 'Página para pedir el enlace de acceso.', true)}
    <p class="mute">Si el cliente no encuentra su enlace: pídele que use /reservas/ con su correo, o desde la ficha del pedido toca "Reenviar confirmación". Revisa también que su correo esté bien escrito en Clientes.</p>

  {:else if id === 'hoy'}
    <p>Es la pantalla de inicio. Resume lo que pasa hoy y mañana y lo que el equipo tiene pendiente.</p>
    <ul>
      <li><b>Arriba:</b> lo cobrado en el mes, pedidos con pago del mes, pendientes del equipo y solicitudes sin atender.</li>
      <li><b>Hoy y Mañana:</b> sesiones con hora, espacio, cliente (toca el nombre para abrir el pedido), número y teléfono; invitados, si trae extras y avisos como "OXXO sin pagar" o "pago sin horario". También visitas y bloqueos. En las sesiones con ingeniero puedes escribir el ingeniero ahí mismo, marcar "Avisar al cliente" y Guardar.</li>
      <li><b>Entregas próximas:</b> piezas de postproducción con su fecha; en rojo si ya se pasó.</li>
      <li><b>Pendientes:</b> tareas que crea el sistema: Asignar ingeniero, Confirmar productor, Confirmar músico de sesión, Pintar ciclorama, Emitir factura, Reembolso por transferencia, Pago sin horario y Revisar saldo a favor. Toca <b>Hecho</b> cuando lo resuelvas. La fecha sale en rojo si ya pasó.</li>
      <li><b>Pagos por recibir:</b> fichas OXXO y enlaces de pago, con su vencimiento. <b>Saldos pendientes:</b> pedidos con cargos sin pagar.</li>
    </ul>
    {@render fig('hoy', 'Hoy, con datos de ejemplo.')}
    <p class="mute">Los números naranjas del menú son los pendientes (en Hoy) y las solicitudes nuevas (en Solicitudes). Se actualizan cada 2 minutos.</p>

  {:else if id === 'mi-agenda'}
    <p>Muestra lo que tienes asignado tú. Para el rol Ingeniero es la única pantalla.</p>
    <ul>
      <li><b>Próximas sesiones:</b> las sesiones donde te pusieron como ingeniero, productor o músico, con cliente, teléfono, proyecto, notas y, si el cliente ya los mandó, el enlace a sus demos y referencias.</li>
      <li><b>Postproducción:</b> tus piezas, con el material del cliente, referencias y notas. Cambia el estado, pega el enlace de entrega y escribe notas internas; luego toca Guardar. Al pasar una pieza a "Entregado" con su enlace, al cliente le llega el correo para escucharla, aprobarla o pedir revisión.</li>
      <li><b>Mi calendario:</b> copia el enlace y en Google Calendar ve a Otros calendarios → + → Desde URL. Se actualiza solo, aunque Google tarda unas horas en reflejar los cambios. Es personal: no lo compartas.</li>
      <li><b>Sesiones de los últimos días</b>, como referencia.</li>
    </ul>
    {@render fig('mi-agenda', 'Mi agenda de un ingeniero, con una sesión, la sesión de un productor y una pieza de máster.')}
    <p>Algo llega a tu agenda cuando alguien escribe tu nombre (tal como está en Usuarios) o tu correo en "Ingeniero asignado", "Encargado" o "Quién lo atiende". En ese momento te llega un correo con los datos, un archivo de calendario y el botón "Agregar a Google Calendar".</p>
    {@render fig('correo-asignada', 'Correo "Te asignaron una sesión".', true)}

  {:else if id === 'agenda'}
    <p>El calendario de cada espacio. Arriba eliges Estudio, Foro o Estudio Post; a la derecha, semana o día, y las flechas para moverte (Hoy regresa a la fecha actual).</p>
    <ul>
      <li><b>Naranja:</b> sesión pagada. Tócala para abrir el pedido.</li>
      <li><b>Punteado amarillo:</b> apartado sin pagar u OXXO pendiente.</li>
      <li><b>Verde:</b> visita. Tócala para marcar "Asistió", "No asistió" o "Cancelar y avisar".</li>
      <li><b>Rayado gris:</b> bloqueo. Tócalo para quitarlo. <b>Rayado verde:</b> pintura del ciclorama.</li>
      <li><b>Rayado tenue debajo de una sesión:</b> la hora de margen entre sesiones.</li>
    </ul>
    {@render fig('agenda', 'Semana del estudio: sesiones, un apartado sin pagar, bloqueos y una visita.')}
    <p>Toca un hueco vacío para crear un <b>Nuevo pedido a esta hora</b> o para <b>Bloquear horario</b> hasta la hora que digas, con un motivo.</p>
    {@render fig('agenda-hueco', 'Lo que aparece al tocar un hueco.', true)}

  {:else if id === 'pedidos'}
    <p>La lista de todos los pedidos. Busca por número, nombre, correo o teléfono, y filtra por estado y espacio. "Exportar CSV" baja lo que estás viendo. El saldo pendiente sale en rojo y la burbuja naranja indica cuántos pendientes tiene el pedido.</p>
    {@render fig('pedidos', 'Lista de pedidos.')}
    <h4>Estados de un pedido</h4>
    <ul>
      <li><b>Apartado:</b> esperando el pago con tarjeta o con un enlace del equipo. El horario está reservado mientras tanto.</li>
      <li><b>OXXO pendiente:</b> el cliente tiene su ficha y no ha pagado.</li>
      <li><b>Pagado:</b> confirmado.</li>
      <li><b>Completado:</b> la sesión ya pasó y no quedan piezas abiertas. Cambia solo.</li>
      <li><b>Vencido:</b> no se pagó a tiempo; el horario se liberó.</li>
      <li><b>Cancelado.</b></li>
    </ul>
    <h4>La ficha del pedido</h4>
    <p>Al abrir un pedido ves sus sesiones, productor y músicos, la cuenta con pagos y saldo, las piezas de postproducción, el historial de cambios, los correos enviados, los datos del cliente (con factura si la pidió), los pendientes y las notas internas, que solo ve el equipo. "Reenviar confirmación" vuelve a mandar el correo de confirmación.</p>
    {@render fig('pedido', 'Ficha de un pedido pagado con sesión, productor y una mezcla.')}
    <h4>Botones de arriba</h4>
    {@render fig('pedido-acciones', 'Botones de un pedido pagado con saldo pendiente.')}
    <ul>
      <li><b>Registrar pago:</b> monto, método (transferencia, efectivo o terminal) y referencia. Si el pedido estaba apartado, con OXXO pendiente o vencido, lo confirma y le manda la confirmación al cliente.</li>
      <li><b>Mandar enlace de pago:</b> si el pedido está apartado, eliges cuántas horas más se sostiene el horario; si es un saldo pendiente, le llega al cliente un correo con el monto y el botón para pagar.</li>
      <li><b>Agregar cargo</b> (pedidos pagados): elige el tipo o escribe un concepto, precio y cantidad, y cómo se cobra: dejarlo como saldo pendiente, mandar enlace de pago o registrarlo como ya pagado.</li>
      <li><b>Reembolsar</b> (solo administradores): lo pagado con tarjeta se devuelve en Stripe. Lo pagado en OXXO, efectivo o transferencia queda como pendiente "Reembolso por transferencia" para hacerlo a mano. El total del pedido baja en ese monto y el cliente recibe un correo.</li>
      <li><b>Cancelar:</b> ver "Cambios de fecha y cancelaciones" en los recorridos.</li>
    </ul>
    <div class="g-galeria">
      {@render fig('pedido-pago', 'Registrar pago.', true)}
      {@render fig('pedido-cargo', 'Agregar cargo.', true)}
      {@render fig('pedido-reembolso', 'Reembolsar.', true)}
      {@render fig('pedido-hora-extra', 'Hora extra.', true)}
    </div>
    <h4>En cada sesión</h4>
    <ul>
      <li><b>Ingeniero asignado y notas:</b> escribe y toca Guardar. Marca "Mandar correo al cliente con el nombre de su ingeniero" si quieres avisarle.</li>
      <li><b>Cambiar fecha:</b> muestra los horarios libres; "Hora libre" permite cualquier hora. El equipo puede mover una sesión aunque esté fuera del plazo del cliente.</li>
      <li><b>Hora extra:</b> alarga la sesión. Revisa que la siguiente hora esté libre contando la hora de margen; el precio sale de la modalidad (Precios y catálogo → Modalidades). Eliges cómo se cobra.</li>
      <li><b>No se presentó:</b> aparece cuando ya pasó la hora de inicio.</li>
    </ul>
    <h4>Productor y músicos</h4>
    <p>Muestra lo que el cliente mandó (demos, referencias y notas) y un campo para escribir quién lo atiende, con la opción de avisarle al cliente. Detalle en el recorrido "Productor o músico de sesión".</p>
    <h4>Historial y correos</h4>
    <p>Abajo queda registrado quién hizo cada cambio y cada correo que salió, con su destinatario. Si un correo falló, ahí aparece el error.</p>
    {@render fig('pedido-historial', 'Historial y correos enviados de un pedido al que el cliente le cambió la fecha.', true)}

  {:else if id === 'nuevo-pedido'}
    <p>Para armar un pedido desde el panel: reservas por WhatsApp, en persona o proyectos a la medida. También se llega desde un hueco de la Agenda, desde la ficha de un cliente ("Nuevo pedido para este cliente") y desde Solicitudes ("Crear pedido con esto").</p>
    <ol>
      <li><b>Espacio</b> y <b>sesiones:</b> horas, modalidad, extras, fecha y hora. "Hora libre" permite horarios fuera de horario o sin anticipación. Con "+ Agregar sesión" sumas más días al mismo pedido.</li>
      <li><b>Postproducción y servicios:</b> cantidades y, si el servicio lo pide, datos como el instrumento.</li>
      <li><b>Conceptos con precio libre:</b> para lo que no está en el catálogo o para lo que estaba "por cotizar". Abajo puedes poner un descuento.</li>
      <li><b>Cliente:</b> búscalo si ya existe o escribe nombre, correo, WhatsApp, empresa, proyecto y notas. Si tiene saldo a favor, se aplica solo.</li>
      <li><b>Cobro:</b> "Mandar enlace de pago al cliente (Stripe)" con las horas que se aparta el horario, o "Ya pagó (transferencia o efectivo)" con la referencia. Toca el botón de crear.</li>
    </ol>
    {@render fig('nuevo-pedido', 'Nuevo pedido con una sesión de 3 horas.')}
    <p class="mute">Los extras "se cotiza" no se pueden cobrar así: quítalos y agrégalos como concepto con precio libre.</p>

  {:else if id === 'postproduccion'}
    <p>Cada tarjeta es una pieza: la mezcla de una canción, un máster, una edición, un músico en línea o un servicio legal. Las columnas son los estados:</p>
    <ul>
      <li><b>Esperando material:</b> el cliente no ha mandado sus archivos.</li>
      <li><b>En cola:</b> ya llegó el material; desde aquí corre el tiempo de entrega.</li>
      <li><b>En proceso:</b> alguien la está trabajando.</li>
      <li><b>Entregado:</b> el cliente tiene el enlace y puede aprobar o pedir revisión.</li>
      <li><b>En revisión:</b> el cliente pidió cambios.</li>
      <li><b>Aprobado:</b> terminada.</li>
    </ul>
    {@render fig('postproduccion', 'Tablero de postproducción.')}
    <p>Para mover una pieza, tócala: se abre una ventana con estado (incluye "Cancelado"), encargado, fecha de entrega, título, enlace de entrega y notas internas. Cambia lo que necesites y toca Guardar. Las tarjetas no se arrastran.</p>
    <ul>
      <li><b>Encargado:</b> elige de la lista. Si es usuario del panel, le llega un correo y la pieza aparece en su Mi agenda.</li>
      <li><b>Fecha de entrega:</b> se calcula sola cuando llega el material, con los días hábiles del servicio. La puedes cambiar. Si se pasa, la tarjeta se marca en rojo.</li>
      <li><b>Entregado:</b> pide el enlace de entrega. Al guardar, el cliente recibe el correo para escuchar, aprobar o pedir revisión. Si necesitas mandarlo otra vez, marca "Volver a mandar el aviso de entrega al cliente".</li>
    </ul>
    {@render fig('postproduccion-pieza', 'Ventana de una pieza.', true)}
    <p>El paso a paso completo está en el recorrido "Mezcla, máster o edición".</p>

  {:else if id === 'solicitudes'}
    <p>Tiene dos pestañas:</p>
    <ul>
      <li><b>Solicitudes de cotización:</b> llegan cuando el cliente elige algo "se cotiza" o describe un proyecto. Ábrela para ver sus datos (correo y WhatsApp son enlaces), la descripción y lo que armó. Escribe notas, cambia el estado (Nueva, En proceso, Convertida en pedido, Descartada) o toca "Crear pedido con esto".</li>
      <li><b>Cotizaciones compartidas:</b> cuando un cliente toca "Guardar y compartir esta cotización" en el sitio (o la manda por WhatsApp), aparece aquí con su código, total y cuántas veces se abrió. "Convertir en pedido" abre Nuevo pedido con lo que armó; solo faltan los datos del cliente.</li>
    </ul>
    {@render fig('solicitudes', 'Una solicitud abierta.')}
    {@render fig('cotizaciones', 'Cotizaciones compartidas.')}

  {:else if id === 'clientes'}
    <p>Lista de clientes con pedidos, total gastado y saldo a favor. Busca por nombre, correo, teléfono o empresa. "Exportar CSV" incluye si cada cliente aceptó recibir promociones.</p>
    {@render fig('clientes', 'Lista de clientes.')}
    <p>En la ficha de un cliente ves sus pedidos, su saldo a favor y sus datos. Operación y administración pueden corregir nombre, correo, teléfono, empresa, notas internas y el permiso de promociones (toca Guardar). Un administrador puede darle saldo a favor con monto, vigencia y motivo; se aplica solo en su siguiente reserva con ese correo. "Nuevo pedido para este cliente" abre Nuevo pedido con sus datos.</p>
    {@render fig('cliente', 'Ficha de un cliente.')}

  {:else if id === 'catalogo'}
    <p>Aquí se manejan los precios y lo que se vende. Arriba eliges Estudio o Foro. Toca una fila para editarla, "+ Agregar" para crear y la casilla "Activo" para dejar de ofrecer algo sin borrarlo. Los cambios se cobran al momento en el sitio y las tarjetas de precios de las páginas se actualizan solas. Los pedidos ya hechos conservan su precio.</p>
    <p class="mute">Operación solo ve la pestaña Cupones.</p>
    <ul>
      <li><b>Bloques y precios:</b> horas, etiqueta ("Más popular"), frase, destacado y el precio en cada modalidad. El porcentaje de ahorro se calcula solo.</li>
      <li><b>Modalidades:</b> con ingeniero o sin ingeniero (Dry Hire) en el estudio, renta en el foro. Precio de la hora extra, qué incluye, el pendiente que crea al venderse (por ejemplo, "Asignar ingeniero") y si se piden los datos del ingeniero del cliente.</li>
      <li><b>Extras:</b> lo que se agrega a una sesión, como el cambio de color del ciclorama o el equipo de video para podcast. Sin precio queda "se cotiza" y el pedido se vuelve solicitud. Tiene días de anticipación, días que aparta antes o después, en qué bloques se ofrece y opciones (colores).</li>
      <li><b>Servicios:</b> postproducción, productor, músicos y servicios legales. Precio, precio con reserva de horas, si se cobra por canción, sesión o pieza, máximos, revisiones incluidas, días hábiles de entrega, el pendiente que crea, si solo se vende con horas de estudio, si aparece en el tablero de postproducción y qué datos se piden por pieza.</li>
      <li><b>Paquetes:</b> atajos que arman el pedido con unas horas, una modalidad y ciertos servicios.</li>
      <li><b>Cargos:</b> los cargos posteriores (invitado sin registro, limpieza, daños) con precio fijo o monto libre.</li>
      <li><b>Cupones:</b> código, porcentaje o monto fijo, espacio, vigencia y usos máximos. El cliente lo escribe en "¿Tienes un cupón?" del cotizador.</li>
    </ul>
    {@render fig('catalogo', 'Bloques y precios del estudio.')}
    <h4>Precio con reserva</h4>
    <p>En un servicio, "Precio con reserva de horas" es el precio que se cobra cuando el pedido trae horas de estudio. Si se deja vacío, se cobra el precio normal. Así funcionan los servicios legales: un precio suelto y otro de paquete.</p>
    {@render fig('catalogo-servicios', 'Servicios: los legales muestran su precio con reserva debajo del precio normal.')}
    <h4>Cambio de precio programado</h4>
    <p>Para subir o bajar un precio a partir de una fecha, llena "Precio nuevo" y "A partir de" (fecha y hora) en el bloque, servicio, extra o modalidad. Hasta ese momento se sigue cobrando el actual; en la tabla se ve "→ $nuevo desde fecha".</p>
    <div class="g-galeria">
      {@render fig('catalogo-bloque', 'Edición de un bloque, con precio nuevo programable por modalidad.', true)}
      {@render fig('catalogo-servicio', 'Edición de un servicio.', true)}
    </div>
    {@render fig('catalogo-extras', 'Extras del foro: el cambio de color con sus reglas.')}
    {@render fig('catalogo-cupones', 'Cupones.')}

  {:else if id === 'horarios'}
    <p>Arriba eliges el espacio.</p>
    <ul>
      <li><b>Horario semanal</b> (solo administradores): marca los días abiertos, la hora de apertura y la de cierre, y toca "Guardar horario". Si el cierre es antes que la apertura, se entiende que termina al día siguiente (sesiones nocturnas). Un bloque solo se ofrece si cabe completo en el horario del día.</li>
      <li><b>Días especiales:</b> festivos, cierres o un horario distinto en una fecha. Elige la fecha, marca "Cerrado todo el día" o pon el horario, escribe una nota y toca Agregar.</li>
      <li><b>Bloqueos:</b> tiempo en que no se puede reservar (mantenimiento, eventos privados). Pon desde, hasta y motivo, y toca Bloquear. La lista muestra los próximos 60 días con un botón para quitarlos. También se crean desde la Agenda.</li>
    </ul>
    {@render fig('horarios', 'Horarios, bloqueos y días especiales del estudio.')}
    <p><b>Reservas que llegaron por fuera</b> (WhatsApp, Prospex, un evento): si solo necesitas apartar el tiempo, crea un bloqueo con el nombre del cliente en el motivo. Si quieres que tenga cliente, cobro, correos y recordatorios, mejor créala en Nuevo pedido con "Ya pagó".</p>

  {:else if id === 'reglas'}
    <p>Las reglas de cada espacio (arriba eliges cuál). Al terminar toca "Guardar reglas de…". El cotizador y los correos explican la política con estos valores, así que deben coincidir con los términos publicados.</p>
    <ul>
      <li><b>Calendario:</b> margen entre sesiones, cada cuántos minutos puede empezar una sesión, anticipación mínima, hasta cuántos días adelante se reserva, aforo, si se reserva en línea y si se permiten varias sesiones en un pedido.</li>
      <li><b>Cambios y cancelaciones:</b> con cuántas horas el cliente puede cambiar la fecha, el límite para cancelar y qué pasa antes y después de ese límite (saldo a favor, reembolso o sin devolución), y la vigencia del saldo a favor.</li>
      <li><b>Pago:</b> cuánto tiempo se aparta el horario mientras paga con tarjeta; OXXO (si se acepta, a cuántos días mínimo debe estar la sesión, vigencia de la ficha y monto máximo) y meses sin intereses a partir de cierto monto. Los meses sin intereses también se activan en el panel de Stripe.</li>
      <li><b>Visitas:</b> si se agendan en línea, duración, cada cuánto empiezan y anticipación.</li>
      <li><b>Documentos:</b> enlaces a términos, reglamento y aviso de privacidad, y la versión. Cada pedido guarda la versión que aceptó el cliente: cámbiala cuando actualices los términos.</li>
    </ul>
    {@render fig('reglas', 'Reglas y políticas del estudio.')}

  {:else if id === 'correos'}
    <p>En la pestaña <b>Textos</b> está cada correo que manda el sistema, a quién (cliente o equipo) y cuándo. Toca uno para editarlo:</p>
    <ul>
      <li><b>Asunto y texto.</b> Deja una línea en blanco entre párrafos.</li>
      <li><b>Variables:</b> las palabras entre llaves dobles, como <code>{'{{nombre}}'}</code>, <code>{'{{numero}}'}</code>, <code>{'{{fecha}}'}</code> o <code>{'{{total}}'}</code>, se cambian por los datos de cada pedido. Debajo del texto se listan las que acepta ese correo. El resumen del pedido, los botones y los datos de contacto se agregan solos.</li>
      <li><b>Enviar este correo:</b> quita la palomita para apagarlo.</li>
      <li><b>Vista previa</b> muestra cómo se verá, <b>Guardar</b> lo aplica y <b>Restaurar texto original</b> regresa al texto de fábrica.</li>
    </ul>
    {@render fig('correos', 'Edición del correo "Trabajo entregado" con su vista previa.')}
    <p>La pestaña <b>Enviados</b> muestra los últimos 200 correos con fecha, destinatario, asunto, pedido y estado. Si uno dice "error", pasa el cursor encima para ver el motivo.</p>
    {@render fig('correos-enviados', 'Registro de correos enviados (en el entorno de prueba el estado es "simulado").')}
    <div class="g-galeria">
      {@render fig('correo-confirmado', 'Correo de pedido confirmado que recibe el cliente.', true)}
      {@render fig('correo-equipo', 'Aviso de nuevo pedido que recibe el equipo.', true)}
    </div>

  {:else if id === 'reportes'}
    <p>Elige el periodo (este mes, mes pasado, 90 días, este año o fechas a mano). Muestra lo cobrado menos reembolsos, pedidos pagados, ticket promedio y cancelaciones; la ocupación de cada espacio (horas vendidas entre horas abiertas); lo cobrado por mes y las ventas por concepto. Las dos tablas se bajan en CSV. Abajo dice cuántos pedidos llegaron por el sitio y cuántos por el panel, y quién canceló.</p>
    {@render fig('reportes', 'Reportes del mes.')}

  {:else if id === 'ajustes'}
    <ul>
      <li><b>Datos del negocio:</b> nombre, correo, WhatsApp, dirección, mapa e indicaciones de llegada. Aparecen en los correos y en los archivos de calendario.</li>
      <li><b>Avisos al equipo:</b> a qué correos llegan los avisos del estudio, los del foro y los generales (resúmenes diarios, solicitudes y respaldo si una lista está vacía). Cada aviso sale una sola vez por dirección: si dos direcciones llegan al mismo buzón (alias o reenvíos), deja solo una para no recibirlo repetido. Aquí también se fijan la hora de la agenda de mañana, el día del resumen semanal (0 es domingo), la hora del correo de gracias, en cuántos días se aprueban solas las entregas, cuándo avisar del saldo a favor por vencer y de la pintura, y el enlace para dejar reseña en Google.</li>
      <li><b>Calendarios para el equipo:</b> un enlace por espacio para ver todas las reservas en Google Calendar (Otros calendarios → + → Desde URL). Google tarda unas horas en reflejar cambios; para tener una reserva al instante usa el botón "Agregar a Google Calendar" del correo de esa reserva. No compartas estos enlaces fuera del equipo.</li>
      <li><b>Sitio:</b> "Publicar sitio" vuelve a compilar el sitio para que Google vea los precios nuevos. No hace falta para cobrar: el cotizador y las tarjetas ya usan los precios del panel. Si el botón está apagado, falta una configuración técnica y la publicación la hace quien administra el sitio.</li>
    </ul>
    {@render fig('ajustes', 'Ajustes.')}

  {:else if id === 'automatico'}
    <p>El sistema revisa cada 5 minutos si hay algo que hacer. Cada aviso lleva una clave única, así que no se manda dos veces aunque la revisión se repita.</p>
    <div class="desplazable">
      <table class="tabla g-tabla">
        <thead><tr><th>Qué hace</th><th>Cuándo</th></tr></thead>
        <tbody>
          <tr><td>Libera los horarios de apartados que no se pagaron (tarjeta, enlace u OXXO) y avisa</td><td>En cuanto vencen</td></tr>
          <tr><td>Recordatorio de sesión al cliente</td><td>48 y 24 horas antes</td></tr>
          <tr><td>Recordatorio de visita</td><td>24 horas antes</td></tr>
          <tr><td>Aviso de ficha OXXO por vencer</td><td>6 horas antes del vencimiento</td></tr>
          <tr><td>Marca los pedidos como Completado</td><td>Cuando pasó la sesión y no quedan piezas abiertas</td></tr>
          <tr><td>Correo de gracias con enlace de reseña</td><td>Al día siguiente de la sesión, desde la hora fijada en Ajustes</td></tr>
          <tr><td>Aviso de saldo a favor por vencer</td><td>15 días antes (Ajustes)</td></tr>
          <tr><td>Recordatorio de mandar material</td><td>3 y 7 días después del pago</td></tr>
          <tr><td>Aviso al equipo de entrega por vencer</td><td>Un día antes y el día de la entrega</td></tr>
          <tr><td>Aprueba sola una entrega sin respuesta</td><td>14 días después de entregada (Ajustes)</td></tr>
          <tr><td>Recordatorio de pintura del ciclorama</td><td>3 días antes (Ajustes)</td></tr>
          <tr><td>Agenda de mañana al equipo</td><td>Todos los días a las 20:00 (Ajustes)</td></tr>
          <tr><td>Resumen semanal al equipo</td><td>Los lunes desde las 9:00 (Ajustes)</td></tr>
        </tbody>
      </table>
    </div>

  {:else if id === 'lista-correos'}
    <p>Estos son todos los correos. Sus textos se editan en Correos (solo administradores), donde también se pueden apagar. Los del equipo llegan a las listas de Ajustes; los de "Sesión asignada" y "Postproducción asignada", a la persona asignada.</p>
    <div class="desplazable">
      <table class="tabla g-tabla">
        <thead><tr><th>Correo</th><th>Para</th><th>Cuándo</th></tr></thead>
        <tbody>{#each CORREOS as [n, p, c]}<tr><td><b>{n}</b></td><td>{p}</td><td>{c}</td></tr>{/each}</tbody>
      </table>
    </div>

  {:else if id === 'problemas'}
    <dl class="g-faq">
      <dt>Al cliente no le llegan los correos</dt>
      <dd>Pídele que revise spam y promociones. En la ficha del pedido, en "Correos enviados", revisa a qué dirección salió y si marcó error; si el correo estaba mal escrito, corrígelo en Clientes y toca "Reenviar confirmación". Un administrador puede revisar en Correos que ese correo no esté apagado.</dd>
      <dt>Al equipo no le llegan los avisos</dt>
      <dd>Revisa las listas en Ajustes → Avisos al equipo. Si la lista del estudio o del foro está vacía, se usa la general.</dd>
      <dt>Recibo los avisos repetidos</dt>
      <dd>El sistema manda cada aviso una sola vez por dirección. Si te llega dos veces, seguramente hay dos direcciones que terminan en el mismo buzón (un alias o un reenvío) en la misma lista, o en la del espacio y en la general. Deja una sola.</dd>
      <dt>Un horario no aparece en la página</dt>
      <dd>Puede ser por la anticipación mínima (24 horas de inicio); porque el bloque no cabe completo en el horario de ese día; por la hora de margen con otra sesión; por un bloqueo, una visita o una pintura; porque es un día especial cerrado; porque está más lejos que el límite de días; o porque otro cliente lo tiene apartado mientras paga (si no paga, se libera). Con cambio de color, además, la fecha debe estar a 72 horas o más y el foro libre los 2 días anteriores. Desde el panel puedes reservar fuera de esas reglas con "Hora libre".</dd>
      <dt>El cliente no encuentra su enlace de Mis reservas</dt>
      <dd>Que entre a undyingstudios.mx/reservas/ y escriba su correo para recibir uno nuevo (dura 7 días), o reenvíale la confirmación desde la ficha del pedido.</dd>
      <dt>El cliente dice que ya pagó y el pedido sigue Apartado</dt>
      <dd>Stripe puede tardar unos minutos; OXXO, hasta un día hábil. Si pagó por transferencia o en efectivo, usa "Registrar pago" en la ficha.</dd>
      <dt>El ingeniero no ve la sesión en Mi agenda</dt>
      <dd>El nombre escrito en "Ingeniero asignado" debe coincidir con su nombre en Usuarios (o ser su correo), su usuario debe estar activo y el pedido debe estar pagado o con OXXO pendiente. Corrige el nombre y guarda: le llega el aviso en ese momento.</dd>
      <dt>Me equivoqué de persona al asignar</dt>
      <dd>Escribe el nombre correcto y guarda. A la nueva persona le llega el aviso; a la anterior no se le avisa del cambio, así que díselo tú.</dd>
      <dt>Quiero cerrar un día o abrir más tarde</dt>
      <dd>En Horarios y bloqueos → Días especiales.</dd>
      <dt>Cambié un precio y no se ve en Google</dt>
      <dd>El cotizador y las tarjetas del sitio ya cobran el precio nuevo. Los datos que lee Google se actualizan al publicar el sitio (Ajustes → Publicar sitio).</dd>
      <dt>El cliente quiere pagar en efectivo o por transferencia</dt>
      <dd>Si el pedido ya existe, "Registrar pago". Si no, créalo en Nuevo pedido con "Ya pagó".</dd>
      <dt>El cliente pidió factura</dt>
      <dd>Aparece el pendiente "Emitir factura" con sus datos fiscales. La factura se emite fuera del sistema; al terminar, marca el pendiente como hecho.</dd>
      <dt>Hay que devolver dinero de un pago en OXXO, efectivo o transferencia</dt>
      <dd>Al reembolsar, el sistema crea el pendiente "Reembolso por transferencia". Haz la transferencia y márcalo como hecho en el pedido.</dd>
    </dl>
  {/if}
{/snippet}

<div class="cabecera g-cab">
  <div>
    <h1>Guía de uso</h1>
    <p class="mute">Cómo funciona el sistema de reservas, paso a paso.</p>
  </div>
  <button class="btn chico g-noimp" onclick={imprimir}>Imprimir o guardar en PDF</button>
</div>

<p class="g-nota">Las capturas son de un entorno de prueba con datos inventados: nombres, correos, montos y fechas son de ejemplo. Toca una imagen para verla completa.</p>

<div class="g-controles g-noimp">
  <input type="search" placeholder="Buscar en la guía: OXXO, reembolso, ingeniero…" bind:value={q} aria-label="Buscar en la guía" />
  {#if !esAdmin}
    <div class="pestanas g-ver">
      <button class:on={ver === 'mio'} onclick={() => (ver = 'mio')}>Lo de mi puesto ({nombreRol})</button>
      <button class:on={ver === 'todo'} onclick={() => (ver = 'todo')}>Toda la guía</button>
    </div>
  {/if}
  <div class="fila">
    <button class="btn chico" onclick={() => todas(true)}>Abrir todo</button>
    <button class="btn chico" onclick={() => todas(false)}>Cerrar todo</button>
  </div>
</div>

<div class="g-cuerpo-guia">
  <nav class="g-indice card g-noimp" aria-label="Índice de la guía">
    {#each grupos as g}
      <p class="g-grupo">{g}</p>
      {#each visibles.filter((s) => s.grupo === g) as s}
        <button onclick={() => ir(s.id)}>{s.titulo}</button>
      {/each}
    {:else}
      <p class="mute">Nada coincide con "{q}".</p>
    {/each}
  </nav>

  <div class="g-secciones" bind:this={raiz}>
    {#if q.trim() && !visibles.length}<p class="mute">No encontramos "{q}" en la guía. Prueba con otra palabra.</p>{/if}
    {#each SECCIONES as s, i (s.id)}
      {#if i === 0 || SECCIONES[i - 1].grupo !== s.grupo}
        <h2 class="g-titulo-grupo" hidden={!visibles.some((x) => x.grupo === s.grupo)}>{s.grupo}</h2>
      {/if}
      <details id={'g-' + s.id} class="card g-sec" bind:open={abiertas[s.id]} hidden={!visibles.includes(s)}>
        <summary><h3>{s.titulo}</h3></summary>
        <div class="g-texto" data-seccion={s.id}>
          {#if s.id.startsWith('r-')}{@render recorrido(s.id)}{:else}{@render contenido(s.id)}{/if}
        </div>
      </details>
    {/each}
  </div>
</div>

<style>
  .g-cab { align-items: flex-start; }
  .g-nota { background: rgba(240, 180, 76, 0.1); border: 1px solid rgba(240, 180, 76, 0.35); border-radius: 10px; padding: 10px 14px; margin-bottom: 14px; font-size: 13px; color: var(--ink-2); }
  .g-controles { display: grid; gap: 10px; margin-bottom: 16px; }
  .g-controles input { width: 100%; }
  .g-ver { margin-bottom: 0; }
  .g-cuerpo-guia { display: grid; grid-template-columns: 250px minmax(0, 1fr); gap: 16px; align-items: start; }
  .g-indice { position: sticky; top: 16px; max-height: calc(100vh - 32px); overflow-y: auto; display: grid; gap: 2px; padding: 12px; }
  .g-indice button { background: none; border: 0; text-align: left; color: var(--ink-3); padding: 5px 8px; border-radius: 6px; font-size: 13px; }
  .g-indice button:hover { background: var(--bg-3); color: var(--ink); }
  .g-grupo { font-size: 11px; text-transform: uppercase; letter-spacing: 0.1em; color: var(--ink-4); padding: 10px 8px 4px; }
  .g-grupo:first-child { padding-top: 0; }
  .g-titulo-grupo { margin: 22px 0 10px; font-size: 15px; color: var(--orange-3); }
  .g-titulo-grupo:first-child { margin-top: 0; }
  .g-sec { padding: 0; }
  .g-sec + .g-sec { margin-top: 8px; }
  .g-sec summary { cursor: pointer; padding: 14px 16px; list-style: none; display: flex; align-items: center; gap: 10px; }
  .g-sec summary::-webkit-details-marker { display: none; }
  .g-sec summary::before { content: '›'; color: var(--orange-2); font-size: 20px; line-height: 1; transition: transform 0.15s; }
  .g-sec[open] summary::before { transform: rotate(90deg); }
  .g-sec summary h3 { font-size: 15px; }
  .g-texto { padding: 0 18px 18px 36px; display: grid; gap: 12px; max-width: 900px; line-height: 1.6; }
  .g-texto :global(h4) { color: var(--ink); font-size: 14px; margin: 8px 0 0; }
  .g-texto :global(ul), .g-texto :global(ol) { margin: 0; padding-left: 20px; display: grid; gap: 6px; }
  .g-texto :global(b) { color: var(--ink); }
  .g-texto :global(code) { background: var(--bg-3); border-radius: 4px; padding: 1px 5px; color: var(--orange-3); }
  .g-fig { margin: 4px 0; display: grid; gap: 6px; }
  .g-fig img { display: block; max-width: 100%; height: auto; border: 1px solid var(--line-2); border-radius: 8px; background: var(--bg-3); }
  .g-fig.chica img { max-width: min(100%, 560px); }
  .g-fig figcaption { font-size: 12px; color: var(--ink-4); }
  .g-galeria { display: grid; gap: 12px; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); align-items: start; }
  .g-tabla td { line-height: 1.5; }
  .g-pasos { list-style: none; padding: 0 !important; counter-reset: paso; gap: 10px !important; }
  .g-pasos > li { counter-increment: paso; background: var(--bg-3); border: 1px solid var(--line); border-radius: 10px; padding: 12px 14px 12px 48px; position: relative; display: grid; gap: 8px; }
  .g-pasos > li::before { content: counter(paso); position: absolute; left: 14px; top: 11px; width: 24px; height: 24px; border-radius: 50%; background: var(--orange); color: #fff; font-size: 12px; font-weight: 600; display: grid; place-items: center; }
  .g-pasos h4 { margin: 2px 0 0 !important; }
  .g-quien { display: block; }
  .g-etq { display: inline-block; font-size: 11px; font-weight: 600; border-radius: 10px; padding: 1px 8px; margin-right: 8px; border: 1px solid; vertical-align: 1px; }
  .g-etq.cli { color: var(--ok); border-color: rgba(74, 211, 138, 0.45); }
  .g-etq.eq { color: var(--orange-3); border-color: rgba(235, 144, 80, 0.5); }
  .g-etq.adm { color: var(--warn); border-color: rgba(240, 180, 76, 0.5); }
  .g-correos { list-style: none; padding: 0 !important; gap: 4px !important; font-size: 13px; }
  .g-correos li::before { content: '✉ '; color: var(--ink-4); }
  .g-correos li { color: var(--ink-3); }
  .g-faq { margin: 0; display: grid; gap: 4px; }
  .g-faq dt { color: var(--ink); font-weight: 600; margin-top: 10px; }
  .g-faq dt:first-child { margin-top: 0; }
  .g-faq dd { margin: 0; }
  @media (max-width: 900px) {
    .g-cuerpo-guia { grid-template-columns: 1fr; }
    .g-indice { position: static; max-height: 260px; }
    .g-texto { padding: 0 14px 14px; }
    .g-pasos > li { padding-left: 44px; }
  }
  @media print {
    :global(html), :global(body) { background: #fff !important; color: #111 !important; }
    :global(.lateral), :global(.movil), :global(.aviso-flotante), .g-noimp { display: none !important; }
    :global(.app) { display: block !important; }
    :global(.principal) { padding: 0 !important; }
    .g-cuerpo-guia { display: block; }
    .g-sec, .g-pasos > li, .g-nota { background: #fff !important; border-color: #ccc !important; break-inside: avoid-page; }
    .g-texto, .g-texto :global(b), .g-texto :global(h4), h1, h3, .g-titulo-grupo, .g-faq dt { color: #111 !important; }
    .g-fig { break-inside: avoid; }
    .g-fig img { max-width: 70% !important; }
    .g-sec summary::before { display: none; }
    :global(.tabla td), :global(.tabla th) { color: #111 !important; border-color: #ccc !important; }
  }
</style>
