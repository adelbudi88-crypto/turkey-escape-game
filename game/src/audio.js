// All sound is synthesized live with WebAudio: gobbles, chimes, thuds,
// shouts and a little banjo-ish music loop. No audio files, no network.
export function createAudio() {
  let context = null;
  let muted = false;
  let musicStep = 0;
  let musicTimer = 0;

  /** The notes of the loop, in Hz: a cheerful farmyard lope in C major. A 0 is a rest. */
  const MELODY = [262, 330, 392, 330, 294, 330, 392, 523, 392, 330, 294, 0];

  function ensure() {
    if (!context) {
      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        context = new AudioContext();
      } catch {
        context = null;
      }
    }
    if (context && context.state === 'suspended') context.resume();
    return context;
  }

  function tone(freq, seconds, type, gainValue, slideTo) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + seconds);
    gain.gain.setValueAtTime(gainValue || 0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + seconds);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
    gobble() {
      tone(320, 0.09, 'square', 0.1, 180);
      setTimeout(() => tone(420, 0.09, 'square', 0.1, 200), 90);
      setTimeout(() => tone(360, 0.12, 'square', 0.1, 160), 180);
    },
    chime(golden) {
      tone(golden ? 880 : 660, 0.14, 'sine', 0.12);
      setTimeout(() => tone(golden ? 1320 : 990, 0.18, 'sine', 0.1), 70);
    },
    thud() {
      tone(140, 0.16, 'triangle', 0.2, 60);
    },
    knifeWhistle() {
      tone(1200, 0.22, 'sine', 0.06, 500);
    },
    shout() {
      tone(220, 0.2, 'sawtooth', 0.12, 110);
      setTimeout(() => tone(180, 0.22, 'sawtooth', 0.12, 90), 120);
    },
    fanfare() {
      [523, 659, 784, 1046].forEach((freq, index) => {
        setTimeout(() => tone(freq, 0.3, 'triangle', 0.14), index * 110);
      });
    },
    /** Advance the music loop; call once per frame with the frame time. */
    music(dt, playing) {
      if (muted || !playing) return;
      musicTimer += dt;
      if (musicTimer < 0.24) return;
      musicTimer = 0;
      const note = MELODY[musicStep % MELODY.length];
      if (note > 0) {
        tone(note, 0.2, 'triangle', 0.045);
        if (musicStep % 4 === 0) tone(note / 2, 0.3, 'sine', 0.06);
      }
      musicStep += 1;
    },
  };
}
