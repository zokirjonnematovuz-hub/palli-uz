// palli — yozish o‘yinlari uchun qisqa ovozlar (fayl yo‘q, brauzerning o‘zida yasaladi).
// key — harf bosildi, buzz — xato harf, ding(step) — so‘z to‘g‘ri tugadi (ketma-ketlikda balandlashadi),
// fanfare — o‘yin tugadi. Hammasi 0,1–0,4 soniya va past ovozda.

export function makeSounds() {
  let ctx = null;
  let lastBuzz = 0;
  const ac = () => {
    try {
      if (!ctx) {
        const C = window.AudioContext || window.webkitAudioContext;
        if (!C) return null;
        ctx = new C();
      }
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return ctx;
    } catch {
      return null;
    }
  };
  const env = (g, t, a, peak, d) => {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  };
  const tone = (c, t, { type = 'sine', f, f2, a = 0.005, peak = 0.2, d = 0.12 }) => {
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + a + d);
    env(g, t, a, peak, d);
    o.connect(g).connect(c.destination);
    o.start(t);
    o.stop(t + a + d + 0.03);
  };
  return {
    unlock: ac,
    // Mexanik klaviatura «chiq»i: qisqa shovqin + filtr
    key(kind = 'key') {
      const c = ac();
      if (!c) return;
      const t = c.currentTime;
      const len = 0.03;
      const buf = c.createBuffer(1, Math.floor(c.sampleRate * len), c.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
      const src = c.createBufferSource();
      src.buffer = buf;
      const f = c.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = kind === 'space' ? 900 : 2200 + Math.random() * 600;
      f.Q.value = 1.2;
      const g = c.createGain();
      g.gain.setValueAtTime(kind === 'space' ? 0.45 : 0.3, t);
      src.connect(f).connect(g).connect(c.destination);
      src.start(t);
    },
    // Xato: past «bzzt» (ikki xil to‘lqin bir-biriga ishqalanadi). Bosib turilganda quloqni charchatmasligi uchun 140 ms tanaffus
    buzz(times = 1) {
      const c = ac();
      if (!c) return;
      const now = performance.now();
      if (times === 1 && now - lastBuzz < 140) return;
      lastBuzz = now;
      for (let k = 0; k < times; k++) {
        const t = c.currentTime + k * 0.13;
        const g = c.createGain();
        const lp = c.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 900;
        env(g, t, 0.006, 0.2, 0.1);
        for (const [type, f] of [['square', 110], ['sawtooth', 116]]) {
          const o = c.createOscillator();
          o.type = type;
          o.frequency.setValueAtTime(f, t);
          o.connect(lp);
          o.start(t);
          o.stop(t + 0.13);
        }
        lp.connect(g).connect(c.destination);
      }
    },
    // So‘z to‘g‘ri: «ding». step — ketma-ket to‘g‘ri so‘zlar soni, har biri yarim pog‘ona baland (8 tagacha)
    ding(step = 0) {
      const c = ac();
      if (!c) return;
      const t = c.currentTime;
      const f = 1046.5 * Math.pow(2, Math.min(step, 8) / 12);
      tone(c, t, { f, peak: 0.13, d: 0.18 });
      tone(c, t, { f: f * 2, peak: 0.04, d: 0.1 });
    },
    // O‘yin tugadi: 3 notali qisqa kuy (do–mi–sol)
    fanfare() {
      const c = ac();
      if (!c) return;
      const t = c.currentTime;
      [523.25, 659.25, 783.99].forEach((f, i) => tone(c, t + i * 0.11, { type: 'triangle', f, peak: 0.18, d: i === 2 ? 0.32 : 0.12 }));
    },
  };
}
