import { insertRow } from './supabase.js';
import { $ } from './utils.js';

// getRandomValues also works on plain http, where randomUUID doesn't exist.
function uuid() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
  return hex.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5');
}

const visitId = uuid();
const logged = new Set();

/**
 * Notes that a part was visited, once per visit (see supabase/visits.sql for
 * the allowed names). Never waits and never fails: the surprise comes first.
 */
export function logVisit(part) {
  if (logged.has(part)) return;
  logged.add(part);
  // keepalive lets the entry arrive even if the page is closed right after.
  const send = () => insertRow('visit_logs', { visit_id: visitId, part }, { keepalive: true });
  send()
    .catch(() => new Promise((resolve) => { setTimeout(resolve, 4000); }).then(send))
    .catch((error) => console.warn('Visit not logged:', error.message));
}

/** Counts a part once it has stayed on screen for a moment, not when scrolled past. */
function logWhenSeen(element, part) {
  let timer = 0;
  const observer = new IntersectionObserver(([entry]) => {
    clearTimeout(timer);
    if (!entry.isIntersecting) return;
    timer = setTimeout(() => {
      observer.disconnect();
      logVisit(part);
    }, 1000);
  }, { threshold: 0.5 });
  observer.observe(element);
}

/** Watches the scrolling part of the page. Call once it is visible. */
export function watchSections() {
  logWhenSeen($('#sign-off'), 'letter_read');
  logWhenSeen($('#gift'), 'gift_seen');
  $('#gift').addEventListener('click', () => logVisit('gift_opened'), { once: true });
}
