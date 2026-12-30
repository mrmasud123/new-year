import { finePointer, fitCanvas, pick, random, reducedMotion, smallScreen } from './utils.js';

const COLORS = ['#ffffff', '#ffffff', '#d9a7ff', '#ffdfa6', '#ff8fa3'];

/** Pre-draw a soft glowing dot once; stamping it is far cheaper than shadowBlur. */
function makeSprite(color) {
  const size = 32;
  const sprite = document.createElement('canvas');
  sprite.width = size;
  sprite.height = size;
  const ctx = sprite.getContext('2d');
  const glow = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  glow.addColorStop(0, '#ffffff');
  glow.addColorStop(0.16, color);
  glow.addColorStop(0.42, `${color}38`);
  glow.addColorStop(1, `${color}00`);
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, size, size);
  return sprite;
}

/**
 * The living sky: twinkling stars, drifting motes of light, the odd
 * shooting star, and a constellation that can spell out a word.
 */
export function createSky(canvas) {
  const ctx = canvas.getContext('2d');
  const sprites = Object.fromEntries([...new Set(COLORS)].map((c) => [c, makeSprite(c)]));
  // GSAP animates these three values; the draw loop just reads them.
  const state = { gather: 0, burst: 0, dim: 1 };
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };

  let width = 0;
  let height = 0;
  let stars = [];
  let motes = [];
  let wordStars = [];
  let shooting = null;
  let nextShooting = 5000;
  let frame = 0;
  let lastDraw = 0;

  function stamp(color, x, y, size, alpha) {
    if (alpha <= 0.01) return;
    ctx.globalAlpha = Math.min(1, alpha);
    ctx.drawImage(sprites[color], x - size / 2, y - size / 2, size, size);
  }

  function populate() {
    const starCount = Math.round(Math.min(260, (width * height) / 4600));
    stars = Array.from({ length: starCount }, () => {
      const depth = Math.random() ** 2;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        depth,
        size: 3 + depth * 9,
        color: pick(COLORS),
        phase: random(0, Math.PI * 2),
        speed: random(0.0004, 0.0016),
      };
    });
    motes = Array.from({ length: smallScreen() ? 12 : 24 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      size: random(24, 64),
      color: pick(['#ffdfa6', '#ff8fa3', '#d9a7ff']),
      phase: random(0, Math.PI * 2),
      rise: random(0.006, 0.018),
    }));
  }

  function drawShootingStar(now, delta) {
    if (!shooting && now > nextShooting) {
      shooting = { x: random(width * 0.3, width), y: random(0, height * 0.35), life: 0 };
      nextShooting = now + random(7000, 15000);
    }
    if (!shooting) return;
    shooting.life += delta / 900;
    if (shooting.life >= 1) {
      shooting = null;
      return;
    }
    const travel = shooting.life * width * 0.45;
    const x = shooting.x - travel;
    const y = shooting.y + travel * 0.45;
    const trail = ctx.createLinearGradient(x, y, x + 110, y - 50);
    trail.addColorStop(0, '#ffffff');
    trail.addColorStop(1, '#d9a7ff00');
    ctx.globalAlpha = Math.sin(shooting.life * Math.PI) * 0.85 * state.dim;
    ctx.strokeStyle = trail;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 110, y - 50);
    ctx.stroke();
  }

  function drawWord(now) {
    for (const star of wordStars) {
      const raw = Math.min(1, Math.max(0, state.gather * 1.5 - star.delay * 0.5));
      const t = raw * raw * (3 - 2 * raw);
      const swirl = Math.sin(t * Math.PI) * star.swirl;
      const wobble = Math.sin(now * 0.002 + star.phase) * 1.2 * t;
      const x = star.fromX + (star.toX - star.fromX) * t + swirl + star.burstX * state.burst + wobble;
      const y = star.fromY + (star.toY - star.fromY) * t - swirl * 0.6 + star.burstY * state.burst + wobble;
      const twinkle = 0.75 + Math.sin(now * 0.004 + star.phase) * 0.25;
      stamp(star.color, x, y, star.size * (1 + state.burst), twinkle * raw * (1 - state.burst));
    }
  }

  function draw(now, delta) {
    ctx.clearRect(0, 0, width, height);
    pointer.x += (pointer.tx - pointer.x) * 0.05;
    pointer.y += (pointer.ty - pointer.y) * 0.05;
    const scroll = window.scrollY;

    for (const mote of motes) {
      mote.y -= mote.rise * delta;
      if (mote.y < -mote.size) mote.y = height + mote.size;
      const sway = Math.sin(now * 0.0003 + mote.phase) * 26;
      const alpha = 0.1 + Math.sin(now * 0.0007 + mote.phase) * 0.07;
      stamp(mote.color, mote.x + sway + pointer.x * 24, mote.y + pointer.y * 24, mote.size, alpha);
    }

    for (const star of stars) {
      const twinkle = 0.6 + Math.sin(now * star.speed + star.phase) * 0.4;
      const drift = scroll * (0.02 + star.depth * 0.07);
      const y = (((star.y - drift) % height) + height) % height;
      stamp(
        star.color,
        star.x + pointer.x * star.depth * 18,
        y + pointer.y * star.depth * 18,
        star.size,
        twinkle * (0.35 + star.depth * 0.65) * state.dim,
      );
    }

    if (!reducedMotion()) drawShootingStar(now, delta);
    if (wordStars.length) drawWord(now);
    ctx.globalAlpha = 1;
  }

  function loop(now) {
    frame = requestAnimationFrame(loop);
    // A calm sky looks identical at 30fps and is much kinder to phone batteries.
    const interval = wordStars.length ? 0 : 30;
    if (now - lastDraw < interval) return;
    draw(now, Math.min(64, now - lastDraw));
    lastDraw = now;
  }

  function start() {
    cancelAnimationFrame(frame);
    if (reducedMotion()) draw(0, 0);
    else if (!document.hidden) frame = requestAnimationFrame(loop);
  }

  function resize() {
    if (canvas.clientWidth === width && canvas.clientHeight === height) return;
    ({ width, height } = fitCanvas(canvas, ctx));
    populate();
    start();
  }

  /** Prepare stars that will gather into `text`, centred at `centerY`. */
  function setWord(text, centerY) {
    const plate = document.createElement('canvas');
    plate.width = width;
    plate.height = Math.round(height * 0.5);
    const pctx = plate.getContext('2d', { willReadFrequently: true });
    const family = '"Noto Sans Bengali", sans-serif';
    pctx.font = `700 100px ${family}`;
    const fontSize = Math.min((100 * Math.min(width * 0.86, 900)) / pctx.measureText(text).width, plate.height * 0.8);
    pctx.font = `700 ${fontSize}px ${family}`;
    pctx.textAlign = 'center';
    pctx.textBaseline = 'middle';
    pctx.fillText(text, width / 2, plate.height / 2);

    const pixels = pctx.getImageData(0, 0, plate.width, plate.height).data;
    const collect = (gap) => {
      const found = [];
      for (let y = 0; y < plate.height; y += gap) {
        for (let x = 0; x < plate.width; x += gap) {
          if (pixels[(y * plate.width + x) * 4 + 3] > 128) found.push([x, y]);
        }
      }
      return found;
    };
    // Too many stars for the device? Space them wider, so the whole shape stays covered.
    const limit = smallScreen() ? 650 : 1100;
    let step = 3;
    let points = collect(step);
    while (points.length > limit) {
      step += 1;
      points = collect(step);
    }

    wordStars = points.map(([x, y]) => {
      const angle = Math.random() * Math.PI * 2;
      const reach = random(0.2, 0.8) * Math.max(width, height);
      return {
        fromX: Math.random() * width,
        fromY: Math.random() * height,
        toX: x + random(-step, step) * 0.7,
        toY: y - plate.height / 2 + centerY + random(-step, step) * 0.7,
        burstX: Math.cos(angle) * reach,
        burstY: Math.sin(angle) * reach,
        swirl: random(-90, 90),
        delay: Math.random(),
        size: random(1.3, 3) * step + 2,
        color: pick(COLORS),
        phase: random(0, Math.PI * 2),
      };
    });
  }

  function clearWord() {
    wordStars = [];
    state.gather = 0;
    state.burst = 0;
  }

  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) cancelAnimationFrame(frame);
    else start();
  });
  if (finePointer) {
    window.addEventListener(
      'pointermove',
      (event) => {
        pointer.tx = 0.5 - event.clientX / width;
        pointer.ty = 0.5 - event.clientY / height;
      },
      { passive: true },
    );
  }

  resize();
  return { state, setWord, clearWord };
}
