import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { $, $$, centerOf, finePointer, reducedMotion } from './utils.js';

gsap.registerPlugin(ScrollTrigger);
// Mobile address bars resize the window constantly; don't recalculate for that.
ScrollTrigger.config({ ignoreMobileResize: true });

const unwrap = () => document.documentElement.classList.remove('is-wrapped');

export function hideLoader() {
  const loader = $('#loader');
  gsap.to(loader, { opacity: 0, duration: reducedMotion() ? 0 : 0.7, onComplete: () => loader.remove() });
  if (reducedMotion()) return;
  gsap.from('[data-gate]', { opacity: 0, y: 34, duration: 1.4, ease: 'power3.out', stagger: 0.28, delay: 0.35 });
  gsap.from('#gate-hills', { yPercent: 60, duration: 2, ease: 'power3.out' });
}

/** The opening: stars gather into "2027", then scatter into the main page. */
export function initGate({ sky, effects, onOpen }) {
  const gate = $('#gate');
  const button = $('#open-gift');

  function finish() {
    gate.remove();
    $('#flash').remove();
    $('#reveal-copy').remove();
    sky.clearWord();
  }

  function enter() {
    unwrap();
    window.scrollTo(0, 0);
    onOpen();
    $('#countdown').focus({ preventScroll: true });
  }

  button.addEventListener('click', () => {
    gate.inert = true;

    if (reducedMotion()) {
      enter();
      finish();
      return;
    }

    const { x, y } = centerOf(button);
    effects.sparkle(x, y, 90, 9);
    effects.heartBurst(x, y, 14);
    sky.setWord('2027', window.innerHeight * 0.4);
    gsap.killTweensOf(['[data-gate]', '#gate-hills']);

    const skip = () => timeline.timeScale(4);
    const timeline = gsap.timeline({
      onComplete: () => {
        window.removeEventListener('pointerdown', skip);
        finish();
      },
    });
    timeline
      .to('[data-gate]', { opacity: 0, y: -50, duration: 0.8, ease: 'power2.in', stagger: { each: 0.08, from: 'end' } })
      .to('#gate-hills', { yPercent: 110, duration: 1.4, ease: 'power2.in' }, 0)
      .to(sky.state, { gather: 1, duration: 2.4, ease: 'none' }, 0.6)
      .fromTo('#reveal-copy > *', { opacity: 0, y: 22 }, { opacity: 1, y: 0, duration: 1.1, ease: 'power3.out', stagger: 0.4 }, 2.6)
      .set('#reveal-copy', { visibility: 'visible' }, 2.6)
      .to('#reveal-copy', { opacity: 0, y: -20, duration: 0.6, ease: 'power2.in' }, 5.4)
      .to(sky.state, { burst: 1, duration: 1.5, ease: 'power2.out' }, 5.8)
      .to('#flash', { opacity: 0.75, duration: 0.35, ease: 'power2.in' }, 5.6)
      .add(() => {
        enter();
        gsap.from('#site-header', { yPercent: -120, duration: 1.2, ease: 'power3.out', delay: 0.4, clearProps: 'transform' });
      }, 5.95)
      .to('#flash', { opacity: 0, duration: 1.3, ease: 'power2.out' }, 5.95);

    // Anyone in a hurry can tap to speed through.
    setTimeout(() => window.addEventListener('pointerdown', skip), 400);
  });
}

/** Scroll-driven motion. Called once the page is visible. */
export function initScrollAnimations({ sky }) {
  // Night turns to dawn between the gift and the end of the page.
  ScrollTrigger.create({
    trigger: '#surprise',
    start: 'top 60%',
    endTrigger: 'footer',
    end: 'bottom bottom',
    scrub: true,
    onUpdate: ({ progress }) => {
      gsap.set('#dawn', { opacity: progress });
      sky.state.dim = 1 - progress * 0.75;
    },
  });

  // Pause decorative loops that are off screen.
  const watcher = new IntersectionObserver((entries) => {
    entries.forEach(({ target, isIntersecting }) => target.classList.toggle('in-view', isIntersecting));
  });
  $$('[data-watch]').forEach((section) => watcher.observe(section));

  if (reducedMotion()) return;

  gsap.set('[data-reveal]', { opacity: 0, y: 34 });
  ScrollTrigger.batch('[data-reveal]', {
    start: 'top 88%',
    once: true,
    onEnter: (items) => gsap.to(items, { opacity: 1, y: 0, duration: 1.2, ease: 'power3.out', stagger: 0.14, clearProps: 'transform' }),
  });

  $$('.memory').forEach((card) => {
    const frame = $('.memory-frame', card);
    gsap.timeline({ scrollTrigger: { trigger: card, start: 'top 84%', once: true } })
      .fromTo(frame, { clipPath: 'inset(100% 0% 0% 0% round 28px)' }, { clipPath: 'inset(0% 0% 0% 0% round 28px)', duration: 1.5, ease: 'power4.inOut', clearProps: 'clipPath' })
      .from($('img', card), { scale: 1.3, duration: 1.8, ease: 'power3.out', clearProps: 'transform' }, 0.2)
      .from($$('figcaption > *', card), { opacity: 0, y: 20, duration: 0.9, ease: 'power3.out', stagger: 0.12 }, 0.9);
    gsap.fromTo($('.memory-drift', card), { yPercent: -5 }, {
      yPercent: 5,
      ease: 'none',
      scrollTrigger: { trigger: frame, start: 'top bottom', end: 'bottom top', scrub: true },
    });
  });

  // The letter lights up word by word, at the reader's own pace.
  $$('#letter > p').forEach((paragraph) => {
    gsap.fromTo($$('.word', paragraph), { opacity: 0.14 }, {
      opacity: 1,
      stagger: 0.1,
      ease: 'none',
      scrollTrigger: { trigger: paragraph, start: 'top 82%', end: 'bottom 52%', scrub: 0.6 },
    });
  });

  // Late-loading fonts can shift positions slightly.
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
}

export function initGiftBox({ effects }) {
  const gift = $('#gift');
  const card = $('#gift-card');

  const idle = reducedMotion()
    ? null
    : gsap.timeline({ repeat: -1, repeatDelay: 2.2, paused: true })
        .to('#gift-body', { rotation: 3, transformOrigin: '50% 100%', duration: 0.09, repeat: 7, yoyo: true, ease: 'sine.inOut' })
        .to('#gift-body', { rotation: 0, duration: 0.2 })
        .to('#gift-lid', { y: -7, duration: 0.22, yoyo: true, repeat: 1, ease: 'power2.out' }, 0.1);
  new IntersectionObserver(([entry]) => idle?.paused(!entry.isIntersecting)).observe(gift);

  function showCard() {
    gift.hidden = true;
    card.hidden = false;
    card.focus({ preventScroll: true });
    // The card may be a different height from the box.
    ScrollTrigger.refresh();
  }

  gift.addEventListener('click', () => {
    gift.disabled = true;
    idle?.kill();
    if (reducedMotion()) {
      showCard();
      return;
    }

    gsap.killTweensOf(gift);
    gsap.set(gift, { opacity: 1 });
    gsap.timeline()
      .to('#gift-hint', { opacity: 0, duration: 0.2 })
      .to('#gift-body', { scaleY: 0.9, scaleX: 1.06, rotation: 0, transformOrigin: '50% 100%', duration: 0.35, ease: 'power2.in' }, 0)
      .to('#gift-body', { scaleY: 1, scaleX: 1, duration: 0.7, ease: 'elastic.out(1, 0.45)' })
      .to('#gift-lid', { y: -210, x: 90, rotation: 48, transformOrigin: '50% 50%', duration: 1, ease: 'power3.out' }, 0.35)
      .to('#gift-lid', { opacity: 0, duration: 0.45 }, 0.85)
      .fromTo('#gift-beam', { opacity: 0, scaleY: 0.1, transformOrigin: '50% 100%' }, { opacity: 1, scaleY: 1, duration: 0.7, ease: 'power3.out' }, 0.38)
      .add(() => {
        const { x, y } = centerOf(gift);
        effects.heartBurst(x, y, 34);
        effects.confetti(x, y);
        effects.sparkle(x, y, 60, 7);
        effects.heartRain(6);
      }, 0.42)
      .to(gift, { opacity: 0, y: 50, scale: 0.86, duration: 0.6, ease: 'power2.in' }, 1.35)
      .add(showCard)
      .fromTo(card, { opacity: 0, y: 70, scale: 0.86 }, { opacity: 1, y: 0, scale: 1, duration: 1.2, ease: 'back.out(1.3)', clearProps: 'transform' })
      .from('#gift-card > *', { opacity: 0, y: 22, duration: 0.9, ease: 'power3.out', stagger: 0.2 }, '<0.25');
  });
}

/** A soft light and a sprinkle of stardust that follow the mouse. */
export function initCursor({ effects }) {
  if (!finePointer || reducedMotion()) return;
  const glow = $('#cursor-glow');
  const moveX = gsap.quickTo(glow, 'x', { duration: 0.7, ease: 'power3' });
  const moveY = gsap.quickTo(glow, 'y', { duration: 0.7, ease: 'power3' });
  let travelled = 0;

  window.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse') return;
    glow.style.opacity = 1;
    moveX(event.clientX);
    moveY(event.clientY);
    travelled += Math.hypot(event.movementX, event.movementY);
    if (travelled > 34) {
      travelled = 0;
      effects.sparkle(event.clientX, event.clientY);
    }
  }, { passive: true });
}

export const refreshScroll = () => ScrollTrigger.refresh();
