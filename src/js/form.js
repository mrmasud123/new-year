import gsap from 'gsap';
import { insertRow } from './supabase.js';
import { $, centerOf, reducedMotion } from './utils.js';

const MESSAGES = {
  feeling: 'যেটা সবচেয়ে কাছাকাছি মনে হয়, সেটা বেছে নাও।',
  message: 'কিছু একটা লেখো, এক শব্দ হলেও চলবে।',
};

/** Saves the reply as a new row in Supabase (see supabase/setup.sql). */
function saveReply(form) {
  const text = (name) => form.elements[name]?.value.trim() ?? ''; // A field may be left out of the page.
  return insertRow('new_year_responses', {
    name: text('name') || null,
    feeling: text('feeling'),
    message: text('message'),
    wish: text('wish') || null,
  });
}

export function initForm({ effects, onSent }) {
  const form = $('#response-form');
  const button = $('#form-submit');
  const banner = $('#form-error');
  const success = $('#form-success');
  let sending = false;

  // Our own messages replace the browser's, but only when JavaScript is running.
  form.noValidate = true;

  function validate(name) {
    const field = form.elements[name];
    const valid = field.value.trim() !== '';
    const error = $(`[data-error="${name}"]`, form);
    error.hidden = valid;
    error.textContent = valid ? '' : MESSAGES[name];
    const inputs = field instanceof RadioNodeList ? [...field] : [field];
    inputs.forEach((input) => input.setAttribute('aria-invalid', String(!valid)));
    return valid ? null : inputs[0];
  }

  function setSending(value) {
    sending = value;
    button.disabled = value;
    form.setAttribute('aria-busy', String(value));
    $('[data-idle]', button).hidden = value;
    $('[data-busy]', button).hidden = !value;
  }

  function showSuccess() {
    form.hidden = true;
    $('#reply-intro').hidden = true;
    success.hidden = false;
    onSent();
    success.scrollIntoView({ block: 'center', behavior: reducedMotion() ? 'auto' : 'smooth' });
    success.focus({ preventScroll: true });
    if (reducedMotion()) return;
    gsap.from(success, { opacity: 0, scale: 0.92, y: 30, duration: 0.9, ease: 'power3.out' });
    gsap.fromTo('#success-heart',
      { strokeDashoffset: 1, fill: 'rgba(255,143,163,0)' },
      { strokeDashoffset: 0, fill: 'rgba(255,143,163,0.9)', duration: 1.6, ease: 'power2.inOut' });
    gsap.delayedCall(0.9, () => {
      const { x, y } = centerOf(success);
      effects.heartBurst(x, y - 60);
      effects.confetti(x, y);
    });
  }

  form.addEventListener('input', (event) => {
    if (event.target.name in MESSAGES && event.target.getAttribute('aria-invalid') === 'true') {
      validate(event.target.name);
    }
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (sending) return;
    banner.hidden = true;

    const firstInvalid = Object.keys(MESSAGES).map(validate).find(Boolean);
    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }

    setSending(true);
    try {
      await saveReply(form);
      showSuccess();
    } catch (error) {
      console.warn(error);
      banner.textContent = navigator.onLine
        ? 'পাঠানো গেল না। তোমার লেখা এখানেই আছে, একটু পরে আবার চেষ্টা করো।'
        : 'মনে হচ্ছে ইন্টারনেট নেই। তোমার লেখা এখানেই আছে। সংযোগ ফিরলে আবার পাঠাও।';
      // While developing, say what is actually wrong. Visitors never see this.
      if (import.meta.env.DEV) banner.textContent += ` (Setup: ${error.message})`;
      banner.hidden = false;
    } finally {
      setSending(false);
    }
  });
}
