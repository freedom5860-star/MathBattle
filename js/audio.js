(function (root) {
  'use strict';

  // Sound manager: SE and BGM have separate channels so BGM can be added
  // later without changing battle code. Stage 1 intentionally has no BGM.
  let context = null;
  let masterGain = null;
  let seGain = null;
  let bgmGain = null;
  let enabled = true;

  function ensureContext() {
    if (context) {
      if (context.state === 'suspended') context.resume();
      return context;
    }
    const AudioCtor = root.AudioContext || root.webkitAudioContext;
    if (!AudioCtor) return null;
    context = new AudioCtor();
    masterGain = context.createGain();
    masterGain.gain.value = 0.9;
    masterGain.connect(context.destination);
    seGain = context.createGain();
    seGain.gain.value = 0.8;
    seGain.connect(masterGain);
    bgmGain = context.createGain();
    bgmGain.gain.value = 0.35;
    bgmGain.connect(masterGain);
    return context;
  }

  function tone(options) {
    if (!enabled) return;
    const ctx = ensureContext();
    if (!ctx) return;
    const start = ctx.currentTime + (options.delay || 0);
    const duration = options.duration || 0.16;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = options.type || 'sine';
    oscillator.frequency.setValueAtTime(options.frequency || 660, start);
    if (options.endFrequency) {
      oscillator.frequency.exponentialRampToValueAtTime(Math.max(30, options.endFrequency), start + duration);
    }
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(options.volume || 0.16, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain);
    gain.connect(seGain);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.03);
  }

  function noise(options) {
    if (!enabled) return;
    const ctx = ensureContext();
    if (!ctx) return;
    const duration = options.duration || 0.3;
    const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * duration), ctx.sampleRate);
    const channel = buffer.getChannelData(0);
    for (let i = 0; i < channel.length; i += 1) {
      channel[i] = (Math.random() * 2 - 1) * (1 - i / channel.length);
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = options.filterType || 'bandpass';
    filter.frequency.setValueAtTime(options.frequency || 900, ctx.currentTime);
    if (options.endFrequency) {
      filter.frequency.exponentialRampToValueAtTime(options.endFrequency, ctx.currentTime + duration);
    }
    const gain = ctx.createGain();
    gain.gain.value = options.volume || 0.12;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(seGain);
    source.start();
  }

  const api = {
    setEnabled(value) {
      enabled = value !== false;
      if (enabled) ensureContext();
    },
    unlock() {
      if (enabled) ensureContext();
    },
    click() { tone({ frequency: 620, endFrequency: 760, duration: 0.08, volume: 0.08, type: 'triangle' }); },
    correct(combo) {
      // Pitch rises with combo as a reward, never with elapsed time.
      const step = Math.min(combo || 1, 15);
      const base = 523 * Math.pow(2, (step - 1) / 12);
      tone({ frequency: base, duration: 0.14, volume: 0.14, type: 'triangle' });
      tone({ frequency: base * 1.5, duration: 0.16, delay: 0.055, volume: 0.1, type: 'sine' });
    },
    miss() {
      tone({ frequency: 330, endFrequency: 262, duration: 0.24, volume: 0.09, type: 'sine' });
    },
    attack(weaponId) {
      if (weaponId === 'thunder_hammer') {
        noise({ duration: 0.34, frequency: 2400, endFrequency: 180, volume: 0.16, filterType: 'highpass' });
        tone({ frequency: 180, endFrequency: 55, duration: 0.34, volume: 0.2, type: 'sawtooth' });
      } else {
        noise({ duration: 0.38, frequency: 500, endFrequency: 2200, volume: 0.14 });
        tone({ frequency: 392, endFrequency: 784, duration: 0.3, volume: 0.1, type: 'triangle' });
      }
    },
    victory() {
      [523, 659, 784, 1047].forEach((frequency, index) => {
        tone({ frequency, duration: 0.22, delay: index * 0.11, volume: 0.14, type: 'triangle' });
      });
    },
    levelUp() {
      [659, 784, 988, 1319].forEach((frequency, index) => {
        tone({ frequency, duration: 0.24, delay: index * 0.09, volume: 0.14, type: 'sine' });
      });
    },
    enhance() {
      noise({ duration: 0.22, frequency: 1600, endFrequency: 3200, volume: 0.08 });
      tone({ frequency: 880, endFrequency: 1320, duration: 0.28, volume: 0.12, type: 'triangle' });
    },
    // Future BGM hooks. Stage 1 keeps these as no-ops by design.
    startBgm() { return false; },
    stopBgm() { return false; },
    get bgmGain() { return bgmGain; }
  };

  root.ComboAudio = api;
})(typeof self !== 'undefined' ? self : this);
