import { config } from './config.js';
import { $, $$, el } from './utils.js';

const NAV_LINKS = [
  ['#countdown', 'কাউন্টডাউন'],
  ['#moments', 'মুহূর্ত'],
  ['#message', 'চিঠি'],
  ['#surprise', 'সারপ্রাইজ'],
  ['#reply', 'উত্তর'],
];

// Desktop placement repeats every four photos.
const CARD_LAYOUTS = [
  { card: 'md:col-span-7', frame: 'aspect-[4/3]' },
  { card: 'ml-10 md:ml-0 md:col-span-4 md:col-start-9 md:mt-32', frame: 'aspect-[4/5]' },
  { card: 'mr-10 md:mr-0 md:col-span-4 md:col-start-2', frame: 'aspect-[4/5]' },
  { card: 'md:col-span-6 md:col-start-7 md:mt-24', frame: 'aspect-[4/3]' },
];

function renderNavigation() {
  for (const list of $$('[data-nav-list]')) {
    for (const [href, label] of NAV_LINKS) {
      const item = el('li');
      const link = el(
        'a',
        'flex min-h-11 items-center rounded-full px-4 text-white/85 transition-colors hover:bg-white/10 hover:text-white aria-[current=true]:text-champagne',
        label,
      );
      link.href = href;
      item.append(link);
      list.append(item);
    }
  }
}

function renderMemories() {
  const grid = $('#memory-grid');
  config.memories.forEach((memory, index) => {
    const layout = CARD_LAYOUTS[index % CARD_LAYOUTS.length];
    const figure = el('figure', `memory ${layout.card}`);

    const button = el(
      'button',
      `memory-frame group relative block w-full overflow-hidden rounded-[1.75rem] bg-dusk ${layout.frame} transition-[scale] duration-300 active:scale-[0.98] shadow-[0_30px_80px_-30px_rgb(217_167_255/.45)]`,
    );
    button.type = 'button';
    button.dataset.index = index;
    button.setAttribute('aria-label', `ছবি দেখো: ${memory.title}`);

    // The wrapper takes the scroll drift, the image takes the hover zoom.
    const drift = el('span', 'memory-drift absolute -inset-y-[7%] inset-x-0 block');
    const image = el(
      'img',
      'size-full object-cover transition-transform duration-1000 ease-out group-hover:scale-105',
    );
    image.loading = 'lazy';
    image.decoding = 'async';
    image.alt = memory.alt || '';
    image.src = memory.image;
    drift.append(image);
    button.append(
      drift,
      el('span', 'absolute inset-0 rounded-[inherit] ring-1 ring-white/15 ring-inset transition group-hover:ring-champagne/60'),
    );

    const caption = el('figcaption', 'mt-5 px-1');
    caption.append(
      el('p', 'font-semibold text-2xl sm:text-[1.75rem]', memory.title),
      el('p', 'mt-1.5 text-mist', memory.caption),
    );
    figure.append(button, caption);
    grid.append(figure);
  });
}

/** Split a paragraph into word spans; *starred* words glow. */
function renderParagraph(text) {
  const paragraph = el('p');
  text.split('*').forEach((chunk, index) => {
    const isAccent = index % 2 === 1;
    for (const part of chunk.split(/(\s+)/)) {
      if (!part) continue;
      if (/^\s+$/.test(part)) paragraph.append(' ');
      else {
        paragraph.append(
          el(
            'span',
            isAccent
              ? 'word font-medium text-champagne [text-shadow:0_0_28px_rgb(255_223_166/.55)]'
              : 'word',
            part,
          ),
        );
      }
    }
  });
  return paragraph;
}

function renderLetter() {
  $('#letter').append(...config.message.paragraphs.map(renderParagraph));

  const signOff = $('#sign-off');
  const name = config.recipientName.trim();
  signOff.append(`${config.message.signOff}${name ? `, ${name}` : ''}`);
  if (config.senderName.trim()) {
    signOff.append(el('span', 'mt-2 block text-3xl text-white/90', `ভালোবাসা নিয়ে, ${config.senderName.trim()}`));
  }

  const hearts = $('#drifting-hearts');
  for (let i = 0; i < 9; i += 1) {
    const heart = el('span', 'drift', '♥\uFE0E');
    heart.style.left = `${6 + i * 11}%`;
    heart.style.fontSize = `${12 + ((i * 7) % 18)}px`;
    heart.style.animationDelay = `${-((i * 5.3) % 14)}s`;
    hearts.append(heart);
  }
}

/** Put every value from config.js onto the page. */
export function renderContent() {
  const name = config.recipientName.trim();
  $('#reveal-name').textContent = name ? `তোমার জন্য, ${name}` : 'তোমার জন্য';
  $('#reveal-greeting').textContent = config.greeting;
  $('[data-for-name]').textContent = name ? `${name}, আমরা পৌঁছে গেছি` : 'আমরা পৌঁছে গেছি';
  $('#gift-title').textContent = config.gift.title;
  $('#gift-message').textContent = config.gift.message;
  $('#scroll-hint-text').textContent = config.scrollHint;
  $('#footer-text').textContent = config.footer;

  renderNavigation();
  renderMemories();
  renderLetter();
}
