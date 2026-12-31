import gsap from 'gsap';
import { el, pick, random, smallScreen } from './utils.js';

// One great firework over a bridge at night, whose last sparks gather into the photo.
// Every spark is a pure function of time, worked out on the graphics card.
const BURST = 1.5; // seconds until the rocket opens
const GATHER = 8.4; // when the sparks start to form the photo
const GATHERING = 2.7;

const SHELLS = [[0.2, 0.85, 0.75], [1, 0.32, 0.5], [0.66, 0.4, 1], [1, 0.72, 0.25], [0.35, 0.9, 0.42], [0.35, 0.6, 1]];
const CREAM = [1, 0.93, 0.8];
const SILVER = [0.9, 0.93, 1];
const GOLD = [1, 0.7, 0.28];

const SPARK_VERTEX = `
  attribute vec3 aOrigin, aVelocity, aColor;
  attribute vec4 aTiming; // birth, life, lag behind the head of its trail, size
  attribute vec4 aMotion; // drag, gravity, seed, 1 for the rocket
  uniform float uTime, uRadius, uBase, uMirror, uRatio;
  uniform vec2 uScreen, uCentre;
  varying vec4 vColor;
  float travelled(float age, float k) { return (1.0 - exp(-k * age)) / k; }
  void main() {
    float lag = aTiming.z;
    float age = uTime - aTiming.x - lag;
    float life = aTiming.y;
    float k = aMotion.x;
    float seed = aMotion.z;
    vec3 p;
    float heat;
    if (aMotion.w > 0.5) {
      float rise = clamp(age / life, 0.0, 1.0);
      p = vec3(sin(rise * 8.0) * 0.02 + (seed - 0.5) * lag * 0.09, mix(uBase, 0.0, 1.0 - (1.0 - rise) * (1.0 - rise)), 0.0);
      heat = step(0.0, age) * step(uTime - aTiming.x, life + lag * 0.6) * (1.0 - lag / 0.5);
    } else {
      float a = max(age, 0.0);
      p = aOrigin + aVelocity * travelled(a, k);
      p.y -= aMotion.y * (a - travelled(a, k)) / k;
      float whole = clamp((uTime - aTiming.x) / life, 0.0, 1.0);
      heat = step(0.0, age) * smoothstep(0.0, 0.05, age) * pow(1.0 - whole, 0.8) * exp(-lag * 2.6);
      heat *= 0.62 + 0.38 * sin(uTime * (14.0 + seed * 16.0) + seed * 90.0);
      float turn = uTime * 0.14;
      p.xz = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * p.xz;
    }
    heat *= smoothstep(uBase - 0.02, uBase + 0.1, p.y); // gone where they meet the water
    float depth = 3.4 / (3.4 - p.z);
    vec2 at = uCentre + vec2(p.x, -p.y) * uRadius * depth;
    float water = uCentre.y - uBase * uRadius;
    if (uMirror > 0.5) {
      // Rippling water breaks the light up into a band of glitter.
      float ripple = pow(fract(seed * 17.0 + lag * 9.0), 1.5);
      at.y = water + 3.0 + ripple * (uScreen.y - water);
      at.x += sin(uTime * 3.0 + seed * 60.0) * (4.0 + 14.0 * ripple);
      heat *= 0.42 * (1.0 - ripple) * (0.4 + 0.6 * sin(uTime * 7.0 + seed * 200.0));
    }
    float fresh = exp(-max(age, 0.0) * 3.0);
    vec3 color = mix(aColor, vec3(1.0, 0.97, 0.9), fresh * 0.75);
    vColor = vec4(color * max(heat, 0.0) * (0.65 + 0.35 * depth) * 2.1, 1.0);
    gl_Position = vec4(at / uScreen * vec2(2.0, -2.0) + vec2(-1.0, 1.0), 0.0, 1.0);
    gl_PointSize = heat < 0.004 ? 0.0 : aTiming.w * depth * uRatio * (uMirror > 0.5 ? 1.0 : 1.4);
  }`;

const SPARK_FRAGMENT = `
  precision mediump float;
  varying vec4 vColor;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float light = exp(-d * d * 11.0) + 0.24 * exp(-d * d * 3.0) * (1.0 - smoothstep(0.7, 1.0, d));
    vec3 color = vColor.rgb * light;
    gl_FragColor = vec4(color, max(color.r, max(color.g, color.b)));
  }`;

const PHOTO_VERTEX = `
  attribute vec2 aStart, aTarget;
  attribute vec3 aColor;
  attribute vec2 aVary; // delay, seed
  uniform float uGather, uFade, uTime, uRatio, uStep;
  uniform vec2 uScreen;
  varying vec4 vColor;
  varying float vSoft;
  void main() {
    float t = clamp((uGather - aVary.x * 0.42) / 0.58, 0.0, 1.0);
    float eased = t * t * (3.0 - 2.0 * t);
    float away = 1.0 - eased;
    vec2 at = mix(aStart, aTarget, eased);
    at += vec2(sin(eased * 5.0 + aVary.y * 40.0), cos(eased * 4.0 + aVary.y * 70.0)) * 46.0 * away * eased * 2.0;
    at.y += t * away * 60.0;
    float twinkle = 0.65 + 0.35 * sin(uTime * 18.0 + aVary.y * 80.0);
    vec3 ember = vec3(1.0, 0.74, 0.34) * twinkle;
    vColor = vec4(mix(ember, aColor, smoothstep(0.55, 1.0, t)), smoothstep(0.0, 0.18, t) * uFade);
    vSoft = away;
    gl_Position = vec4(at / uScreen * vec2(2.0, -2.0) + vec2(-1.0, 1.0), 0.0, 1.0);
    gl_PointSize = mix(3.2, uStep * 1.5, eased) * uRatio;
  }`;

const PHOTO_FRAGMENT = `
  precision mediump float;
  varying vec4 vColor;
  varying float vSoft;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float alpha = vColor.a * mix(1.0 - smoothstep(0.75, 1.0, d), exp(-d * d * 5.0), vSoft);
    gl_FragColor = vec4(vColor.rgb * alpha, alpha);
  }`;

function onSphere() {
  const z = random(-1, 1);
  const angle = random(0, Math.PI * 2);
  const r = Math.sqrt(1 - z * z);
  return [r * Math.cos(angle), r * Math.sin(angle), z];
}
const scaled = (vector, by) => vector.map((value) => value * by);

/** Every spark of the show, as one flat list of numbers for the graphics card. */
function buildSparks() {
  const data = [];
  const share = smallScreen() ? 0.7 : 1;
  const add = (origin, velocity, color, timing, motion) => data.push(...origin, ...velocity, ...color, ...timing, ...motion);
  const still = [0, 0, 0];

  // The rocket and its tail.
  for (let i = 0; i < 90; i += 1) {
    const lag = (i / 90) ** 1.5 * 0.45;
    add(still, still, CREAM, [0, BURST, lag, i ? 5 - lag * 6 : 13], [1, 0, Math.random(), 1]);
  }

  /** A shell: stars thrown out from one point, each drawing a short tail. */
  const shell = ({ origin, stars, reach, color, at, life, tail, size, drag = 2.2, gravity = 0.16 }) => {
    for (let i = 0; i < stars; i += 1) {
      const velocity = scaled(onSphere(), reach * drag * random(0.9, 1.04));
      const seed = Math.random();
      const lasts = life * random(0.75, 1.1);
      for (let j = 0; j < tail; j += 1) {
        add(origin, velocity, color, [at, lasts, j * 0.045, j ? size * 0.72 : size], [drag, gravity, seed, 0]);
      }
    }
    add(origin, still, color, [at, 0.35, 0, size * 9], [1, 0, 0.3, 0]); // the flash
  };

  shell({ origin: still, stars: Math.round(1500 * share), reach: 1, color: CREAM, at: BURST, life: 3, tail: 8, size: 5, drag: 1.7, gravity: 0.1 });
  for (let i = 0; i < 17; i += 1) {
    shell({
      origin: scaled(onSphere(), random(0.1, 0.72)), stars: Math.round(95 * share), reach: random(0.13, 0.2),
      color: SHELLS[i % SHELLS.length], at: BURST + random(0.55, 1.6), life: 1.5, tail: 3, size: 5.5,
    });
  }
  for (let i = 0; i < 26; i += 1) {
    shell({
      origin: scaled(onSphere(), random(0.35, 0.98)), stars: Math.round(70 * share), reach: random(0.12, 0.23),
      color: pick([SILVER, CREAM]), at: BURST + random(1.6, 3.4), life: 1.3, tail: 3, size: 5,
    });
  }
  // Golden rain fills the whole ball.
  for (let i = 0; i < 14000 * share; i += 1) {
    const origin = scaled(onSphere(), Math.cbrt(Math.random()) * 1.03);
    add(origin, scaled(onSphere(), 0.1), GOLD, [BURST + random(2, 4.3), random(1.6, 3.4), 0, random(3, 5.5)], [1.4, 0.16, Math.random(), 0]);
  }
  // Long threads that hang from the top of it and sink towards the water.
  for (let i = 0; i < 330 * share; i += 1) {
    const angle = random(0, Math.PI * 2);
    const r = Math.sqrt(Math.random());
    const origin = [r * Math.cos(angle) * 0.98, Math.sqrt(1 - r * r * 0.96) * random(0.55, 0.85), r * Math.sin(angle) * 0.98];
    const birth = BURST + random(3.7, 5);
    const life = random(4, 5.6);
    const seed = Math.random();
    const gravity = random(0.42, 0.62);
    for (let j = 0; j < 30; j += 1) {
      add(origin, [origin[0] * 0.12, 0, 0], j < 3 ? CREAM : [1, 0.8, 0.55], [birth, life, j * 0.045, j ? 3.6 : 9], [1.1, gravity, seed, 0]);
    }
  }
  return new Float32Array(data);
}

/** The photo as coloured dots, exactly where the picture itself will appear. */
function buildPhoto(image, { left, top, width, height }, screen, centre, radius) {
  const step = Math.max(2.4, Math.sqrt((screen.width * screen.height) / (smallScreen() ? 42000 : 52000)));
  const columns = Math.ceil(screen.width / step);
  const rows = Math.ceil(screen.height / step);
  const canvas = document.createElement('canvas');
  canvas.width = columns;
  canvas.height = rows;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(image, left / step, top / step, width / step, height / step);
  const pixels = ctx.getImageData(0, 0, columns, rows).data;
  const data = [];
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const at = (row * columns + column) * 4;
      const [r, g, b] = [pixels[at] / 255, pixels[at + 1] / 255, pixels[at + 2] / 255];
      if (r + g + b < 0.12) continue; // black stays black
      const angle = random(0, Math.PI * 2);
      const from = Math.sqrt(Math.random()) * radius * 1.05;
      data.push(
        centre.x + Math.cos(angle) * from, centre.y + Math.sin(angle) * from * 0.8 + radius * 0.35,
        (column + 0.5) * step, (row + 0.5) * step,
        r, g, b,
        0.35 * (1 - row / rows) + random(0, 0.65), Math.random(),
      );
    }
  }
  return { data: new Float32Array(data), step };
}

/** Stars, a far shore and a suspension bridge, barely lit. */
function paintScenery(canvas, { width, height }, water, ratio) {
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  const ctx = canvas.getContext('2d');
  ctx.scale(ratio, ratio);
  const sky = ctx.createLinearGradient(0, 0, 0, water);
  sky.addColorStop(0, '#010206');
  sky.addColorStop(1, '#060a17');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, water);
  const sea = ctx.createLinearGradient(0, water, 0, height);
  sea.addColorStop(0, '#070b18');
  sea.addColorStop(1, '#010206');
  ctx.fillStyle = sea;
  ctx.fillRect(0, water, width, height - water);
  for (let i = 0; i < 110; i += 1) {
    ctx.fillStyle = `rgba(220, 228, 255, ${random(0.08, 0.5)})`;
    ctx.fillRect(random(0, width), random(0, water * 0.9), 1, 1);
  }

  // The far shore.
  ctx.fillStyle = '#080c19';
  for (let x = 0; x < width; x += 7) ctx.fillRect(x, water - random(3, 15), 7, 16);

  const tall = Math.min(height * 0.13, 130);
  const deck = water - tall * 0.2;
  const towers = [width * 0.22, width * 0.78];
  const span = towers[1] - towers[0];
  const cable = (x) => {
    const middle = (x - (towers[0] + towers[1]) / 2) / (span / 2);
    const sag = Math.abs(middle) <= 1 ? middle ** 2 : Math.max(0, 1 - (Math.abs(middle) - 1) * 1.5);
    return deck - tall * 0.05 - sag * tall * 0.78;
  };
  ctx.strokeStyle = 'rgba(110, 130, 180, 0.32)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let x = 0; x <= width; x += 3) ctx.lineTo(x, cable(x));
  ctx.stroke();
  ctx.lineWidth = 0.6;
  ctx.strokeStyle = 'rgba(110, 130, 180, 0.16)';
  ctx.beginPath();
  for (let x = 4; x < width; x += 9) {
    ctx.moveTo(x, cable(x));
    ctx.lineTo(x, deck);
  }
  ctx.stroke();
  ctx.fillStyle = '#161f36';
  for (const x of towers) {
    ctx.fillRect(x - 5, deck - tall * 0.86, 3, tall * 1.06);
    ctx.fillRect(x + 2, deck - tall * 0.86, 3, tall * 1.06);
    for (const at of [0.82, 0.5, 0.2]) ctx.fillRect(x - 5, deck - tall * at, 10, 2.5);
  }
  ctx.fillStyle = '#1a243d';
  ctx.fillRect(0, deck, width, 2.5);
  for (let x = 6; x < width; x += 13) {
    const bright = random(0.35, 0.9);
    ctx.fillStyle = `rgba(255, 214, 150, ${bright})`;
    ctx.fillRect(x, deck - 1.5, 1.6, 1.6);
    ctx.fillStyle = `rgba(255, 200, 130, ${bright * 0.16})`;
    ctx.fillRect(x - 0.5, water + 3, 2, random(6, 22));
  }
}

function createProgram(gl, vertex, fragment, attributes, data) {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) || 'WebGL is not available.');
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  const total = attributes.reduce((sum, [, size]) => sum + size, 0);
  const places = attributes.map(([name, size]) => [gl.getAttribLocation(program, name), size]);
  const uniforms = {};
  return {
    count: data.length / total,
    use() {
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      let offset = 0;
      for (const [place, size] of places) {
        gl.enableVertexAttribArray(place);
        gl.vertexAttribPointer(place, size, gl.FLOAT, false, total * 4, offset);
        offset += size * 4;
      }
    },
    set(name, ...values) {
      uniforms[name] ??= gl.getUniformLocation(program, name);
      gl[`uniform${values.length}f`](uniforms[name], ...values);
    },
  };
}

/**
 * Prepares the show inside `stage`. `cover` is where the photo lies on the screen.
 * Throws where WebGL is missing. `play()` resolves when the dots have become the
 * photo; `reveal(seconds)` then hands over to the real picture.
 */
export function createFireshow(stage, image, cover) {
  const screen = { width: stage.clientWidth, height: stage.clientHeight };
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  const radius = Math.min(screen.width * 0.47, screen.height * 0.32);
  const centre = { x: screen.width / 2, y: Math.max(radius * 1.06, screen.height * 0.37) };
  const water = screen.height * 0.84;

  const canvas = el('canvas', 'pointer-events-none absolute inset-0 size-full');
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true });
  if (!gl) throw new Error('WebGL is not available.');
  canvas.width = screen.width * ratio;
  canvas.height = screen.height * ratio;

  const sparks = createProgram(gl, SPARK_VERTEX, SPARK_FRAGMENT,
    [['aOrigin', 3], ['aVelocity', 3], ['aColor', 3], ['aTiming', 4], ['aMotion', 4]], buildSparks());
  const { data, step } = buildPhoto(image, cover, screen, centre, radius);
  const photo = createProgram(gl, PHOTO_VERTEX, PHOTO_FRAGMENT,
    [['aStart', 2], ['aTarget', 2], ['aColor', 3], ['aVary', 2]], data);

  const scenery = el('div', 'pointer-events-none absolute inset-0');
  const backdrop = el('canvas', 'absolute inset-0 size-full');
  const glow = el('div', 'absolute inset-0 opacity-0 mix-blend-screen');
  glow.style.background = `radial-gradient(${radius * 2}px ${radius * 2}px at ${centre.x}px ${centre.y}px, rgb(255 206 130 / 0.34), rgb(255 160 90 / 0.09) 55%, transparent)`;
  paintScenery(backdrop, screen, water, ratio);
  scenery.append(backdrop, glow);
  scenery.setAttribute('aria-hidden', 'true');
  canvas.setAttribute('aria-hidden', 'true');
  stage.append(scenery, canvas);

  const state = { time: 0, gather: 0, fade: 1 };
  gl.enable(gl.BLEND);
  gl.viewport(0, 0, canvas.width, canvas.height);

  function draw() {
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (state.time < GATHER + 3) {
      gl.blendFunc(gl.ONE, gl.ONE);
      sparks.use();
      sparks.set('uTime', state.time);
      sparks.set('uRadius', radius);
      sparks.set('uBase', (centre.y - water) / radius);
      sparks.set('uScreen', screen.width, screen.height);
      sparks.set('uCentre', centre.x, centre.y);
      sparks.set('uRatio', ratio);
      for (const mirror of [1, 0]) {
        sparks.set('uMirror', mirror);
        gl.drawArrays(gl.POINTS, 0, sparks.count);
      }
    }
    if (state.gather > 0) {
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      photo.use();
      photo.set('uGather', state.gather);
      photo.set('uFade', state.fade);
      photo.set('uTime', state.time);
      photo.set('uRatio', ratio);
      photo.set('uStep', step);
      photo.set('uScreen', screen.width, screen.height);
      gl.drawArrays(gl.POINTS, 0, photo.count);
    }
  }
  draw(); // compiles everything now, while the video still covers it

  function finish() {
    gsap.ticker.remove(draw);
    scenery.remove();
    canvas.remove();
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  }

  return {
    async play() {
      gsap.ticker.add(draw);
      const timeline = gsap.timeline()
        .to(state, { time: GATHER + GATHERING + 0.4, duration: GATHER + GATHERING + 0.4, ease: 'none' }, 0)
        .to(glow, { opacity: 1, duration: 0.12, ease: 'power2.out' }, BURST)
        .to(glow, { opacity: 0.45, duration: 0.9, ease: 'power2.out' }, BURST + 0.12)
        .to(glow, { opacity: 0.95, duration: 1.8, ease: 'sine.inOut' }, BURST + 2)
        .to(glow, { opacity: 0, duration: 3.6, ease: 'sine.inOut' }, BURST + 5)
        .to(state, { gather: 1, duration: GATHERING, ease: 'none' }, GATHER)
        .to(scenery, { opacity: 0, duration: 2, ease: 'sine.inOut' }, GATHER + 0.3);
      // Anyone in a hurry can tap to speed through.
      const skip = () => timeline.timeScale(4);
      stage.addEventListener('pointerdown', skip);
      await timeline;
      stage.removeEventListener('pointerdown', skip);
    },
    reveal: (seconds) => gsap.to(state, { fade: 0, duration: seconds, ease: 'sine.inOut', onComplete: finish }),
  };
}
