// Sound, synthesised with WebAudio — no audio files. A soft thrust hum, a scan
// tick, a discovery chime, a thud, an alarm. Mute lives here too.
export function createAudio() {
  let ctx = null;
  let muted = false;
  let hum = null;

  function ensure() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, gain, when = 0) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const t = c.currentTime + when;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g);
    g.connect(c.destination);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  return {
    unlock() {
      ensure();
    },
    setMuted(value) {
      muted = value;
      if (muted) this.stopHum();
    },
    isMuted() {
      return muted;
    },
    startHum() {
      if (muted) return;
      const c = ensure();
      if (!c || hum) return;
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(55, c.currentTime);
      g.gain.setValueAtTime(0.03, c.currentTime);
      const f = c.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(220, c.currentTime);
      o.connect(f);
      f.connect(g);
      g.connect(c.destination);
      o.start();
      hum = { o, g };
    },
    stopHum() {
      if (!hum) return;
      try {
        hum.g.gain.setValueAtTime(0.0001, ctx.currentTime);
        hum.o.stop(ctx.currentTime + 0.05);
      } catch {
        // Already stopped.
      }
      hum = null;
    },
    tick() {
      tone(880, 0.05, 'sine', 0.05);
    },
    discovery() {
      tone(523, 0.18, 'sine', 0.09);
      tone(784, 0.22, 'sine', 0.09, 0.09);
      tone(1047, 0.3, 'sine', 0.07, 0.18);
    },
    feat() {
      tone(392, 0.15, 'triangle', 0.08);
      tone(587, 0.2, 'triangle', 0.08, 0.08);
    },
    thud() {
      tone(90, 0.25, 'sine', 0.14);
    },
    alarm() {
      tone(660, 0.12, 'square', 0.05);
      tone(660, 0.12, 'square', 0.05, 0.18);
    },
    dock() {
      tone(330, 0.15, 'sine', 0.07);
      tone(440, 0.2, 'sine', 0.07, 0.1);
    },
  };
}
