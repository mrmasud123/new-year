import { config } from './config.js';
import { $, $$, el } from './utils.js';

const NAV_LINKS = [
  ['#reply', 'উত্তর'],
  ['#message', 'চিঠি'],
  ['#surprise', 'সারপ্রাইজ'],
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
  $('#gift-title').textContent = config.gift.title;
  $('#gift-message').textContent = config.gift.message;
  $('#scroll-hint-text').textContent = config.scrollHint;
  $('#footer-text').textContent = config.footer;

  renderNavigation();
  renderLetter();
}
