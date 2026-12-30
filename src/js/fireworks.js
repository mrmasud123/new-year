import { fitCanvas, pick, random, reducedMotion, smallScreen } from './utils.js';

const PALETTE = ['#d9a7ff', '#ff8fa3', '#ffdfa6', '#ffffff', '#b57cff', '#ffb38a'];
const MAX_PARTICLES = 900;

/** Every short-lived effect: fireworks, confetti, hearts and sparkles. */
export function createEffects(canvas) {
  const ctx = canvas.getContext('2d');
  const particles = [];
  const timers = new Set();
  let width = 0;
  let height = 0;
  let frame = 0;
  let last = 0;

  function heartPath(size) {
    ctx.beginPath();
    ctx.moveTo(0, size * 0.35);
    ctx.bezierCurveTo(-size, -size * 0.35, -size * 0.45, -size, 0, -size * 0.4);
    ctx.bezierCurveTo(size * 0.45, -size, size, -size * 0.35, 0, size * 0.35);
    ctx.fill();
  }

  // Each draw function receives a particle and its remaining life (1 → 0).
  const draw = {
    rocket(p) {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 4, p.y - p.vy * 4);
      ctx.stroke();
    },
    spark(p, life) {
      ctx.globalAlpha = life * (p.flicker && life < 0.5 ? random(0.3, 1) : 1);
      ctx.strokeStyle = p.color;
      ctx.lineWidth = p.size * life + 0.4;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 3.2, p.y - p.vy * 3.2);
      ctx.stroke();
    },
    confetti(p, life) {
      ctx.globalAlpha = Math.min(1, life * 3);
      ctx.fillStyle = p.color;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.scale(1, Math.cos(p.angle * 2.3));
      ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.66);
    },
    heart(p, life) {
      ctx.globalAlpha = Math.min(1, life * 2) * Math.min(1, (1 - life) * 8);
      ctx.fillStyle = p.color;
      ctx.translate(p.x + Math.sin(p.angle) * 14, p.y);
      ctx.rotate(Math.sin(p.angle) * 0.25);
      heartPath(p.size);
    },
  };

  function tick(now) {
    // Normalise to 60fps so speed is the same on every display.
    const dt = Math.min(3, (now - last) / 16.67);
    last = now;
    ctx.clearRect(0, 0, width, height);
    ctx.lineCap = 'round';

    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i];
      p.life -= dt / p.duration;
      p.vx *= p.drag ** dt;
      p.vy = p.vy * p.drag ** dt + p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.angle += p.spin * dt;

      if (p.life <= 0 || (p.kind === 'rocket' && p.vy > -1.5)) {
        particles.splice(i, 1);
        if (p.kind === 'rocket') explode(p.x, p.y, p.color);
        continue;
      }
      ctx.save();
      draw[p.kind](p, p.life);
      ctx.restore();
    }

    if (particles.length) frame = requestAnimationFrame(tick);
    else {
      frame = 0;
      ctx.clearRect(0, 0, width, height);
    }
  }

  function add(kind, options) {
    if (reducedMotion() || document.hidden || particles.length >= MAX_PARTICLES) return;
    particles.push({
      kind, x: 0, y: 0, vx: 0, vy: 0, size: 2, color: '#fff',
      gravity: 0, drag: 1, duration: 60, life: 1, angle: 0, spin: 0,
      ...options,
    });
    if (!frame) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }

  function explode(x, y, color) {
    const count = smallScreen() ? 60 : 95;
    const power = random(5, 8.5) * (smallScreen() ? 0.75 : 1);
    const second = pick(PALETTE);
    const ring = Math.random() < 0.3;
    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * Math.PI * 2 + random(-0.05, 0.05);
      const speed = ring ? power * random(0.92, 1) : power * Math.sqrt(Math.random());
      add('spark', {
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color: Math.random() < 0.7 ? color : second,
        size: random(1.4, 2.8),
        gravity: 0.045, drag: 0.965, duration: random(65, 115),
        flicker: Math.random() < 0.4,
      });
    }
  }

  function rocket(x = random(width * 0.12, width * 0.88)) {
    const rise = random(0.5, 0.8) * height;
    const gravity = 0.13;
    add('rocket', {
      x, y: height + 10,
      vx: random(-0.8, 0.8),
      vy: -Math.sqrt(2 * gravity * rise),
      gravity, color: pick(PALETTE), duration: 240,
    });
  }

  function later(callback, delay) {
    const id = setTimeout(() => {
      timers.delete(id);
      callback();
    }, delay);
    timers.add(id);
  }

  function fireworks(seconds = 8) {
    if (reducedMotion()) return;
    const shots = Math.round(seconds * (smallScreen() ? 1.7 : 2.4));
    for (let i = 0; i < shots; i += 1) {
      later(rocket, (i / shots) * seconds * 1000 + random(0, 220));
    }
  }

  function confetti(x = width / 2, y = height * 0.4, count = smallScreen() ? 70 : 130) {
    for (let i = 0; i < count; i += 1) {
      add('confetti', {
        x, y,
        vx: random(-9, 9), vy: random(-15, -3),
        size: random(6, 12), color: pick(PALETTE),
        gravity: 0.24, drag: 0.972, duration: random(130, 220),
        angle: random(0, 6), spin: random(-0.16, 0.16),
      });
    }
  }

  function heartBurst(x, y, count = 26) {
    for (let i = 0; i < count; i += 1) {
      add('heart', {
        x, y,
        vx: random(-6, 6), vy: random(-8, -1),
        size: random(7, 18), color: pick(['#ff8fa3', '#ffb0c0', '#d9a7ff', '#ffdfa6']),
        gravity: -0.03, drag: 0.955, duration: random(110, 210),
        angle: random(0, 6), spin: random(0.02, 0.05),
      });
    }
  }

  /** Hearts drifting up from the bottom edge of the screen. */
  function heartRain(seconds = 5) {
    if (reducedMotion()) return;
    const total = Math.round(seconds * (smallScreen() ? 5 : 9));
    for (let i = 0; i < total; i += 1) {
      later(
        () => add('heart', {
          x: random(0, width), y: height + 20,
          vy: random(-4.2, -2), size: random(8, 20),
          color: pick(['#ff8fa3', '#ffb0c0', '#d9a7ff']),
          duration: random(200, 320), angle: random(0, 6), spin: random(0.02, 0.05),
        }),
        (i / total) * seconds * 1000,
      );
    }
  }

  function sparkle(x, y, count = 1, power = 0.8) {
    for (let i = 0; i < count; i += 1) {
      const angle = random(0, Math.PI * 2);
      const speed = random(0.2, 1) * power;
      add('spark', {
        x, y,
        vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
        color: pick(PALETTE), size: random(1.2, 2.6),
        gravity: 0.02, drag: 0.97, duration: random(30, 65), flicker: true,
      });
    }
  }

  function clear() {
    timers.forEach(clearTimeout);
    timers.clear();
    particles.length = 0;
  }

  function resize() {
    if (canvas.clientWidth === width && canvas.clientHeight === height) return;
    ({ width, height } = fitCanvas(canvas, ctx));
  }

  window.addEventListener('resize', resize);
  resize();

  return { fireworks, confetti, heartBurst, heartRain, sparkle, explode, clear };
}
