// Hace clicable un bloque entero (tarjeta, fila de una lista) para navegar
// dentro del panel: use:irA={'#/pedidos/' + id}. Los botones, campos y
// enlaces de adentro siguen funcionando normal. Ctrl/Cmd + clic o el botón
// central abren en otra pestaña. Con teclado se usa el enlace explícito que
// cada bloque ya trae (número de pedido, nombre del cliente).

const INTERACTIVO = 'a, button, input, select, textarea, label, summary, details, [data-no-ir]';

export function irA(nodo: HTMLElement, href: string | null | undefined) {
  let destino = href ?? null;
  const pintar = () => nodo.classList.toggle('clicable', !!destino);
  const abrir = (nueva: boolean) => {
    if (!destino) return;
    if (nueva) window.open(destino, '_blank', 'noopener');
    else location.hash = destino.replace(/^#/, '');
  };
  const clic = (e: MouseEvent) => {
    if (!destino || (e.target as HTMLElement).closest(INTERACTIVO)) return;
    if (window.getSelection()?.toString()) return; // estaba seleccionando texto
    abrir(e.ctrlKey || e.metaKey);
  };
  const central = (e: MouseEvent) => {
    if (e.button === 1 && destino && !(e.target as HTMLElement).closest(INTERACTIVO)) { e.preventDefault(); abrir(true); }
  };
  pintar();
  nodo.addEventListener('click', clic);
  nodo.addEventListener('auxclick', central);
  return {
    update(h: string | null | undefined) { destino = h ?? null; pintar(); },
    destroy() { nodo.removeEventListener('click', clic); nodo.removeEventListener('auxclick', central); },
  };
}
