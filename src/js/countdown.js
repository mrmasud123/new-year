import gsap from 'gsap';
import { $, $$, banglaDigits, el, reducedMotion } from './utils.js';

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const UNIT_NAMES = { days: 'দিন', hours: 'ঘণ্টা', minutes: 'মিনিট', seconds: 'সেকেন্ড' };

// Two by two on phones, one row of four on anything wider.
const UNIT_BORDERS = [
  'py-6 squat:py-3 sm:py-0',
  'py-6 squat:py-3 sm:py-0 border-l border-white/12',
  'py-6 squat:py-3 sm:py-0 border-t border-white/12 sm:border-t-0 sm:border-l',
  'py-6 squat:py-3 sm:py-0 border-t border-l border-white/12 sm:border-t-0',
];

/** Split a duration in milliseconds into days, hours, minutes and seconds. */
export function splitTime(ms) {
  const left = Math.max(0, ms);
  return {
    days: Math.floor(left / DAY),
    hours: Math.floor((left % DAY) / HOUR),
    minutes: Math.floor((left % HOUR) / MINUTE),
    seconds: Math.floor((left % MINUTE) / SECOND),
  };
}

/**
 * Lets you check the celebration ahead of time:
 *   ?preview=newyear  → as if 2027 has already begun
 *   ?preview=midnight → 20 seconds before midnight
 */
function previewTarget(target) {
  const preview = new URLSearchParams(window.location.search).get('preview');
  if (preview === 'newyear') return Date.now() - SECOND;
  if (preview === 'midnight') return Date.now() + 20 * SECOND;
  return target;
}

function setDigit(cell, value) {
  const current = cell.lastElementChild;
  if (current?.textContent === value) return;
  const next = el('span', '', value);
  if (!current || reducedMotion() || document.hidden) {
    cell.replaceChildren(next);
    return;
  }
  gsap.killTweensOf([...cell.children]);
  cell.replaceChildren(current, next);
  gsap.fromTo(current, { yPercent: 0 }, { yPercent: -100, duration: 0.55, ease: 'power3.inOut', onComplete: () => current.remove() });
  gsap.fromTo(next, { yPercent: 100 }, { yPercent: 0, duration: 0.55, ease: 'power3.inOut' });
}

function buildTimer(timer) {
  const units = {};
  const readout = el('span', 'sr-only');
  timer.append(readout);
  Object.entries(UNIT_NAMES).forEach(([name, label], index) => {
    const unit = el('div', UNIT_BORDERS[index]);
    unit.setAttribute('aria-hidden', 'true');
    const digits = el(
      'div',
      'text-[clamp(4rem,1rem+16vw,5.5rem)] leading-none sm:text-[clamp(4rem,1rem+6.6vw,6.25rem)] short:text-6xl whitespace-nowrap font-medium',
    );
    unit.append(digits, el('div', 'mt-1 text-[0.95rem] text-mist sm:mt-4 sm:text-base short:mt-1', label));
    timer.append(unit);
    units[name] = digits;
  });

  return (time) => {
    for (const [name, digits] of Object.entries(units)) {
      const text = banglaDigits(String(time[name]).padStart(2, '0'));
      while (digits.children.length < text.length) digits.prepend(el('span', 'digit'));
      while (digits.children.length > text.length) digits.firstElementChild.remove();
      [...text].forEach((digit, i) => setDigit(digits.children[i], digit));
    }
    readout.textContent = `বাকি ${Object.entries(UNIT_NAMES).map(([name, label]) => `${banglaDigits(time[name])} ${label}`).join(', ')}`;
  };
}

/**
 * Runs the countdown. `onNewYear({ live })` fires once: `live` is true when
 * the visitor was here for midnight, false when they arrived afterwards.
 */
export function initCountdown({ target, celebrationMessages, onNewYear }) {
  // The offset in the date string makes this the same instant in every timezone.
  const targetTime = previewTarget(new Date(target).getTime());
  const render = buildTimer($('#timer'));
  let timeout = 0;
  let done = false;

  function showMessages() {
    const line = $('#celebration-message');
    let index = 0;
    line.textContent = celebrationMessages[0] ?? '';
    if (celebrationMessages.length < 2) return;
    setInterval(() => {
      if (document.hidden) return;
      index = (index + 1) % celebrationMessages.length;
      gsap.timeline()
        .to(line, { opacity: 0, y: -8, duration: 0.5 })
        .call(() => { line.textContent = celebrationMessages[index]; })
        .fromTo(line, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.7 });
    }, 5000);
  }

  function finish(live) {
    done = true;
    clearTimeout(timeout);
    $('#countdown-running').hidden = true;
    $('#countdown-done').hidden = false;
    $('#countdown').setAttribute('aria-labelledby', 'done-title');
    showMessages();
    if (live && !reducedMotion()) {
      gsap.from($$('[data-done]'), { opacity: 0, y: 36, scale: 0.94, duration: 1.3, ease: 'power3.out', stagger: 0.2, clearProps: 'transform' });
    }
    onNewYear({ live });
  }

  let first = true;
  function tick() {
    if (done) return;
    clearTimeout(timeout);
    const left = targetTime - Date.now();
    if (left <= 0) {
      finish(!first);
      return;
    }
    first = false;
    // Round up so "1" is on screen during the last second, and zero means midnight.
    render(splitTime(Math.ceil(left / SECOND) * SECOND));
    // Wake exactly on the next second instead of drifting.
    timeout = setTimeout(tick, left % SECOND || SECOND);
  }

  // Phones pause timers in the background, so catch up on return.
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) tick();
  });
  tick();
}
