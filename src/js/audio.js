import { config } from './config.js';
import { $$, pick, random } from './utils.js';

const midi = (note) => 440 * 2 ** ((note - 69) / 12);

/**
 * A small generative music box: slow warm chords with soft, bell-like notes.
 * It never repeats exactly, and needs no audio file.
 */
function createMusicBox(volume) {
  const CHORDS = [
    [50, 57, 61, 66], // Dmaj7
    [47, 54, 57, 62], // Bm7
    [43, 50, 54, 59], // Gmaj7
    [45, 52, 59, 61], // Aadd9
  ];
  const MELODY = [74, 76, 78, 81, 83, 86];
  const BAR = 6.4;

  const context = new (window.AudioContext || window.webkitAudioContext)();
  const master = context.createGain();
  master.gain.value = 0;
  master.connect(context.destination);

  // A synthetic hall, made from fading noise.
  const reverb = context.createConvolver();
  const tail = context.createBuffer(2, context.sampleRate * 3, context.sampleRate);
  for (let channel = 0; channel < 2; channel += 1) {
    const data = tail.getChannelData(channel);
    for (let i = 0; i < data.length; i += 1) {
      data[i] = random(-1, 1) * (1 - i / data.length) ** 3;
    }
  }
  reverb.buffer = tail;
  const wet = context.createGain();
  wet.gain.value = 0.35;
  reverb.connect(wet).connect(master);

  function play(frequency, start, { type, peak, attack, length }) {
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    oscillator.detune.value = random(-4, 4);
    envelope.gain.setValueAtTime(0.0001, start);
    envelope.gain.exponentialRampToValueAtTime(peak, start + attack);
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + length);
    oscillator.connect(envelope);
    envelope.connect(master);
    envelope.connect(reverb);
    oscillator.start(start);
    oscillator.stop(start + length + 0.05);
  }

  let nextBar = 0;
  let bar = 0;
  let scheduler = 0;
  let suspendTimer = 0;

  function schedule() {
    while (nextBar < context.currentTime + 1.5) {
      for (const note of CHORDS[bar % CHORDS.length]) {
        play(midi(note), nextBar, { type: 'triangle', peak: 0.05, attack: 1.8, length: BAR + 1.6 });
      }
      for (let beat = 0; beat < 8; beat += 1) {
        if (Math.random() < 0.3) continue;
        const at = nextBar + (beat * BAR) / 8 + random(0, 0.03);
        const note = midi(pick(MELODY));
        play(note, at, { type: 'sine', peak: 0.075, attack: 0.012, length: 2.4 });
        play(note * 2, at, { type: 'sine', peak: 0.014, attack: 0.008, length: 1.1 });
      }
      nextBar += BAR;
      bar += 1;
    }
  }

  function fadeTo(value, seconds) {
    const now = context.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(master.gain.value, now);
    master.gain.linearRampToValueAtTime(value, now + seconds);
  }

  return {
    async play() {
      clearTimeout(suspendTimer);
      await context.resume();
      nextBar = Math.max(nextBar, context.currentTime + 0.1);
      clearInterval(scheduler);
      schedule();
      scheduler = setInterval(schedule, 400);
      fadeTo(volume * 1.6, 1.5);
    },
    pause() {
      clearInterval(scheduler);
      fadeTo(0, 0.5);
      suspendTimer = setTimeout(() => context.suspend(), 600);
    },
  };
}

function createTrack(src, volume) {
  const audio = new Audio(src);
  audio.loop = true;
  audio.volume = volume;
  return { play: () => audio.play(), pause: () => audio.pause() };
}

/**
 * Wires up every [data-music] button. Nothing plays until one is pressed.
 * `hush(true)` silences the music while the video is speaking.
 */
export function initMusic() {
  const buttons = $$('[data-music]');
  const { src, volume } = config.music;
  let player = null;
  let playing = false;
  let hushed = false;

  function show(isPlaying) {
    playing = isPlaying;
    for (const button of buttons) {
      button.setAttribute('aria-pressed', String(isPlaying));
      const label = button.querySelector('[data-music-label]');
      if (label) label.textContent = isPlaying ? 'মিউজিক থামাও' : 'মৃদু মিউজিক চালাও';
    }
  }

  async function play() {
    show(true);
    try {
      player ??= src ? createTrack(src, volume) : createMusicBox(volume);
      await player.play();
    } catch (error) {
      // AbortError only means pause was pressed before playback began.
      if (error.name === 'AbortError') return;
      // A missing or unsupported track falls back to the music box.
      try {
        player = createMusicBox(volume);
        await player.play();
      } catch {
        show(false);
        return;
      }
    }
    if (!playing || hushed) player.pause();
  }

  function toggle() {
    if (playing) {
      show(false);
      player?.pause();
    } else play();
  }

  buttons.forEach((button) => button.addEventListener('click', toggle));

  // Don't keep singing from a pocket: pause with the tab, resume on return.
  document.addEventListener('visibilitychange', () => {
    if (!playing || !player || hushed) return;
    if (document.hidden) player.pause();
    else player.play().catch(() => show(false));
  });

  return {
    hush(value) {
      hushed = value;
      if (!playing || !player) return;
      if (value) player.pause();
      else if (!document.hidden) player.play().catch(() => show(false));
    },
  };
}
