// The home page already has one control shared with its canvas.
const motionControl = document.querySelector('.motion-control');
motionControl?.addEventListener('click', () => {
  const paused = document.documentElement.toggleAttribute('data-motion-paused');
  motionControl.setAttribute('aria-label', paused ? 'Retomar animação' : 'Pausar animação');
});

// No scroll handler: pause continuous layers when their scenes leave the viewport.
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      entry.target.toggleAttribute('data-motion-away', !entry.isIntersecting);
    }
  }, {rootMargin:'80px'});
  document.querySelectorAll('main h1, .cinema-scene, .passport-photo, .pincio-rome-scene img, .panorama img, .dossier .paper, .pa-photo img, .pa-photo svg, .pc-photo, .motion-frame img, .approved-photo picture img, .front .story:first-child img, .hero:not(.hero-approved)').forEach(node => observer.observe(node));
}
