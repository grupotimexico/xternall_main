/* Comportamiento solo de esta landing (Prevención Fiscal). */
(() => {
  // Animaciones de entrada: cada elemento recibe .is-in cuando llega a la pantalla (una vez).
  //  - [data-drop]: fotos de "El riesgo fiscal invisible", bajan a su lugar
  //  - .p-benefit: ilustraciones de "Beneficios clave", se dibujan
  //  - .p-scene: ilustración de "¿Cómo funciona?", entra por piezas
  // Sin JS o con "reducir movimiento" todo se ve en su estado final.
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const io = new IntersectionObserver(entries => entries.forEach(en => {
    if (!en.isIntersecting) return;
    io.unobserve(en.target);
    en.target.classList.add('is-in');
  }), { threshold: 0.3 });
  document.querySelectorAll('[data-drop], .p-benefit, .p-scene').forEach(el => { el.classList.add('is-ready'); io.observe(el); });
})();
