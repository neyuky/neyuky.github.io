(() => {
  const menu = document.querySelector('.home .menu');
  const poster = document.querySelector('.home .hero-intro');
  const previews = poster.querySelectorAll('[data-for]');

  // The menu already handles pointer, keyboard and returning from another screen.
  function syncPreview() {
    const target = menu.querySelector('.is-cursor-target')?.dataset.go;
    if (!target || target === poster.dataset.preview) return;
    poster.dataset.preview = target;
    for (const preview of previews) preview.hidden = preview.dataset.for !== target;
  }

  // A stationary mouse may still be over the last button after an arrow key.
  // Only move keyboard focus within the menu when the pointer moves again.
  menu.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch' || !menu.contains(document.activeElement)) return;
    const item = event.target.closest('.nav-item');
    if (item && item !== document.activeElement) item.focus({preventScroll: true});
  }, {passive: true});

  const observer = new MutationObserver(syncPreview);
  for (const item of menu.querySelectorAll('.nav-item')) {
    item.setAttribute('aria-describedby', 'peek-' + item.dataset.go);
    observer.observe(item, {attributes: true, attributeFilter: ['class']});
  }
  syncPreview();

  document.addEventListener('keydown', event => {
    if (event.key !== 'Enter' || event.repeat || event.defaultPrevented ||
        document.activeElement !== document.body || !poster.closest('.home.active') ||
        document.body.matches('.is-loading, .scene-transitioning')) return;
    const item = menu.querySelector('.is-cursor-target');
    if (item) {
      event.preventDefault();
      item.click();
    }
  });
})();
