(function () {
  'use strict';
  const artwork = document.querySelector('.hero-art');
  const hero = artwork?.closest('.hero');
  if (!hero) return;
  const motion = matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)');
  const reset = () => ['--offset-x', '--offset-y', '--tilt-x', '--tilt-y'].forEach(property => artwork.style.removeProperty(property));
  hero.addEventListener('pointermove', event => {
    if (!motion.matches || event.pointerType !== 'mouse') return;
    const bounds = hero.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - .5;
    const y = (event.clientY - bounds.top) / bounds.height - .5;
    artwork.style.setProperty('--offset-x', `${(x * 20).toFixed(2)}px`);
    artwork.style.setProperty('--offset-y', `${(y * 16).toFixed(2)}px`);
    artwork.style.setProperty('--tilt-x', `${(-y * 6).toFixed(2)}deg`);
    artwork.style.setProperty('--tilt-y', `${(x * 8).toFixed(2)}deg`);
  }, { passive: true });
  hero.addEventListener('pointerleave', reset);
  motion.addEventListener('change', reset);
})();
