/* ═══════════════════════════════════════════════════════════════
 * Frog-Fu: Shinjuku Showdown — Procedural Web Audio Synthesizer & Mixer
 *  - Synthesized SFX + dynamic lowpass/gain mixing (zero external audio assets)
 *  - iOS Safari support: tap resume + silent buffer unlock + audioSession='playback'
 * ═══════════════════════════════════════════════════════════════ */
(() => {
  'use strict';

  const VER = '?v=20261127f';
  const BGM_URLS = {
    gojo: '',
    sukuna: ''
  };
  const BGM_TITLES = {
    gojo: 'Synth Blue',
    sukuna: 'Synth Crimson'
  };
  const VO_URLS = {
    gojoBlue:  '',
    gojoRed:   '',
    gojoP2:    '',
    gojoPFull: '',
    gojoVoid:  '',
    sukDism:   '',
    sukFuga:   '',
    sukShrine: ''
  };

  let ctx = null;
  let masterGain = null;
  let sfxGain = null;
  let voGain = null;
  let bgmFilter = null;
  let bgmGain = null;
  let noiseBuf = null;

  let muted = false;
  let vibEnabled = true;
  let unlocked = false;
  let gamePaused = false;

  // Decode cache: key -> AudioBuffer | null (null falls back to synth SFX)
  const bgmBufs = {};
  const voBufs = {};
  const inflight = new Map();

  // BGM state
  let bgmNode = null;
  let currentBgmSide = null;
  let defaultBgmSide = 'gojo';
  let bgmMode = 'normal'; // 'normal' | 'domain' | 'duck' | 'silent' | 'paused'
  let bgmStatusCb = null;

  // Per-side exclusive voice channel
  const activeVoBySide = { gojo: null, sukuna: null };
  const voGenBySide = { gojo: 0, sukuna: 0 };

  function trySetPlaybackSession() {
    try {
      if (navigator.audioSession && navigator.audioSession.type !== 'playback') {
        navigator.audioSession.type = 'playback';
      }
    } catch (_) {}
  }

  function ensureContext() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    trySetPlaybackSession();
    ctx = new AC();

    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -10;
    comp.knee.value = 18;
    comp.ratio.value = 4;
    comp.attack.value = 0.005;
    comp.release.value = 0.15;

    masterGain = ctx.createGain();
    masterGain.gain.value = muted ? 0 : 0.72;

    sfxGain = ctx.createGain();
    sfxGain.gain.value = 0.95;

    voGain = ctx.createGain();
    voGain.gain.value = 1.05;

    bgmFilter = ctx.createBiquadFilter();
    bgmFilter.type = 'lowpass';
    bgmFilter.frequency.value = 20000;
    bgmFilter.Q.value = 0.7;

    bgmGain = ctx.createGain();
    bgmGain.gain.value = 0.32;

    bgmFilter.connect(bgmGain);
    bgmGain.connect(masterGain);
    sfxGain.connect(masterGain);
    voGain.connect(masterGain);
    masterGain.connect(comp);
    comp.connect(ctx.destination);
    return ctx;
  }

  function unlock() {
    if (gamePaused) return;
    const c = ensureContext();
    if (!c) return;
    trySetPlaybackSession();
    if (c.state === 'suspended' || c.state === 'interrupted') {
      c.resume().catch(() => {});
    }
    if (!unlocked) {
      unlocked = true;
      try {
        const b = c.createBuffer(1, 1, 22050);
        const s = c.createBufferSource();
        s.buffer = b;
        s.connect(c.destination);
        s.start(0);
      } catch (_) {}
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (!ctx || gamePaused) return;
    if (!document.hidden && (ctx.state === 'suspended' || ctx.state === 'interrupted')) {
      trySetPlaybackSession();
      ctx.resume().catch(() => {});
    }
  });
  window.addEventListener('pointerdown', () => {
    if (!gamePaused && ctx && (ctx.state === 'suspended' || ctx.state === 'interrupted')) {
      ctx.resume().catch(() => {});
    }
  }, { passive: true });
  window.addEventListener('keydown', () => {
    if (!ctx || !unlocked || ctx.state === 'suspended' || ctx.state === 'interrupted') {
      unlock();
    }
  }, { passive: true });

  function decodeBuffer(url, store, key) {
    if (store[key] !== undefined) return Promise.resolve(store[key]);
    if (inflight.has(url)) return inflight.get(url);
    const c = ensureContext();
    if (!c) { store[key] = null; return Promise.resolve(null); }
    const p = fetch(url)
      .then(r => (r.ok ? r.arrayBuffer() : Promise.reject(new Error('HTTP ' + r.status))))
      .then(ab => new Promise(resolve => {
        try {
          const ret = c.decodeAudioData(ab, buf => resolve(buf), () => resolve(null));
          if (ret && typeof ret.then === 'function') ret.then(resolve, () => resolve(null));
        } catch (_) { resolve(null); }
      }))
      .catch(() => null)
      .then(buf => {
        store[key] = buf;
        inflight.delete(url);
        return buf;
      });
    inflight.set(url, p);
    return p;
  }

  // Prewarm audio context on demand
  function preloadForMatch(p1Side) {
    ensureContext();
    const other = p1Side === 'gojo' ? 'sukuna' : 'gojo';
    decodeBuffer(BGM_URLS[p1Side], bgmBufs, p1Side);
    const priorityVo = p1Side === 'gojo'
      ? ['gojoBlue', 'gojoRed', 'gojoP2', 'gojoVoid', 'gojoPFull']
      : ['sukDism', 'sukFuga', 'sukShrine'];
    const secondaryVo = Object.keys(VO_URLS).filter(k => !priorityVo.includes(k));
    priorityVo.forEach(k => decodeBuffer(VO_URLS[k], voBufs, k));
    setTimeout(() => {
      decodeBuffer(BGM_URLS[other], bgmBufs, other);
      secondaryVo.forEach(k => decodeBuffer(VO_URLS[k], voBufs, k));
    }, 600);
  }

  function notifyBgmStatus(side, mode) {
    if (bgmStatusCb) {
      bgmStatusCb({
        side: side || defaultBgmSide,
        title: BGM_TITLES[side || defaultBgmSide] || 'Synth Blue',
        mode
      });
    }
  }

  function stopBgmNode() {
    if (bgmNode) {
      try { bgmNode.stop(); } catch (_) {}
      try { bgmNode.disconnect(); } catch (_) {}
      bgmNode = null;
    }
  }

  function targetBgmLevel(mode) {
    if (mode === 'silent' || mode === 'paused') return 0.0001;
    if (mode === 'duck') return 0.12;
    if (mode === 'domain') return 0.42; // Domain clash swell
    return 0.32;
  }

  function startBgmLoop(side, isDomain = false) {
    const c = ensureContext();
    if (!c) return;
    currentBgmSide = side;
    bgmMode = isDomain ? 'domain' : 'normal';
    if (bgmBufs[side]) startReadyBgm();
    else {
      decodeBuffer(BGM_URLS[side], bgmBufs, side).then(startReadyBgm);
      notifyBgmStatus(side, bgmMode);
    }
  }

  function startReadyBgm() {
    const side = currentBgmSide;
    const buf = bgmBufs[side];
    if (!buf || gamePaused || bgmNode?.buffer === buf) return;
    stopBgmNode();
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    src.connect(bgmFilter);
    const now = ctx.currentTime;
    bgmFilter.frequency.cancelScheduledValues(now);
    bgmFilter.frequency.setTargetAtTime(bgmMode === 'duck' ? 900 : 20000, now, 0.08);
    bgmGain.gain.cancelScheduledValues(now);
    bgmGain.gain.setValueAtTime(0.0001, now);
    bgmGain.gain.linearRampToValueAtTime(targetBgmLevel(bgmMode), now + (bgmMode === 'domain' ? 0.14 : 0.35));
    try { src.start(0); } catch (_) {}
    bgmNode = src;
    notifyBgmStatus(side, bgmMode);
  }

  function startMatchBgm(p1Side) {
    defaultBgmSide = p1Side;
    startBgmLoop(p1Side, false);
  }

  function hijackBgmForDomain(ownerSide) {
    if (currentBgmSide === ownerSide && bgmNode) {
      setBgmMode('domain');
      return;
    }
    startBgmLoop(ownerSide, true);
  }

  function restoreMatchBgm() {
    if (currentBgmSide !== defaultBgmSide) {
      startBgmLoop(defaultBgmSide, false);
    } else {
      setBgmMode('normal');
    }
  }

  function setBgmMode(mode) {
    bgmMode = mode;
    if (!ctx || !bgmGain || !bgmFilter) {
      notifyBgmStatus(currentBgmSide, mode);
      return;
    }
    const now = ctx.currentTime;
    bgmGain.gain.cancelScheduledValues(now);
    bgmFilter.frequency.cancelScheduledValues(now);
    if (mode === 'silent') {
      bgmGain.gain.setValueAtTime(0.0001, now);
    } else if (mode === 'paused') {
      bgmGain.gain.setTargetAtTime(0.0001, now, 0.05);
    } else if (mode === 'duck') {
      bgmFilter.frequency.setTargetAtTime(900, now, 0.08);
      bgmGain.gain.setTargetAtTime(targetBgmLevel('duck'), now, 0.08);
    } else if (mode === 'domain') {
      bgmFilter.frequency.setTargetAtTime(20000, now, 0.04);
      bgmGain.gain.setTargetAtTime(targetBgmLevel('domain'), now, 0.04);
    } else {
      bgmFilter.frequency.setTargetAtTime(20000, now, 0.12);
      bgmGain.gain.setTargetAtTime(targetBgmLevel('normal'), now, 0.12);
    }
    notifyBgmStatus(currentBgmSide, mode);
  }

  function setGamePaused(value) {
    if (gamePaused === value) return;
    gamePaused = value;
    if (ctx) {
      if (value) ctx.suspend().catch(() => {});
      else {
        ctx.resume().catch(() => {});
        startReadyBgm();
      }
    }
    notifyBgmStatus(currentBgmSide, value ? 'paused' : bgmMode);
  }

  function stopBgm() {
    stopBgmNode();
    currentBgmSide = null;
    bgmMode = 'paused';
  }

  // Skill voice cue (falls back to synth SFX when empty)
  function stopVo(side) {
    if (!side) { stopVo('gojo'); stopVo('sukuna'); return; }
    voGenBySide[side]++;
    const cur = activeVoBySide[side];
    if (cur) {
      try { cur.stop(); } catch (_) {}
      try { cur.disconnect(); } catch (_) {}
      activeVoBySide[side] = null;
    }
  }

  function startVoBuffer(side, buf, vol) {
    stopVo(side);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const g = ctx.createGain();
    g.gain.value = vol;
    src.connect(g);
    g.connect(voGain);
    activeVoBySide[side] = src;
    src.onended = () => {
      if (activeVoBySide[side] === src) activeVoBySide[side] = null;
    };
    try { src.start(0); return true; } catch (_) { return false; }
  }

  function playVo(side, key, vol = 1.0, playWhenReady = false) {
    if (muted || !ctx || ctx.state !== 'running') return false;
    const buf = voBufs[key];
    if (!buf) {
      if (VO_URLS[key] && voBufs[key] === undefined) {
        const gen = voGenBySide[side];
        decodeBuffer(VO_URLS[key], voBufs, key).then(b => {
          if (playWhenReady && b && !muted && ctx && (gamePaused || ctx.state === 'running') && voGenBySide[side] === gen && !activeVoBySide[side]) {
            startVoBuffer(side, b, vol);
          }
        });
      }
      return false;
    }
    return startVoBuffer(side, buf, vol);
  }

  // ── Web Audio Synthesized SFX ──
  const sfxOk = () => !!(ctx && sfxGain && !muted && ctx.state === 'running');
  function getNoise() {
    if (!noiseBuf && ctx) {
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    return noiseBuf;
  }
  function osc(f1, f2, dur, type = 'sine', vol = 0.25, delay = 0) {
    if (!sfxOk()) return;
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f1, t);
    if (f2 !== f1) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(sfxGain);
    o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, freq, type = 'bandpass', vol = 0.25, q = 1.2, delay = 0) {
    if (!sfxOk()) return;
    const t = ctx.currentTime + delay;
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = getNoise();
    f.type = type; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(sfxGain);
    s.start(t); s.stop(t + dur + 0.02);
  }

  const sfxLast = {};
  const throttled = (name, fn) => () => {
    const now = performance.now();
    if (sfxLast[name] && now - sfxLast[name] < 40) return;
    sfxLast[name] = now;
    fn();
  };

  const SFX = {
    whoosh: throttled('whoosh', () => { noise(0.09, 1650, 'bandpass', 0.28, 1.3); osc(240, 95, 0.07, 'sine', 0.14); }),
    clawSwing: throttled('clawSwing', () => { noise(0.09, 3200, 'highpass', 0.26, 1.2); osc(520, 190, 0.08, 'sawtooth', 0.14); }),
    punch: throttled('punch', () => { osc(180, 48, 0.12, 'triangle', 0.56); osc(95, 36, 0.11, 'sine', 0.42); noise(0.075, 1600, 'bandpass', 0.42, 1.1); }),
    slashHit: throttled('slashHit', () => { osc(420, 110, 0.11, 'sawtooth', 0.34); osc(140, 48, 0.10, 'triangle', 0.38); noise(0.085, 3400, 'highpass', 0.44, 1.0); }),
    heavy: throttled('heavy', () => { osc(125, 36, 0.21, 'triangle', 0.66); osc(78, 28, 0.19, 'sine', 0.48); noise(0.14, 920, 'lowpass', 0.52); noise(0.08, 2400, 'bandpass', 0.28, 1.2); }),
    slash: throttled('slash', () => { osc(460, 125, 0.12, 'sawtooth', 0.30); noise(0.09, 3400, 'highpass', 0.36); }),
    dash: throttled('dash', () => { noise(0.12, 1850, 'bandpass', 0.16, 1.5); }),
    justDodge: () => { osc(1174, 1760, 0.16, 'sine', 0.28); osc(1760, 2349, 0.2, 'triangle', 0.16, 0.04); },
    parry: () => { osc(1320, 1760, 0.18, 'sine', 0.32); osc(880, 1320, 0.22, 'triangle', 0.18); },
    clashSpark: () => { osc(980, 520, 0.14, 'square', 0.22); noise(0.1, 3600, 'highpass', 0.32); },
    blue: () => { osc(240, 130, 0.3, 'sine', 0.28); osc(480, 320, 0.28, 'triangle', 0.15); },
    blueBreak: () => { osc(680, 180, 0.22, 'sawtooth', 0.28); noise(0.16, 2800, 'highpass', 0.35); },
    red: () => { osc(380, 90, 0.26, 'sawtooth', 0.32); noise(0.18, 900, 'lowpass', 0.3); },
    snap: () => { noise(0.045, 3800, 'bandpass', 0.48, 2.2); osc(1400, 420, 0.06, 'triangle', 0.32); },
    purple: () => { osc(95, 30, 1.15, 'sine', 0.72); osc(210, 50, 0.85, 'sawtooth', 0.34); noise(0.95, 500, 'lowpass', 0.56); noise(0.32, 3000, 'highpass', 0.22, 1, 0.05); },
    blackFlash: () => { osc(80, 28, 0.42, 'sawtooth', 0.62); osc(1150, 200, 0.26, 'square', 0.24); noise(0.18, 2600, 'bandpass', 0.46); noise(0.42, 280, 'lowpass', 0.42, 1, 0.04); },
    ring: () => { osc(1568, 1568, 0.12, 'sine', 0.18); },
    ringMiss: () => { osc(330, 220, 0.12, 'triangle', 0.14); },
    fire: () => { noise(0.45, 520, 'lowpass', 0.38); osc(180, 70, 0.38, 'sawtooth', 0.24); },
    bowDraw: () => { osc(160, 420, 0.22, 'sawtooth', 0.16); noise(0.2, 1200, 'bandpass', 0.18, 2); },
    wheel: () => { osc(720, 960, 0.07, 'square', 0.22); osc(520, 480, 0.12, 'triangle', 0.22, 0.06); },
    domain: () => { osc(98, 72, 1.1, 'sine', 0.52); osc(147, 145, 0.9, 'triangle', 0.26); noise(0.3, 1200, 'bandpass', 0.25); },
    crystal: () => { osc(1760, 1760, 0.38, 'sine', 0.18); osc(2640, 2640, 0.32, 'sine', 0.11, 0.03); },
    bell: () => { osc(196, 194, 1.1, 'sine', 0.34); osc(392, 389, 0.8, 'triangle', 0.18); osc(587, 582, 0.6, 'sine', 0.1); },
    waterDrop: () => { osc(920, 1480, 0.09, 'sine', 0.24); },
    inhale: () => { noise(0.48, 420, 'bandpass', 0.3, 0.8); osc(60, 190, 0.42, 'sine', 0.32); },
    stamp: throttled('stamp', () => { osc(92, 48, 0.12, 'triangle', 0.42); noise(0.05, 2000, 'bandpass', 0.18); }),
    boom: () => { osc(70, 26, 0.9, 'sine', 0.72); noise(0.7, 260, 'lowpass', 0.56); },
    glass: () => { for (let i = 0; i < 5; i++) { noise(0.12, 4000 + i * 900, 'highpass', 0.22, 1, i * 0.035); osc(2600 + i * 300, 1800, 0.1, 'triangle', 0.06, i * 0.035); } },
    drum: () => { osc(70, 38, 0.35, 'sine', 0.6); noise(0.12, 180, 'lowpass', 0.4); },
    razorIce: () => { noise(0.14, 6200, 'highpass', 0.45, 1.8); osc(3200, 920, 0.16, 'sine', 0.22); },
    flatline: () => { osc(52, 48, 1.1, 'sine', 0.45); },
    worldSlash: () => { osc(2400, 160, 0.45, 'sawtooth', 0.42); noise(0.26, 5200, 'highpass', 0.5); osc(60, 26, 0.7, 'sine', 0.56, 0.04); },
    wsLock: () => { osc(1800, 520, 0.14, 'sine', 0.14); osc(68, 175, 0.22, 'sine', 0.26); noise(0.20, 900, 'bandpass', 0.22, 1.4); },
    wsSever: () => { noise(0.18, 6600, 'highpass', 0.50, 1.8); osc(3400, 680, 0.20, 'sawtooth', 0.22); osc(95, 24, 0.58, 'sine', 0.58, 0.03); },
    tinnitus: () => { osc(4150, 3980, 1.55, 'sine', 0.045); osc(64, 38, 0.12, 'sine', 0.42); osc(60, 34, 0.16, 'sine', 0.34, 0.22); osc(50, 44, 1.35, 'sine', 0.36, 0.42); noise(1.5, 420, 'bandpass', 0.12, 2.2, 0.25); },
    wsBell: () => { osc(146.8, 145.6, 2.4, 'sine', 0.28); osc(293.6, 291.5, 2.1, 'triangle', 0.16, 0.01); osc(440, 437.5, 1.7, 'sine', 0.09, 0.02); osc(587, 584, 1.4, 'sine', 0.06, 0.03); osc(55, 49, 1.9, 'triangle', 0.18, 0.15); },
    wsSheath: () => { osc(76, 32, 0.42, 'sine', 0.64); noise(0.14, 220, 'lowpass', 0.42); osc(2640, 1760, 0.32, 'sine', 0.16, 0.06); },
    purpleChant: (idx = 0) => { const f = 82 + idx * 14; osc(f, f * 0.48, 0.34, 'sine', 0.26); noise(0.14, 1800 + idx * 350, 'bandpass', 0.14, 1.6); },
    purpleSingularity: () => { osc(110, 640, 1.35, 'sine', 0.16); noise(1.25, 1100, 'bandpass', 0.16, 2.0); },
    clashStart: () => { osc(115, 36, 0.72, 'sine', 0.65); osc(230, 82, 0.55, 'sawtooth', 0.28); noise(0.42, 1600, 'bandpass', 0.42, 1.2); osc(587, 582, 0.85, 'triangle', 0.16); },
    clashImpact: () => { osc(92, 26, 0.85, 'sine', 0.72); osc(320, 65, 0.45, 'sawtooth', 0.30); noise(0.55, 680, 'lowpass', 0.52); noise(0.22, 3800, 'highpass', 0.34); },
    clashHit: (intensity = 0, isVoid = true) => { osc(140 + intensity * 40, 48, 0.11, 'triangle', 0.44); osc((isVoid ? 620 : 420) + intensity * 320, (isVoid ? 980 : 250) + intensity * 240, 0.09, isVoid ? 'sine' : 'sawtooth', 0.22); noise(0.06, 3200, 'bandpass', 0.24, 1.6); },
    clashStrain: (crack = 0.5) => { osc(165 + crack * 170, 205 + crack * 220, 0.32, 'sawtooth', 0.13); noise(0.08, 4800 + crack * 1800, 'highpass', 0.24, 1.8); osc(2100 + crack * 900, 1400, 0.07, 'triangle', 0.12, 0.05); },
    clashTick: () => { osc(880, 660, 0.09, 'sine', 0.26); osc(90, 42, 0.12, 'triangle', 0.34); },
    clashBreak: () => { for (let i = 0; i < 7; i++) { noise(0.14, 3800 + i * 750, 'highpass', 0.24, 1.2, i * 0.032); osc(2400 + i * 260, 1500, 0.10, 'triangle', 0.07, i * 0.032); } osc(82, 24, 1.05, 'sine', 0.75); noise(0.85, 420, 'lowpass', 0.55); },
    charge: () => { osc(600, 2200, 0.5, 'sawtooth', 0.12); noise(0.5, 2000, 'bandpass', 0.14, 3); },
    mash: throttled('mash', () => { osc(260 + Math.random() * 80, 140, 0.06, 'square', 0.15); noise(0.04, 2400, 'bandpass', 0.15); }),
    heal: () => { osc(523, 784, 0.28, 'sine', 0.22); osc(659, 1046, 0.34, 'sine', 0.15, 0.08); },
    ko: () => { osc(120, 30, 1.2, 'sawtooth', 0.42); noise(1.0, 400, 'lowpass', 0.42); osc(880, 440, 0.6, 'sine', 0.12, 0.1); },
    win: () => { [523, 659, 784, 1046].forEach((f, i) => osc(f, f, i === 3 ? 0.5 : 0.18, 'triangle', 0.22, i * 0.08)); }
  };

  function setMuted(v) {
    unlock();
    muted = !!v;
    if (masterGain) masterGain.gain.value = muted ? 0 : 0.72;
    if (muted) stopVo();
  }

  function vibrate(pattern) {
    if (!vibEnabled || muted) return;
    try { if (navigator.vibrate) navigator.vibrate(pattern); } catch (_) {}
  }

  window.SJAudio = {
    unlock,
    preloadForMatch,
    startMatchBgm,
    hijackBgmForDomain,
    restoreMatchBgm,
    setBgmMode,
    setGamePaused,
    stopBgm,
    playVo,
    stopVo,
    SFX,
    osc,
    noise,
    vibrate,
    setMuted,
    isMuted: () => muted,
    setVibEnabled: v => { vibEnabled = !!v; },
    isVibEnabled: () => vibEnabled,
    onBgmStatus: cb => { bgmStatusCb = cb; },
    getBgmTitle: side => BGM_TITLES[side] || 'Synth Blue'
  };
})();
