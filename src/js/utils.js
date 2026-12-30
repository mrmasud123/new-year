export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

export const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
export const reducedMotion = () => motionQuery.matches;

export const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
export const smallScreen = () => window.innerWidth < 768;

export const random = (min, max) => min + Math.random() * (max - min);
export const pick = (list) => list[Math.floor(Math.random() * list.length)];

/** Centre of an element in viewport pixels. */
export function centerOf(element) {
  const box = element.getBoundingClientRect();
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
}

/** Create an element with a class and text (never HTML, so content stays safe). */
export function el(tag, className = '', text = '') {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

/** Size a canvas for the screen's pixel density and return its CSS-pixel size. */
export function fitCanvas(canvas, ctx) {
  const ratio = Math.min(window.devicePixelRatio || 1, smallScreen() ? 1.75 : 2);
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  return { width, height };
}

/** 2027 → ২০২৭ */
export const banglaDigits = (value) => String(value).replace(/\d/g, (digit) => '০১২৩৪৫৬৭৮৯'[digit]);
