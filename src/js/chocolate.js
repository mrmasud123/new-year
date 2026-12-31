import gsap from 'gsap';
import {
  ACESFilmicToneMapping, BackSide, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, Color, DirectionalLight,
  DoubleSide, ExtrudeGeometry, Group, InstancedMesh, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, Object3D,
  PerspectiveCamera, PlaneGeometry, PMREMGenerator, Raycaster, RepeatWrapping, Scene, Shape, SphereGeometry,
  SRGBColorSpace, TetrahedronGeometry, Vector2, Vector3, WebGLRenderer,
} from 'three';
import { centerOf, pick, random, reducedMotion, smallScreen } from './utils.js';

// The bar is 4 pieces wide and 6 tall. The top three rows end up unwrapped;
// one more sits just inside the foil, and nothing below that is ever seen.
const CELL = 0.86;
const COLUMNS = 4;
const ROWS = 6;
const MOULD = ['♥♥♥♥', '2027', '♥♥♥♥', '    '];
const BITE_ROWS = 3;
const SLAB = 0.15;
const HALF_WIDTH = (COLUMNS * CELL) / 2;
const HALF_HEIGHT = (ROWS * CELL) / 2;
const WRAP = { width: HALF_WIDTH + 0.09, height: HALF_HEIGHT + 0.42, depth: 0.31 };
const CLOSED = WRAP.height + 0.9;
const OPEN = -0.36;

const smooth = (from, to, value) => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

function makeCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return [canvas, canvas.getContext('2d', { willReadFrequently: true })];
}

function traceHeart(ctx, x, y, size) {
  const s = size / 2;
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.9);
  ctx.bezierCurveTo(x - s * 1.5, y - s * 0.1, x - s * 0.85, y - s * 1.15, x, y - s * 0.4);
  ctx.bezierCurveTo(x + s * 0.85, y - s * 1.15, x + s * 1.5, y - s * 0.1, x, y + s * 0.9);
}

/** Reads a symbol as a soft-edged height map: 0 outside, 1 on it. */
function reliefOf(symbol) {
  const size = 128;
  const [canvas, ctx] = makeCanvas(size, size);
  ctx.fillStyle = '#fff';
  if (symbol === '♥') {
    traceHeart(ctx, size / 2, size / 2 + 2, 58);
    ctx.fill();
  } else {
    ctx.font = '700 78px "Noto Sans Bengali", sans-serif';
    ctx.textAlign = 'center';
    const box = ctx.measureText(symbol);
    ctx.fillText(symbol, size / 2, size / 2 + (box.actualBoundingBoxAscent - box.actualBoundingBoxDescent) / 2);
  }
  const source = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  // A small blur slopes the walls, as in a real mould. (Safari has no canvas blur filter.)
  return (u, v) => {
    const cx = Math.round(u * (size - 1));
    const cy = Math.round((1 - v) * (size - 1));
    let sum = 0;
    for (let y = -2; y <= 2; y += 1) {
      for (let x = -2; x <= 2; x += 1) {
        const px = Math.min(size - 1, Math.max(0, cx + x));
        const py = Math.min(size - 1, Math.max(0, cy + y));
        sum += source[(py * size + px) * 4 + 3];
      }
    }
    return sum / (25 * 255);
  };
}

/** One moulded piece: rounded shoulders, a raised rim and its symbol standing proud. */
function pieceGeometry(symbol) {
  const steps = symbol === ' ' ? 20 : 84;
  const relief = symbol === ' ' ? () => 0 : reliefOf(symbol);
  const geometry = new PlaneGeometry(CELL, CELL, steps, steps);
  const { position, uv } = geometry.attributes;
  const shade = new Float32Array(position.count * 3);
  const half = CELL / 2;
  const corner = 0.17;
  for (let i = 0; i < position.count; i += 1) {
    const x = Math.abs(position.getX(i));
    const y = Math.abs(position.getY(i));
    const dx = Math.max(0, x - (half - corner));
    const dy = Math.max(0, y - (half - corner));
    const inside = Math.min(corner - Math.hypot(dx, dy), half - Math.max(x, y));
    const slope = Math.min(1, Math.max(0, (inside - 0.012) / 0.13));
    const shoulder = Math.sqrt(1 - (1 - slope) ** 2.4);
    const dish = smooth(0.15, 0.2, inside) * 0.03;
    const raised = relief(uv.getX(i), uv.getY(i));
    position.setZ(i, SLAB + shoulder * 0.2 - dish + raised * 0.05);
    // Less light reaches the grooves between pieces.
    shade.fill(0.32 + 0.68 * smooth(-0.02, 0.12, inside) - dish * 4 * (1 - raised), i * 3, i * 3 + 3);
  }
  geometry.setAttribute('color', new BufferAttribute(shade, 3));
  geometry.computeVertexNormals();
  return geometry;
}

/** A closed foil packet: puffed in the middle, pinched into a flat crimp at each end. */
function packetGeometry(inset) {
  const around = 180;
  const along = 150;
  const positions = [];
  const uvs = [];
  const indices = [];
  for (let j = 0; j <= along; j += 1) {
    const v = j / along;
    const y = (v * 2 - 1) * WRAP.height;
    const toEnd = WRAP.height - Math.abs(y);
    const puff = 0.05 + 0.95 * smooth(0.2, 0.62, toEnd);
    for (let i = 0; i <= around; i += 1) {
      const angle = (i / around) * Math.PI * 2;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      // A superellipse: flat faces with tight, rounded sides.
      const x = Math.sign(cos) * Math.abs(cos) ** 0.32 * (WRAP.width - inset);
      const pleats = Math.sin(x * 21 + Math.sin(x * 5) * 2) * 0.026 * smooth(0.95, 0.3, toEnd) * smooth(0.1, 0.35, toEnd);
      const z = Math.sign(sin) * Math.abs(sin) ** 0.42 * (WRAP.depth - inset) * puff + pleats * Math.sign(sin);
      const crimp = toEnd < 0.2 ? Math.sin(y * 95) * 0.012 : 0;
      positions.push(x, y, z + crimp);
      // Front artwork on the left half of the texture, the back on the right half.
      const across = (x / WRAP.width + 1) / 2;
      uvs.push(sin >= 0 ? across / 2 : 1 - across / 2, v);
    }
  }
  for (let j = 0; j < along; j += 1) {
    for (let i = 0; i < around; i += 1) {
      const a = j * (around + 1) + i;
      const b = a + around + 1;
      indices.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute('uv', new BufferAttribute(new Float32Array(uvs), 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

/** The wrapper artwork: purple foil, gold ribbons of melted chocolate, and lettering. */
function wrapperArtwork() {
  const w = 1024;
  const h = Math.round((w * WRAP.height) / WRAP.width);
  const [canvas, ctx] = makeCanvas(w * 2, h);
  const base = ctx.createLinearGradient(0, 0, 0, h);
  base.addColorStop(0, '#7424ad');
  base.addColorStop(0.55, '#571493');
  base.addColorStop(1, '#3a0a6b');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w * 2, h);

  const gold = ctx.createLinearGradient(0, 0, w, 0);
  ['#c98f3c', '#ffe9b0', '#d9a24c', '#fff0c4', '#c98f3c'].forEach((color, i) => gold.addColorStop(i / 4, color));

  for (const side of [0, w]) {
    ctx.save();
    ctx.translate(side, 0);
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.clip();
    // A scatter of tone-on-tone hearts.
    ctx.fillStyle = 'rgba(190, 140, 255, 0.13)';
    for (let row = 0; row < 15; row += 1) {
      for (let column = 0; column < 8; column += 1) {
        traceHeart(ctx, 70 + column * 130 + (row % 2) * 65, 60 + row * 112, 34);
        ctx.fill();
      }
    }
    // Two swooping ribbons across the foot of the bar.
    const swoop = (top, color, depth) => {
      ctx.beginPath();
      ctx.moveTo(-10, top + 90);
      ctx.bezierCurveTo(w * 0.3, top - 110, w * 0.55, top + 190, w + 10, top - 20);
      ctx.lineTo(w + 10, top - 20 + depth);
      ctx.bezierCurveTo(w * 0.55, top + 190 + depth, w * 0.3, top - 110 + depth * 1.3, -10, top + 90 + depth);
      ctx.fillStyle = color;
      ctx.fill();
    };
    swoop(h * 0.875, gold, 20);
    swoop(h * 0.893, '#f7ecff', 10);
    ctx.restore();
  }

  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(20, 0, 50, 0.7)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 5;
  ctx.fillStyle = gold;
  ctx.font = '190px "Great Vibes", cursive';
  ctx.fillText('Cadbury', w * 0.42, h * 0.705);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 148px Georgia, "Times New Roman", "Noto Serif", serif';
  ctx.fillText('DAIRY MILK', w / 2, h * 0.79, w * 0.86);
  ctx.fillStyle = gold;
  ctx.font = '600 58px "Noto Sans Bengali", sans-serif';
  ctx.fillText('শুধু তোমার জন্য', w / 2, h * 0.835, w * 0.8);
  ctx.save();
  ctx.translate(w, 0);
  ctx.font = '170px "Great Vibes", cursive';
  ctx.fillText('Happy New Year', w / 2, h * 0.71, w * 0.84);
  ctx.font = '600 110px "Noto Sans Bengali", sans-serif';
  ctx.fillText('2027', w / 2, h * 0.795);
  ctx.restore();

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** Creased foil: many flat facets meeting at sharp folds. */
function creaseTexture() {
  const size = 256;
  const [canvas, ctx] = makeCanvas(size, size);
  const image = ctx.createImageData(size, size);
  const points = Array.from({ length: 70 }, () => [random(0, size), random(0, size), random(0.3, 1)]);
  const wrap = (d) => Math.min(Math.abs(d), size - Math.abs(d)); // so that the texture tiles
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      let nearest = Infinity;
      let second = Infinity;
      let level = 0;
      for (const [px, py, height] of points) {
        const distance = Math.hypot(wrap(x - px), wrap(y - py));
        if (distance < nearest) { second = nearest; nearest = distance; level = height; } else if (distance < second) second = distance;
      }
      const value = Math.min(1, (second - nearest) / 26) * 150 * level + 60;
      image.data.set([value, value, value, 255], (y * size + x) * 4);
    }
  }
  ctx.putImageData(image, 0, 0);
  const texture = new CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.repeat.set(5, 4);
  return texture;
}

/**
 * Cuts foil away above a ragged line, and curls what is left outwards along the cut.
 * `depth` limits how far below the cut it is drawn, so an inner layer can't poke through an outer one.
 */
function makeTearable(material, tear, offset, depth = 99) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTear = tear;
    const ragged = `
      uniform float uTear;
      varying vec3 vFoil;
      float tearLine(vec3 p) {
        float a = p.x * 1.7 + sign(p.z) * 1.3 + ${offset.toFixed(2)} * 9.0;
        return uTear + ${offset.toFixed(2)} + sin(a * 1.3) * 0.09 + sin(a * 4.1 + 1.0) * 0.045
          + abs(fract(a * 2.3) - 0.5) * 0.11 + abs(fract(a * 6.7) - 0.5) * 0.045;
      }`;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${ragged}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vFoil = position;
        float curl = smoothstep(0.42, 0.0, tearLine(position) - position.y);
        transformed += normal * curl * curl * (0.1 + 0.07 * sin(position.x * 6.0 + ${offset.toFixed(2)} * 20.0));`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${ragged}`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        float edge = tearLine(vFoil);
        if (vFoil.y > edge || vFoil.y < edge - ${depth.toFixed(1)}) discard;
        // The ends are cut in a zigzag.
        if (abs(vFoil.y) > ${WRAP.height.toFixed(2)} - abs(fract(vFoil.x * 5.0) - 0.5) * 0.17) discard;`);
  };
  material.customProgramCacheKey = () => `tear${offset}`;
}

/** Soft boxes in a violet room: this is what the foil and the chocolate reflect. */
function studioLight(renderer) {
  const room = new Scene();
  room.add(new Mesh(new SphereGeometry(20), new MeshBasicMaterial({ color: new Color(0.12, 0.08, 0.2), side: BackSide })));
  const panel = (color, strength, [x, y, z], [w, h]) => {
    const mesh = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(color).multiplyScalar(strength), side: DoubleSide }));
    mesh.position.set(x, y, z);
    mesh.lookAt(0, 0, 0);
    room.add(mesh);
  };
  panel('#fff1dc', 9, [-7, 8, 7], [5, 7]);
  panel('#ffffff', 6, [9, 3, 5], [1.6, 11]);
  panel('#d9a7ff', 5, [-10, -2, 2], [3, 9]);
  panel('#ff9fb0', 4, [5, -9, 4], [9, 3]);
  panel('#ffdfa6', 5, [0, 6, -10], [12, 4]);
  const generator = new PMREMGenerator(renderer);
  const { texture } = generator.fromScene(room, 0.03);
  generator.dispose();
  return texture;
}

/** Loose bits thrown into the air: gold foil from the tear, crumbs from a bite. */
function createBits(parent, geometry, material, count) {
  const mesh = new InstancedMesh(geometry, material, count);
  mesh.frustumCulled = false;
  const dummy = new Object3D();
  const bits = Array.from({ length: count }, () => ({ life: 0, position: new Vector3(), velocity: new Vector3(), spin: new Vector3(), turn: new Vector3() }));
  let next = 0;
  parent.add(mesh);
  return {
    throwFrom(origin, { spread, speed, size, life }) {
      const bit = bits[next];
      next = (next + 1) % count;
      bit.position.set(random(-spread, spread), random(-spread, spread) * 0.4, random(0, 0.2)).add(origin);
      bit.velocity.set(random(-1, 1), random(-0.1, 1.2), random(0.2, 1.3)).multiplyScalar(speed);
      bit.spin.set(random(-7, 7), random(-7, 7), random(-7, 7));
      bit.size = size * random(0.5, 1.3);
      bit.life = bit.total = life * random(0.7, 1.2);
    },
    update(dt, gravity) {
      bits.forEach((bit, index) => {
        bit.life = Math.max(0, bit.life - dt);
        if (bit.life) {
          bit.velocity.y -= gravity * dt;
          bit.velocity.multiplyScalar(1 - 0.9 * dt);
          bit.position.addScaledVector(bit.velocity, dt);
          bit.turn.addScaledVector(bit.spin, dt);
        }
        dummy.position.copy(bit.position);
        dummy.rotation.set(bit.turn.x, bit.turn.y, bit.turn.z);
        dummy.scale.setScalar(bit.life ? bit.size * Math.min(1, (bit.life / bit.total) * 3) : 0);
        dummy.updateMatrix();
        mesh.setMatrixAt(index, dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

function heartGeometry() {
  const shape = new Shape();
  shape.moveTo(0, -0.9);
  shape.bezierCurveTo(-1.5, 0.1, -0.85, 1.15, 0, 0.4);
  shape.bezierCurveTo(0.85, 1.15, 1.5, 0.1, 0, -0.9);
  const geometry = new ExtrudeGeometry(shape, { depth: 0.2, bevelThickness: 0.26, bevelSize: 0.24, bevelSegments: 8, curveSegments: 20 });
  return geometry.center();
}

/**
 * Builds the chocolate bar inside `stage`. Throws where WebGL is missing.
 * `open()` plays the unwrapping, `bite()` breaks off the next piece.
 */
export async function createChocolate(stage, { effects }) {
  const renderer = new WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
  // The lettering is drawn into textures, so its fonts must be there first; but don't wait forever.
  await Promise.race([
    Promise.allSettled([
      document.fonts.load('80px "Great Vibes"', 'Cadbury'),
      ...[600, 700].map((weight) => document.fonts.load(`${weight} 40px "Noto Sans Bengali"`, 'শুধু 2027')),
    ]),
    new Promise((resolve) => { setTimeout(resolve, 2500); }),
  ]);

  const calm = reducedMotion();
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');

  const scene = new Scene();
  scene.environment = studioLight(renderer);
  const camera = new PerspectiveCamera(28, 1, 0.1, 60);
  const key = new DirectionalLight('#fff0dc', 2.2);
  key.position.set(-4, 5, 6);
  scene.add(key);

  // turn: the visitor's finger · drift: the idle floating · bar: the thing itself
  const turn = new Group();
  const drift = new Group();
  const bar = new Group();
  scene.add(turn.add(drift.add(bar)));
  bar.rotation.set(-0.12, -0.42, -0.2);

  // ── Chocolate ──
  const chocolate = new MeshPhysicalMaterial({
    color: '#54230c', roughness: 0.42, clearcoat: 0.3, clearcoatRoughness: 0.28, vertexColors: true, envMapIntensity: 0.62,
  });
  const inside = new MeshPhysicalMaterial({ color: '#401a09', roughness: 0.62, envMapIntensity: 0.5 });
  const moulds = Object.fromEntries([...new Set(MOULD.join(''))].map((symbol) => [symbol, pieceGeometry(symbol)]));
  const slab = new BoxGeometry(CELL * 0.996, CELL * 0.996, SLAB);
  const pieces = [];
  MOULD.forEach((line, row) => [...line].forEach((symbol, column) => {
    const piece = new Group();
    const back = new Mesh(slab, inside);
    back.position.z = SLAB / 2;
    piece.add(new Mesh(moulds[symbol], chocolate), back);
    piece.position.set((column + 0.5) * CELL - HALF_WIDTH, HALF_HEIGHT - (row + 0.5) * CELL, -0.17);
    piece.userData = { home: piece.position.clone(), eaten: false };
    bar.add(piece);
    if (row < BITE_ROWS) pieces.push(piece);
  }));

  // ── Wrapper ──
  const tear = { value: calm ? OPEN : CLOSED };
  const creases = creaseTexture();
  const purpleFoil = new MeshPhysicalMaterial({
    map: wrapperArtwork(), metalness: 0.62, roughness: 0.3, bumpMap: creases, bumpScale: 0.7,
    clearcoat: 0.6, clearcoatRoughness: 0.18, side: DoubleSide, envMapIntensity: 1.5,
  });
  const goldFoil = new MeshPhysicalMaterial({
    color: '#f2b84e', metalness: 1, roughness: 0.24, bumpMap: creases, bumpScale: 2.2, side: DoubleSide, envMapIntensity: 1.35,
  });
  makeTearable(purpleFoil, tear, 0);
  makeTearable(goldFoil, tear, 0.3, 1.2);
  bar.add(new Mesh(packetGeometry(0), purpleFoil), new Mesh(packetGeometry(0.022), goldFoil));

  // ── Little foil and chocolate hearts keeping it company ──
  const heart = heartGeometry();
  const plainChocolate = chocolate.clone();
  plainChocolate.vertexColors = false;
  // Too small for creases: they would only flicker.
  const plainGold = new MeshPhysicalMaterial({ color: '#f2b84e', metalness: 1, roughness: 0.22, side: DoubleSide, envMapIntensity: 1.35 });
  const pinkFoil = plainGold.clone();
  pinkFoil.color.set('#ff7f9c');
  const hearts = [
    [-2.75, 1.7, -0.6, 0.27, plainGold], [2.7, 2.15, -1.2, 0.3, plainChocolate], [2.6, -0.7, -0.3, 0.22, pinkFoil],
    [-2.65, -1.75, 0.3, 0.25, plainChocolate], [2.35, -2.65, -0.8, 0.24, plainGold], [-2.5, 0.05, -1.6, 0.2, pinkFoil],
  ].map(([x, y, z, size, material], index) => {
    const mesh = new Mesh(heart, material);
    mesh.position.set(x, y, z);
    mesh.scale.setScalar(size);
    mesh.userData = { y, phase: index * 1.7, size };
    scene.add(mesh);
    return mesh;
  });

  const flakes = createBits(bar, new PlaneGeometry(1, 0.7), plainGold, 90);
  const crumbs = createBits(bar, new TetrahedronGeometry(1), inside, 60);

  // ── Drawing: only while it is on screen ──
  let visible = true;
  let frame = 0;
  let last = 0;
  let clock = 0;
  const rotation = { x: 0, y: 0, targetX: 0, targetY: 0 };

  function draw(now) {
    // A frame's timestamp can be older than `last` after a slow first draw; time must never run backwards.
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    if (!calm) clock += dt;
    const ease = 1 - Math.exp(-7 * dt);
    rotation.x += (rotation.targetX - rotation.x) * ease;
    rotation.y += (rotation.targetY - rotation.y) * ease;
    turn.rotation.set(rotation.x, rotation.y, 0);
    if (!calm) {
      drift.position.y = Math.sin(clock * 1.1) * 0.09;
      drift.rotation.set(Math.sin(clock * 0.7) * 0.05, Math.sin(clock * 0.55) * 0.2, Math.sin(clock * 0.8) * 0.025);
      scene.environmentRotation.y = Math.sin(clock * 0.8) * 0.55; // reflections glide over the foil
    }
    hearts.forEach((mesh) => {
      const { y, phase } = mesh.userData;
      mesh.position.y = y + Math.sin(clock * 0.9 + phase) * 0.16;
      mesh.rotation.set(Math.sin(clock * 0.6 + phase) * 0.35, clock * 0.6 + phase, Math.sin(clock * 0.5 + phase) * 0.3);
    });
    flakes.update(dt, 1.5);
    crumbs.update(dt, 5);
    renderer.render(scene, camera);
  }

  function tick(now) {
    draw(now);
    frame = requestAnimationFrame(tick);
  }

  function updateLoop() {
    const run = visible && !document.hidden;
    if (run && !frame) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    } else if (!run && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  }

  function resize() {
    const { clientWidth: width, clientHeight: height } = stage;
    if (!width || !height) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, smallScreen() ? 1.75 : 2));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    // Step back until both the height of the bar and the hearts beside it fit.
    const reach = Math.tan((camera.fov * Math.PI) / 360);
    camera.position.z = Math.max(3.42 / reach, 3.0 / (reach * camera.aspect));
    camera.updateProjectionMatrix();
    draw(performance.now());
  }

  // ── Eating it ──
  const toScreen = (object) => {
    const point = object.getWorldPosition(new Vector3()).project(camera);
    const box = canvas.getBoundingClientRect();
    return { x: box.left + ((point.x + 1) / 2) * box.width, y: box.top + ((1 - point.y) / 2) * box.height };
  };

  let ready = calm;

  function refill() {
    pieces.forEach((piece, index) => {
      piece.position.copy(piece.userData.home);
      piece.rotation.set(0, 0, 0);
      piece.visible = true;
      gsap.fromTo(piece.scale, { x: 0, y: 0, z: 0 }, {
        x: 1, y: 1, z: 1, duration: calm ? 0 : 0.6, delay: calm ? 0 : index * 0.05, ease: 'back.out(1.8)',
        onComplete: () => { piece.userData.eaten = false; },
      });
    });
  }

  function eat(piece) {
    if (!ready || !piece || piece.userData.eaten) return;
    piece.userData.eaten = true;
    const finish = () => {
      piece.visible = false;
      const { x, y } = toScreen(piece);
      effects.heartBurst(x, y, 9);
      effects.sparkle(x, y, 14, 4);
      if (pieces.every((other) => other.userData.eaten && !other.visible)) gsap.delayedCall(calm ? 0 : 0.7, refill);
    };
    if (calm) {
      finish();
      return;
    }
    for (let i = 0; i < 12; i += 1) {
      crumbs.throwFrom(piece.position, { spread: CELL * 0.45, speed: 1.5, size: 0.035, life: 1.1 });
    }
    // It snaps, tips out of the bar, comes to the viewer and is gone.
    gsap.timeline({ onComplete: finish })
      .to(piece.rotation, { x: -0.35, duration: 0.14, ease: 'power3.out' })
      .to(bar.position, { y: -0.07, duration: 0.07, yoyo: true, repeat: 1 }, 0)
      .to(piece.position, { z: '+=2.7', y: '+=0.35', duration: 0.75, ease: 'power2.out' }, 0.12)
      .to(piece.rotation, { x: random(-0.7, 0.3), y: pick([-1, 1]) * random(0.7, 1.3), z: random(-0.5, 0.5), duration: 0.75, ease: 'power2.out' }, 0.14)
      .to(piece.scale, { x: 0, y: 0, z: 0, duration: 0.3, ease: 'back.in(2)' }, 0.82);
  }

  // ── Turning it: a drag spins the bar, a tap takes a piece ──
  const raycaster = new Raycaster();
  let grab = null;
  canvas.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary) return;
    grab = { x: event.clientX, y: event.clientY, startX: rotation.targetX, startY: rotation.targetY, moved: 0 };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!grab) return;
    const dx = event.clientX - grab.x;
    const dy = event.clientY - grab.y;
    grab.moved = Math.max(grab.moved, Math.hypot(dx, dy));
    rotation.targetY = grab.startY + dx * 0.011;
    rotation.targetX = Math.min(0.7, Math.max(-0.7, grab.startX + dy * 0.006));
  });
  const release = () => {
    if (!grab) return;
    grab = null;
    // Swing back so that the front always ends up facing the viewer.
    rotation.targetX = 0;
    rotation.targetY = Math.round(rotation.targetY / (Math.PI * 2)) * Math.PI * 2;
  };
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('pointerup', (event) => {
    if (grab && grab.moved < 8) {
      const box = canvas.getBoundingClientRect();
      raycaster.setFromCamera(new Vector2(
        ((event.clientX - box.left) / box.width) * 2 - 1,
        1 - ((event.clientY - box.top) / box.height) * 2,
      ), camera);
      const [hit] = raycaster.intersectObjects(pieces.filter((piece) => !piece.userData.eaten));
      if (hit) eat(hit.object.parent);
    }
    release();
  });

  stage.append(canvas);
  resize();
  new ResizeObserver(resize).observe(stage);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    updateLoop();
  }).observe(stage);
  document.addEventListener('visibilitychange', updateLoop);
  updateLoop();

  return {
    /** Flies in wrapped, tears open in a shower of gold. Resolves once it can be eaten. */
    async open() {
      if (calm) return;
      const edge = new Vector3();
      await gsap.timeline()
        .from(bar.position, { y: -7, z: -5, duration: 1.7, ease: 'power3.out' }, 0)
        .from(bar.rotation, { y: '-=7.2', x: 0.5, z: 0.5, duration: 2.3, ease: 'power3.out' }, 0)
        .from(hearts.map((mesh) => mesh.scale), { x: 0, y: 0, z: 0, duration: 0.9, ease: 'back.out(2)', stagger: 0.1 }, 1.1)
        .to(bar.rotation, { z: '+=0.05', duration: 0.07, yoyo: true, repeat: 5, ease: 'sine.inOut' }, 2)
        .to(tear, {
          value: OPEN, duration: 1.9, ease: 'power2.inOut',
          onUpdate() {
            if (tear.value > WRAP.height) return;
            for (let i = 0; i < 2; i += 1) {
              edge.set(random(-HALF_WIDTH, HALF_WIDTH), tear.value + 0.2, 0.35);
              flakes.throwFrom(edge, { spread: 0.15, speed: 1.5, size: 0.11, life: 1.9 });
            }
          },
        }, 2.2)
        .add(() => {
          const { x, y } = centerOf(stage);
          effects.heartBurst(x, y);
          effects.confetti(x, y);
        }, 3.8)
        // A ripple runs through the uncovered pieces.
        .to(pieces.map((piece) => piece.position), { z: '+=0.16', duration: 0.2, yoyo: true, repeat: 1, ease: 'sine.inOut', stagger: 0.03 }, 3.9);
      ready = true;
    },
    bite: () => eat(pieces.find((piece) => !piece.userData.eaten)),
  };
}
