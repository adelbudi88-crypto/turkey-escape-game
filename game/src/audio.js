// Gobble Run — all sound is synthesized live with WebAudio: no audio
// files, no network. A tiny gobble, jump blip, corn chime, hit thud, farmer
// shout and a soft autumn music loop. Audio starts only after a user
// gesture, so the title screen stays silent until the player presses a key.
export function createAudio() {
  let context = null;
  let muted = false;
  let musicTimer = null;
  let musicStep = 0;
  const MELODY = [392, 440, 523, 440, 587, 523, 440, 330];

  function ensure() {
    if (context) return context;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      context = new AudioContext();
    } catch {
      context = null;
    }
    return context;
  }

  function tone(freq, seconds, type, gainValue, when = 0) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx) return;
    const start = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(gainValue, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + seconds + 0.05);
  }

  function gobble() {
    // Three quick descending-then-rising clucks: the closest a synth gets
    // to a turkey announcing that dinner is cancelled.
    tone(220, 0.09, 'square', 0.12);
    tone(180, 0.09, 'square', 0.12, 0.09);
    tone(240, 0.12, 'square', 0.12, 0.18);
  }

  function startMusic() {
    if (musicTimer !== null || muted) return;
    musicTimer = window.setInterval(() => {
      if (muted) return;
      const note = MELODY[musicStep % MELODY.length];
      tone(note, 0.34, 'triangle', 0.045);
      if (musicStep % 2 === 0) tone(note / 2, 0.34, 'sine', 0.05);
      musicStep += 1;
    }, 340);
  }

  return {
    unlock() {
      ensure();
      if (context && context.state === 'suspended') context.resume().catch(() => {});
      startMusic();
    },
    toggleMute() {
      muted = !muted;
      if (muted && musicTimer !== null) {
        window.clearInterval(musicTimer);
        musicTimer = null;
      } else if (!muted) startMusic();
      return muted;
    },
    isMuted() {
      return muted;
    },
    jump() {
      tone(320, 0.14, 'sine', 0.1);
      tone(520, 0.12, 'sine', 0.08, 0.05);
    },
    corn() {
      tone(880, 0.1, 'sine', 0.09);
      tone(1318, 0.14, 'sine', 0.07, 0.06);
    },
    golden() {
      tone(880, 0.1, 'sine', 0.1);
      tone(1108, 0.1, 'sine', 0.1, 0.07);
      tone(1318, 0.18, 'sine', 0.1, 0.14);
    },
    hit() {
      tone(110, 0.22, 'sawtooth', 0.16);
      tone(70, 0.28, 'sawtooth', 0.14, 0.05);
    },
    dash() {
      tone(500, 0.1, 'sawtooth', 0.06);
      tone(760, 0.14, 'sawtooth', 0.06, 0.06);
    },
    shout() {
      tone(160, 0.16, 'square', 0.1);
      tone(130, 0.2, 'square', 0.1, 0.14);
    },
    hide() {
      tone(660, 0.08, 'sine', 0.06);
      tone(440, 0.12, 'sine', 0.06, 0.07);
    },
    leg() {
      gobble();
      tone(523, 0.16, 'triangle', 0.09, 0.2);
      tone(659, 0.2, 'triangle', 0.09, 0.34);
    },
    escape() {
      [523, 659, 784, 1046].forEach((freq, i) => tone(freq, 0.3, 'triangle', 0.1, i * 0.14));
    },
    caught() {
      [392, 330, 262, 196].forEach((freq, i) => tone(freq, 0.3, 'sawtooth', 0.09, i * 0.16));
    },
  };
}
