import {
  ArrowRight, ArrowUp, ChevronDown, Gift, Heart, LoaderCircle, Menu, Play, Send, Volume2, createIcons,
} from 'lucide';
import {
  hideLoader, initCursor, initGate, initGiftBox, initScrollAnimations, refreshScroll, unwrap,
} from './animations.js';
import { initMusic } from './audio.js';
import { config } from './config.js';
import { renderContent } from './content.js';
import { createEffects } from './fireworks.js';
import { initForm } from './form.js';
import { initNavigation, initScrollHint } from './navigation.js';
import { playPortrait } from './portrait.js';
import { createSky } from './sky.js';
import { closeFilm, loadFilm, playFilm, playStory, revealReply, unlockFilm } from './story.js';
import { $ } from './utils.js';
import { logVisit, watchSections } from './visits.js';

// Always begin at the beginning, even after a refresh halfway down.
window.history.scrollRestoration = 'manual';

logVisit('site_opened');
loadFilm();
renderContent();
createIcons({
  icons: { ArrowRight, ArrowUp, ChevronDown, Gift, Heart, LoaderCircle, Menu, Play, Send, Volume2 },
  attrs: { 'aria-hidden': 'true' },
});

const sky = createSky($('#sky'));
const effects = createEffects($('#fx'));

const music = initMusic();
initNavigation();
initGiftBox({ effects });
initForm({
  effects,
  onSent() {
    logVisit('reply_sent');
    refreshScroll();
    initScrollHint();
  },
});
initCursor({ effects });

// Opening → midnight message → video → 3D photo → reply form, with the rest of the page below it.
initGate({
  sky,
  effects,
  onTap() {
    unlockFilm();
    logVisit('surprise_opened');
  },
  async onOpen() {
    await playStory({ effects });
    logVisit('message_seen');
    music.hush(true);
    await playFilm({
      onStart: () => logVisit('video_started'),
      onFinish: () => logVisit('video_finished'),
    });
    music.hush(false);
    await playPortrait({ effects, onReady: closeFilm, onShown: () => logVisit('photo_seen') });
    unwrap();
    logVisit('form_seen');
    watchSections();
    initScrollAnimations({ sky });
    revealReply();
  },
});

// Reveal once the fonts are in, but never keep anyone waiting on a slow network.
const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });
const fonts = Promise.allSettled([
  // Naming both scripts makes the browser fetch both parts of each font file.
  ...[400, 500, 600, 700].map((weight) => document.fonts.load(`${weight} 40px "Noto Sans Bengali"`, 'বাংলা 2027')),
  document.fonts.load('80px "Great Vibes"', 'Happy New Year 2027'),
]);
Promise.all([wait(900), Promise.race([fonts, wait(4000)])]).then(hideLoader);
