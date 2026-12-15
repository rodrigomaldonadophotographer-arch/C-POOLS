// Visor ampliado para las fotografías de proyectos.
(() => {
  const cards = document.querySelectorAll('.portfolio-card');
  if (!cards.length) return;

  const dialog = document.createElement('dialog');
  dialog.className = 'gallery-lightbox';
  dialog.setAttribute('aria-label', 'Fotografía ampliada');
  dialog.innerHTML = '<button type="button" aria-label="Cerrar fotografía">×</button><img alt="">';
  document.body.append(dialog);

  const image = dialog.querySelector('img');
  const closeButton = dialog.querySelector('button');

  cards.forEach(card => {
    card.setAttribute('tabindex', '0');
    card.setAttribute('role', 'button');
    card.setAttribute('aria-label', 'Ampliar fotografía del proyecto');
    const open = () => {
      const source = card.querySelector('img');
      if (!source) return;
      image.src = source.currentSrc || source.src;
      image.alt = source.alt;
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
    };
    card.addEventListener('click', open);
    card.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        open();
      }
    });
  });

  closeButton.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
})();
