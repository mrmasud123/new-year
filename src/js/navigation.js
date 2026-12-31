import { $, $$, reducedMotion, smallScreen } from './utils.js';

function goTo(target) {
  target.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' });
  target.focus({ preventScroll: true });
}

/**
 * Small screens have no room for permanent controls: the header and the
 * back-to-top button only appear when scrolling up, and the button stays
 * out of the way of the form.
 */
function initScrollChrome({ menu, topButton }) {
  const header = $('#site-header');
  const form = $('#response-form');
  const isCompact = () => smallScreen() || window.innerHeight <= 500;
  let lastY = 0;
  let goingDown = false;

  function update() {
    const y = Math.max(0, window.scrollY); // iOS reports negatives while bouncing
    if (Math.abs(y - lastY) > 6) {
      goingDown = y > lastY;
      lastY = y;
    }
    const compact = isCompact();
    const pastTop = y > window.innerHeight * 0.7;
    const box = form.getBoundingClientRect();
    const atForm = !form.hidden && box.top < window.innerHeight && box.bottom > 0;
    header.dataset.hidden = String(compact && goingDown && y > 80 && menu.hidden);
    topButton.dataset.show = String(pastTop && !(compact && (goingDown || atForm)));
  }

  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
}

/** The waving character: appears after the reply is sent, leaves once they scroll. */
export function initScrollHint() {
  const hint = $('#scroll-hint');
  const update = () => { hint.dataset.show = String(window.scrollY < 60); };
  hint.addEventListener('click', () => goTo($('#message')));
  setTimeout(() => {
    update();
    window.addEventListener('scroll', update, { passive: true });
  }, 1800);
}

/** Header links, mobile menu, current-section highlight, back-to-top. */
export function initNavigation() {
  const menu = $('#mobile-menu');
  const menuButton = $('#menu-button');
  const topButton = $('#back-to-top');

  function toggleMenu(open) {
    menu.hidden = !open;
    menuButton.setAttribute('aria-expanded', String(open));
  }

  menuButton.addEventListener('click', () => toggleMenu(menu.hidden));
  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (link) {
      event.preventDefault();
      goTo($(link.getAttribute('href')));
    }
    if (!menu.hidden && !event.target.closest('#menu-button')) toggleMenu(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !menu.hidden) {
      toggleMenu(false);
      menuButton.focus();
    }
  });

  topButton.addEventListener('click', () => goTo($('#reply')));
  initScrollChrome({ menu, topButton });

  // Whichever section crosses the middle of the screen is the current one.
  const spy = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      $$(`[data-nav-list] a[href="#${target.id}"]`).forEach((link) => {
        link.setAttribute('aria-current', String(isIntersecting));
      });
    }
  }, { rootMargin: '-50% 0px -50% 0px' });
  $$('main > section').forEach((section) => spy.observe(section));
}
