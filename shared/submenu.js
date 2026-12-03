// Submenú "Estudios" del menú de escritorio (foro audiovisual y estudio de
// audio). Con mouse se abre al pasar (CSS :hover); este script lo abre y
// cierra con clic o teclado, y lo cierra con Escape o al hacer clic fuera.

export function iniciarSubmenus() {
  const grupos = [...document.querySelectorAll('.nav__grupo')];
  const cerrar = (g, enfocar = false) => {
    const b = g.querySelector('.nav__grupo-btn');
    b.setAttribute('aria-expanded', 'false');
    if (enfocar) b.focus();
  };
  for (const g of grupos) {
    const b = g.querySelector('.nav__grupo-btn');
    b.addEventListener('click', () => {
      const abrir = b.getAttribute('aria-expanded') !== 'true';
      grupos.forEach((x) => cerrar(x));
      b.setAttribute('aria-expanded', String(abrir));
    });
    g.addEventListener('keydown', (e) => { if (e.key === 'Escape' && b.getAttribute('aria-expanded') === 'true') cerrar(g, true); });
    g.addEventListener('focusout', (e) => { if (!g.contains(e.relatedTarget)) cerrar(g); });
  }
  document.addEventListener('click', (e) => grupos.forEach((g) => { if (!g.contains(e.target)) cerrar(g); }));
}
