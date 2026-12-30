import gsap from 'gsap';
import { config } from './config.js';
import { $, $$, reducedMotion } from './utils.js';

/** Full-screen photo viewer with buttons, arrow keys and swipe. */
export function initGallery() {
  const { memories } = config;
  const viewer = $('#viewer');
  const image = $('#viewer-image');
  let current = 0;
  let touchX = null;

  function render(index) {
    current = (index + memories.length) % memories.length;
    const memory = memories[current];
    image.src = memory.image;
    image.alt = memory.alt || '';
    $('#viewer-title').textContent = memory.title;
    $('#viewer-caption').textContent = memory.caption;
  }

  function step(direction) {
    if (reducedMotion()) {
      render(current + direction);
      return;
    }
    const figure = $('figure', viewer);
    gsap.killTweensOf(figure);
    gsap.timeline()
      .to(figure, { opacity: 0, x: -30 * direction, duration: 0.2, ease: 'power2.in' })
      .call(() => render(current + direction))
      .fromTo(figure, { opacity: 0, x: 30 * direction }, { opacity: 1, x: 0, duration: 0.45, ease: 'power3.out' });
  }

  $$('.memory-frame').forEach((button) => {
    button.addEventListener('click', () => {
      render(Number(button.dataset.index));
      gsap.set($('figure', viewer), { opacity: 1, x: 0 });
      viewer.showModal();
    });
  });

  const actions = { prev: () => step(-1), next: () => step(1), close: () => viewer.close() };
  viewer.addEventListener('click', (event) => {
    const button = event.target.closest('[data-viewer]');
    if (button) actions[button.dataset.viewer]();
    else if (!event.target.closest('figure')) viewer.close();
  });
  viewer.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft') step(-1);
    if (event.key === 'ArrowRight') step(1);
  });
  viewer.addEventListener('touchstart', (event) => {
    touchX = event.touches.length === 1 ? event.touches[0].clientX : null;
  }, { passive: true });
  viewer.addEventListener('touchend', (event) => {
    if (touchX === null) return;
    const distance = event.changedTouches[0].clientX - touchX;
    if (Math.abs(distance) > 50) step(distance < 0 ? 1 : -1);
    touchX = null;
  });
}
