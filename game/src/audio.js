// audio.js — all sound is synthesised WebAudio oscillators. No audio files,
// no network. A tiny bass/arpeggio loop runs under play (mutable with M).
export function createAudio() {
  let ctx = null;
  let muted = false;
  let musicTimer = null;
  let musicStep = 0;
  const bassLine = [55, 0, 55, 65.41, 55, 0, 49, 58.27]; // A1 C2 G1 Bb1 — slow ember pulse
  const arpLine = [220, 261.63, 329.63, 440, 329.63, 261.63];

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const t = c.currentTime;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(c.destination);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  function startMusic() {
    if (musicTimer || muted) return;
    ensure();
    musicTimer = setInterval(() => {
      if (muted || !ctx) return;
      const step = musicStep++;
      const bass = bassLine[step % bassLine.length];
      if (bass) tone(bass, 0.42, 'triangle', 0.05);
      if (step % 2 === 0) {
        const arp = arpLine[(step / 2) % arpLine.length];
        tone(arp, 0.16, 'sine', 0.022);
      }
    }, 300);
  }

  function stopMusic() {
    if (musicTimer) {
      clearInterval(musicTimer);
      musicTimer = null;
    }
  }

  return {
    unlock() {
      ensure();
    },
    setMuted(m) {
      muted = m;
      if (m) stopMusic();
    },
    isMuted() {
      return muted;
    },
    startMusic,
    stopMusic,
    dashWhoosh() {
      tone(900, 0.16, 'sawtooth', 0.07, 180);
    },
    burnPop(chain) {
      // The pitch climbs with the chain — the player hears the multiplier rise.
      const base = 300 + Math.min(chain, 8) * 55;
      tone(base, 0.14, 'square', 0.09, base * 2.2);
      tone(base * 2, 0.1, 'sine', 0.05);
    },
    hitThud() {
      tone(140, 0.25, 'sawtooth', 0.12, 55);
    },
    grazeTick() {
      tone(1200, 0.05, 'sine', 0.04);
    },
    pickupChime() {
      tone(660, 0.12, 'sine', 0.08);
      setTimeout(() => tone(990, 0.16, 'sine', 0.08), 90);
    },
    bossHorn() {
      tone(98, 0.5, 'sawtooth', 0.1, 65);
      tone(147, 0.5, 'sawtooth', 0.06, 98);
    },
    bossHit() {
      tone(220, 0.2, 'square', 0.1, 90);
    },
    telegraphBeep() {
      tone(880, 0.08, 'sine', 0.045);
    },
    waveClear() {
      [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.18, 'sine', 0.07), i * 110));
    },
    gameOverSting() {
      [392, 311, 233, 175].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'triangle', 0.08), i * 180));
    },
  };
}
