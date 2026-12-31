import gsap from 'gsap';
import { config } from './config.js';
import { $, $$, centerOf, el, random, reducedMotion } from './utils.js';

const wait = (seconds) => new Promise((resolve) => { gsap.delayedCall(seconds, resolve); });

/** Split into whole letters. Bangla conjuncts and vowel signs must stay in one piece. */
function letters(word) {
  const pieces = Intl.Segmenter
    ? [...new Intl.Segmenter('bn', { granularity: 'grapheme' }).segment(word)].map(({ segment }) => segment)
    : word.match(/\P{M}[\p{M}\u200c\u200d\ufe0f]*/gu) ?? [word];
  // Some browsers cut conjuncts after the hasanta (্); join those again.
  return pieces.reduce((all, piece) => {
    if (/\u09cd\u200d?$/.test(all.at(-1) ?? '')) all[all.length - 1] += piece;
    else all.push(piece);
    return all;
  }, []);
}

function buildText(text) {
  for (const line of config.story.lines) {
    const row = el('span', 'story-line');
    line.split('*').forEach((chunk, index) => {
      for (const part of chunk.split(/(\s+)/)) {
        if (!part) continue;
        if (/^\s+$/.test(part)) {
          row.append(' ');
          continue;
        }
        const word = el('span', index % 2 ? 'story-word is-accent' : 'story-word');
        word.append(...letters(part).map((letter) => el('span', 'glyph', letter)));
        row.append(word);
      }
    });
    text.append(row);
  }
}

/** Where each letter ends inside the text. Measure before anything is transformed. */
function measure(glyphs, root) {
  const origin = root.getBoundingClientRect();
  return new Map(glyphs.map((glyph) => {
    const box = glyph.getBoundingClientRect();
    return [glyph, { x: box.right - origin.left, y: box.top + box.height / 2 - origin.top }];
  }));
}

/** Types the midnight message in 3D under moving lights, then removes it for good. */
export async function playStory({ effects }) {
  const story = $('#story');
  const text = $('#story-text');
  const caret = $('#story-caret');
  const light = $('#story-light');

  buildText(text);
  $('#story-plain').textContent = config.story.lines.join(' ').replaceAll('*', '');
  story.hidden = false;
  story.focus({ preventScroll: true });

  if (reducedMotion()) {
    caret.remove();
    await wait(9);
    story.remove();
    return;
  }

  const glyphs = $$('.glyph', text);
  const positions = measure(glyphs, text);
  gsap.set(glyphs, { opacity: 0 });
  gsap.set([caret, light], { xPercent: -50, yPercent: -50 });
  gsap.from('#story-beams', { opacity: 0, duration: 2 });
  const sway = gsap.fromTo('#story-scene',
    { rotationY: -9, rotationX: 5 },
    { rotationY: 9, rotationX: -4, duration: 5.5, ease: 'sine.inOut', yoyo: true, repeat: -1 });

  const typing = gsap.timeline({ delay: 1.1 });
  let at = 0;
  for (const row of $$('.story-line', text)) {
    for (const word of $$('.story-word', row)) {
      for (const glyph of $$('.glyph', word)) {
        typing
          .fromTo(glyph,
            { z: 380, y: -34, rotationX: -85, rotationY: random(-50, 50) },
            { z: 0, y: 0, rotationX: 0, rotationY: 0, duration: 0.75, ease: 'back.out(1.5)' }, at)
          .to(glyph, { opacity: 1, duration: 0.18, ease: 'none' }, at)
          .fromTo(glyph, { color: '#ffffff' }, { color: word.classList.contains('is-accent') ? '#ffdfa6' : '#f3e6ff', duration: 1.1 }, at + 0.3)
          .add(() => {
            const { x, y } = positions.get(glyph);
            gsap.set(caret, { x: x + 5, y, opacity: 1 });
            gsap.to(light, { x, y, opacity: 1, duration: 0.45, ease: 'power2.out', overwrite: 'auto' });
          }, at);
        at += 0.085;
      }
      at += 0.06;
    }
    at += 0.55;
  }
  // The last letter has landed by now; only its colour is still settling.
  await new Promise((resolve) => { typing.add(resolve, at); });

  // The whole sky answers the last word.
  const { x, y } = centerOf(text);
  effects.heartBurst(x, y, 30);
  effects.fireworks(2.5);
  gsap.to(caret, { opacity: 0, duration: 0.3 });
  gsap.to(light, { x: text.offsetWidth / 2, y: text.offsetHeight / 2, scale: 2.4, duration: 1.4, ease: 'power2.out' });
  await wait(1); // how long the finished message stays before it flies away

  sway.kill();
  await gsap.timeline()
    .to(glyphs, {
      z: () => random(300, 750), x: () => random(-160, 160), y: () => random(-140, 140),
      rotationX: () => random(-120, 120), rotationY: () => random(-120, 120), opacity: 0,
      duration: 1.1, ease: 'power2.in', stagger: { amount: 0.4, from: 'random' },
    })
    .to(story, { opacity: 0, duration: 0.6 }, 0.95);
  effects.clear();
  story.remove();
}

/** Upright screens get the upright cut of the video. Call early, so it can load in time. */
export function loadFilm() {
  const video = $('#film-video');
  const upright = window.matchMedia('(orientation: portrait)').matches;
  video.src = upright ? video.dataset.portrait : video.dataset.landscape;
}

/** Safari only allows sound later if the video is started once during a tap. */
export function unlockFilm() {
  const video = $('#film-video');
  video.play().catch(() => {});
  video.pause();
}

/** Plays the full-screen video. Resolves when it ends, or if it can't be played. */
export async function playFilm({ onStart, onFinish }) {
  const film = $('#film');
  const video = $('#film-video');
  const playButton = $('#film-play');
  const soundButton = $('#film-sound');
  const skipButton = $('#film-skip');

  film.hidden = false;
  film.focus({ preventScroll: true });
  gsap.fromTo(film, { opacity: 0 }, { opacity: 1, duration: reducedMotion() ? 0 : 0.9 });
  if (video.currentTime > 0) video.currentTime = 0;

  async function start() {
    playButton.hidden = true;
    try {
      await video.play();
    } catch (error) {
      if (error.name !== 'NotAllowedError') return;
      // Sound was refused: play silently and offer the sound as a button.
      video.muted = true;
      try {
        await video.play();
        soundButton.hidden = false;
      } catch {
        video.muted = false;
        playButton.hidden = false;
      }
    }
  }

  playButton.addEventListener('click', start);
  soundButton.addEventListener('click', () => {
    soundButton.hidden = true;
    video.muted = false;
    video.currentTime = 0;
    start();
  });

  // Phones pause the video when the screen locks or another app opens.
  const onVisible = () => {
    if (!document.hidden && video.paused && !video.ended) start();
  };
  document.addEventListener('visibilitychange', onVisible);

  // Nobody should get stuck here on a bad connection.
  let lastTime = -1;
  let stuckFor = 0;
  const watchdog = setInterval(() => {
    if (document.hidden) return;
    stuckFor = video.currentTime === lastTime ? stuckFor + 1 : 0;
    lastTime = video.currentTime;
    skipButton.hidden = stuckFor < 8;
  }, 1000);

  video.addEventListener('playing', onStart, { once: true });
  video.addEventListener('ended', onFinish, { once: true });
  await new Promise((resolve) => {
    video.addEventListener('ended', resolve, { once: true });
    video.addEventListener('error', resolve, { once: true });
    skipButton.addEventListener('click', resolve, { once: true });
    if (video.error) resolve();
    else start();
  });

  clearInterval(watchdog);
  document.removeEventListener('visibilitychange', onVisible);
  video.pause();
}

/** Fades the finished video out over whatever is behind it. */
export function closeFilm() {
  const film = $('#film');
  gsap.to(film, { opacity: 0, duration: reducedMotion() ? 0 : 1.1, ease: 'power2.inOut', onComplete: () => film.remove() });
}

/** Lifts the last scene away while the reply form rises in from below. */
export function revealReply() {
  const scene = $('#portrait');
  if (reducedMotion()) {
    scene.remove();
    return;
  }
  gsap.timeline()
    .to(scene, { opacity: 0, duration: 1.2, ease: 'power2.inOut', onComplete: () => scene.remove() })
    .from('#reply-intro > *', { opacity: 0, y: 40, duration: 1.1, ease: 'power3.out', stagger: 0.2, clearProps: 'all' }, 0.6)
    .from('#response-form', {
      opacity: 0, y: 130, rotationX: -28, scale: 0.92, transformPerspective: 1100, transformOrigin: '50% 100%',
      duration: 1.5, ease: 'power3.out', clearProps: 'all',
    }, 1)
    .from('#response-form > :not([hidden])', { opacity: 0, y: 26, duration: 0.9, ease: 'power3.out', stagger: 0.14, clearProps: 'all' }, 1.5);
}
