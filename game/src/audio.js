// Tiny WebAudio sound effects, synthesised on the spot: no audio files, no network.
// Everything is guarded: a browser with no audio (or a shot render, which never
// enables sound) simply stays silent.

export function createAudio() {
  let context = null;

  function ensure() {
    if (context !== null) return context;
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    } catch {
      return null;
    }
    return context;
  }

  function tone(start, end, duration, type, volume) {
    const ctx = ensure();
    if (ctx === null || ctx.state === 'suspended') return;
    try {
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      const now = ctx.currentTime;
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(start, now);
      oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, end), now + duration);
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      oscillator.connect(gain).connect(ctx.destination);
      oscillator.start(now);
      oscillator.stop(now + duration);
    } catch {
      // Sound is garnish: a failure here must never break the game.
    }
  }

  return {
    /** Call once from a user gesture so the browser lets audio play. */
    unlock() {
      const ctx = ensure();
      if (ctx !== null && ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    jump() {
      tone(320, 620, 0.14, 'sine', 0.12);
    },
    slide() {
      tone(300, 140, 0.12, 'triangle', 0.08);
    },
    pickup() {
      tone(880, 1320, 0.1, 'sine', 0.1);
    },
    stumble() {
      tone(220, 70, 0.3, 'sawtooth', 0.14);
    },
    caught() {
      tone(392, 98, 0.7, 'sawtooth', 0.14);
    },
    escaped() {
      tone(523, 523, 0.12, 'sine', 0.12);
      window.setTimeout(() => tone(659, 659, 0.12, 'sine', 0.12), 130);
      window.setTimeout(() => tone(784, 1046, 0.3, 'sine', 0.14), 260);
    },
  };
}
