<script lang="ts">
  import { borrar, get, post } from '../lib/api';
  import { ESTADO_TRABAJO, fecha, fechaSola, intentar, puede, TZ } from '../lib/util.svelte';
  import Modal from '../lib/Modal.svelte';
  import ListaPersonas from '../lib/ListaPersonas.svelte';

  // ?pieza=<id> (desde Hoy, Mi agenda o la ficha del pedido) abre esa pieza al cargar
  let { pieza = null }: { pieza?: string | null } = $props();
  let trabajos = $state<any[]>([]);
  let archivados = $state<any[]>([]);
  let verArchivados = $state(false);
  let sel = $state<any>(null);
  let abierto = $state(false);
  let reenviar = $state(false);
  const hoy = new Date().toLocaleDateString('en-CA', { timeZone: TZ });
  const COLUMNAS = ['esperando_material', 'en_cola', 'en_proceso', 'entregado', 'en_revision', 'aprobado'];
  const TERMINADAS = ['aprobado', 'cancelado'];

  // Orden de las tarjetas; se recuerda en este navegador
  const ORDENES: Record<string, string> = { nuevo: 'Más recientes primero', viejo: 'Más antiguos primero', entrega: 'Por fecha de entrega' };
  let orden = $state((() => { try { return localStorage.getItem('panel-orden-trabajos') ?? 'nuevo'; } catch { return 'nuevo'; } })());
  $effect(() => { try { localStorage.setItem('panel-orden-trabajos', orden); } catch { /* sin almacenamiento */ } });
  const t0 = (x: any) => new Date(x.creado).getTime();
  const ordenar = (xs: any[]) => [...xs].sort((a, b) =>
    orden === 'viejo' ? t0(a) - t0(b)
    : orden === 'entrega' ? (String(a.fechaEntrega ?? '9999').localeCompare(String(b.fechaEntrega ?? '9999')) || t0(b) - t0(a))
    : t0(b) - t0(a));

  const cargar = async () => {
    const [a, b] = await Promise.all([intentar(() => get('/admin/trabajos')), intentar(() => get('/admin/trabajos?archivados=1'))]);
    trabajos = a ?? [];
    archivados = b ?? [];
  };
  cargar().then(() => {
    const t = pieza && [...trabajos, ...archivados].find((x) => x.id === pieza);
    if (t) abrir(t);
  });
  // La columna Cancelado solo aparece si hay piezas canceladas sin archivar
  const columnas = $derived(trabajos.some((t) => t.estado === 'cancelado') ? [...COLUMNAS, 'cancelado'] : COLUMNAS);

  function abrir(t: any) {
    sel = { ...t, fechaEntrega: t.fechaEntrega ? String(t.fechaEntrega).slice(0, 10) : '' };
    reenviar = false;
    abierto = true;
  }
  async function guardar() {
    const ok = await intentar(() => post(`/admin/trabajos/${sel.id}`, { estado: sel.estado, encargado: sel.encargado, fechaEntrega: sel.fechaEntrega || null, entregaUrl: sel.entregaUrl, titulo: sel.titulo, notas: sel.notas, reenviar }), sel.estado === 'entregado' ? 'Guardado; se avisó al cliente' : 'Guardado');
    if (ok) { abierto = false; cargar(); }
  }
  async function archivar(t: any, si = true) {
    if (await intentar(() => post(`/admin/trabajos/${t.id}/archivar`, { archivar: si }), si ? 'Pieza archivada' : 'Pieza restaurada')) { abierto = false; cargar(); }
  }
  async function archivarTerminadas(c: string) {
    const lista = trabajos.filter((t) => t.estado === c);
    if (!lista.length || !confirm(`¿Archivar las ${lista.length} piezas en "${ESTADO_TRABAJO[c]}"? Salen del tablero y quedan en Archivados.`)) return;
    for (const t of lista) await post(`/admin/trabajos/${t.id}/archivar`, { archivar: true }).catch(() => {});
    cargar();
  }
  async function eliminar(t: any) {
    if (!confirm(`¿Eliminar para siempre "${t.producto} · ${t.titulo ?? 'pieza ' + t.unidad}" de ${t.nombre}?\n\nNo se puede deshacer. El pedido y sus pagos se quedan, pero el cliente deja de ver esta pieza (y su enlace de entrega) en Mis reservas.`)) return;
    if (await intentar(() => borrar(`/admin/trabajos/${t.id}`), 'Pieza eliminada')) cargar();
  }
</script>

<ListaPersonas />
<div class="cabecera">
  <div><h1>Postproducción</h1><p class="mute">Cada tarjeta es una pieza: una mezcla de una canción, un máster, una edición.</p></div>
  <div class="fila">
    <label class="campo" style="min-width:200px">Ordenar<select bind:value={orden}>{#each Object.entries(ORDENES) as [k, v]}<option value={k}>{v}</option>{/each}</select></label>
    <button class="btn" onclick={() => (verArchivados = !verArchivados)}>{verArchivados ? 'Volver al tablero' : `Archivados (${archivados.length})`}</button>
  </div>
</div>

{#if !verArchivados}
  <div class="tablero">
    {#each columnas as c}
      {@const lista = ordenar(trabajos.filter((t) => t.estado === c))}
      <div class="columna">
        <h3>{ESTADO_TRABAJO[c]} <span class="mute">{lista.length}</span></h3>
        {#if TERMINADAS.includes(c) && lista.length}
          <button class="btn chico" onclick={() => archivarTerminadas(c)}>Archivar todas</button>
        {/if}
        {#each lista as t}
          {@const tarde = t.fechaEntrega && String(t.fechaEntrega).slice(0, 10) < hoy && ['en_cola', 'en_proceso', 'en_revision'].includes(t.estado)}
          <button class="tarjeta" class:tarde onclick={() => abrir(t)}>
            <b style="color:var(--ink)">{t.producto}</b>
            <span>{t.titulo ?? `Pieza ${t.unidad}`}</span>
            {#if t.proyecto}<span>{t.proyecto}</span>{/if}
            <span class="mute">{t.nombre} · {t.numero}</span>
            <span class="mute">Pedido del {fecha(t.creado)}</span>
            {#if t.fechaEntrega}<span class="mute" class:err={tarde}>Entrega {fechaSola(String(t.fechaEntrega).slice(0, 10) + 'T12:00:00')}</span>{/if}
            {#if t.encargado}<span class="mute">{t.encargado}</span>{/if}
            {#if t.revisionesUsadas}<span class="mute">Revisión {t.revisionesUsadas} de {t.revisionesIncluidas}</span>{/if}
          </button>
        {/each}
      </div>
    {/each}
  </div>
  <p class="mute" style="margin-top:10px">Las piezas aprobadas o canceladas se pueden archivar para que no ocupen el tablero. Las que llevan más de 30 días aprobadas o canceladas se archivan solas.</p>
{:else}
  <section class="card">
    <h2>Archivados</h2>
    <p class="mute">Piezas terminadas o canceladas que ya no se muestran en el tablero. El cliente las sigue viendo en Mis reservas mientras no se eliminen.</p>
    <table class="tabla">
      <tbody>
        {#each ordenar(archivados) as t}
          <tr>
            <td><b style="color:var(--ink)">{t.producto}</b> · {t.titulo ?? `pieza ${t.unidad}`}{#if t.proyecto}{' · '}{t.proyecto}{/if}<br /><span class="mute">{t.nombre} · <a href={'#/pedidos/' + t.pedidoId}>{t.numero}</a> · pedido del {fecha(t.creado)}</span></td>
            <td><span class="badge {t.estado}">{ESTADO_TRABAJO[t.estado]}</span></td>
            <td class="num">
              <div class="fila" style="justify-content:flex-end">
                <button class="btn chico" onclick={() => archivar(t, false)}>Restaurar</button>
                {#if puede()}<button class="btn chico peligro" onclick={() => eliminar(t)}>Eliminar</button>{/if}
              </div>
            </td>
          </tr>
        {:else}
          <tr><td class="mute">No hay piezas archivadas.</td></tr>
        {/each}
      </tbody>
    </table>
  </section>
{/if}

<Modal titulo={sel ? `${sel.producto} · ${sel.titulo ?? 'pieza ' + sel.unidad}` : ''} bind:abierto>
  {#if sel}
    {#if sel.proyecto}<p>Proyecto: <b>{sel.proyecto}</b></p>{/if}
    <p class="mute">{sel.nombre} · <a href={'#/pedidos/' + sel.pedidoId}>{sel.numero}</a> · {sel.correo}</p>
    {#if sel.materialUrl}<p>Material: <a href={sel.materialUrl} target="_blank" rel="noopener">{sel.materialUrl}</a></p>{/if}
    {#if sel.referencias}<p>Referencias: {sel.referencias}</p>{/if}
    {#if sel.notasCliente}<p style="white-space:pre-line">Notas del cliente:<br />{sel.notasCliente}</p>{/if}
    <div class="form">
      <label class="campo">Estado<select bind:value={sel.estado}>{#each [...COLUMNAS, 'cancelado'] as c}<option value={c}>{ESTADO_TRABAJO[c]}</option>{/each}</select></label>
      <label class="campo">Encargado<input list="personas" bind:value={sel.encargado} /></label>
      <label class="campo">Fecha de entrega<input type="date" bind:value={sel.fechaEntrega} /></label>
      <label class="campo">Título<input bind:value={sel.titulo} /></label>
      <label class="campo ancho">Enlace de entrega<input type="url" bind:value={sel.entregaUrl} placeholder="https://" /></label>
      <label class="campo ancho">Notas internas<textarea rows="2" bind:value={sel.notas}></textarea></label>
    </div>
    {#if sel.estado === 'entregado'}<label class="check"><input type="checkbox" bind:checked={reenviar} /> Volver a mandar el aviso de entrega al cliente</label>{/if}
    <p class="mute">Al pasar a "Entregado" se manda el correo al cliente con el enlace y los botones para aprobar o pedir revisión.</p>
    <div class="fila">
      <button class="btn pri" onclick={guardar}>Guardar</button>
      {#if TERMINADAS.includes(sel.estado) && TERMINADAS.includes(trabajos.find((t) => t.id === sel.id)?.estado)}
        <button class="btn" onclick={() => archivar(sel)}>Archivar</button>
      {/if}
    </div>
  {/if}
</Modal>
