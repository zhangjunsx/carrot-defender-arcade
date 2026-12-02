// Short WebAudio beeps, no audio files: the context is made lazily on the
// first sound (a browser needs a user gesture first), and every call is
// guarded, so a game with sound off or no audio device just plays silent.

export function createAudio() {
  let context = null;

  function tone(freq, seconds, type, volume, slideTo) {
    try {
      context = context ?? new (window.AudioContext || window.webkitAudioContext)();
      if (context.state === 'suspended') void context.resume();
      const osc = context.createOscillator();
      const gain = context.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, context.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, context.currentTime + seconds);
      gain.gain.setValueAtTime(volume, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + seconds);
      osc.connect(gain);
      gain.connect(context.destination);
      osc.start();
      osc.stop(context.currentTime + seconds);
    } catch {
      // No audio here: the game goes on without it.
    }
  }

  return {
    /** A pea-shooter pop. */
    shoot() {
      tone(980, 0.06, 'square', 0.03);
    },
    /** A pest pops: higher for a mite, lower for a beetle. */
    kill(kind) {
      if (kind === 'beetle') tone(300, 0.14, 'triangle', 0.06, 180);
      else if (kind === 'mite') tone(760, 0.07, 'triangle', 0.05);
      else tone(520, 0.09, 'triangle', 0.05);
    },
    /** The carrot takes a hit. */
    hit() {
      tone(150, 0.28, 'sawtooth', 0.07, 70);
    },
    /** A new wave starts. */
    wave() {
      tone(660, 0.1, 'triangle', 0.05, 990);
    },
    /** Game over: a low two-note fall. */
    over() {
      tone(220, 0.35, 'sawtooth', 0.06, 110);
      setTimeout(() => tone(160, 0.4, 'sawtooth', 0.05, 80), 160);
    },
  };
}

/** The same shape with no sound at all, for the screenshot scenes. */
export function silentAudio() {
  const noop = () => {};
  return { shoot: noop, kill: noop, hit: noop, wave: noop, over: noop };
}
