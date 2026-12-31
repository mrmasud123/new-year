import gsap from 'gsap';
import { config } from './config.js';
import { createFireshow } from './fireshow.js';
import { $, $$, centerOf, el, fitCanvas, pick, random, reducedMotion, smallScreen } from './utils.js';

// Rose petals and hearts modelled and rendered in Blender (blender/petals.py):
// one tumbling turn per row; the last two rows are out-of-focus copies.
const SHEET = '/effects/petals.webp';
const FRAMES = 24;
const CELL = 160;

/** Petals falling through the space between the photo and the viewer. */
function startPetals(canvas) {
  const ctx = canvas.getContext('2d');
  const sheet = new Image();
  sheet.src = SHEET;
  let { width, height } = fitCanvas(canvas, ctx);
  let frame = 0;
  let last = performance.now();

  function spawn(petal, anywhere) {
    const depth = random(0.35, 1) ** 1.4;
    const close = Math.random() < 0.22;
    // Most fall near the sides, the big out-of-focus ones always, to leave the face clear.
    const side = random(-0.05, 0.16);
    return Object.assign(petal, {
      row: (Math.random() < 0.22 ? 1 : 0) + (close ? 2 : 0),
      size: close ? random(110, 170) : 26 + depth * 46,
      x: width * (close ? pick([side, 1 - side]) : 0.5 + pick([-0.5, 0.5]) * Math.random() ** 0.4),
      y: anywhere ? random(-height * 0.9, height * 0.5) : random(-260, -90),
      speed: close ? random(110, 160) : 34 + depth * 62,
      swing: random(14, 46),
      phase: random(0, Math.PI * 2),
      spin: random(7, 15) * pick([-1, 1]),
      alpha: close ? 0.6 : 0.55 + depth * 0.45,
      time: random(0, 10),
    });
  }
  const petals = Array.from({ length: smallScreen() ? 11 : 26 }, () => spawn({}, true));

  function tick(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    ctx.clearRect(0, 0, width, height);
    for (const petal of petals) {
      petal.time += dt;
      petal.y += petal.speed * dt;
      if (petal.y > height + petal.size) spawn(petal, false);
      const cell = ((Math.floor(petal.time * petal.spin) % FRAMES) + FRAMES) % FRAMES;
      const x = petal.x + Math.sin(petal.time * 0.9 + petal.phase) * petal.swing;
      ctx.save();
      ctx.globalAlpha = petal.alpha;
      ctx.translate(x, petal.y);
      ctx.rotate(Math.sin(petal.time * 0.6 + petal.phase) * 0.7);
      if (sheet.naturalWidth) {
        ctx.drawImage(sheet, cell * CELL, petal.row * CELL, CELL, CELL, -petal.size / 2, -petal.size / 2, petal.size, petal.size);
      }
      ctx.restore();
    }
    frame = requestAnimationFrame(tick);
  }
  const resize = () => { ({ width, height } = fitCanvas(canvas, ctx)); };
  window.addEventListener('resize', resize);
  frame = requestAnimationFrame(tick);

  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener('resize', resize);
  };
}

/** Where the whole picture lies inside its frame, cropped edges included. */
function coverOf(photo, image) {
  const scale = Math.max(photo.clientWidth / image.naturalWidth, photo.clientHeight / image.naturalHeight);
  const width = image.naturalWidth * scale;
  const height = image.naturalHeight * scale;
  const [px, py] = getComputedStyle(image).objectPosition.split(' ').map((value) => parseFloat(value) / 100);
  return { width, height, left: (photo.clientWidth - width) * px, top: (photo.clientHeight - height) * py };
}

/** Cut the photo into tiles that line up exactly with the full picture. */
function buildTiles(photo, image) {
  const width = photo.clientWidth;
  const height = photo.clientHeight;
  const cover = coverOf(photo, image);
  const columns = width > height ? 9 : 5;
  const rows = width > height ? 5 : 8;
  const tiles = [];
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const left = Math.round((column * width) / columns);
      const top = Math.round((row * height) / rows);
      const tile = el('span', 'portrait-tile');
      Object.assign(tile.style, {
        left: `${left}px`,
        top: `${top}px`,
        width: `${Math.round(((column + 1) * width) / columns) - left + 1}px`, // +1 hides the seams
        height: `${Math.round(((row + 1) * height) / rows) - top + 1}px`,
        backgroundImage: `url("${image.src}")`,
        backgroundSize: `${cover.width}px ${cover.height}px`,
        backgroundPosition: `${cover.left - left}px ${cover.top - top}px`,
      });
      tiles.push(tile);
    }
  }
  photo.append(...tiles);
  return { tiles, grid: [rows, columns] };
}

/** Lay out the greeting letter by letter, and read it out as one phrase. */
function buildGreeting(greeting) {
  greeting.append(el('span', 'sr-only', config.photoGreeting.join(' ')));
  for (const line of config.photoGreeting) {
    const row = el('span', 'greeting-line');
    row.setAttribute('aria-hidden', 'true');
    for (const word of line.split(' ')) {
      const group = el('span', 'greeting-word');
      group.append(...[...word].map((letter) => el('span', 'greeting-letter', letter)));
      row.append(group, ' ');
    }
    greeting.append(row);
  }
  return $$('.greeting-letter', greeting);
}

/** Gold letters swing in from the depth, throw sparks, then shimmer for as long as they stay. */
function animateGreeting(letters, effects) {
  const timeline = gsap.timeline()
    .from(letters, {
      z: 600, y: 60, rotationY: -140, rotationX: 50, duration: 1.5, ease: 'back.out(1.3)', stagger: 0.11,
    }, 0)
    .to(letters, { opacity: 1, duration: 0.4, ease: 'none', stagger: 0.11 }, 0)
    .add(() => effects.fireworks(3), '>')
    .to(letters, {
      keyframes: [{ color: '#ffffff', y: -5, duration: 0.45 }, { color: '#ffd98a', y: 0, duration: 0.9 }],
      ease: 'sine.inOut', stagger: { each: 0.1, repeat: -1, repeatDelay: 2.6 },
    }, '>0.3');
  letters.forEach((letter, index) => {
    timeline.add(() => {
      const { x, y } = centerOf(letter);
      effects.sparkle(x, y, 9, 3.2);
    }, 0.75 + index * 0.11);
  });
  return timeline;
}

/** Fireworks whose last sparks become the photo. Returns false where they can't be shown. */
function prepareFireshow(portrait, photo, image) {
  try {
    const cover = coverOf(photo, image);
    return createFireshow(portrait, image, { ...cover, left: cover.left + photo.offsetLeft, top: cover.top + photo.offsetTop });
  } catch (error) {
    console.warn('No fireworks before the photo:', error);
    return false;
  }
}

/** Without WebGL, the photo flies together from tiles instead. */
function assembleTiles(photo, image) {
  const { tiles, grid } = buildTiles(photo, image);
  return gsap.timeline({ delay: 0.5 })
    .from(tiles, {
      z: () => random(500, 1100), x: () => random(-420, 420), y: () => random(-420, 420),
      rotationX: () => random(-200, 200), rotationY: () => random(-200, 200),
      duration: 2.2, ease: 'power3.out', stagger: { amount: 1.3, grid, from: 'edges' },
    })
    .from(tiles, { opacity: 0, duration: 0.5, ease: 'none', stagger: { amount: 1.3, grid, from: 'edges' } }, 0)
    .set(image, { opacity: 1 })
    .add(() => tiles.forEach((tile) => tile.remove()), '+=0.1');
}

/**
 * The full-page photo: it forms out of fireworks, then floats under moving light.
 * `onReady` runs once it is in place behind the video, or can't be shown at all.
 * `onShown` runs only if there is a photo. Resolves on "continue".
 */
export async function playPortrait({ effects, onReady, onShown }) {
  const portrait = $('#portrait');
  const image = $('#portrait-image');
  const next = $('#portrait-next');

  try {
    await image.decode();
  } catch {
    onReady();
    return; // No photo, no scene: go straight on to the form.
  }

  portrait.hidden = false;
  onShown();
  portrait.focus({ preventScroll: true });
  const pressed = new Promise((resolve) => { next.addEventListener('click', resolve, { once: true }); });

  const letters = buildGreeting($('#portrait-greeting'));

  if (reducedMotion()) {
    gsap.set(letters, { opacity: 1 });
    onReady();
    next.hidden = false;
    await pressed;
    return;
  }

  const photo = $('#portrait-photo');
  gsap.set(image, { opacity: 0 });
  const show = prepareFireshow(portrait, photo, image);
  onReady();
  if (show) {
    await show.play();
    gsap.to(image, { opacity: 1, duration: 0.9, ease: 'sine.inOut' });
    show.reveal(1.3);
  } else {
    await assembleTiles(photo, image);
  }
  const stopPetals = startPetals($('#portrait-petals'));

  // Move the camera with the mouse or a finger, on top of its own slow drift.
  const turnY = gsap.quickTo('#portrait-tilt', 'rotationY', { duration: 1.2, ease: 'power3' });
  const turnX = gsap.quickTo('#portrait-tilt', 'rotationX', { duration: 1.2, ease: 'power3' });
  const onMove = (event) => {
    turnY((event.clientX / window.innerWidth - 0.5) * 9);
    turnX((0.5 - event.clientY / window.innerHeight) * 7);
  };
  window.addEventListener('pointermove', onMove, { passive: true });

  // Both drifts start half-way, where the photo lies flat, and pick up speed gently.
  const loops = [
    gsap.fromTo(photo, { rotationY: -5, rotationX: 2 }, { rotationY: 5, rotationX: -2, duration: 7, ease: 'sine.inOut', yoyo: true, repeat: -1 }),
    gsap.fromTo(photo, { z: -60 }, { z: 60, duration: 11, ease: 'sine.inOut', yoyo: true, repeat: -1 }),
  ];
  loops.forEach((loop) => {
    loop.progress(0.5);
    gsap.fromTo(loop, { timeScale: 0.001 }, { timeScale: 1, duration: 3, delay: show ? 1.3 : 0, ease: 'sine.in' });
  });

  gsap.timeline()
    .fromTo('#portrait-glow', { opacity: 0 }, { opacity: 1, duration: 1.8 }, 0.3)
    .fromTo('#portrait-sweep', { xPercent: -130 }, { xPercent: 130, duration: 2.6, ease: 'power1.inOut', repeat: -1, repeatDelay: 4 }, 1.2)
    .add(() => { loops.push(animateGreeting(letters, effects)); }, 1)
    .add(() => next.removeAttribute('hidden'), 4.2)
    .fromTo(next, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.9, ease: 'power3.out', clearProps: 'transform' }, 4.2);

  await pressed;
  window.removeEventListener('pointermove', onMove);
  // The petals keep falling while the scene fades into the form.
  gsap.delayedCall(1.4, () => {
    stopPetals();
    loops.forEach((loop) => loop.kill());
    gsap.killTweensOf(['#portrait-sweep', '#portrait-tilt']);
  });
}
