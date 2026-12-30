import {
  ArrowUp, ChevronDown, ChevronLeft, ChevronRight, Gift, Heart, LoaderCircle, Menu, Send, Sparkles, X, createIcons,
} from 'lucide';
import {
  hideLoader, initCursor, initGate, initGiftBox, initScrollAnimations, refreshScroll,
} from './animations.js';
import { initMusic } from './audio.js';
import { config } from './config.js';
import { renderContent } from './content.js';
import { initCountdown } from './countdown.js';
import { createEffects } from './fireworks.js';
import { initForm } from './form.js';
import { initGallery } from './gallery.js';
import { initNavigation, initScrollHint } from './navigation.js';
import { createSky } from './sky.js';
import { $ } from './utils.js';

// Always begin at the beginning, even after a refresh halfway down.
window.history.scrollRestoration = 'manual';

renderContent();
createIcons({
  icons: { ArrowUp, ChevronDown, ChevronLeft, ChevronRight, Gift, Heart, LoaderCircle, Menu, Send, Sparkles, X },
  attrs: { 'aria-hidden': 'true' },
});

const sky = createSky($('#sky'));
const effects = createEffects($('#fx'));

let isOpen = false;
let isNewYear = false;

function celebrate() {
  effects.fireworks(9);
  effects.confetti();
}

initCountdown({
  ...config.countdown,
  onNewYear({ live }) {
    isNewYear = true;
    if (!isOpen) return; // Still wrapped: the fireworks wait until it's opened.
    // Bring midnight into view, unless they're in the middle of writing a reply.
    if (live && !document.activeElement?.closest('form')) $('#countdown').scrollIntoView({ block: 'start' });
    refreshScroll();
    celebrate();
  },
});
$('#more-fireworks').addEventListener('click', celebrate);

initMusic();
initGallery();
initNavigation();
initGiftBox({ effects });
initForm({ effects, onSent: refreshScroll });
initCursor({ effects });
initGate({
  sky,
  effects,
  onOpen() {
    isOpen = true;
    initScrollAnimations({ sky });
    initScrollHint();
    if (isNewYear) celebrate();
  },
});

// Reveal once the fonts are in, but never keep anyone waiting on a slow network.
const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });
const fonts = Promise.allSettled([
  // Naming both scripts makes the browser fetch both parts of each font file.
  ...[400, 500, 600, 700].map((weight) => document.fonts.load(`${weight} 40px "Noto Sans Bengali"`, 'বাংলা 2027')),
]);
Promise.all([wait(900), Promise.race([fonts, wait(4000)])]).then(hideLoader);
