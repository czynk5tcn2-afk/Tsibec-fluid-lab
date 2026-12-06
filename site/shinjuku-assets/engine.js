/* ═══════════════════════════════════════════════════════════════
 * Frog-Fu: Shinjuku Showdown — 2.5D Combat, Cinematics, AI & Poster Engine
 * ═══════════════════════════════════════════════════════════════ */
(() => {
  'use strict';

  const A = window.SJAudio;
  const VER = '?v=20261127f';
  const W = 1280, H = 720;
  const GROUND_TOP = 365, GROUND_BOT = 655, BOUND_L = 100, BOUND_R = 1180;
  const TAU = Math.PI * 2;
  const IS_TOUCH = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
  const MAX_PARTICLES = IS_TOUCH ? 150 : 280;
  const FONT_BRUSH = '"STKaiti","Kaiti SC","KaiTi","Songti SC","STSong","Noto Serif CJK SC",serif';
  const FONT_NUM = '"Avenir Next","Helvetica Neue","PingFang SC",sans-serif';

  const $ = id => document.getElementById(id);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
  const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
  const easeOutCubic = p => 1 - Math.pow(1 - p, 3);
  const easeInCubic = p => p * p * p;
  const easeInOut = p => p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
  const easeOutExpo = p => p >= 1 ? 1 : 1 - Math.pow(2, -10 * p);
  const easeOutBack = p => { const c = 1.70158; return 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2); };
  const hash = n => { const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };
  const wobble = x => Math.sin(x) * 0.6 + Math.sin(x * 2.31 + 1.7) * 0.4;

  /* ════════════════ Dojo Variants ════════════════ */
  const params = new URLSearchParams(location.search);
  const PREVIEW = params.get('preview') === '1';
  const CAMPUSES = {
    main: {
      brand: 'Frog-Fu Dojo · Shinjuku',
      sub: 'Infinite Void vs. Malevolent Shrine · 2.5D Free-Movement Arena',
      head: 'FROG-FU DOJO · SHINJUKU REPORT',
      voidName: 'Infinite Void',
      shrineName: 'Malevolent Shrine',
      domainLine: 'Frog-Fu Dojo · Shinjuku',
      firstBlood: 'First Blood! Seized the initiative!',
      glyphs: ['VOID', 'BLUE', 'RED', '∞', 'FLASH', 'QI', 'CLASH', 'PARRY', 'ZERO', 'LIMIT'],
      domainName: 'frog-fu.example.com',
      url: '/'
    },
    north: {
      brand: 'Northern Frog Dojo · Shinjuku',
      sub: 'Infinite Expansion vs. Gale Shrine · 2.5D Arena',
      head: 'NORTHERN FROG DOJO · SHINJUKU REPORT',
      voidName: 'Infinite Void',
      shrineName: 'Gale Shrine',
      domainLine: 'Northern Frog Dojo · Shinjuku',
      firstBlood: 'First Blood! Instant pressure!',
      glyphs: ['FROST', 'GALE', 'SHRINE', 'SLASH', '∞', 'ADAPT', 'WHEEL', 'FUGA', 'CLASH'],
      domainName: 'northern-dojo.example.com',
      url: '/'
    }
  };
  let campusKey = params.get('campus') === 'north' || location.hostname.includes('north') ? 'north' : 'main';
  function applyCampus() {
    const c = CAMPUSES[campusKey];
    $('brandTitle').textContent = c.brand;
    $('lobbySubtitle').textContent = c.sub;
    $('endHead').textContent = c.head;
    const homeHref = `./?campus=${campusKey}${PREVIEW ? '&preview=1' : ''}`;
    ['backHomeLink', 'pmHomeLink', 'endHomeLink'].forEach(id => {
      const el = $(id);
      if (el) el.href = homeHref;
    });
  }
  applyCampus();
  $('endHomeLink')?.addEventListener('click', () => { cdPaused = true; });
  $('campusBtn').addEventListener('click', () => {
    campusKey = campusKey === 'main' ? 'north' : 'main';
    applyCampus();
  });

  /* ════════════════ Asset Preloader ════════════════ */
  const ASSET_FILES = {
    bgShinjuku:   'shinjuku-assets/bg-shinjuku.webp' + VER,
    bgVoid:       'shinjuku-assets/bg-void.webp' + VER,
    bgShrine:     'shinjuku-assets/bg-shrine.webp' + VER,
    gojoIdle:     'shinjuku-assets/gojo-idle.webp?v=20261127i',
    gojoRun:      'shinjuku-assets/gojo-run.webp' + VER,
    gojoAttack:   'shinjuku-assets/gojo-attack.webp' + VER,
    gojoCast:     'shinjuku-assets/gojo-cast.webp' + VER,
    gojoHurt:     'shinjuku-assets/gojo-hurt.webp' + VER,
    gojoCutin:    'shinjuku-assets/gojo-cutin.webp' + VER,
    gojoPurple:   'shinjuku-assets/gojo-purple.webp' + VER,
    sukunaIdle:   'shinjuku-assets/sukuna-idle.webp' + VER,
    sukunaRun:    'shinjuku-assets/sukuna-run.webp' + VER,
    sukunaAttack: 'shinjuku-assets/sukuna-attack.webp' + VER,
    sukunaCast:   'shinjuku-assets/sukuna-cast.webp' + VER,
    sukunaHurt:   'shinjuku-assets/sukuna-hurt.webp' + VER,
    sukunaCutin:  'shinjuku-assets/sukuna-cutin.webp' + VER
  };
  const IMG = {};
  let loadedCount = 0;
  const totalAssets = Object.keys(ASSET_FILES).length;
  for (const [k, src] of Object.entries(ASSET_FILES)) {
    const im = new Image();
    im.onload = im.onerror = () => {
      loadedCount++;
      if (loadedCount >= totalAssets) {
        $('startBattleBtn').disabled = false;
        $('startBattleBtn').textContent = 'Enter Shinjuku · Fight!';
      }
    };
    im.src = src;
    IMG[k] = im;
  }
  const imgOk = im => im && im.complete && im.naturalWidth > 0;
  const makeCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

  const tintCache = new Map();
  function tinted(img, color) {
    if (!imgOk(img)) return null;
    const key = img.src + '|' + color;
    let c = tintCache.get(key);
    if (!c) {
      c = makeCanvas(img.naturalWidth, img.naturalHeight);
      const x = c.getContext('2d');
      x.drawImage(img, 0, 0);
      x.globalCompositeOperation = 'source-in';
      x.fillStyle = color;
      x.fillRect(0, 0, c.width, c.height);
      tintCache.set(key, c);
    }
    return c;
  }
  const glowCache = new Map();
  function glowTex(color) {
    let c = glowCache.get(color);
    if (!c) {
      c = makeCanvas(128, 128);
      const x = c.getContext('2d');
      const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, color); g.addColorStop(0.25, color); g.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g; x.fillRect(0, 0, 128, 128);
      const g2 = x.createRadialGradient(64, 64, 0, 64, 64, 22);
      g2.addColorStop(0, 'rgba(255,255,255,0.9)'); g2.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g2; x.fillRect(0, 0, 128, 128);
      glowCache.set(color, c);
    }
    return c;
  }
  const softTex = (() => {
    const c = makeCanvas(128, 128), x = c.getContext('2d');
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.55, 'rgba(0,0,0,0.6)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    return c;
  })();
  const vignetteTex = (() => {
    const c = makeCanvas(640, 360), x = c.getContext('2d');
    const g = x.createRadialGradient(320, 180, 120, 320, 180, 400);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.7, 'rgba(0,0,0,0.28)'); g.addColorStop(1, 'rgba(0,0,0,0.72)');
    x.fillStyle = g; x.fillRect(0, 0, 640, 360);
    return c;
  })();

  /* ════════════════ Lobby & Settings ════════════════ */
  const CHAR_META = {
    gojo: {
      name: 'Frog Gojo',
      short: 'The Strongest',
      quote: '"Throughout heaven and earth, I alone am the honored frog."',
      bgmTitle: 'Synth Blue',
      title: 'Frog Gojo · Technique Sheet',
      passive: 'Passive [Six Eyes & Limitless]: Faster CE regen (5/s, 10/s in Domain); Dash grants 0.35s Infinity deflect.',
      skills: [
        ['J', '3-Hit Combo · Black Flash', 'Time the 3rd hit on ring close for Black Flash (2.5x damage + cooldown reduction)'],
        ['K', 'Warp Dash', '0.22s invuln + 0.35s Infinity deflect; Just-Frame dodge grants +18 CE & empowered strike'],
        ['U', 'Lapse: Blue', '20 CE gravity orb (4s, 2-hit guard); stand in front with Infinity to shield it'],
        ['I', 'Red / Hollow Purple', '26 CE blast; upgrades to full-screen Hollow Purple when Blue is active & CE >= 35'],
        ['O', 'Domain: Infinite Void', '100 CE 7.5s stun domain; press O at >=85 CE during enemy domain to force a Clash'],
        ['H', 'Reverse Cursed Tech', '45 CE heal (200->160->120) and clears technique burnout; 240 heal when awakened']
      ],
      barLabels: [
        ['WASD', 'Move'], ['J', 'Combo / BF'], ['K', 'Dash / Deflect'], ['U', 'Blue'], ['I', 'Red / Purple'], ['O', 'Void'], ['H', 'Heal']
      ],
      touchNames: ['Blue', 'Red', 'Void']
    },
    sukuna: {
      name: 'Frog Sukuna',
      short: 'King of Curses',
      quote: '"Let me test my blades on you."',
      bgmTitle: 'Judas',
      title: 'Frog Sukuna · Technique Sheet',
      passive: 'Passive [Mahoraga Wheel]: Adapts over time & combat; at 4/4, pierces Infinity & unlocks World Slash.',
      skills: [
        ['J', 'Cleave Combo', '3-hit claw combo with leaping slam shockwave'],
        ['K', 'Demon Dash', '0.22s invuln dash; Just-Frame dodge grants +18 CE & empowered claw'],
        ['U', 'Dismantle / World Slash', '22 CE ranged/melee slash; upgrades to World Slash at Wheel 4/4 & CE >= 55'],
        ['I', 'Furnace: Open', '30 CE flame arrow (shatters Blue); empowered inside Malevolent Shrine'],
        ['O', 'Domain: Shrine', '100 CE 7.5s slash domain; press O at >=85 CE during enemy domain to force a Clash'],
        ['H', 'Reverse Cursed Tech', '45 CE heal (200->160->120) and clears technique burnout']
      ],
      barLabels: [
        ['WASD', 'Move'], ['J', 'Slash'], ['K', 'Dash'], ['U', 'Dismantle'], ['I', 'Furnace'], ['O', 'Shrine'], ['H', 'Heal']
      ],
      touchNames: ['Dismantle', 'Furnace', 'Shrine']
    }
  };

  let gameMode = 'ai';
  let aiDiff = 'normal';
  let p1Side = 'gojo';
  let forceTouch = IS_TOUCH;

  function renderLobby() {
    $('pickGojo').classList.toggle('active', p1Side === 'gojo');
    $('pickSukuna').classList.toggle('active', p1Side === 'sukuna');
    $('diffSeg').classList.toggle('hidden', gameMode !== 'ai');
    const m = CHAR_META[p1Side];
    $('skillTitle').textContent = m.title;
    $('skillPassive').textContent = m.passive;
    $('skillGrid').innerHTML = m.skills.map(([k, a, b]) => `<div class="sk-item"><b><kbd>${k}</kbd>${a}</b><span>${b}</span></div>`).join('');
    $('lobbyKeyTips').textContent = IS_TOUCH && !matchMedia('(pointer:fine)').matches
      ? 'Left half: floating stick · Right: skills · Top ❚❚: pause'
      : gameMode === 'ai'
      ? 'WASD/Arrows Move · J Attack · K Dash · U/I Tech · O Domain · H Heal · Esc Pause'
      : '1P: WASD + J K U I O H | 2P: Arrows + N M , . / ;';
  }
  $('pickGojo').addEventListener('click', () => { p1Side = 'gojo'; renderLobby(); });
  $('pickSukuna').addEventListener('click', () => { p1Side = 'sukuna'; renderLobby(); });
  $('modeAiBtn').addEventListener('click', () => {
    gameMode = 'ai';
    $('modeAiBtn').classList.add('active'); $('modePvpBtn').classList.remove('active');
    renderLobby();
  });
  $('modePvpBtn').addEventListener('click', () => {
    gameMode = 'pvp';
    $('modePvpBtn').classList.add('active'); $('modeAiBtn').classList.remove('active');
    renderLobby();
  });
  $('diffSeg').querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
    aiDiff = b.dataset.diff;
    $('diffSeg').querySelectorAll('button').forEach(x => x.classList.toggle('active', x === b));
  }));
  renderLobby();

  /* ════════════════ Audio UI Sync ════════════════ */
  function syncAudioUI() {
    const muted = A ? A.isMuted() : false;
    const vib = A ? A.isVibEnabled() : true;
    $('muteBtn').textContent = muted ? 'Sound: OFF' : 'Sound: ON';
    $('pmSoundVal').textContent = muted ? 'OFF' : 'ON';
    $('pmSoundVal').classList.toggle('off', muted);
    $('pmVibVal').textContent = vib ? 'ON' : 'OFF';
    $('pmVibVal').classList.toggle('off', !vib);
  }
  if (A) {
    A.onBgmStatus(({ side, title, mode }) => {
      const hudPill = $('hudBgmPill'), pmPill = $('pmBgmPill');
      const isSuk = side === 'sukuna';
      const label = mode === 'domain'
        ? `♪ ${title} · Domain Clash`
        : mode === 'duck'
        ? `♪ ${title} · Chant Duck`
        : mode === 'silent'
        ? `♪ ${title} · Singularity`
        : `♪ ${title} · 1P Theme`;
      $('hudBgmText').textContent = label;
      $('pmBgmText').textContent = paused ? `♪ ${title} · Paused` : label;
      [hudPill, pmPill].forEach(el => {
        el.classList.toggle('sukuna', isSuk);
        el.classList.toggle('hijack', mode === 'domain');
        el.classList.toggle('duck', mode === 'duck');
        el.classList.toggle('silent', mode === 'silent');
        el.classList.toggle('paused', paused || mode === 'paused');
      });
    });
  }
  $('muteBtn').addEventListener('click', () => { if (A) A.setMuted(!A.isMuted()); syncAudioUI(); });
  $('pmSoundBtn').addEventListener('click', () => { if (A) A.setMuted(!A.isMuted()); syncAudioUI(); });
  $('pmVibBtn').addEventListener('click', () => { if (A) A.setVibEnabled(!A.isVibEnabled()); syncAudioUI(); });
  syncAudioUI();

  /* ════════════════ 16:9 Canvas ════════════════ */
  const canvas = $('gameCanvas');
  let ctx = canvas.getContext('2d');
  const stageEl = $('stage');
  let RS = 1;
  let rotateDismissed = false, rotateBlock = false, needRedraw = false;
  function layout() {
    const vw = window.innerWidth, vh = window.innerHeight;
    const sw = Math.min(vw, vh * 16 / 9), sh = sw * 9 / 16;
    stageEl.style.width = `${sw}px`;
    stageEl.style.height = `${sh}px`;
    const dpr = window.devicePixelRatio || 1;
    RS = clamp((sw * dpr) / W, 0.5, IS_TOUCH ? 1.0 : 1.5);
    const cw = Math.round(W * RS), ch = Math.round(H * RS);
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; needRedraw = true; }
    syncRotateTip();
  }
  function syncRotateTip() {
    const portrait = window.innerHeight > window.innerWidth * 1.05;
    const show = IS_TOUCH && portrait && !rotateDismissed && (state === 'fight' || state === 'clash');
    rotateBlock = show;
    $('rotateTip').classList.toggle('hidden', !show);
    if (A) A.setGamePaused(paused || rotateBlock);
  }
  window.addEventListener('resize', layout);
  window.addEventListener('orientationchange', () => setTimeout(layout, 120));
  $('rotateDismiss').addEventListener('click', () => { rotateDismissed = true; syncRotateTip(); });

  /* ════════════════ Combat State ════════════════ */
  const scarsCanvas = makeCanvas(W, H);
  const sctx = scarsCanvas.getContext('2d');
  const snapCanvas = makeCanvas(W, H);
  const snapCtx = snapCanvas.getContext('2d');

  let state = 'lobby'; // 'lobby' | 'fight' | 'clash' | 'ending'
  let bufRetry = false; // Input buffer retry
  let fighters = [];
  let projectiles = [];
  let zones = [];
  let particles = [];
  let popups = [];
  let slashLines = [];
  let stamps = [];
  let ambient = [];
  let hitstop = 0;
  let timeScale = 1, slowT = 0;
  let matchTime = 120;
  let elapsed = 0;
  let realT = 0;
  let firstBloodClaimed = false;
  let domain = null;
  let domainOut = null;
  let cine = null;
  let clash = null;
  let ko = null;
  let paused = false;
  let narratorTimer = 0;
  let hintTimer = 0;
  let endingTimer = null;
  let cdSeconds = 10;
  let cdPaused = false;
  let lastResult = null;
  let shownHints = new Set();

  const cam = { x: W / 2, y: H / 2, zoom: 1, tx: W / 2, ty: H / 2, tz: 1, trauma: 0, punch: 0, kickX: 0, kickY: 0, follow: true, speed: 7 };
  const fx = { desat: 0, dark: 0, letterbox: 0, flash: 0, flashColor: '#ffffff', impact: 0, impactMode: 'invert', tint: null, tintA: 0 };

  layout();

  function addTrauma(a, dirX = 0, dirY = 0) {
    cam.trauma = Math.min(1, cam.trauma + a);
    if (dirX || dirY) {
      cam.kickX = clamp(cam.kickX + dirX, -38, 38);
      cam.kickY = clamp(cam.kickY + dirY, -24, 24);
    }
  }
  function flash(color, dur) { fx.flash = Math.max(fx.flash, dur); fx.flashColor = color; }
  function impactFrame(mode, dur) { fx.impact = dur; fx.impactMode = mode; }

  function say(text, sec = 2.6) {
    $('narrator').querySelector('span').textContent = text;
    $('narrator').classList.add('show');
    narratorTimer = sec;
  }
  function showHint(key, text, sec = 3.0) {
    if (shownHints.has(key)) return;
    shownHints.add(key);
    $('hintBubble').textContent = text;
    $('hintBubble').classList.add('show');
    hintTimer = sec;
  }

  function addScar(kind, x, y, r = 55) {
    sctx.save();
    if (kind === 'crater') {
      const g = sctx.createRadialGradient(x, y, 4, x, y, r);
      g.addColorStop(0, 'rgba(0,0,0,0.85)');
      g.addColorStop(0.55, 'rgba(28,16,38,0.55)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      sctx.fillStyle = g;
      sctx.beginPath(); sctx.ellipse(x, y, r, r * 0.42, 0, 0, TAU); sctx.fill();
      sctx.strokeStyle = 'rgba(168,85,247,0.32)'; sctx.lineWidth = 2;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU + Math.random() * 0.4;
        sctx.beginPath(); sctx.moveTo(x, y);
        for (let s = 1; s <= 3; s++) {
          sctx.lineTo(x + Math.cos(a + (Math.random() - 0.5) * 0.4) * r * 0.32 * s, y + Math.sin(a + (Math.random() - 0.5) * 0.4) * r * 0.14 * s);
        }
        sctx.stroke();
      }
    } else if (kind === 'trench') {
      const { x1, y1, x2, y2 } = x;
      sctx.strokeStyle = 'rgba(10,4,16,0.88)'; sctx.lineWidth = 34; sctx.lineCap = 'round';
      sctx.beginPath(); sctx.moveTo(x1, y1); sctx.lineTo(x2, y2); sctx.stroke();
      sctx.strokeStyle = 'rgba(168,85,247,0.35)'; sctx.lineWidth = 8;
      sctx.beginPath(); sctx.moveTo(x1, y1); sctx.lineTo(x2, y2); sctx.stroke();
    } else if (kind === 'slash') {
      sctx.strokeStyle = 'rgba(12,6,6,0.8)'; sctx.lineWidth = 3;
      const a = (Math.random() - 0.5) * 0.8;
      sctx.beginPath();
      sctx.moveTo(x - Math.cos(a) * r, y - Math.sin(a) * r * 0.42);
      sctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.42);
      sctx.stroke();
      sctx.strokeStyle = 'rgba(255,90,70,0.18)'; sctx.lineWidth = 1; sctx.stroke();
    } else if (kind === 'world') {
      const ang = -8 * Math.PI / 180;
      const dx = Math.cos(ang) * 1400, dy = Math.sin(ang) * 1400;
      sctx.strokeStyle = 'rgba(8,4,6,0.9)'; sctx.lineWidth = 5;
      sctx.beginPath(); sctx.moveTo(x - dx, y - dy); sctx.lineTo(x + dx, y + dy); sctx.stroke();
      sctx.strokeStyle = 'rgba(255,255,255,0.22)'; sctx.lineWidth = 1;
      sctx.beginPath(); sctx.moveTo(x - dx, y - dy - 2); sctx.lineTo(x + dx, y + dy - 2); sctx.stroke();
    }
    sctx.restore();
  }

  /* ── Particles ── */
  function pushParticle(p) {
    if (particles.length >= MAX_PARTICLES) particles[Math.floor(Math.random() * particles.length)] = p;
    else particles.push(p);
  }
  function spawnParticles(x, y, z, count, color, speed = 220, size = 4, grav = 450, kind = 'dot') {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * TAU;
      const sp = (0.35 + Math.random() * 0.85) * speed;
      const life = 0.35 + Math.random() * 0.35;
      pushParticle({
        kind, x, y, z,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.45, vz: (0.4 + Math.random() * 0.9) * speed * 0.8,
        color, size: size * (0.6 + Math.random() * 0.8), life, maxLife: life, grav,
        rot: Math.random() * TAU, vr: (Math.random() - 0.5) * 14
      });
    }
  }
  function spawnSparks(x, y, z, dir, count, color, speed = 520) {
    for (let i = 0; i < count; i++) {
      const a = (dir > 0 ? 0 : Math.PI) + (Math.random() - 0.5) * 1.25;
      const sp = speed * (0.45 + Math.random() * 0.75);
      const life = 0.16 + Math.random() * 0.16;
      pushParticle({ kind: 'spark', x, y, z, vx: Math.cos(a) * sp, vy: (Math.random() - 0.5) * 60, vz: -Math.sin(a) * sp * 0.1 + Math.random() * 200, color, size: 2 + Math.random() * 2, life, maxLife: life, grav: 600 });
    }
  }
  function spawnRing(x, y, z, r0, r1, color, life = 0.32, width = 4, flat = 0.42) {
    pushParticle({ kind: 'ring', x, y, z, r0, r1, color, life, maxLife: life, width, flat, vx: 0, vy: 0, vz: 0, grav: 0 });
  }
  function spawnPopup(x, y, text, color = '#fff1d1', scale = 1, kind = 'text') {
    if (kind === 'dmg' || kind === 'crit') {
      const near = popups.filter(p => (p.kind === 'dmg' || p.kind === 'crit') && Math.abs(p.x - x) < 110 && p.maxLife - p.life < 0.5).length;
      y -= near * 38;
    }
    popups.push({ x, y, text, color, scale, life: 0.95, maxLife: 0.95, kind });
  }
  function spawnStamp(text, x, y, size, color, opts = {}) {
    stamps.push({ text, x, y, size, color, life: opts.life || 0.9, maxLife: opts.life || 0.9, stroke: opts.stroke || '#000', glow: opts.glow || null, vertical: !!opts.vertical, rot: opts.rot || 0, font: opts.font, weight: opts.weight });
  }

  function createFighter(side, idx, isAI) {
    const isP1 = idx === 0;
    return {
      side, idx, isAI,
      x: isP1 ? 330 : 950,
      y: isP1 ? 520 : 505,
      z: 0, vx: 0, vy: 0, vz: 0,
      dir: isP1 ? 1 : -1,
      hp: 1200, maxHp: 1200, lagHp: 1200, lagHold: 0,
      ce: 25, maxCe: 100, ceDmgPool: 0,
      state: 'idle', stateT: 0, stateDur: 0,
      combo: 0, comboWindow: 0,
      bfRing: null,
      hits: 0, hitsT: 0, hitsPop: 0, hitsDmg: 0,
      comboTakenHits: 0, comboTakenDmg: 0,
      cds: { dash: 0, s1: 0, s2: 0, heal: 0, purple: 0, worldSlash: 0 },
      maxCds: { dash: side === 'gojo' ? 1.6 : 1.5, s1: side === 'gojo' ? 4.5 : 4.2, s2: side === 'gojo' ? 5.5 : 6.0, heal: 9.0, purple: 14.0, worldSlash: 12.0 },
      invuln: 0, justDodgeT: 0, justDodgeCd: 0, empT: 0,
      infinityT: 0, hitFlash: 0, stunT: 0, squash: 0, landT: 0,
      burnoutT: 0, healUses: 0,
      kaizoT: 0, bowCharge: null, rctCharge: null,
      adapt: 0, adaptLevel: 0, everMaxAdapt: false, infinityBroken: false, wsArmDelay: 0,
      wheelAngle: 0, wheelTarget: 0, wheelPulse: 0,
      awakened: false,
      afterimages: [],
      inputBuf: null, attackLanded: false, clashCooldown: 0,
      stats: { blackFlash: 0, justDodges: 0, blueBreaks: 0, maxHit: 0, domainWins: 0, worldSlashes: 0, purples: 0, maxCombo: 0 },
      aiTimer: 0.2, aiPhase: 'press', aiPhaseT: 2.4, aiBackOffT: 0, aiReactQueue: null,
      pendingAttackHit: null,
      attackMeta: null
    };
  }

  function buildPcDock() {
    const makeBar = (f, keysArr) => {
      const m = CHAR_META[f.side];
      return m.barLabels.map(([k, lbl], i) => {
        const keyTxt = keysArr ? keysArr[i] : k;
        const mapAct = ['move', 'atk', 'dash', 's1', 's2', 'ult', 'heal'][i];
        return `<div class="sk-box" data-p="${f.idx}" data-act="${mapAct}"><div class="cd-mask" style="transform:scaleY(0)"></div><b>${keyTxt}</b><small>${lbl}</small><i class="exec-tag">FIN</i></div>`;
      }).join('');
    };
    $('pcBar1').innerHTML = makeBar(fighters[0], null);
    if (gameMode === 'pvp') {
      $('pcBar2').classList.remove('hidden');
      $('pcBar2').innerHTML = makeBar(fighters[1], ['↑↓←→', 'N', 'M', ',', '.', '/', ';']);
    } else {
      $('pcBar2').classList.add('hidden');
    }
    const tn = CHAR_META[fighters[0].side].touchNames;
    $('tS1').textContent = tn[0];
    $('tS2').textContent = tn[1];
    $('tUlt').textContent = tn[2];
  }

  function syncTouchVisibility() {
    const inFight = state === 'fight' || state === 'clash';
    $('touchUI').classList.toggle('hidden', !forceTouch || !inFight);
    $('pcDock').classList.toggle('hidden', forceTouch || !inFight);
    $('pmTouchVal').textContent = forceTouch ? 'ON' : 'OFF';
    $('pmTouchVal').classList.toggle('off', !forceTouch);
    $('topbar').classList.toggle('hidden', state !== 'lobby');
    $('devPanel').classList.toggle('hidden', !PREVIEW || !inFight);
  }
  $('pmTouchBtn').addEventListener('click', () => { forceTouch = !forceTouch; syncTouchVisibility(); });

  function startMatch(skipIntro = false) {
    if (A) { A.stopVo(); A.stopBgm(); A.setGamePaused(false); A.unlock(); A.preloadForMatch(p1Side); }
    const p2Side = p1Side === 'gojo' ? 'sukuna' : 'gojo';
    fighters = [createFighter(p1Side, 0, false), createFighter(p2Side, 1, gameMode === 'ai')];
    projectiles = []; zones = []; particles = []; popups = []; slashLines = []; stamps = [];
    sctx.clearRect(0, 0, W, H);
    hitstop = 0; timeScale = 1; slowT = 0;
    matchTime = 120; elapsed = 0; firstBloodClaimed = false;
    domain = null; domainOut = null; cine = null; clash = null; ko = null;
    paused = false;
    shownHints.clear();
    $('hintBubble').classList.remove('show');
    $('counterBanner').classList.add('hidden');
    $('mobileCounterBtn').classList.add('hidden');
    Object.assign(fx, { desat: 0, dark: 0, letterbox: 0, flash: 0, impact: 0, tintA: 0 });
    Object.assign(cam, { x: W / 2, y: H / 2, zoom: 1, tx: W / 2, ty: H / 2, tz: 1, trauma: 0, punch: 0, kickX: 0, kickY: 0, follow: true, speed: 7 });
    cdPaused = false; clearInterval(endingTimer);
    stageEl.classList.remove('cine');

    const setPlate = (pre, side, label) => {
      $(`${pre}Name`).textContent = label;
      $(`${pre}Name`).className = `fh-name ${side}`;
      $(`${pre}Fill`).className = `hp-fill ${side}`;
      $(`${pre}Ce`).className = `ce-fill ${side}`;
      $(`${pre}Pic`).className = `fh-portrait ${side}`;
      $(`${pre}Wheel`).classList.toggle('hidden', side !== 'sukuna');
    };
    setPlate('hudP1', p1Side, `${CHAR_META[p1Side].name}`);
    setPlate('hudP2', p2Side, `${gameMode === 'ai' ? 'AI · ' : ''}${CHAR_META[p2Side].name}`);
    $('hudStage').textContent = 'Shinjuku Ruins';

    $('lobbyScreen').classList.add('hidden');
    $('endingScreen').classList.add('hidden');
    $('pauseMenu').classList.add('hidden');
    $('posterModal').classList.add('hidden');
    $('arenaScreen').classList.remove('hidden');

    state = 'fight';
    layout();
    buildPcDock();
    syncTouchVisibility();
    updateHUD();

    if (skipIntro) {
      if (A) A.startMatchBgm(p1Side);
      say('Shinjuku Showdown — Begin!', 2.2);
      if (A) A.SFX.drum();
    } else {
      startCine('intro', { p1: fighters[0], p2: fighters[1] });
    }
  }

  function backToLobby() {
    state = 'lobby';
    paused = false;
    cine = null; clash = null; ko = null; domain = null;
    clearInterval(endingTimer);
    if (A) { A.stopBgm(); A.stopVo(); }
    $('counterBanner').classList.add('hidden');
    $('mobileCounterBtn').classList.add('hidden');
    $('arenaScreen').classList.add('hidden');
    $('endingScreen').classList.add('hidden');
    $('pauseMenu').classList.add('hidden');
    $('lobbyScreen').classList.remove('hidden');
    syncTouchVisibility();
    syncRotateTip();
  }
  function setPaused(v) {
    if (state !== 'fight' && state !== 'clash') v = false;
    paused = v;
    $('pauseMenu').classList.toggle('hidden', !v);
    if (A) A.setGamePaused(paused || rotateBlock);
  }
  $('startBattleBtn').addEventListener('click', () => startMatch(false));
  $('backLobbyBtn').addEventListener('click', backToLobby);
  $('restartBtn').addEventListener('click', () => startMatch(false));
  $('pauseBtn').addEventListener('click', () => setPaused(true));
  $('resumeBtn').addEventListener('click', () => setPaused(false));
  // Release inputs on blur
  const releaseAllInput = () => {
    keysDown.clear();
    if (joyPid !== null) { joyPid = null; joyOrigin = null; resetJoyVisual(); }
  };
  window.addEventListener('blur', () => { releaseAllInput(); if (state === 'fight' || state === 'clash') setPaused(true); });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) releaseAllInput();
    if (document.hidden && (state === 'fight' || state === 'clash')) setPaused(true);
    if (!document.hidden) { prevTime = performance.now(); needRedraw = true; }
  });

  /* ════════════════ Input & 85-CE Counter ════════════════ */
  const keysDown = new Set();
  const joyVec = { x: 0, y: 0 };
  const inputLocked = () => paused || rotateBlock || !!cine || !!ko || state !== 'fight';

  function canCounterDomain(f) {
    return !paused && !rotateBlock && cine && (cine.kind === 'void' || cine.kind === 'shrine') && cine.t < 1.8 && cine.caster.idx !== f.idx && f.ce >= 85 && f.hp > 0 && f.burnoutT <= 0;
  }
  function executeDomainCounter(f) {
    if (!canCounterDomain(f)) return false;
    const prevCaster = cine.caster;
    if (A) {
      A.stopVo(prevCaster.side);
      A.SFX.glass();
      A.SFX.boom();
      A.vibrate([25, 30, 40]);
    }
    f.ce = 0;
    f.invuln = 1.0;
    cine = null;
    $('counterBanner').classList.add('hidden');
    $('mobileCounterBtn').classList.add('hidden');
    flash('#fbbf24', 0.16);
    addTrauma(0.65);
    startClash(f);
    say(`${CHAR_META[f.side].name} shattered the domain startup! DOMAIN CLASH!`, 2.6);
    return true;
  }

  function clashPress(who, scorePerTap = 1) {
    if (!clash || clash.resolveT !== null || clash.introT < 0.90) return;
    if (who === 0) {
      clash.p1Score += scorePerTap;
      clash.pushL = 1;
      clash.p1Hits++;
    } else {
      clash.p2Score += scorePerTap;
      clash.pushR = 1;
      clash.p2Hits++;
    }
    clash.spark = 1;
    clash.pulses.push({ side: who, p: 0 });
    if (clash.pulses.length > 10) clash.pulses.shift();
    addTrauma(who === 0 ? 0.18 : 0.10);
    if (A) {
      const hits = who === 0 ? clash.p1Hits : clash.p2Hits;
      A.SFX.clashHit(clamp(hits / 16, 0, 1), fighters[who].side === 'gojo');
      if (who === 0) A.vibrate(12);
    }
  }

  function trySkipEndingCine() {
    if (!paused && !rotateBlock && cine && (cine.kind === 'koPurple' || cine.kind === 'koWorldSlash') && cine.t >= 0.40) {
      if (A) A.stopVo();
      const { winner, byWorldSlash, byPurple } = cine;
      cine = null;
      finishMatch(winner, byWorldSlash, !!byPurple);
      return true;
    }
    return false;
  }

  window.addEventListener('keydown', e => {
    if (A) A.unlock();
    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      if (state === 'fight' || state === 'clash') e.preventDefault();
    }
    keysDown.add(code);
    if (e.repeat) return;
    if (trySkipEndingCine()) return;
    if ((code === 'Escape' || code === 'KeyP') && (state === 'fight' || state === 'clash')) { setPaused(!paused); return; }
    if (paused) return;

    if (state === 'clash') {
      if (code === 'KeyJ') clashPress(0, 1);
      if (gameMode === 'pvp' && (code === 'KeyN' || code === 'Numpad1')) clashPress(1, 1);
      return;
    }
    if (state !== 'fight') return;

    const p1 = fighters[0], p2 = fighters[1];
    if (code === 'KeyO' && canCounterDomain(p1)) { executeDomainCounter(p1); return; }
    if (gameMode === 'pvp' && (code === 'Slash' || code === 'Numpad5') && canCounterDomain(p2)) { executeDomainCounter(p2); return; }

    if (code === 'KeyJ') queueOrTrigger(p1, 'atk');
    else if (code === 'KeyK') queueOrTrigger(p1, 'dash');
    else if (code === 'KeyU') queueOrTrigger(p1, 's1');
    else if (code === 'KeyI') queueOrTrigger(p1, 's2');
    else if (code === 'KeyO') queueOrTrigger(p1, 'ult');
    else if (code === 'KeyH') queueOrTrigger(p1, 'heal');

    if (gameMode === 'pvp') {
      if (code === 'KeyN' || code === 'Numpad1') queueOrTrigger(p2, 'atk');
      else if (code === 'KeyM' || code === 'Numpad2') queueOrTrigger(p2, 'dash');
      else if (code === 'Comma' || code === 'Numpad3') queueOrTrigger(p2, 's1');
      else if (code === 'Period' || code === 'Numpad4') queueOrTrigger(p2, 's2');
      else if (code === 'Slash' || code === 'Numpad5') queueOrTrigger(p2, 'ult');
      else if (code === 'Semicolon' || code === 'Numpad6') queueOrTrigger(p2, 'heal');
    }
  });
  window.addEventListener('keyup', e => keysDown.delete(e.code));

  $('counterBanner').addEventListener('click', () => {
    if (fighters[0] && canCounterDomain(fighters[0])) executeDomainCounter(fighters[0]);
  });
  $('mobileCounterBtn').addEventListener('pointerdown', e => {
    e.preventDefault();
    if (A) A.unlock();
    if (fighters[0] && canCounterDomain(fighters[0])) executeDomainCounter(fighters[0]);
  });

  // Left-half floating stick
  const joyZone = $('joyZone'), joyBase = $('joyBase'), joyKnob = $('joyKnob');
  let joyPid = null, joyOrigin = null;
  function resetJoyVisual() {
    joyBase.style.left = '';
    joyBase.style.bottom = '';
    joyBase.style.top = '';
    joyBase.classList.remove('active');
    joyKnob.style.transform = 'translate(0,0)';
    joyVec.x = 0; joyVec.y = 0;
  }
  function updateJoyPos(cx, cy) {
    if (!joyOrigin) return;
    const maxR = 44;
    let dx = cx - joyOrigin.x, dy = cy - joyOrigin.y;
    const d = Math.hypot(dx, dy);
    if (d > maxR) { dx = dx / d * maxR; dy = dy / d * maxR; }
    joyKnob.style.transform = `translate(${dx}px,${dy}px)`;
    joyVec.x = dx / maxR; joyVec.y = dy / maxR;
  }
  joyZone.addEventListener('pointerdown', e => {
    if (A) A.unlock();
    if (trySkipEndingCine()) return;
    if (state === 'clash') { if (!paused) clashPress(0, 1.15); return; }
    if (joyPid !== null) return;
    joyPid = e.pointerId;
    joyZone.setPointerCapture(e.pointerId);
    const zr = joyZone.getBoundingClientRect();
    const ox = clamp(e.clientX - zr.left, 56, zr.width - 56);
    const oy = clamp(e.clientY - zr.top, 56, zr.height - 56);
    joyOrigin = { x: e.clientX, y: e.clientY };
    joyBase.style.left = `${ox - 56}px`;
    joyBase.style.top = `${oy - 56}px`;
    joyBase.style.bottom = 'auto';
    joyBase.classList.add('active');
    updateJoyPos(e.clientX, e.clientY);
  });
  joyZone.addEventListener('pointermove', e => { if (e.pointerId === joyPid) updateJoyPos(e.clientX, e.clientY); });
  const endJoy = e => { if (e.pointerId === joyPid) { joyPid = null; joyOrigin = null; resetJoyVisual(); } };
  joyZone.addEventListener('pointerup', endJoy);
  joyZone.addEventListener('pointercancel', endJoy);
  joyZone.addEventListener('lostpointercapture', endJoy);

  $('skillPad').querySelectorAll('.t-btn').forEach(btn => {
    btn.addEventListener('pointerdown', e => {
      e.preventDefault();
      if (A) A.unlock();
      if (trySkipEndingCine()) return;
      if (paused) return;
      if (state === 'clash') { clashPress(0, 1.15); return; }
      if (state === 'fight') queueOrTrigger(fighters[0], btn.dataset.act);
    });
  });
  canvas.addEventListener('pointerdown', () => {
    if (A) A.unlock();
    if (trySkipEndingCine()) return;
    if (state === 'clash' && !paused) clashPress(0, forceTouch ? 1.15 : 1);
  });

  function getMoveVec(f) {
    let x = 0, y = 0;
    if (f.idx === 0) {
      if (keysDown.has('KeyA') || (gameMode === 'ai' && keysDown.has('ArrowLeft'))) x -= 1;
      if (keysDown.has('KeyD') || (gameMode === 'ai' && keysDown.has('ArrowRight'))) x += 1;
      if (keysDown.has('KeyW') || (gameMode === 'ai' && keysDown.has('ArrowUp'))) y -= 1;
      if (keysDown.has('KeyS') || (gameMode === 'ai' && keysDown.has('ArrowDown'))) y += 1;
      x += joyVec.x; y += joyVec.y;
    } else if (!f.isAI) {
      if (keysDown.has('ArrowLeft')) x -= 1;
      if (keysDown.has('ArrowRight')) x += 1;
      if (keysDown.has('ArrowUp')) y -= 1;
      if (keysDown.has('ArrowDown')) y += 1;
    }
    const len = Math.hypot(x, y);
    if (len > 1) { x /= len; y /= len; }
    return { x, y };
  }

  /* ════════════════ Damage, Hitstop & Adaptation ════════════════ */
  function addAdapt(sukuna, amount) {
    if (sukuna.side !== 'sukuna' || sukuna.adaptLevel >= 4) return;
    sukuna.adapt = Math.min(100, sukuna.adapt + amount);
    const newLv = Math.floor(sukuna.adapt / 25);
    if (newLv > sukuna.adaptLevel) {
      sukuna.adaptLevel = newLv;
      sukuna.wheelTarget += Math.PI / 4;
      sukuna.wheelPulse = 1;
      if (A) A.SFX.wheel();
      spawnParticles(sukuna.x, sukuna.y, 200, 14, '#fbbf24', 170, 4, 200, 'spark');
      if (newLv < 4) {
        say(`Mahoraga Wheel turns! (Adaptation ${newLv}/4)`, 2.2);
      } else {
        sukuna.everMaxAdapt = true;
        sukuna.infinityBroken = true;
        sukuna.wsArmDelay = 0.30;
        say('Adaptation 4/4 complete! Infinity pierced — World Slash ready on [U]!', 3.4);
        spawnPopup(sukuna.x, sukuna.y - 230, 'Wheel 4/4 · World Slash Ready', '#fbbf24', 1.2);
        if (!sukuna.isAI) showHint('ws', 'Wheel 4/4! Press [U] at >=55 CE for World Slash', 3.0);
      }
    }
  }

  function triggerJustDodge(dodger, attackSource) {
    if (dodger.justDodgeCd > 0) return;
    dodger.justDodgeCd = 2.5;
    dodger.ce = Math.min(dodger.maxCe, dodger.ce + 18);
    dodger.empT = 1.5;
    dodger.stats.justDodges++;
    slowT = 0.12;
    timeScale = 0.25;
    if (A) { A.SFX.justDodge(); A.vibrate([18, 20, 28]); }
    spawnPopup(dodger.x, dodger.y - 245, 'JUST DODGE +18', '#fde68a', 1.15);
    spawnRing(dodger.x, dodger.y, 90, 22, 130, 'rgba(253,224,71,0.9)', 0.3, 3.5, 1);
    spawnSparks(dodger.x, dodger.y, 100, -dodger.dir, 14, '#fde047', 520);
    dodger.afterimages.push({ x: dodger.x, y: dodger.y, z: dodger.z, dir: dodger.dir, sprite: pickSprite(dodger), life: 0.3, gold: true });
    if (attackSource) say('Just-Frame Dodge! Next attack empowered!', 2.0);
  }

  function applyHit(attacker, target, opts) {
    const { dmg, kbX = 180, kbZ = 0, stun = 0.28, isTechnique = false, isBlackFlash = false, unblockable = false, ignoreInfinity = false, finisher = null, tag = '', silent = false } = opts;
    if (ko || cine?.winner || target.hp <= 0) return false;

    if (target.invuln > 0) {
      if (target.justDodgeT > 0) triggerJustDodge(target, attacker);
      return false;
    }

    // Gojo Infinity deflect
    if (!unblockable && !ignoreInfinity && target.side === 'gojo' && target.infinityT > 0) {
      const enemy = attacker;
      if (!enemy || !enemy.infinityBroken) {
        if (A) { A.SFX.parry(); A.vibrate(20); }
        target.ce = Math.min(target.maxCe, target.ce + 12);
        spawnPopup(target.x, target.y - 230, 'Infinity · Deflect +12', '#7dd3fc', 1.05);
        spawnRing(target.x, target.y, 110, 30, 120, 'rgba(125,211,252,0.9)', 0.3, 3, 1);
        spawnSparks(target.x + target.dir * 35, target.y, 110, -target.dir, 10, '#bae6fd', 420);
        hitstop = Math.max(hitstop, 0.05);
        if (enemy && enemy.side === 'sukuna') addAdapt(enemy, 24);
        return false;
      } else {
        spawnPopup(target.x, target.y - 240, 'Infinity Pierced!', '#ef4444', 1.1);
      }
    }

    let finalDmg = dmg;
    if (isTechnique && target.side === 'sukuna' && target.adaptLevel >= 2 && !unblockable) {
      finalDmg *= target.adaptLevel >= 4 ? 0.70 : 0.80;
    }
    if (domain && domain.kind === 'void' && target !== fighters[domain.owner]) finalDmg *= 1.15;
    finalDmg = Math.round(finalDmg);

    target.hp = Math.max(0, target.hp - finalDmg);
    target.lagHold = 0.35;
    target.hitFlash = 0.11;
    target.squash = 0.16;
    target.stunT = Math.max(target.stunT, stun);
    target.state = 'hurt';
    target.stateT = 0;
    target.stateDur = Math.max(0.28, stun);
    target.vx = kbX;
    target.wallCrushDmg = opts.wallCrushDmg || 0;
    target.pendingAttackHit = null;
    target.attackMeta = null;
    target.bowCharge = null;
    target.rctCharge = null;
    target.bfRing = null;
    target.hits = 0; target.hitsDmg = 0; target.hitsT = 0;
    if (kbZ > 0) target.vz = Math.max(target.vz, kbZ);

    // Comeback CE on damage
    target.ceDmgPool += finalDmg;
    while (target.ceDmgPool >= 100) {
      target.ceDmgPool -= 100;
      target.ce = Math.min(target.maxCe, target.ce + 8);
    }

    if (attacker) {
      if (isBlackFlash) {
        attacker.ce = Math.min(attacker.maxCe, attacker.ce + 22);
        if (attacker.side === 'gojo') {
          attacker.cds.s1 = Math.max(0, attacker.cds.s1 - 2.0);
          attacker.cds.s2 = Math.max(0, attacker.cds.s2 - 2.0);
        }
        attacker.stats.blackFlash++;
      }
      if (attacker.side === 'sukuna' && !isTechnique) addAdapt(attacker, 5);
      attacker.stats.maxHit = Math.max(attacker.stats.maxHit, finalDmg);
      attacker.hits++; attacker.hitsT = 0; attacker.hitsPop = 1; attacker.hitsDmg += finalDmg;
      attacker.stats.maxCombo = Math.max(attacker.stats.maxCombo, attacker.hits);
      if (attacker.state === 'attack') attacker.attackLanded = true;

      // First blood bonus
      if (!firstBloodClaimed && elapsed <= 4.0) {
        firstBloodClaimed = true;
        attacker.ce = Math.min(attacker.maxCe, attacker.ce + 12);
        spawnPopup(attacker.x, attacker.y - 245, 'First Blood +12', '#fbbf24', 1.1);
        say(CAMPUSES[campusKey].firstBlood, 2.4);
      }
    }

    // Low-HP awakening
    if (target.hp > 0 && target.hp <= 420 && !target.awakened) {
      target.awakened = true;
      spawnPopup(target.x, target.y - 250, target.side === 'gojo' ? 'Six Eyes Awakened!' : 'King of Curses Awakened!', '#f43f5e', 1.15);
      spawnRing(target.x, target.y, 40, 20, 150, 'rgba(244,63,94,0.9)', 0.4, 4);
    }

    const hx = target.x, hy = target.y, hz = 105 + target.z;
    const dir = Math.sign(kbX) || (attacker ? attacker.dir : 1);
    const heavy = finalDmg >= 120 || kbZ > 120;

    if (!silent) {
      if (isBlackFlash) {
        hitstop = 0.17;
        addTrauma(0.85, dir * 24, -6);
        cam.punch = 0.1;
        impactFrame('blackred', 0.075);
        if (A) { A.SFX.blackFlash(); A.vibrate([30, 20, 45]); }
        zones.push({ kind: 'blackSpark', x: hx, y: hy, z: hz, life: 0.42, maxLife: 0.42, seed: Math.random() * 1000 });
        spawnSparks(hx, hy, hz, dir, 22, '#ff2a3d', 760);
        spawnSparks(hx, hy, hz, dir, 12, '#111111', 620);
        spawnRing(hx, hy, hz, 20, 210, 'rgba(255,40,60,0.95)', 0.36, 6, 1);
        spawnRing(hx, hy, 2, 30, 180, 'rgba(0,0,0,0.8)', 0.4, 8);
        spawnStamp('BLACK FLASH', W * 0.5, H * 0.3, 132, '#120204', { life: 0.95, stroke: '#ff2a3d', glow: '#ff2a3d' });
        spawnStamp(`-${finalDmg}`, W * 0.5, H * 0.3 + 112, 58, '#ff3b5c', { life: 0.95, stroke: '#120204', font: FONT_NUM, weight: 'italic 900' });
        say('Distortion within 0.000001s — BLACK FLASH!!', 2.2);
      } else {
        hitstop = Math.max(hitstop, heavy ? 0.075 : 0.04);
        addTrauma(heavy ? 0.32 : 0.12, heavy ? dir * 14 : dir * 5, 0);
        if (heavy) {
          cam.punch = Math.max(cam.punch, 0.035);
          if (A) { A.SFX.heavy(); A.vibrate(25); }
        } else if (A) {
          if (!isTechnique) {
            if (attacker?.side === 'sukuna') A.SFX.slashHit();
            else A.SFX.punch();
            A.vibrate(10);
          } else if (tag === 'Dismantle' || tag === 'King Slash') {
            A.SFX.slashHit();
          } else if (tag === 'Wall Crush') {
            A.SFX.punch();
          }
        }
        const col = attacker?.side === 'gojo' ? '#9ee0ff' : '#ff8a7a';
        spawnSparks(hx, hy, hz, dir, heavy ? 14 : 8, col, heavy ? 640 : 480);
        spawnRing(hx, hy, hz, 12, heavy ? 120 : 70, heavy ? 'rgba(255,241,209,0.9)' : 'rgba(255,241,209,0.6)', 0.22, heavy ? 4 : 2.5, 1);
        if (heavy && finalDmg >= 140) impactFrame('invert', 0.045);
        spawnPopup(hx + (Math.random() - 0.5) * 30, hy - 225 - target.z, `${finalDmg}`, isTechnique ? '#bfe8ff' : '#fff1d1', finalDmg >= 140 ? 1.3 : 1, 'dmg');
        if (tag && finalDmg >= 40) spawnPopup(hx, hy - 262 - target.z, tag, '#e6c484', 0.8, 'tag');
      }
    }

    // Finisher intercept
    if (target.hp <= 0) {
      if (finisher === 'purple') {
        startKOFinisher('koPurple', attacker || fighters[1 - target.idx], target);
        return true;
      }
      if (finisher === 'worldSlash') {
        startKOFinisher('koWorldSlash', attacker || fighters[1 - target.idx], target);
        return true;
      }
      startKO(attacker || fighters[1 - target.idx], target, tag === 'World Slash');
      return true;
    }

    // Combo break protection
    target.comboTakenHits++;
    target.comboTakenDmg += finalDmg;
    if (target.comboTakenHits >= 5 || target.comboTakenDmg >= 400) {
      target.comboTakenHits = 0;
      target.comboTakenDmg = 0;
      target.invuln = 0.45;
      target.stunT = 0.2;
      target.vx = (dir || 1) * 420;
      target.wallCrushDmg = 0;
      target.vz = Math.max(target.vz, 240);
      spawnRing(target.x, target.y, 80, 20, 140, 'rgba(251,191,36,0.95)', 0.35, 4, 1);
      spawnPopup(target.x, target.y - 250, 'COMBO BREAK!', '#fbbf24', 1.0);
    }

    return true;
  }

  /* ════════════════ Skills & Input Buffer ════════════════ */
  function cdMult(f) {
    return (domain && domain.kind === 'void' && domain.owner === f.idx) ? 0.6 : 1.0;
  }
  const BF_PERFECT = 0.32, BF_WINDOW = 0.075;

  function queueOrTrigger(f, act) {
    if (!f) return;
    if (triggerAction(f, act)) return;
    if (state === 'fight' && !paused && !cine && !ko) {
      f.inputBuf = { act, t: 0.14 };
    }
  }

  function canHitCancel(f, act) {
    return f.state === 'attack' && f.attackLanded && act !== 'atk' && act !== 'heal';
  }

  function triggerAction(f, act) {
    if (act === 'ult' && domain && domain.owner !== f.idx) {
      if (domain.age > 4.5) return false;
      const opening = cine && cine.kind === domain.kind && cine.caster.idx === domain.owner;
      if (state === 'fight' && !paused && !rotateBlock && !ko && (!cine || opening)
          && f.hp > 0 && f.ce >= 100 && f.burnoutT <= 0) {
        f.ce = 0;
        f.invuln = 1.0;
        f.pendingAttackHit = null;
        cine = null;
        startClash(f);
        return true;
      }
    }
    if (inputLocked()) return false;
    if (f.stunT > 0 || f.state === 'hurt' || f.hp <= 0) return false;
    const opp = fighters[1 - f.idx];

    if (act === 'atk') {
      if (f.state === 'attack' && f.stateT < f.stateDur * 0.55) return false;
      if (f.state === 'cast' || f.bowCharge || f.rctCharge) return false;
      if (Math.abs(opp.x - f.x) > 15) f.dir = opp.x >= f.x ? 1 : -1;

      // Soft Y-axis assist
      if (Math.abs(opp.x - f.x) < 180 && Math.abs(opp.y - f.y) < 95) {
        const dy = opp.y - f.y;
        f.y = clamp(f.y + clamp(dy, -32, 32), GROUND_TOP, GROUND_BOT);
      }

      const empowered = f.empT > 0;
      if (empowered) f.empT = 0;

      if (f.comboWindow > 0 && f.combo < 3) f.combo++;
      else f.combo = 1;

      let bf = false;
      if (f.side === 'gojo' && f.combo === 3) {
        if (f.isAI) {
          bf = Math.random() < (aiDiff === 'easy' ? 0.12 : aiDiff === 'normal' ? 0.32 : 0.55);
        } else if (f.bfRing) {
          const off = Math.abs(f.bfRing.t - BF_PERFECT);
          bf = off <= BF_WINDOW;
          f.bfRing.result = bf ? 'hit' : 'miss';
          f.bfRing.resT = 0;
          if (bf) { if (A) A.SFX.ring(); }
          else { if (A) A.SFX.ringMiss(); spawnPopup(f.x + f.dir * 70, f.y - 250, off < 0.16 ? 'So close!' : 'Off beat', '#a99576', 0.85); }
        }
      }

      f.state = 'attack';
      f.stateT = 0;
      f.stateDur = f.combo === 3 ? (f.side === 'sukuna' ? 0.36 : 0.34) : (f.combo === 2 ? 0.25 : 0.23);
      f.comboWindow = 0.68;
      f.attackLanded = false;
      f.vx = f.dir * (empowered ? 680 : (f.combo === 3 ? 280 : 170));
      if (f.side === 'gojo' && f.combo === 2) f.vz = Math.max(f.vz, 210);
      if (f.side === 'sukuna' && f.combo === 3) f.vz = Math.max(f.vz, 360);
      f.pendingAttackHit = { stage: f.combo, bf, empowered };
      f.attackMeta = { stage: f.combo, bf, empowered, slamDone: false, ghostDone: false };
      if (f.side === 'gojo' && f.combo === 2 && !f.isAI) f.bfRing = { t: 0, result: null, resT: 0 };
      if (f.combo !== 2 && !(f.bfRing && f.bfRing.result)) f.bfRing = null;
      if (A) { if (f.side === 'gojo') A.SFX.whoosh(); else A.SFX.clawSwing(); }
      return true;
    }

    if (f.state === 'cast' || f.bowCharge || f.rctCharge) return false;
    if (f.state === 'attack' && !canHitCancel(f, act)) return false;

    if (act === 'dash') {
      if (f.cds.dash > 0) return false;
      f.cds.dash = f.maxCds.dash * cdMult(f);
      f.pendingAttackHit = null;
      const mv = getMoveVec(f);
      const dx = mv.x !== 0 ? mv.x : (f.isAI ? (opp.x > f.x ? 1 : -1) : f.dir);
      const dy = mv.y;
      const sp = f.side === 'gojo' ? 680 : 720;
      f.vx = dx * sp;
      f.vy = dy * 420;
      f.invuln = 0.22;
      f.justDodgeT = 0.18;
      if (f.side === 'gojo') f.infinityT = 0.35;
      f.state = 'dash'; f.stateT = 0; f.stateDur = 0.2;
      if (A) A.SFX.dash();
      spawnParticles(f.x, f.y, 10, 8, f.side === 'gojo' ? '#38bdf8' : '#ef4444', 140, 4, 300, 'smoke');
      spawnRing(f.x, f.y, 2, 20, 90, f.side === 'gojo' ? 'rgba(125,211,252,0.7)' : 'rgba(239,68,68,0.7)', 0.25, 3);
      return true;
    }

    if (act === 'heal') {
      const needHeal = f.hp < f.maxHp || f.burnoutT > 0;
      if (f.cds.heal > 0 || f.ce < 45 || !needHeal) return false;
      f.ce -= 45;
      f.cds.heal = f.maxCds.heal * cdMult(f);
      const isAwakenRct = f.side === 'gojo' && f.awakened && f.stats.blackFlash >= 1;
      if (isAwakenRct) {
        performHeal(f, 240);
      } else {
        const amounts = [200, 160, 120];
        const amt = amounts[Math.min(f.healUses, 2)];
        f.healUses++;
        f.state = 'cast'; f.stateT = 0; f.stateDur = 0.22;
        f.rctCharge = { t: 0.18, amt };
        if (A) A.SFX.crystal();
      }
      return true;
    }

    if (f.burnoutT > 0) {
      if (!f.isAI && !bufRetry) spawnPopup(f.x, f.y - 230, 'Burnout · Press H to recover', '#a99576', 0.92);
      return false;
    }

    if (act === 's1') {
      // Sukuna World Slash
      if (f.side === 'sukuna' && f.adaptLevel >= 4 && f.wsArmDelay <= 0 && f.cds.worldSlash <= 0 && f.ce >= 55) {
        f.ce -= 55;
        f.cds.worldSlash = f.maxCds.worldSlash;
        f.adapt = 50;
        f.adaptLevel = 2;
        f.wheelTarget -= Math.PI / 2;
        f.stats.worldSlashes++;
        f.dir = opp.x >= f.x ? 1 : -1;
        f.state = 'cast'; f.stateT = 0; f.stateDur = 0.5;
        startCine('wsChant', { caster: f, target: opp });
        return true;
      }

      const cost = f.side === 'gojo' ? 20 : 22;
      if (f.cds.s1 > 0 || f.ce < cost) return false;
      f.ce -= cost;
      f.cds.s1 = f.maxCds.s1 * cdMult(f);
      f.pendingAttackHit = null;
      f.dir = opp.x >= f.x ? 1 : -1;
      f.state = 'cast'; f.stateT = 0; f.stateDur = 0.26;
      if (f.side === 'gojo') {
        if (A) { A.SFX.blue(); A.playVo('gojo', 'gojoBlue'); }
        projectiles.push({
          kind: 'blue', owner: f.idx, x: f.x + f.dir * 64, y: f.y, vx: f.dir * 380, vy: 0,
          r: 42, life: 4.0, maxLife: 4.0, tick: 0.2, spin: 0,
          shield: 2, maxShield: 2, firstHitDone: false, hitByCasts: new Set()
        });
      } else {
        const d = dist(f.x, f.y, opp.x, opp.y);
        if (d < 195 && Math.abs(f.y - opp.y) < 75) {
          if (A) { A.SFX.slash(); setTimeout(() => A.SFX.slash(), 60); }
          slashLines.push({ x: opp.x, y: opp.y - 100, life: 0.35, maxLife: 0.35, grid: true });
          addScar('slash', opp.x, opp.y, 48);
          const hit = applyHit(f, opp, { dmg: 138, kbX: f.dir * 220, kbZ: 150, stun: 0.42, isTechnique: true, tag: 'Cleave' });
          if (hit) {
            f.kaizoT = 10.0;
            if (f.awakened && f.everMaxAdapt) zones.push({ kind: 'crimsonScar', owner: f.idx, x: opp.x, y: opp.y, life: 0.50, maxLife: 0.50 });
          }
        } else {
          if (A) { A.SFX.slash(); A.playVo('sukuna', 'sukDism'); }
          const cast = { remainingDmg: 110 };
          [-0.22, 0, 0.22].forEach(ang => {
            const sp = 700;
            projectiles.push({
              kind: 'dismantle', owner: f.idx, cast, x: f.x + f.dir * 52, y: f.y,
              vx: Math.cos(ang) * f.dir * sp, vy: Math.sin(ang) * sp * 0.55,
              r: 30, life: 1.2, maxLife: 1.2, trail: []
            });
          });
          if (f.awakened && f.everMaxAdapt) zones.push({ kind: 'crimsonScar', owner: f.idx, x: opp.x, y: opp.y, life: 0.50, maxLife: 0.50 });
        }
      }
      return true;
    }

    if (act === 's2') {
      if (f.side === 'gojo') {
        const blueOrb = projectiles.find(b => b.kind === 'blue' && b.owner === f.idx);
        // Upgrade to Hollow Purple
        if (blueOrb && f.ce >= 35 && f.cds.purple <= 0) {
          f.ce -= 35;
          f.cds.purple = f.maxCds.purple;
          f.stats.purples++;
          f.pendingAttackHit = null;
          f.dir = opp.x >= f.x ? 1 : -1;
          f.state = 'cast'; f.stateT = 0; f.stateDur = 0.5;
          const bIdx = projectiles.indexOf(blueOrb);
          if (bIdx >= 0) projectiles.splice(bIdx, 1);
          startCine('purple', { caster: f, target: opp, b: { x: blueOrb.x, y: blueOrb.y } });
          return true;
        }
        // Standard Red
        if (f.cds.s2 > 0 || f.ce < 26) return false;
        f.ce -= 26;
        f.cds.s2 = f.maxCds.s2 * cdMult(f);
        f.pendingAttackHit = null;
        f.dir = opp.x >= f.x ? 1 : -1;
        f.vx = -f.dir * 90; // Recoil
        f.state = 'cast'; f.stateT = 0; f.stateDur = 0.30;
        if (A) { A.SFX.red(); A.playVo('gojo', 'gojoRed'); }
        projectiles.push({ kind: 'red', owner: f.idx, x: f.x + f.dir * 58, y: f.y, vx: f.dir * 800, vy: (opp.y - f.y) * 0.42, r: 26, life: 1.4, maxLife: 1.4, trail: [] });
        return true;
      } else {
        // Sukuna Furnace startup
        if (f.cds.s2 > 0 || f.ce < 30) return false;
        f.ce -= 30;
        f.cds.s2 = f.maxCds.s2 * cdMult(f);
        f.pendingAttackHit = null;
        f.dir = opp.x >= f.x ? 1 : -1;
        f.state = 'cast'; f.stateT = 0; f.stateDur = 0.34;
        f.bowCharge = { t: 0.22, total: 0.22 };
        if (A) { A.SFX.bowDraw(); A.playVo('sukuna', 'sukFuga'); }
        return true;
      }
    }

    if (act === 'ult') {
      if (f.ce < 100) {
        if (!f.isAI && !bufRetry) spawnPopup(f.x, f.y - 230, `Need 100 CE (${Math.floor(f.ce)}/100)`, '#a99576', 0.9);
        return false;
      }
      f.ce = 0;
      f.invuln = 1.0;
      f.pendingAttackHit = null;
      activateDomain(f);
      return true;
    }
    return false;
  }

  function performHeal(f, amt) {
    const hadBurnout = f.burnoutT > 0;
    f.burnoutT = 0;
    f.hp = Math.min(f.maxHp, f.hp + amt);
    if (A) A.SFX.heal();
    for (let i = 0; i < 16; i++) pushParticle({ kind: 'ember', x: f.x + (Math.random() - 0.5) * 80, y: f.y + (Math.random() - 0.5) * 20, z: Math.random() * 60, vx: 0, vy: 0, vz: 120 + Math.random() * 160, color: '#4ade80', size: 3 + Math.random() * 3, life: 0.8, maxLife: 0.8, grav: -60 });
    spawnRing(f.x, f.y, 2, 20, 120, 'rgba(74,222,128,0.8)', 0.4, 3);
    spawnPopup(f.x, f.y - 235, hadBurnout ? `RCT Clear +${amt}` : `RCT Heal +${amt}`, '#4ade80', 1.05);
  }

  function activateDomain(f, instant = false) {
    f.stats.domainWins++;
    f.state = 'cast'; f.stateT = 0; f.stateDur = 0.4;
    if (instant) { openDomain(f); return; }
    startCine(f.side === 'gojo' ? 'void' : 'shrine', { caster: f, target: fighters[1 - f.idx] });
  }
  function voidStun(target, duration) {
    target.stunT = Math.max(target.stunT, duration);
    target.vx = 0; target.vy = 0;
    target.wallCrushDmg = 0;
  }
  function domainMoveScale(f) {
    return domain && domain.kind === 'void' && domain.owner !== f.idx ? 0.55 : 1;
  }
  function openDomain(f) {
    const kind = f.side === 'gojo' ? 'void' : 'shrine';
    domain = { owner: f.idx, kind, timer: 7.5, maxTimer: 7.5, ticks: 0, stunPulse: 1.80, age: 0, rain: 0, rise: 1 };
    domainOut = null;
    if (kind === 'void') voidStun(fighters[1 - f.idx], 0.95);
    $('hudStage').textContent = kind === 'void' ? CAMPUSES[campusKey].voidName : CAMPUSES[campusKey].shrineName;
    if (A) A.hijackBgmForDomain(f.side);
  }

  function startKO(winner, loser, byWorldSlash) {
    if (ko || state !== 'fight') return;
    if (cine) { cine = null; }
    ko = { t: 0, winner, loser, byWorldSlash };
    timeScale = 0.2; slowT = 0;
    cam.follow = false; cam.tx = loser.x; cam.ty = loser.y - 120; cam.tz = 1.38; cam.speed = 6;
    flash('#ffffff', 0.12); addTrauma(0.7);
    stageEl.classList.add('cine');
    if (A) { A.setBgmMode('duck'); A.SFX.ko(); }
    spawnStamp('FINISH', W / 2, H * 0.42, 150, '#fff1d1', { life: 1.6, glow: loser.side === 'gojo' ? '#ef4444' : '#38bdf8' });
  }

  function startKOFinisher(kind, winner, loser) {
    if (ko || state !== 'fight') return;
    cine = null; ko = null;
    startCine(kind, { winner, loser, byWorldSlash: kind === 'koWorldSlash', byPurple: kind === 'koPurple' });
  }

  /* ════════════════ Camera ════════════════ */
  function camView() {
    const z = cam.zoom * (1 + cam.punch);
    const vw = W / z, vh = H / z;
    return { z, cx: clamp(cam.x, vw / 2, W - vw / 2), cy: clamp(cam.y, vh / 2, H - vh / 2) };
  }
  function toScreen(x, y) {
    const v = camView();
    return { x: (x - v.cx) * v.z + W / 2, y: (y - v.cy) * v.z + H / 2 };
  }
  function applyCamera() {
    const v = camView();
    const s = cam.trauma * cam.trauma;
    const ox = 24 * s * wobble(realT * 37) + cam.kickX, oy = 17 * s * wobble(realT * 31 + 7) + cam.kickY, rot = 0.028 * s * wobble(realT * 23 + 3);
    ctx.translate(W / 2 + ox, H / 2 + oy);
    ctx.rotate(rot);
    ctx.scale(v.z, v.z);
    ctx.translate(-v.cx, -v.cy);
  }
  function updateCam(real) {
    if (cam.follow && fighters.length === 2) {
      const [a, b] = fighters;
      cam.tx = (a.x + b.x) / 2;
      cam.ty = (a.y + b.y) / 2 - 120 - (a.z + b.z) * 0.25;
      const d = Math.hypot(a.x - b.x, (a.y - b.y) * 1.6);
      cam.tz = clamp(1.16 - d / 2600, 1.0, 1.13);
    }
    const k = 1 - Math.exp(-cam.speed * real);
    cam.x += (cam.tx - cam.x) * k;
    cam.y += (cam.ty - cam.y) * k;
    cam.zoom += (cam.tz - cam.zoom) * k;
    if (cam.follow && !cine && !ko) cam.speed += (7 - cam.speed) * (1 - Math.exp(-real * 1.2));
    cam.trauma = Math.max(0, cam.trauma - real * 1.7);
    cam.punch *= Math.exp(-real * 9);
    cam.kickX *= Math.exp(-real * 14);
    cam.kickY *= Math.exp(-real * 14);
  }
  function snapWorld() {
    const prev = ctx;
    ctx = snapCtx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    drawWorld(realT);
    drawScreenFx();
    ctx = prev;
  }
  function snapScreen() {
    snapCtx.setTransform(1, 0, 0, 1, 0, 0);
    snapCtx.globalAlpha = 1; snapCtx.globalCompositeOperation = 'source-over';
    snapCtx.drawImage(canvas, 0, 0, W, H);
  }

  /* ════════════════ Cinematic Helpers ════════════════ */
  function pathPoly(pts, begin = true) {
    if (begin) ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
  }
  function drawStampText(text, x, y, size, p, o = {}) {
    if (p <= 0) return;
    const { fill = '#fff1d1', stroke = '#000', glow = null, vertical = false, align = 'center', alpha = 1, grad = null, font = FONT_BRUSH, weight = 900, rot = 0 } = o;
    if (alpha <= 0) return;
    const e = easeOutExpo(clamp(p, 0, 1));
    const s = 1 + (1 - e) * 1.3;
    const lw = o.lw || Math.max(3, size * 0.11);
    ctx.save();
    ctx.globalAlpha = alpha * clamp(p * 4, 0, 1);
    ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
    ctx.font = `${weight} ${size}px ${font}`;
    ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    const chars = vertical ? [...text] : [text];
    let fillStyle = fill;
    if (grad) {
      const g = ctx.createLinearGradient(0, -size * 0.55, 0, size * 0.55);
      grad.forEach(([o2, c2]) => g.addColorStop(o2, c2));
      fillStyle = g;
    }
    chars.forEach((ch, i) => {
      const yy = vertical ? (i - (chars.length - 1) / 2) * size * 1.06 : 0;
      if (glow) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = glow;
        ctx.globalAlpha *= 0.14; ctx.lineWidth = lw * 4.6; ctx.strokeText(ch, 0, yy);
        ctx.globalAlpha *= 2.2; ctx.lineWidth = lw * 2.2; ctx.strokeText(ch, 0, yy);
        ctx.restore();
      }
      ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.strokeText(ch, 0, yy);
      ctx.fillStyle = vertical && grad ? fill : fillStyle;
      if (vertical && grad) {
        const g = ctx.createLinearGradient(0, yy - size * 0.55, 0, yy + size * 0.55);
        grad.forEach(([o2, c2]) => g.addColorStop(o2, c2));
        ctx.fillStyle = g;
      }
      ctx.fillText(ch, 0, yy);
    });
    ctx.restore();
  }
  function speedLines(cx, cy, n, r0, r1, color, alpha, seed, width = 1, mode = 'lighter') {
    if (alpha <= 0) return;
    ctx.save();
    ctx.globalCompositeOperation = mode;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const a = hash(seed * 0.37 + i * 3.1) * TAU;
      const w = (0.004 + hash(seed + i * 1.7) * 0.012) * width;
      const ri = r0 * (0.75 + hash(seed * 1.3 + i) * 0.7);
      ctx.moveTo(cx + Math.cos(a - w) * r1, cy + Math.sin(a - w) * r1);
      ctx.lineTo(cx + Math.cos(a + w) * r1, cy + Math.sin(a + w) * r1);
      ctx.lineTo(cx + Math.cos(a) * ri, cy + Math.sin(a) * ri);
      ctx.closePath();
    }
    ctx.fill();
    ctx.restore();
  }
  function boltPts(x1, y1, x2, y2, segs, amp, seed) {
    const pts = [[x1, y1]];
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len;
    for (let i = 1; i < segs; i++) {
      const u = i / segs;
      const off = (hash(seed * 7.1 + i * 13.7) - 0.5) * 2 * amp * Math.sin(u * Math.PI);
      pts.push([x1 + dx * u + nx * off, y1 + dy * u + ny * off]);
    }
    pts.push([x2, y2]);
    return pts;
  }
  function strokeBolt(pts, color, w) {
    ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.stroke();
  }
  function glowAt(color, x, y, w, h = w, alpha = 1) {
    if (alpha <= 0) return;
    const pa = ctx.globalAlpha;
    ctx.globalAlpha = pa * alpha;
    ctx.drawImage(glowTex(color), x - w / 2, y - h / 2, w, h);
    ctx.globalAlpha = pa;
  }
  function makeRadialShards(cx, cy, radii) {
    const sectors = 12;
    const vert = radii.map((r, ri) => Array.from({ length: sectors }, (_, s) => {
      if (ri === 0) return [cx, cy];
      const a = (s / sectors) * TAU + (hash(ri * 31 + s) - 0.5) * (TAU / sectors) * 0.55;
      const rr = r * (0.82 + hash(ri * 17 + s * 7) * 0.36);
      return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.86];
    }));
    const shards = [];
    for (let ri = 0; ri < radii.length - 1; ri++) {
      for (let s = 0; s < sectors; s++) {
        const s2 = (s + 1) % sectors;
        const pts = ri === 0 ? [vert[0][0], vert[1][s], vert[1][s2]] : [vert[ri][s], vert[ri][s2], vert[ri + 1][s2], vert[ri + 1][s]];
        const scx = pts.reduce((a, p) => a + p[0], 0) / pts.length, scy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
        shards.push({ pts, cx: scx, cy: scy, r0: radii[ri] * 0.9, rel: 0, spin: (hash(ri * 5 + s * 11) - 0.5) * 7, sp: 0.75 + hash(ri + s * 3) * 0.6 });
      }
    }
    return shards;
  }
  function makeGridShards(x0, x1, cols, rows) {
    const vx = [], shards = [];
    for (let r = 0; r <= rows; r++) {
      vx.push([]);
      for (let c = 0; c <= cols; c++) {
        const edge = c === 0 || c === cols || r === 0 || r === rows;
        const jx = edge ? 0 : (hash(r * 9 + c * 5) - 0.5) * (x1 - x0) / cols * 0.6;
        const jy = edge ? 0 : (hash(r * 3 + c * 13) - 0.5) * H / rows * 0.6;
        vx[r].push([x0 + (x1 - x0) * c / cols + jx, H * r / rows + jy]);
      }
    }
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const pts = [vx[r][c], vx[r][c + 1], vx[r + 1][c + 1], vx[r + 1][c]];
      const scx = pts.reduce((a, p) => a + p[0], 0) / 4, scy = pts.reduce((a, p) => a + p[1], 0) / 4;
      shards.push({ pts, cx: scx, cy: scy, spin: (hash(r * 7 + c) - 0.5) * 5, sp: 0.6 + hash(r + c * 9) * 0.8, delay: hash(r * 2 + c * 7) * 0.12 });
    }
    return shards;
  }
  function drawShard(sh, ox, oy, rot, sc, alpha, edge = 'rgba(190,235,255,0.85)') {
    if (alpha <= 0) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(sh.cx + ox, sh.cy + oy); ctx.rotate(rot); ctx.scale(sc, sc); ctx.translate(-sh.cx, -sh.cy);
    pathPoly(sh.pts);
    ctx.save(); ctx.clip(); ctx.drawImage(snapCanvas, 0, 0, W, H); ctx.restore();
    ctx.strokeStyle = edge; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.restore();
  }

  /* ════════════════ Cinematic Scheduler ════════════════ */
  const CINE = {};
  function startCine(kind, opts) {
    cine = Object.assign({ kind, t: 0, dur: CINE[kind].dur, fired: {} }, opts);
    stageEl.classList.add('cine');
    if ((kind === 'void' || kind === 'shrine') && cine.target.isAI && !dbg.noAI && canCounterDomain(cine.target)) {
      const chance = aiDiff === 'easy' ? 0.15 : aiDiff === 'normal' ? 0.65 : 0.85;
      if (Math.random() < chance) cine.counterAt = 0.28 + Math.random() * 0.42;
    }
    if (CINE[kind].start) CINE[kind].start(cine);
  }
  function beat(c, name, at) {
    if (!c.fired[name] && c.t >= at) { c.fired[name] = true; return true; }
    return false;
  }
  function endCine() {
    const c = cine;
    cine = null;
    if (CINE[c.kind].end) CINE[c.kind].end(c);
    if (!cine) {
      stageEl.classList.remove('cine');
      cam.follow = true;
      if (cam.speed > 6) cam.speed = 5;
      $('counterBanner').classList.add('hidden');
      $('mobileCounterBtn').classList.add('hidden');
    }
  }

  /* ── 0. Intro 1.5s Face-Off ── */
  CINE.intro = {
    dur: 1.50,
    covers: () => true,
    start() {
      if (A) A.SFX.whoosh();
    },
    update(c) {
      if (beat(c, 'bgm', 0.40)) {
        if (A) A.startMatchBgm(p1Side);
      }
      if (beat(c, 'slam', 1.00)) {
        if (A) { A.SFX.drum(); A.vibrate(25); }
        addTrauma(0.35);
      }
    },
    end() {
      say('Shinjuku Showdown — Begin!', 2.4);
    },
    draw(c) {
      const t = c.t;
      ctx.fillStyle = '#070605'; ctx.fillRect(0, 0, W, H);
      if (imgOk(IMG.bgShinjuku)) {
        ctx.save(); ctx.globalAlpha = 0.22; ctx.drawImage(IMG.bgShinjuku, 0, 0, W, H); ctx.restore();
      }
      const pIn = easeOutExpo(seg(t, 0, 0.35));
      const pOut = seg(t, 1.18, 1.50);
      const offL = (1 - pIn) * -760 - pOut * 220;
      const offR = (1 - pIn) * 760 + pOut * 220;
      const alpha = 1 - pOut * 0.75;

      // Left slash
      ctx.save();
      ctx.globalAlpha = alpha;
      pathPoly([[0, 0], [W * 0.56 + offL, 0], [W * 0.44 + offL, H], [0, H]]);
      ctx.clip();
      const gl = ctx.createLinearGradient(0, 0, W * 0.6, H);
      gl.addColorStop(0, '#071a33'); gl.addColorStop(0.55, '#0c2e54'); gl.addColorStop(1, '#050914');
      ctx.fillStyle = gl; ctx.fillRect(0, 0, W, H);
      const sprL = c.p1.side === 'gojo' ? IMG.gojoIdle : IMG.sukunaIdle;
      if (imgOk(sprL)) {
        const ih = 380, iw = ih * sprL.naturalWidth / sprL.naturalHeight;
        ctx.drawImage(sprL, 260 + offL - iw / 2, H - 72 - ih, iw, ih);
      }
      ctx.fillStyle = '#7dd3fc'; ctx.font = `700 18px ${FONT_BRUSH}`; ctx.textAlign = 'left';
      ctx.fillText(`1P · ${CHAR_META[c.p1.side].short}   ♪ ${CHAR_META[c.p1.side].bgmTitle}`, 64 + offL, 126);
      ctx.fillStyle = '#e0f2fe'; ctx.font = `900 44px ${FONT_BRUSH}`;
      ctx.fillText(CHAR_META[c.p1.side].name, 64 + offL, 178);
      ctx.fillStyle = 'rgba(186,230,253,0.8)'; ctx.font = `500 17px ${FONT_BRUSH}`;
      ctx.fillText(CHAR_META[c.p1.side].quote, 64 + offL, 212);
      ctx.restore();

      // Right slash
      ctx.save();
      ctx.globalAlpha = alpha;
      pathPoly([[W * 0.56 + offR, 0], [W, 0], [W, H], [W * 0.44 + offR, H]]);
      ctx.clip();
      const gr = ctx.createLinearGradient(W * 0.4, 0, W, H);
      gr.addColorStop(0, '#3b070a'); gr.addColorStop(0.55, '#5c0d14'); gr.addColorStop(1, '#0e0304');
      ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
      const sprR = c.p2.side === 'gojo' ? IMG.gojoIdle : IMG.sukunaIdle;
      if (imgOk(sprR)) {
        const ih = 410, iw = ih * sprR.naturalWidth / sprR.naturalHeight;
        ctx.save();
        ctx.translate(1020 + offR, H - 72); ctx.scale(-1, 1);
        ctx.drawImage(sprR, -iw / 2, -ih, iw, ih);
        ctx.restore();
      }
      ctx.fillStyle = '#fca5a5'; ctx.font = `700 18px ${FONT_BRUSH}`; ctx.textAlign = 'right';
      ctx.fillText(`♪ ${CHAR_META[c.p2.side].bgmTitle}   ${gameMode === 'ai' ? 'AI' : '2P'} · ${CHAR_META[c.p2.side].short}`, W - 64 + offR, 126);
      ctx.fillStyle = '#fee2e2'; ctx.font = `900 44px ${FONT_BRUSH}`;
      ctx.fillText(CHAR_META[c.p2.side].name, W - 64 + offR, 178);
      ctx.fillStyle = 'rgba(254,202,202,0.8)'; ctx.font = `500 17px ${FONT_BRUSH}`;
      ctx.fillText(CHAR_META[c.p2.side].quote, W - 64 + offR, 212);
      ctx.restore();

      // Letterbox bars
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, W, 68);
      ctx.fillRect(0, H - 68, W, 68);
      ctx.fillStyle = 'rgba(230,196,132,0.3)';
      ctx.fillRect(0, 68, W, 1); ctx.fillRect(0, H - 69, W, 1);

      // Center lightning seam
      if (t >= 0.30 && t < 1.15) {
        const vsP = seg(t, 0.30, 0.48);
        const vsA = 1 - seg(t, 0.96, 1.06);
        drawStampText('VS', W / 2, H / 2, 56, vsP, { fill: '#f6dfa6', stroke: '#17120a', glow: '#e6c484', alpha: vsA });
      }
      if (t >= 0.98) {
        drawStampText('FIGHT', W / 2, H / 2 - 12, 116, seg(t, 0.98, 1.12), {
          grad: [[0, '#fffaf0'], [0.55, '#f3d79b'], [1, '#a77f3e']],
          stroke: '#000', glow: '#e6c484', alpha: 1 - pOut
        });
      }
    }
  };

  /* ── 1. Infinite Void ── */
  CINE.void = {
    dur: 2.75,
    covers: t => t >= 0.42 && t < 2.15,
    start(c) {
      const f = c.caster;
      cam.follow = false; cam.tx = f.x; cam.ty = f.y - 130; cam.tz = 1.45; cam.speed = 9;
      if (A) {
        A.SFX.inhale(); A.SFX.crystal();
        A.setBgmMode('duck');
      }
    },
    update(c) {
      const t = c.t;
      fx.letterbox = 74 * easeOutCubic(seg(t, 0, 0.30)) * (1 - easeInOut(seg(t, 2.20, 2.75)));
      fx.desat = t < 0.42 ? 0.90 * seg(t, 0, 0.20) : 0;
      fx.dark = t < 0.42 ? 0.45 * seg(t, 0, 0.25) : 0;
      if (beat(c, 'vo', 0.25) && A) A.playVo('gojo', 'gojoVoid');
      for (let i = 0; i < 4; i++) if (beat(c, 'ch' + i, 0.48 + i * 0.09) && A) { A.SFX.drum(); addTrauma(0.12); }
      if (beat(c, 'ring', 1.05) && A) A.SFX.domain();
      if (beat(c, 'sil', 1.25) && A) A.setBgmMode('silent');
      if (beat(c, 'flash', 1.42) && A) A.SFX.charge();
      if (beat(c, 'boom', 1.80)) {
        impactFrame('invert', 0.06);
        if (A) { A.SFX.glass(); A.SFX.boom(); }
        addTrauma(0.65);
        openDomain(c.caster);
        spawnPopup(c.target.x, c.target.y - 245, 'Information Overload', '#bfe9ff', 1.2);
      }
      if (beat(c, 'camBack', 2.15)) { cam.follow = true; cam.speed = 2.6; }
    },
    draw(c, rt) {
      const t = c.t;
      // Act 1: Blindfold reveal
      if (t < 0.42) {
        const p = easeOutExpo(seg(t, 0, 0.18));
        const hh = 190 * p;
        ctx.save();
        ctx.fillStyle = '#02040a';
        ctx.fillRect(0, H / 2 - hh / 2, W, hh);
        ctx.globalCompositeOperation = 'lighter';
        for (const [ex, ey] of [[W / 2 - 86, H / 2], [W / 2 + 86, H / 2]]) {
          glowAt('rgba(56,189,248,1)', ex, ey, 110, 80, p);
          glowAt('rgba(186,230,253,1)', ex, ey, 620 * p, 9, p * 0.9);
        }
        ctx.restore();
        ctx.fillStyle = '#7dd3fc';
        ctx.fillRect(0, H / 2 - hh / 2, W, 2);
        ctx.fillRect(0, H / 2 + hh / 2 - 2, W, 2);
        return;
      }
      // Act 2: Gojo cut-in
      if (t >= 0.42 && t < 1.25) {
        const p = easeOutExpo(seg(t, 0.42, 0.56));
        ctx.fillStyle = '#02040a'; ctx.fillRect(0, 0, W, H);
        const kb = 1.04 + 0.08 * seg(t, 0.42, 1.25);
        ctx.save();
        ctx.globalAlpha = p;
        ctx.translate(640, 306); ctx.scale(kb, kb); ctx.translate(-640, -306);
        if (imgOk(IMG.gojoCutin)) ctx.drawImage(IMG.gojoCutin, 0, -54, W, H);
        ctx.restore();
        const pa = 1 - seg(t, 1.05, 1.25);
        ['D O', 'M A', 'I N', '!!'].forEach((ch, i) => {
          drawStampText(ch, 112, 160 + i * 92, 82, seg(t, 0.48 + i * 0.09, 0.60 + i * 0.09), { fill: '#ffffff', stroke: '#06101e', glow: '#38bdf8', alpha: pa });
        });
        if (t >= 1.05) {
          const wp = seg(t, 1.05, 1.25);
          ctx.save();
          ctx.strokeStyle = `rgba(255,255,255,${1 - wp * 0.3})`; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.arc(640, 340, 24 + wp * 950, 0, TAU); ctx.stroke();
          ctx.fillStyle = `rgba(0,0,0,${wp})`; ctx.fillRect(0, 0, W, H);
          ctx.restore();
        }
        return;
      }
      // Act 3: Singularity void
      if (t >= 1.25 && t < 2.15) {
        if (t < 1.42) {
          ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(640, 360, 120, 0, TAU); ctx.stroke();
        } else if (t < 1.80) {
          const stepIdx = Math.floor((t - 1.42) / 0.05);
          ctx.fillStyle = stepIdx % 2 === 0 ? '#030816' : '#0b0314';
          ctx.fillRect(0, 0, W, H);
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const ox = (hash(stepIdx * 7) - 0.5) * 32;
          ctx.fillStyle = 'rgba(56,189,248,0.55)';
          ctx.font = `900 ${190 + (stepIdx % 3) * 35}px ${FONT_NUM}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('∞', 640 + ox, 340);
          ctx.fillStyle = 'rgba(244,63,94,0.45)';
          ctx.fillText('∞', 640 - ox, 340);
          if (imgOk(IMG.sukunaHurt)) {
            const tw = tinted(IMG.sukunaHurt, '#ffffff');
            if (tw) { ctx.globalAlpha = 0.25 + (stepIdx % 2) * 0.3; ctx.drawImage(tw, 490 + ox, 160, 300, 340); }
          }
          ctx.restore();
        } else {
          const s = 1.25 - 0.25 * easeOutCubic(seg(t, 1.80, 2.15));
          ctx.save();
          ctx.translate(640, 360); ctx.scale(s, s); ctx.translate(-640, -360);
          drawVoidBackdrop(rt);
          ctx.restore();
          drawStampText('INFINITE VOID', W / 2, 612, 66, seg(t, 1.82, 1.98), {
            grad: [[0, '#ffffff'], [0.5, '#bae6fd'], [1, '#38bdf8']], stroke: '#040b18', glow: '#38bdf8'
          });
        }
      }
    }
  };

  /* ── 2. Malevolent Shrine ── */
  CINE.shrine = {
    dur: 2.80,
    covers: t => t >= 0.42 && t < 2.05,
    start(c) {
      const f = c.caster;
      cam.follow = false; cam.tx = f.x; cam.ty = f.y - 130; cam.tz = 1.45; cam.speed = 9;
      if (A) { A.SFX.bell(); A.SFX.waterDrop(); A.setBgmMode('duck'); }
    },
    update(c) {
      const t = c.t;
      fx.letterbox = 74 * easeOutCubic(seg(t, 0, 0.30)) * (1 - easeInOut(seg(t, 2.25, 2.80)));
      fx.desat = t < 0.42 ? 0.7 * seg(t, 0, 0.25) : 0;
      fx.tint = '#a11a1a';
      fx.tintA = t < 0.42 ? 0.45 * seg(t, 0, 0.25) : 0;
      if (beat(c, 'vo', 0.15) && A) A.playVo('sukuna', 'sukShrine');
      for (let i = 0; i < 4; i++) if (beat(c, 'ch' + i, 0.48 + i * 0.09) && A) { A.SFX.drum(); addTrauma(0.12); }
      if (beat(c, 'rise', 1.30)) {
        if (A) A.SFX.boom();
        openDomain(c.caster);
        domain.rise = 0;
        addTrauma(0.45);
      }
      if (domain && domain.kind === 'shrine' && t >= 1.30) {
        domain.rise = easeOutCubic(seg(t, 1.30, 2.00));
      }
      if (beat(c, 'sil', 2.05) && A) A.setBgmMode('silent');
      if (beat(c, 'sl', 2.18)) {
        if (A) { A.SFX.slash(); A.SFX.boom(); A.hijackBgmForDomain('sukuna'); }
        addTrauma(0.75);
        for (let i = 0; i < 16; i++) addScar('slash', BOUND_L + Math.random() * (BOUND_R - BOUND_L), GROUND_TOP + Math.random() * (GROUND_BOT - GROUND_TOP), 42);
      }
      if (beat(c, 'camBack', 2.20)) { cam.follow = true; cam.speed = 2.6; }
    },
    end() { if (domain) domain.rise = 1; },
    draw(c, rt) {
      const t = c.t;
      // Act 1: Crimson ripples
      if (t < 0.42) {
        const p = seg(t, 0, 0.42);
        ctx.save();
        ctx.fillStyle = `rgba(14,2,3,${0.65 * p})`; ctx.fillRect(0, 420, W, 300);
        ctx.strokeStyle = `rgba(239,68,68,${0.85 * (1 - p * 0.3)})`; ctx.lineWidth = 2.5;
        for (let i = 0; i < 3; i++) {
          const r = Math.max(4, (p * 950 - i * 160));
          ctx.beginPath(); ctx.ellipse(640, 560, r, r * 0.24, 0, 0, TAU); ctx.stroke();
        }
        ctx.restore();
        return;
      }
      // Act 2: Sukuna cut-in
      if (t >= 0.42 && t < 1.30) {
        ctx.fillStyle = '#0c0102'; ctx.fillRect(0, 0, W, H);
        const bg = ctx.createRadialGradient(640, 260, 40, 640, 260, 420);
        bg.addColorStop(0, 'rgba(220,38,38,0.55)'); bg.addColorStop(1, 'rgba(12,1,2,0)');
        ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
        const p = easeOutExpo(seg(t, 0.42, 0.58));
        const kb = 1.0 + 0.06 * seg(t, 0.42, 1.30);
        if (imgOk(IMG.sukunaCutin)) {
          const ih = 660 * kb, iw = ih * IMG.sukunaCutin.naturalWidth / IMG.sukunaCutin.naturalHeight;
          ctx.save(); ctx.globalAlpha = p;
          ctx.drawImage(IMG.sukunaCutin, 640 - iw / 2, H - ih + 30, iw, ih);
          ctx.restore();
        }
        ['D O', 'M A', 'I N', '!!'].forEach((ch, i) => {
          drawStampText(ch, 108, 160 + i * 92, 82, seg(t, 0.48 + i * 0.09, 0.60 + i * 0.09), { fill: '#fff1e6', stroke: '#1a0204', glow: '#ef4444' });
        });
        return;
      }
      // Act 3: Shrine rises
      if (t >= 1.30 && t < 2.05) {
        drawShrineBackdrop(rt, domain ? domain.rise : seg(t, 1.30, 2.00));
        drawStampText('MALEVOLENT SHRINE', W / 2, 612, 62, seg(t, 1.40, 1.58), {
          grad: [[0, '#fff1d1'], [0.5, '#f6b26b'], [1, '#dc2626']], stroke: '#050001', glow: '#ef4444'
        });
        return;
      }
      // Act 4: Blade grid
      if (t >= 2.05 && t < 2.18) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        glowAt('rgba(255,220,200,1)', 640, 280, 90, 90, 1);
        glowAt('rgba(255,255,255,1)', 640, 280, 520, 8, 1);
        ctx.restore();
      } else if (t >= 2.18 && t < 2.62) {
        const sp = seg(t, 2.18, 2.38);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 1 - seg(t, 2.42, 2.62);
        for (let i = 0; i < 16; i++) {
          const ang = (i % 2 === 0 ? 0.55 : -0.55) + (hash(i * 3) - 0.5) * 0.35;
          const cx = (i % 4) * 320 + 160, cy = Math.floor(i / 4) * 160 + 120;
          const dx = Math.cos(ang) * 900 * sp, dy = Math.sin(ang) * 900 * sp;
          ctx.strokeStyle = i < 4 ? '#ffffff' : 'rgba(239,68,68,0.85)';
          ctx.lineWidth = i < 4 ? 7 : 3;
          ctx.beginPath(); ctx.moveTo(cx - dx, cy - dy); ctx.lineTo(cx + dx, cy + dy); ctx.stroke();
        }
        ctx.restore();
      }
    }
  };

  /* ── 3. Hollow Purple ── */
  CINE.purple = {
    dur: 2.75,
    covers: t => t >= 0.18,
    start(c) {
      cam.follow = false; cam.tx = c.caster.x; cam.ty = c.caster.y - 80; cam.tz = 1.4; cam.speed = 12;
      if (A) { A.SFX.inhale(); A.setBgmMode('duck'); }
    },
    update(c) {
      const t = c.t;
      fx.letterbox = 62 * easeOutCubic(seg(t, 0, 0.15));
      for (let i = 0; i < 4; i++) if (beat(c, 'q' + i, 0.22 + i * 0.16) && A) { A.SFX.drum(); addTrauma(0.14); }
      if (beat(c, 'sil', 0.92) && A) { A.setBgmMode('silent'); }
      if (beat(c, 'vo', 0.95) && A) { A.playVo('gojo', 'gojoP2', 1.05, true); }
      if (beat(c, 'snap', 1.05) && A) { A.SFX.snap(); impactFrame('invert', 0.07); addTrauma(0.5); }
    },
    end(c) {
      if (A) A.setBgmMode(domain ? 'domain' : 'normal');
      const f = c.caster, opp = c.target;
      const dx = Math.max(80, Math.abs(opp.x - f.x)) * f.dir;
      const rawAng = Math.atan2(opp.y - f.y, dx);
      const baseAng = f.dir > 0 ? 0 : Math.PI;
      const diff = Math.atan2(Math.sin(rawAng - baseAng), Math.cos(rawAng - baseAng));
      const ang = baseAng + clamp(diff, -14 * Math.PI / 180, 14 * Math.PI / 180);
      zones.push({ kind: 'purpleWarn', owner: f.idx, x: f.x + f.dir * 60, y: f.y, ang, life: 0.18, maxLife: 0.18, fired: false });
      say('Hollow Purple locked — 0.18s dash window!', 1.8);
    },
    draw(c, rt) {
      const t = c.t;
      if (t < 0.18) return;
      ctx.fillStyle = '#090314'; ctx.fillRect(0, 0, W, H);
      if (t < 0.92) {
        const p = easeInCubic(seg(t, 0.18, 0.92));
        const r = 340 * (1 - p);
        const a = p * TAU * 2.2;
        const bx = 640 + Math.cos(a) * r, by = 360 + Math.sin(a) * r * 0.55;
        const rx = 640 - Math.cos(a) * r, ry = 360 - Math.sin(a) * r * 0.55;
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        glowAt('rgba(56,189,248,1)', bx, by, 240, 240, 0.95);
        glowAt('rgba(239,68,68,1)', rx, ry, 240, 240, 0.95);
        strokeBolt(boltPts(bx, by, rx, ry, 9, 24, Math.floor(t * 30)), 'rgba(216,180,254,0.9)', 4);
        ctx.restore();
        const words = [['NINE ROPES', 210, 140], ['POLARIZED LIGHT', 1070, 140], ['CROW & SHOMYO', 220, 580], ['GAP WITHIN', 1060, 580]];
        words.forEach(([w, wx, wy], i) => {
          drawStampText(w, wx, wy, 48, seg(t, 0.22 + i * 0.16, 0.34 + i * 0.16), { fill: '#f3e8ff', stroke: '#140524', glow: '#a855f7' });
        });
      } else if (t < 1.05) {
        ctx.fillStyle = '#040108'; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(640, 360, 6, 0, TAU); ctx.fill();
      } else {
        if (imgOk(IMG.gojoPurple)) {
          const ih = 660, iw = ih * IMG.gojoPurple.naturalWidth / IMG.gojoPurple.naturalHeight;
          ctx.drawImage(IMG.gojoPurple, 640 - iw / 2, H - ih, iw, ih);
        }
        const ex = easeOutExpo(seg(t, 1.05, 2.75));
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        glowAt('rgba(168,85,247,1)', 640, 340, 120 + ex * 1150, 120 + ex * 1150, 0.85);
        ctx.restore();
        drawStampText('HOLLOW PURPLE', 640, 580, 68, seg(t, 1.08, 1.32), {
          grad: [[0, '#ffffff'], [0.5, '#e9d5ff'], [1, '#9333ea']], stroke: '#12031f', glow: '#a855f7'
        });
      }
    }
  };

  /* ── 4. World Slash ── */
  CINE.wsChant = {
    dur: 1.60,
    covers: t => t >= 0.18,
    start(c) {
      c.caster.invuln = 99;
      cam.follow = false; cam.tx = c.caster.x; cam.ty = c.caster.y - 140; cam.tz = 1.32; cam.speed = 10;
      if (A) { A.SFX.wheel(); A.setBgmMode('duck'); }
    },
    update(c) {
      const t = c.t;
      fx.desat = t < 0.18 ? 0.9 * seg(t, 0, 0.14) : 0;
      fx.letterbox = 62 * easeOutCubic(seg(t, 0, 0.15));
      [0.24, 0.56, 0.90].forEach((at, i) => { if (beat(c, 'w' + i, at) && A) { A.SFX.drum(); addTrauma(0.14); } });
      if (beat(c, 'sil', 1.30) && A) A.setBgmMode('silent');
      if (beat(c, 'ws2', 1.32) && A) A.playVo('sukuna', 'sukDism', 1.65, true);
    },
    end(c) {
      if (A) A.setBgmMode(domain ? 'domain' : 'normal');
      const f = c.caster;
      zones.push({ kind: 'worldSlashWarn', owner: f.idx, x: c.target.x, y: c.target.y, life: 0.20, maxLife: 0.20, fired: false });
      say('"Scale · Recoil · Twin Meteors" — 0.20s dash window!', 1.8);
    },
    draw(c) {
      const t = c.t;
      if (t < 0.18) return;
      if (t < 1.25) {
        ctx.fillStyle = '#0c0102'; ctx.fillRect(0, 0, W, H);
        if (imgOk(IMG.sukunaCutin)) {
          const ih = 650, iw = ih * IMG.sukunaCutin.naturalWidth / IMG.sukunaCutin.naturalHeight;
          ctx.drawImage(IMG.sukunaCutin, 460 - iw / 2, H - ih + 30, iw, ih);
        }
        const so = { fill: '#ffffff', stroke: '#2a0206', glow: '#ef4444' };
        drawStampText('SCALE', 920, 170, 62, seg(t, 0.24, 0.36), so);
        drawStampText('RECOIL', 980, 310, 62, seg(t, 0.56, 0.68), so);
        drawStampText('TWIN METEORS', 920, 460, 62, seg(t, 0.90, 1.02), so);
      } else {
        ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
        const sp = easeOutExpo(seg(t, 1.25, 1.50));
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(640 - sp * 700, 360 + sp * 98); ctx.lineTo(640 + sp * 700, 360 - sp * 98); ctx.stroke();
        drawStampText('DISMANTLE', 640, 350, 128, seg(t, 1.32, 1.46), { fill: '#ffffff', stroke: '#2a0206', glow: '#ef4444' });
      }
    }
  };

  CINE.wsCut = {
    dur: 0.75,
    covers: () => true,
    start(c) {
      const f = c.caster, opp = c.target;
      snapWorld();
      const anchor = toScreen(c.x, c.y - 48);
      c.L = anchor.y + (W / 2 - anchor.x) * Math.tan(-8 * Math.PI / 180);
      c.dy = Math.tan(-8 * Math.PI / 180) * (W / 2);
      if (A) { A.SFX.worldSlash(); A.vibrate([35, 25, 45]); }
      flash('#ffffff', 0.05);
      addTrauma(0.95);
      addScar('world', c.x, c.y);

      const ang = -8 * Math.PI / 180;
      const distLine = Math.abs((opp.y - c.y) * Math.cos(ang) - (opp.x - c.x) * Math.sin(ang));
      if (opp.invuln > 0) {
        if (opp.justDodgeT > 0) triggerJustDodge(opp, f);
        c.hit = false;
        c.popup = ['Dodged World Slash!', '#fde68a', 1.15, 'text'];
      } else if (distLine <= 70) {
        c.hit = true;
        const before = opp.hp;
        applyHit(f, opp, { dmg: 330, kbX: f.dir * 420, kbZ: 260, stun: 0.65, unblockable: true, ignoreInfinity: true, finisher: 'worldSlash', tag: 'World Slash', silent: true });
        c.popup = [`${before - opp.hp}`, '#ffffff', 1.6, 'crit'];
      } else if (distLine <= 125) {
        c.hit = true;
        const before = opp.hp;
        applyHit(f, opp, { dmg: 95, kbX: f.dir * 260, kbZ: 160, stun: 0.35, unblockable: true, ignoreInfinity: true, finisher: 'worldSlash', tag: 'Slash Shockwave', silent: true });
        c.popup = [`${before - opp.hp}`, '#fca5a5', 1.25, 'dmg'];
      } else {
        c.hit = false;
        c.popup = ['Narrowly evaded!', '#4ade80', 1.15, 'text'];
      }
    },
    update(c) {
      fx.desat = 0.5 * (1 - seg(c.t, 0.45, 0.75));
      fx.letterbox = 0;
      if (beat(c, 'imp', 0.05)) impactFrame('invert', 0.05);
    },
    end(c) {
      c.caster.invuln = 0.25;
      zones.push({ kind: 'wsScar', x: c.x, y: c.y, life: 1.5, maxLife: 1.5 });
      if (c.popup && c.target.hp > 0) spawnPopup(c.target.x, c.target.y - 245, ...c.popup);
    },
    draw(c) {
      const t = c.t;
      const open = easeOutExpo(seg(t, 0.02, 0.14)) * (1 - easeInOut(seg(t, 0.45, 0.72)));
      const yL = c.L - c.dy, yR = c.L + c.dy;
      const offX = 72 * open, gapY = 20 * open;
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
      ctx.save(); pathPoly([[0, 0], [W, 0], [W, yR], [0, yL]]); ctx.clip(); ctx.drawImage(snapCanvas, offX, -gapY, W, H); ctx.restore();
      ctx.save(); pathPoly([[0, yL], [W, yR], [W, H], [0, H]]); ctx.clip(); ctx.drawImage(snapCanvas, -offX, gapY, W, H); ctx.restore();
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = 'rgba(239,68,68,0.85)'; ctx.lineWidth = 8 + 12 * open;
      ctx.beginPath(); ctx.moveTo(0, yL); ctx.lineTo(W, yR); ctx.stroke();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3 + 3 * open;
      ctx.beginPath(); ctx.moveTo(0, yL); ctx.lineTo(W, yR); ctx.stroke();
      ctx.restore();
      if (c.hit) drawStampText('WORLD SLASH', W - 110, 300, 92, seg(t, 0.08, 0.20), { vertical: true, fill: '#ffffff', stroke: '#2a0206', glow: '#ef4444', alpha: 1 - seg(t, 0.55, 0.75) });
    }
  };

  function drawCineBars(h = 52, rim = 'rgba(230,196,132,0.28)') {
    ctx.save();
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, h);
    ctx.fillRect(0, H - h, W, h);
    ctx.fillStyle = rim;
    ctx.fillRect(0, h, W, 1);
    ctx.fillRect(0, H - h - 1, W, 1);
    ctx.restore();
  }

  function drawBrushSubtitle(mainText, subText, x, y, p, opts = {}) {
    if (p <= 0) return;
    const e = easeOutCubic(clamp(p, 0, 1));
    const alpha = (opts.alpha ?? 1) * e;
    if (alpha <= 0.01) return;
    const size = opts.size || 36;
    const subSize = opts.subSize || 19;
    const fill = opts.fill || '#f8fafc';
    const stroke = opts.stroke || '#09040e';
    const glow = opts.glow || null;
    const barW = opts.barW || 740;
    const dy = (1 - e) * 10;
    const yy = y + dy;
    const barH = subText ? size + subSize + 30 : size + 24;
    const barTop = subText ? yy - size * 0.56 - 10 : yy - barH * 0.5;

    ctx.save();
    ctx.globalAlpha = alpha;
    const bg = ctx.createLinearGradient(x - barW / 2, 0, x + barW / 2, 0);
    bg.addColorStop(0, 'rgba(6,3,10,0)');
    bg.addColorStop(0.18, 'rgba(6,3,10,0.68)');
    bg.addColorStop(0.82, 'rgba(6,3,10,0.68)');
    bg.addColorStop(1, 'rgba(6,3,10,0)');
    ctx.fillStyle = bg;
    ctx.fillRect(x - barW / 2, barTop, barW, barH);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.font = `700 ${size}px ${FONT_BRUSH}`;
    if (glow) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = glow;
      ctx.globalAlpha = alpha * 0.28;
      ctx.lineWidth = Math.max(4, size * 0.24);
      ctx.strokeText(mainText, x, yy);
      ctx.restore();
    }
    ctx.strokeStyle = stroke;
    ctx.lineWidth = Math.max(3, size * 0.14);
    ctx.strokeText(mainText, x, yy);
    ctx.fillStyle = fill;
    ctx.fillText(mainText, x, yy);

    if (subText) {
      const sy = yy + size * 0.72 + 4;
      ctx.font = `500 ${subSize}px ${FONT_BRUSH}`;
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 3;
      ctx.strokeText(subText, x, sy);
      ctx.fillStyle = opts.subFill || 'rgba(226,232,240,0.88)';
      ctx.fillText(subText, x, sy);
    }
    ctx.restore();
  }

  /* ── Finisher 1: 200% Hollow Purple ── */
  CINE.koPurple = {
    dur: 19.80,
    covers: () => true,
    start() {
      fx.letterbox = 0; fx.desat = 0; fx.tintA = 0; fx.dark = 0;
      if (A) { A.setBgmMode('silent'); A.stopVo(); A.playVo('gojo', 'gojoPFull', 1.05, true); }
      addTrauma(0.6);
    },
    update(c) {
      [0.45, 1.65, 2.90, 4.95].forEach((at, i) => {
        if (beat(c, 'chant' + i, at)) {
          addTrauma(0.18);
          if (A) A.SFX.purpleChant(i);
        }
      });
      if (beat(c, 'p200', 11.30)) {
        addTrauma(0.35);
        if (A) A.SFX.drum();
      }
      if (beat(c, 'sing', 14.10) && A) A.SFX.purpleSingularity();
      if (beat(c, 'release', 15.70)) {
        impactFrame('invert', 0.08);
        addTrauma(0.95);
        if (A) { A.SFX.snap(); A.SFX.purple(); A.vibrate([35, 25, 50]); }
      }
      if (beat(c, 'stamp', 18.60)) {
        if (A) A.SFX.drum();
        addTrauma(0.35);
      }
    },
    end(c) {
      finishMatch(c.winner, false, true);
    },
    draw(c) {
      const t = c.t;
      if (t < 6.80) {
        // Act 1: Full chant
        const bg = ctx.createRadialGradient(640, 360, 40, 640, 360, 760);
        bg.addColorStop(0, '#18062d'); bg.addColorStop(0.55, '#0b0318'); bg.addColorStop(1, '#040108');
        ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

        // Stardust
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 40; i++) {
          const baseA = hash(i * 3.1) * TAU + t * (0.45 + hash(i * 5.3) * 0.9);
          const distR = (420 * (1 - seg(t, 0, 6.80) * 0.55)) * (0.25 + hash(i * 7.7) * 0.75);
          const px = 640 + Math.cos(baseA) * distR;
          const py = 360 + Math.sin(baseA) * distR * 0.58;
          const sz = 1.4 + hash(i * 9.1) * 2.4;
          ctx.fillStyle = i % 3 === 0 ? 'rgba(56,189,248,0.65)' : i % 3 === 1 ? 'rgba(239,68,68,0.62)' : 'rgba(216,180,254,0.68)';
          ctx.beginPath(); ctx.arc(px, py, sz, 0, TAU); ctx.fill();
        }

        const p = easeInCubic(seg(t, 0, 6.80));
        const r = 380 * (1 - p * 0.88);
        const a = p * TAU * 7.5;
        const bx = 640 + Math.cos(a) * r, by = 360 + Math.sin(a) * r * 0.56;
        const rx = 640 - Math.cos(a) * r, ry = 360 - Math.sin(a) * r * 0.56;

        // Blue/Red spiral trails
        for (const [startA, col] of [[a, 'rgba(56,189,248,0.48)'], [a + Math.PI, 'rgba(239,68,68,0.48)']]) {
          ctx.strokeStyle = col;
          ctx.lineWidth = 4 + p * 4;
          ctx.beginPath();
          for (let k = 0; k <= 18; k++) {
            const ka = startA - k * 0.14;
            const kr = r * (1 + k * 0.015);
            const kx = 640 + Math.cos(ka) * kr, ky = 360 + Math.sin(ka) * kr * 0.56;
            if (k === 0) ctx.moveTo(kx, ky); else ctx.lineTo(kx, ky);
          }
          ctx.stroke();
        }

        glowAt('rgba(56,189,248,1)', bx, by, 240 + p * 85, 240 + p * 85, 0.95);
        glowAt('rgba(239,68,68,1)', rx, ry, 240 + p * 85, 240 + p * 85, 0.95);
        strokeBolt(boltPts(bx, by, rx, ry, 11, 26, Math.floor(t * 24)), 'rgba(216,180,254,0.92)', 4.5);
        strokeBolt(boltPts(rx, ry, bx, by, 10, 22, Math.floor(t * 24) + 17), 'rgba(255,255,255,0.65)', 2.2);

        // Chant ripples
        [0.45, 1.65, 2.90, 4.95].forEach(at => {
          const wp = seg(t, at, at + 0.58);
          if (wp > 0 && wp < 1) {
            ctx.strokeStyle = `rgba(216,180,254,${(1 - wp) * 0.72})`;
            ctx.lineWidth = 3 * (1 - wp) + 1;
            ctx.beginPath();
            ctx.ellipse(640, 360, 40 + wp * 460, (40 + wp * 460) * 0.56, 0, 0, TAU);
            ctx.stroke();
          }
        });
        ctx.restore();

        const words = [['NINE ROPES', 220, 145, 0.45], ['POLARIZED LIGHT', 1060, 145, 1.65], ['CROW & SHOMYO', 235, 575, 2.90], ['GAP WITHIN', 1045, 575, 4.95]];
        words.forEach(([w, wx, wy, at]) => {
          drawStampText(w, wx, wy, 52, seg(t, at, at + 0.24), { fill: '#f3e8ff', stroke: '#140524', glow: '#a855f7' });
        });
      } else if (t < 13.80) {
        // Act 2: 200% output
        const p = seg(t, 6.80, 13.80);
        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#140526'); bg.addColorStop(0.55, '#090215'); bg.addColorStop(1, '#040109');
        ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
        if (imgOk(IMG.bgShinjuku)) {
          ctx.save(); ctx.globalAlpha = 0.22; ctx.drawImage(IMG.bgShinjuku, 0, 0, W, H); ctx.restore();
        }
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        glowAt('rgba(168,85,247,1)', 640, 330, 340 + p * 440, 340 + p * 440, 0.65);
        // Purple lightning
        const boltSlot = Math.floor(t * 2.2);
        if (hash(boltSlot * 13.7) > 0.48) {
          const lx = 180 + hash(boltSlot * 5.1) * 920;
          strokeBolt(boltPts(lx, 46, lx + (hash(boltSlot) - 0.5) * 180, 320, 7, 26, boltSlot), 'rgba(216,180,254,0.62)', 2.4);
        }
        ctx.restore();

        if (imgOk(IMG.gojoPurple)) {
          const sc = 1.0 + p * 0.14;
          const ih = 620 * sc, iw = ih * IMG.gojoPurple.naturalWidth / IMG.gojoPurple.naturalHeight;
          const x0 = 640 - iw / 2, y0 = H - ih + 20;
          ctx.drawImage(IMG.gojoPurple, x0, y0, iw, ih);

          // Six Eyes glow
          const fx = x0 + iw * 0.175, fy = y0 + ih * 0.63;
          ctx.save(); ctx.globalCompositeOperation = 'lighter';
          glowAt('rgba(56,189,248,0.85)', x0 + iw * 0.38, y0 + ih * 0.405, 58, 34, 0.32);
          glowAt('rgba(56,189,248,0.85)', x0 + iw * 0.57, y0 + ih * 0.405, 58, 34, 0.32);
          glowAt('rgba(192,132,252,1)', fx, fy, 120 + p * 90, 120 + p * 90, 0.78);
          ctx.strokeStyle = 'rgba(233,213,255,0.72)';
          ctx.lineWidth = 2;
          const ringR = 26 + Math.sin(t * 9) * 4 + p * 16;
          ctx.beginPath(); ctx.arc(fx, fy, ringR, t * 4, t * 4 + Math.PI * 1.45); ctx.stroke();
          ctx.strokeStyle = 'rgba(56,189,248,0.68)';
          ctx.beginPath(); ctx.arc(fx, fy, ringR * 0.68, -t * 5.2, -t * 5.2 + Math.PI * 1.35); ctx.stroke();
          ctx.restore();
        }

        drawBrushSubtitle('"Skipping not a single step."', null, 640, 92, seg(t, 6.95, 7.35), {
          size: 30, fill: '#f3e8ff', stroke: '#12031f', glow: '#a855f7', barW: 680
        });
        if (t >= 11.30) {
          speedLines(640, 330, 44, 110, 940, 'rgba(192,132,252,0.52)', seg(t, 11.30, 11.65), Math.floor(t * 24), 1.4);
          const rp = seg(t, 11.30, 11.95);
          if (rp < 1) {
            ctx.save(); ctx.globalCompositeOperation = 'lighter';
            ctx.strokeStyle = `rgba(253,230,138,${(1 - rp) * 0.85})`;
            ctx.lineWidth = 6 * (1 - rp) + 1;
            ctx.beginPath(); ctx.arc(640, 220, 40 + rp * 520, 0, TAU); ctx.stroke();
            ctx.restore();
          }
          drawStampText('200%', 640, 220, 116, seg(t, 11.30, 11.55), {
            grad: [[0, '#ffffff'], [0.45, '#fde68a'], [1, '#a855f7']], stroke: '#12031f', glow: '#c084fc', font: FONT_NUM, weight: 'italic 900'
          });
        }
      } else if (t < 17.80) {
        // Act 3: 200% torrent
        if (t < 15.70) {
          const cP = seg(t, 13.80, 15.70);
          ctx.fillStyle = '#05010c'; ctx.fillRect(0, 0, W, H);
          let fx = 640, fy = 330;
          if (imgOk(IMG.gojoPurple)) {
            const ih = 650 + cP * 26, iw = ih * IMG.gojoPurple.naturalWidth / IMG.gojoPurple.naturalHeight;
            const x0 = 640 - iw / 2, y0 = H - ih + 16;
            ctx.drawImage(IMG.gojoPurple, x0, y0, iw, ih);
            fx = x0 + iw * 0.175; fy = y0 + ih * 0.63;
          }
          ctx.save(); ctx.globalCompositeOperation = 'lighter';
          speedLines(fx, fy, 32, 34, 720 * (1 - cP * 0.55), 'rgba(216,180,254,0.42)', 0.4 + cP * 0.5, Math.floor(t * 28), 1.1);
          const shrinkR = 210 * (1 - easeInCubic(cP) * 0.88);
          [
            [shrinkR, 'rgba(56,189,248,0.75)', 3],
            [shrinkR * 0.72, 'rgba(239,68,68,0.75)', 2.5],
            [shrinkR * 0.42, 'rgba(255,255,255,0.9)', 2]
          ].forEach(([rr, col, lw]) => {
            ctx.strokeStyle = col; ctx.lineWidth = lw;
            ctx.beginPath(); ctx.arc(fx, fy, Math.max(4, rr), 0, TAU); ctx.stroke();
          });
          glowAt('rgba(192,132,252,1)', fx, fy, 260 * (1 - cP * 0.65), 260 * (1 - cP * 0.65), 0.95);
          if (cP > 0.78) {
            const sp = seg(cP, 0.78, 1);
            glowAt('rgba(255,255,255,1)', fx, fy, 28 + sp * 140, 10 + sp * 18, 0.98);
            glowAt('rgba(255,255,255,1)', fx, fy, 10 + sp * 18, 28 + sp * 140, 0.98);
          }
          ctx.restore();
          drawStampText('HOLLOW', 640, 560, 68, seg(t, 14.00, 14.30), { fill: '#f3e8ff', stroke: '#12031f', glow: '#a855f7' });
        } else {
          const p = easeOutExpo(seg(t, 15.70, 16.55));
          const bT = t - 15.70;
          ctx.fillStyle = '#120324'; ctx.fillRect(0, 0, W, H);
          if (imgOk(IMG.sukunaHurt)) {
            const ih = 430, iw = ih * IMG.sukunaHurt.naturalWidth / IMG.sukunaHurt.naturalHeight;
            const sx = 640 - iw / 2 + wobble(t * 62) * 14 * (1 - seg(t, 15.70, 16.80));
            const sy = 160 + wobble(t * 53 + 3) * 8;
            const dis = seg(t, 15.70, 16.65);
            ctx.save();
            ctx.globalAlpha = Math.max(0, 1 - dis);
            ctx.drawImage(IMG.sukunaHurt, sx, sy, iw, ih);
            const tw = tinted(IMG.sukunaHurt, '#ffffff');
            if (tw) {
              ctx.globalAlpha = Math.max(0, (1 - dis) * Math.min(1, dis * 1.8));
              ctx.drawImage(tw, sx, sy, iw, ih);
            }
            ctx.restore();
          }

          ctx.save(); ctx.globalCompositeOperation = 'lighter';
          // Outer beam
          glowAt('rgba(147,51,234,0.95)', 640, 360, W * 1.5, 520 * p + 80, 0.85);
          glowAt('rgba(216,180,254,1)', 640, 360, W * 1.4, 280 * p + 40, 0.95);
          const beamCoreH = 110 * p + 18;
          const cg = ctx.createLinearGradient(0, 360 - beamCoreH / 2, 0, 360 + beamCoreH / 2);
          cg.addColorStop(0, 'rgba(255,255,255,0)');
          cg.addColorStop(0.5, 'rgba(255,255,255,0.92)');
          cg.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = cg;
          ctx.fillRect(0, 360 - beamCoreH / 2, W, beamCoreH);

          // Twin spiral beam
          for (const [phase, col] of [[0, 'rgba(56,189,248,0.85)'], [Math.PI, 'rgba(248,113,113,0.85)']]) {
            ctx.strokeStyle = col;
            ctx.lineWidth = 6 * p + 2;
            ctx.beginPath();
            for (let xx = 0; xx <= W; xx += 32) {
              const yy = 360 + Math.sin(xx * 0.015 - bT * 18 + phase) * (85 * p + 25);
              if (xx === 0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy);
            }
            ctx.stroke();
          }
          speedLines(640, 360, 48, 90, 960, 'rgba(243,232,255,0.48)', 0.72, Math.floor(t * 28), 1.4);
          // Debris
          for (let i = 0; i < 32; i++) {
            const ang = (hash(i * 4.3) - 0.5) * 1.25 + (i % 2 === 0 ? 0 : Math.PI);
            const sp = 140 + hash(i * 9.7) * 580;
            const px = 640 + Math.cos(ang) * sp * bT;
            const py = 360 + Math.sin(ang) * sp * bT * 0.55;
            ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.85)' : 'rgba(192,132,252,0.85)';
            ctx.fillRect(px - 4, py - 2, 10, 3);
          }
          ctx.restore();

          drawStampText('HOLLOW PURPLE', 640, 360, 88, seg(t, 15.72, 15.96), {
            grad: [[0, '#ffffff'], [0.5, '#e9d5ff'], [1, '#9333ea']], stroke: '#12031f', glow: '#a855f7'
          });
          const w = seg(t, 17.00, 17.80);
          if (w > 0) { ctx.fillStyle = `rgba(255,255,255,${w})`; ctx.fillRect(0, 0, W, H); }
        }
      } else {
        // Act 4: Aftermath
        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#0d0719'); bg.addColorStop(1, '#06030c');
        ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
        if (imgOk(IMG.bgShinjuku)) {
          ctx.save(); ctx.globalAlpha = 0.16; ctx.drawImage(IMG.bgShinjuku, 0, 0, W, H); ctx.restore();
        }
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        glowAt('rgba(168,85,247,0.75)', 640, 390, 620, 480, 0.36);
        glowAt('rgba(56,189,248,0.55)', 640, 340, 440, 340, 0.22);
        const dt4 = t - 17.80;
        for (let i = 0; i < 44; i++) {
          const px = hash(i * 11.3) * W;
          const py = ((1 - hash(i * 7.9)) * H - dt4 * (28 + hash(i * 3.7) * 42) + H * 2) % H;
          const sz = 1.4 + hash(i * 5.9) * 2.2;
          ctx.fillStyle = i % 3 === 0 ? 'rgba(253,230,138,0.55)' : 'rgba(216,180,254,0.62)';
          ctx.beginPath(); ctx.arc(px, py, sz, 0, TAU); ctx.fill();
        }
        ctx.restore();

        if (imgOk(IMG.gojoPurple)) {
          const ih = 640, iw = ih * IMG.gojoPurple.naturalWidth / IMG.gojoPurple.naturalHeight;
          ctx.drawImage(IMG.gojoPurple, 640 - iw / 2, H - ih, iw, ih);
        }
        drawBrushSubtitle('"Nah, I\'d win."', 'Strongest Frog', 640, 114, seg(t, 17.90, 18.30), {
          size: 42, subSize: 21, fill: '#f3e8ff', subFill: '#d8b4fe', stroke: '#0b0314', glow: '#a855f7', barW: 520
        });
        if (t >= 18.60) {
          const rp = seg(t, 18.60, 19.35);
          if (rp < 1) {
            ctx.save(); ctx.globalCompositeOperation = 'lighter';
            ctx.strokeStyle = `rgba(216,180,254,${(1 - rp) * 0.7})`;
            ctx.lineWidth = 4 * (1 - rp) + 1;
            ctx.beginPath(); ctx.ellipse(640, 590, 50 + rp * 380, 18 + rp * 110, 0, 0, TAU); ctx.stroke();
            ctx.restore();
          }
          drawStampText('FINISH · 200% PURPLE', 640, 590, 64, seg(t, 18.60, 18.85), {
            grad: [[0, '#ffffff'], [0.5, '#e9d5ff'], [1, '#a855f7']], stroke: '#0b0314', glow: '#a855f7'
          });
        }
        const whiteOut = 1 - seg(t, 17.80, 18.25);
        if (whiteOut > 0) {
          ctx.fillStyle = `rgba(255,255,255,${whiteOut})`; ctx.fillRect(0, 0, W, H);
        }
      }
      drawCineBars(46, 'rgba(192,132,252,0.32)');
      if (t >= 0.40) {
        ctx.fillStyle = 'rgba(230,196,132,0.78)'; ctx.font = '600 15px sans-serif'; ctx.textAlign = 'right';
        ctx.fillText('Tap or press any key to skip ›', W - 28, 28);
      }
    }
  };

  /* ── Finisher 2: World Slash Finale ── */
  CINE.koWorldSlash = {
    dur: 6.40,
    covers: () => true,
    start() {
      fx.letterbox = 0; fx.desat = 0; fx.tintA = 0; fx.dark = 0;
      snapWorld();
      if (A) { A.setBgmMode('silent'); A.stopVo(); A.SFX.wsLock(); }
      addTrauma(0.28);
    },
    update(c) {
      if (beat(c, 'f0', 0.24)) flash('#ffffff', 0.04);
      if (beat(c, 'sever', 0.38)) {
        if (A) { A.SFX.wsSever(); A.vibrate([25, 30, 60]); }
        addTrauma(0.68);
      }
      if (beat(c, 'imp', 0.44)) impactFrame('invert', 0.05);
      if (beat(c, 'tin', 1.08)) {
        if (A) A.SFX.tinnitus();
        addTrauma(0.18);
      }
      if (beat(c, 'f1', 1.36)) flash('#ffffff', 0.04);
      if (beat(c, 'bell', 2.95) && A) A.SFX.wsBell();
      if (beat(c, 'sheath', 5.05)) {
        if (A) { A.SFX.wsSheath(); A.vibrate([30, 20, 40]); }
        flash('#ef4444', 0.08);
        addTrauma(0.55);
      }
    },
    end(c) {
      finishMatch(c.winner, true, false);
    },
    draw(c) {
      const t = c.t;
      const ANG = -9 * Math.PI / 180;
      const DY_HALF = Math.tan(ANG) * (W / 2); // ≈ -101.37

      if (t < 0.28) {
        // Act 0: Spatial lock
        const p = easeOutCubic(seg(t, 0, 0.28));
        const sc = 1.03 + 0.08 * p;
        ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
        ctx.save();
        ctx.translate(W / 2, H / 2); ctx.scale(sc, sc); ctx.translate(-W / 2, -H / 2);
        ctx.drawImage(snapCanvas, 0, 0, W, H);
        ctx.restore();
        ctx.fillStyle = `rgba(6,8,14,${0.48 + 0.32 * p})`; ctx.fillRect(0, 0, W, H);

        // Spatial grid
        ctx.save();
        ctx.translate(W / 2, H / 2); ctx.rotate(ANG);
        for (let i = -5; i <= 5; i++) {
          ctx.strokeStyle = i === 0 ? 'rgba(239,68,68,0.85)' : 'rgba(226,232,240,0.28)';
          ctx.lineWidth = i === 0 ? 2.2 : 1;
          ctx.beginPath(); ctx.moveTo(-800, i * 68); ctx.lineTo(800, i * 68); ctx.stroke();
        }
        for (let i = -7; i <= 7; i++) {
          ctx.strokeStyle = 'rgba(226,232,240,0.20)'; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(i * 110, -480); ctx.lineTo(i * 110, 480); ctx.stroke();
        }
        ctx.restore();

        // Mahoraga wheel
        ctx.save();
        ctx.translate(W / 2, 165);
        ctx.rotate(p * (TAU / 8));
        ctx.globalAlpha = 0.52 * (1 - seg(t, 0.22, 0.28));
        ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.arc(0, 0, 42, 0, TAU); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, 0, 14, 0, TAU); ctx.stroke();
        for (let i = 0; i < 8; i++) {
          const a = i * (TAU / 8);
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * 14, Math.sin(a) * 14);
          ctx.lineTo(Math.cos(a) * 54, Math.sin(a) * 54);
          ctx.stroke();
          ctx.beginPath(); ctx.arc(Math.cos(a) * 54, Math.sin(a) * 54, 4, 0, TAU); ctx.stroke();
        }
        ctx.restore();

        const blk = seg(t, 0.23, 0.28);
        if (blk > 0) { ctx.fillStyle = `rgba(0,0,0,${blk})`; ctx.fillRect(0, 0, W, H); }
      } else if (t < 1.08) {
        // Act 1: Severing line
        ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
        if (t >= 0.38) {
          const yL = 360 - DY_HALF, yR = 360 + DY_HALF;
          const sp = easeOutExpo(seg(t, 0.38, 0.47));
          const x0 = 640 - 640 * sp, y0 = 360 + DY_HALF * sp;
          const x1 = 640 + 640 * sp, y1 = 360 - DY_HALF * sp;
          const decay = 1 - seg(t, 0.48, 1.08);
          ctx.save(); ctx.globalCompositeOperation = 'lighter';
          // Chromatic glow
          ctx.strokeStyle = `rgba(56,189,248,${0.42 * decay})`; ctx.lineWidth = 8;
          ctx.beginPath(); ctx.moveTo(x0, y0 - 3); ctx.lineTo(x1, y1 - 3); ctx.stroke();
          ctx.strokeStyle = `rgba(239,68,68,${0.65 * (0.35 + 0.65 * decay)})`; ctx.lineWidth = 6 + 6 * decay;
          ctx.beginPath(); ctx.moveTo(x0, y0 + 2); ctx.lineTo(x1, y1 + 2); ctx.stroke();
          ctx.strokeStyle = `rgba(255,255,255,${0.55 + 0.45 * decay})`; ctx.lineWidth = 2 + 2.5 * decay;
          ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();

          // Sparks
          const dt1 = t - 0.38;
          for (let i = 0; i < 24; i++) {
            const u = hash(i * 3.7);
            const sx = lerp(0, W, u), sy = lerp(yL, yR, u);
            const pa = ANG + (i % 2 === 0 ? -0.35 : 0.35) + (hash(i * 9.1) - 0.5) * 0.45;
            const d = (45 + hash(i * 6.3) * 140) * dt1;
            const px = sx + Math.cos(pa) * d, py = sy + Math.sin(pa) * d;
            ctx.fillStyle = i % 3 === 0 ? `rgba(255,255,255,${0.85 * decay})` : `rgba(248,113,113,${0.8 * decay})`;
            ctx.fillRect(px - 4, py - 1, 8, 2);
          }
          ctx.restore();
        }
      } else if (t < 2.95) {
        // Act 2: Split horizon
        ctx.fillStyle = '#06070a'; ctx.fillRect(0, 0, W, H);
        const cy = 396;
        const yL = cy - DY_HALF, yR = cy + DY_HALF;
        const sp = t < 1.42 ? 0 : easeInOut(seg(t, 1.42, 2.85));
        const sil = tinted(IMG.gojoIdle, '#08090d');
        const bh = 460;
        const bw = sil ? bh * sil.width / sil.height : 360;
        const bx = 640 - bw / 2, by = 148;
        const eyeFade = 1 - seg(t, 1.42, 1.65);

        const drawBacklitHalf = (isTop, dx, dyOff, tiltRad) => {
          ctx.save();
          if (isTop) pathPoly([[0, 0], [W, 0], [W, yR + dyOff], [0, yL + dyOff]]);
          else pathPoly([[0, yL + dyOff], [W, yR + dyOff], [W, H], [0, H]]);
          ctx.clip();

          // Pale backlight
          ctx.save();
          ctx.translate(dx, dyOff);
          const sky = ctx.createLinearGradient(0, 40, 0, H);
          sky.addColorStop(0, '#e5ecf4'); sky.addColorStop(0.55, '#9fb1c4'); sky.addColorStop(1, '#273244');
          ctx.fillStyle = sky; ctx.fillRect(-140, -100, W + 280, H + 200);
          const rimGlow = ctx.createRadialGradient(640, 340, 20, 640, 340, 420);
          rimGlow.addColorStop(0, 'rgba(255,255,255,0.72)'); rimGlow.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = rimGlow; ctx.fillRect(-140, -100, W + 280, H + 200);
          if (imgOk(IMG.bgShinjuku)) {
            ctx.globalAlpha = 0.22;
            ctx.drawImage(IMG.bgShinjuku, -40, 40, W + 80, H);
            ctx.globalAlpha = 1;
          }
          if (sil) {
            ctx.save();
            if (tiltRad !== 0) {
              ctx.translate(640, cy); ctx.rotate(tiltRad); ctx.translate(-640, -cy);
            }
            ctx.drawImage(sil, bx, by, bw, bh);
            if (isTop && eyeFade > 0.01) {
              ctx.globalCompositeOperation = 'lighter';
              const flicker = t > 1.42 ? (Math.sin(t * 95) > 0 ? 1 : 0.25) : 1;
              const ea = 0.88 * eyeFade * flicker;
              glowAt('rgba(56,189,248,1)', bx + bw * 0.45, by + bh * 0.20, 42, 24, ea);
              glowAt('rgba(56,189,248,1)', bx + bw * 0.57, by + bh * 0.20, 42, 24, ea);
            }
            ctx.restore();
          }
          ctx.restore();
          ctx.restore();
        };

        const topDx = -68 * sp, topDy = 10.8 * sp, topTilt = -0.055 * easeInCubic(sp);
        const botDx = 18 * sp, botDy = -2.8 * sp;
        drawBacklitHalf(false, botDx, botDy, 0);
        drawBacklitHalf(true, topDx, topDy, topTilt);

        // Embers
        ctx.save();
        if (t >= 1.34 && t <= 1.48) {
          const fl = 1 - Math.abs(t - 1.41) / 0.07;
          ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = `rgba(255,255,255,${fl})`; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.moveTo(0, yL); ctx.lineTo(W, yR); ctx.stroke();
        }
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = `rgba(239,68,68,${0.45 + 0.35 * sp})`; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(0, yL + topDy); ctx.lineTo(W, yR + topDy); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(0, yL + botDy); ctx.lineTo(W, yR + botDy); ctx.stroke();
        ctx.restore();

        const dt2 = Math.max(0, t - 1.38);
        for (let i = 0; i < 36; i++) {
          const u = 0.22 + hash(i * 5.7) * 0.56;
          const sx = lerp(0, W, u) + (hash(i * 2.3) - 0.5) * 40;
          const sy = lerp(yL, yR, u) + dt2 * (24 + hash(i * 8.1) * 46);
          ctx.fillStyle = i % 3 === 0 ? 'rgba(185,28,28,0.68)' : 'rgba(241,245,249,0.72)';
          ctx.beginPath(); ctx.arc(sx, sy, 1.5 + hash(i * 4.1) * 2.2, 0, TAU); ctx.fill();
        }
      } else {
        // Act 3 & 4: Sukuna finale
        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#220307'); bg.addColorStop(0.6, '#140205'); bg.addColorStop(1, '#070102');
        ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
        if (imgOk(IMG.bgShinjuku)) {
          ctx.save(); ctx.globalAlpha = 0.16; ctx.drawImage(IMG.bgShinjuku, 0, 0, W, H); ctx.restore();
        }
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const moon = ctx.createRadialGradient(640, 340, 30, 640, 340, 420);
        moon.addColorStop(0, 'rgba(220,38,38,0.45)'); moon.addColorStop(0.55, 'rgba(153,27,27,0.18)'); moon.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = moon; ctx.fillRect(0, 0, W, H);
        const dt3 = t - 2.95;
        for (let i = 0; i < 32; i++) {
          const px = hash(i * 12.7) * W;
          const py = ((1 - hash(i * 6.9)) * H - dt3 * (32 + hash(i * 4.3) * 48) + H * 2) % H;
          ctx.fillStyle = i % 3 === 0 ? 'rgba(251,191,36,0.62)' : 'rgba(239,68,68,0.68)';
          ctx.beginPath(); ctx.arc(px, py, 1.5 + hash(i * 9.3) * 2, 0, TAU); ctx.fill();
        }
        ctx.restore();

        if (imgOk(IMG.sukunaCutin)) {
          const kb = 1.0 + 0.08 * seg(t, 2.95, 6.40);
          const ih = 590 * kb, iw = ih * IMG.sukunaCutin.naturalWidth / IMG.sukunaCutin.naturalHeight;
          const x0 = 640 - iw / 2, y0 = H - ih + 62;
          ctx.drawImage(IMG.sukunaCutin, x0, y0, iw, ih);

          // Crimson eyes
          ctx.save(); ctx.globalCompositeOperation = 'lighter';
          const pulse = 0.72 + 0.25 * Math.sin(t * 7);
          [
            [0.402, 0.335, 36, 12],
            [0.598, 0.335, 36, 12],
            [0.358, 0.370, 24, 9],
            [0.642, 0.370, 24, 9]
          ].forEach(([rx, ry, gw, gh]) => {
            const ex = x0 + iw * rx, ey = y0 + ih * ry;
            glowAt('rgba(239,68,68,1)', ex, ey, gw, gh, 0.58 * pulse);
            glowAt('rgba(254,202,202,1)', ex, ey, gw * 1.4, 3, 0.42 * pulse);
          });
          ctx.restore();
        }

        drawBrushSubtitle('"Magnificent, Frog Gojo."', 'You did well.', 640, 104, seg(t, 3.15, 3.55), {
          size: 36, subSize: 18, fill: '#fee2e2', subFill: '#fca5a5', stroke: '#1a0204', glow: '#ef4444', barW: 660
        });
        drawBrushSubtitle('"I shall never forget you."', 'For as long as I live.', 640, 174, seg(t, 3.95, 4.35), {
          size: 28, subSize: 17, fill: '#fecaca', subFill: 'rgba(254,202,202,0.85)', stroke: '#1a0204', glow: '#dc2626', barW: 780
        });

        if (t >= 5.05) {
          // Final slash stamp
          const sp = easeOutExpo(seg(t, 5.05, 5.26));
          const sy = 588;
          ctx.save(); ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = 'rgba(251,191,36,0.75)'; ctx.lineWidth = 7 * (1 - seg(t, 5.30, 5.90)) + 1.5;
          ctx.beginPath(); ctx.moveTo(640 - 640 * sp, sy + DY_HALF * sp); ctx.lineTo(640 + 640 * sp, sy - DY_HALF * sp); ctx.stroke();
          ctx.strokeStyle = 'rgba(239,68,68,0.92)'; ctx.lineWidth = 3.5;
          ctx.beginPath(); ctx.moveTo(640 - 640 * sp, sy + DY_HALF * sp); ctx.lineTo(640 + 640 * sp, sy - DY_HALF * sp); ctx.stroke();
          const rp = seg(t, 5.05, 5.75);
          if (rp < 1) {
            ctx.strokeStyle = `rgba(248,113,113,${(1 - rp) * 0.85})`;
            ctx.lineWidth = 5 * (1 - rp) + 1;
            ctx.beginPath(); ctx.ellipse(640, sy, 50 + rp * 440, 18 + rp * 120, 0, 0, TAU); ctx.stroke();
          }
          ctx.restore();
          drawStampText('FINISH · WORLD SLASH', 640, sy, 76, seg(t, 5.05, 5.25), {
            grad: [[0, '#ffffff'], [0.48, '#fca5a5'], [1, '#dc2626']], stroke: '#1a0204', glow: '#ef4444'
          });
        }

        const fadeIn3 = 1 - seg(t, 2.95, 3.20);
        if (fadeIn3 > 0) {
          ctx.fillStyle = `rgba(24,4,6,${fadeIn3})`; ctx.fillRect(0, 0, W, H);
        }
      }

      drawCineBars(50, 'rgba(239,68,68,0.28)');
      if (t >= 0.40) {
        ctx.fillStyle = 'rgba(230,196,132,0.78)'; ctx.font = '600 15px sans-serif'; ctx.textAlign = 'right';
        ctx.fillText('Tap or press any key to skip ›', W - 28, 30);
      }
    }
  };

  /* ── 5. Domain Clash ── */
  function startClash(f) {
    state = 'clash';
    stageEl.classList.add('cine');
    fx.letterbox = 0; fx.desat = 0; fx.tintA = 0; fx.dark = 0;
    const otherSide = f.side === 'gojo' ? 'sukuna' : 'gojo';
    clash = {
      p1Score: 5, p2Score: 5, timer: 2.60, maxTimer: 2.60,
      ownerIdx: f.idx, ownerSide: f.side, otherSide,
      introT: 0, resolveT: null, shown: 0.5,
      pushL: 0, pushR: 0, spark: 0,
      p1Hits: 0, p2Hits: 0, pulses: [],
      strainCd: 0.26, lastTickSec: 2,
      winIdx: null, shards: null, shellShards: null, shatterX: W / 2,
      vo2Fired: false, slamFired: false, boom: false, shattered: false
    };
    if (A) {
      A.setBgmMode('duck');
      A.SFX.clashStart();
      A.playVo(f.side, f.side === 'gojo' ? 'gojoVoid' : 'sukShrine', 0.92, true);
    }
    say('BOTH DOMAINS EXPANDED — MASH TO CLASH!!', 3.0);
    syncTouchVisibility();
  }

  function snapClashClean(c, t) {
    const prev = ctx;
    ctx = snapCtx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    drawClashArena(c, t, false);
    ctx = prev;
  }

  function updateClash(real) {
    const c = clash;
    c.introT += real;
    if (c.introT >= 0.15 && !c.vo2Fired) {
      c.vo2Fired = true;
      if (A) A.playVo(c.otherSide, c.otherSide === 'gojo' ? 'gojoVoid' : 'sukShrine', 0.92, true);
    }
    if (c.introT >= 0.24 && !c.slamFired) {
      c.slamFired = true;
      if (A) A.SFX.drum();
      addTrauma(0.35);
    }
    if (c.introT >= 0.90 && !c.boom) {
      c.boom = true;
      if (A) A.SFX.clashImpact();
      flash('#ffffff', 0.10);
      impactFrame('invert', 0.04);
      addTrauma(0.75);
    }
    c.pushL = Math.max(0, c.pushL - real * 6);
    c.pushR = Math.max(0, c.pushR - real * 6);
    c.spark = Math.max(0, c.spark - real * 5);
    for (let i = c.pulses.length - 1; i >= 0; i--) {
      c.pulses[i].p += real * 4.2;
      if (c.pulses[i].p >= 1) c.pulses.splice(i, 1);
    }

    if (c.resolveT === null) {
      if (c.introT >= 0.90) {
        c.timer -= real;
        if (c.timer <= 1.0 && Math.ceil(Math.max(0, c.timer)) < c.lastTickSec) {
          c.lastTickSec = Math.ceil(Math.max(0, c.timer));
          if (A) A.SFX.clashTick();
        }
        c.strainCd -= real;
        if (c.strainCd <= 0) {
          c.strainCd = 0.34;
          const crack = clamp(Math.abs(c.shown - 0.5) * 2.2 + (1 - c.timer / c.maxTimer) * 0.5, 0.1, 1);
          if (A) A.SFX.clashStrain(crack);
          addTrauma(0.08);
        }
        if (gameMode === 'ai' && Math.random() < real * (aiDiff === 'hard' ? 8.5 : aiDiff === 'normal' ? 5.5 : 3.0)) {
          clashPress(1, 1);
        }
      }
      const ratio = clamp(c.p1Score / Math.max(1, c.p1Score + c.p2Score), 0.1, 0.9);
      c.shown += (ratio - c.shown) * (1 - Math.exp(-12 * real));
      if (c.timer <= 0) { c.resolveT = 0; c.winIdx = c.p1Score >= c.p2Score ? 0 : 1; }
    } else {
      c.resolveT += real;
      const goal = c.winIdx === 0 ? 1 : 0;
      if (c.resolveT < 0.26) c.shown += (lerp(c.shown, goal, 0.3) - c.shown) * (1 - Math.exp(-12 * real));
      if (!c.shattered && c.resolveT >= 0.26) {
        c.shattered = true;
        const seamX = W * c.shown;
        c.shatterX = seamX;
        snapClashClean(c, realT);
        c.shards = c.winIdx === 0 ? makeGridShards(seamX - 20, W, 5, 4) : makeGridShards(0, seamX + 20, 5, 4);
        c.shellShards = makeRadialShards(seamX, 370, [0, 50, 105, 175]); // Radial barrier shards
        c.shown = goal;
        if (A) { A.SFX.clashBreak(); A.vibrate([40, 30, 60]); }
        addTrauma(0.95);
        impactFrame('invert', 0.07);
        flash('#ffffff', 0.12);
      }
      if (c.resolveT >= 0.95) {
        const winner = fighters[c.winIdx], loser = fighters[1 - c.winIdx];
        loser.burnoutT = 2.8;
        domain = null; clash = null;
        state = 'fight';
        cam.follow = true; cam.speed = 7;
        stageEl.classList.remove('cine');
        syncTouchVisibility();
        activateDomain(winner, true);
        flash(winner.side === 'gojo' ? '#bfe9ff' : '#ff8a7a', 0.18);
        say(`${CHAR_META[winner.side].name} won the Domain Clash! Enemy burned out for 2.8s!`, 2.8);
      }
    }
  }

  function drawClashArena(c, t, withShards = true) {
    const leftKind = fighters[0].side === 'gojo' ? 'void' : 'shrine';
    const rightKind = leftKind === 'void' ? 'shrine' : 'void';
    const seamX = W * c.shown;
    const jitter = 18 * (1 + c.spark * 1.5);
    const sd = Math.floor(t * 22);
    const pts = [];
    for (let i = 0; i <= 18; i++) pts.push([seamX + (hash(i * 7.3 + sd) - 0.5) * jitter, (i / 18) * H]);

    const drawSide = (kind, poly) => {
      ctx.save(); pathPoly(poly); ctx.clip();
      if (kind === 'void') drawVoidBackdrop(t); else drawShrineBackdrop(t, 1);
      ctx.restore();
    };
    const winSide = c.shards ? (c.winIdx === 0 ? 'L' : 'R') : null;
    if (winSide === 'L') drawSide(leftKind, [[0, 0], [W, 0], [W, H], [0, H]]);
    else if (winSide === 'R') drawSide(rightKind, [[0, 0], [W, 0], [W, H], [0, H]]);
    else {
      drawSide(leftKind, [[0, 0], ...pts, [0, H]]);
      drawSide(rightKind, [[W, 0], ...pts, [W, H]]);
    }

    // Clash beams
    if (!c.shards) {
      const drawCaster = (isLeft, kind, push) => {
        const isVoid = kind === 'void';
        const spr = isVoid ? IMG.gojoCast : IMG.sukunaCast;
        const cx = isLeft ? 165 + push * 26 : W - 165 - push * 26;
        const cy = 515;
        const colGlow = isVoid ? 'rgba(56,189,248,1)' : 'rgba(239,68,68,1)';
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        glowAt(colGlow, cx, cy - 110, 220 + push * 70, 240 + push * 70, 0.38 + push * 0.35);
        ctx.restore();
        if (imgOk(spr)) {
          const ih = isVoid ? 260 : 260 * 1.16;
          const iw = ih * spr.naturalWidth / spr.naturalHeight;
          ctx.save();
          ctx.translate(cx, cy);
          if (!isLeft) ctx.scale(-1, 1);
          ctx.drawImage(spr, -iw / 2, -ih, iw, ih);
          ctx.restore();
        }
        // Beam emission
        const sx = isLeft ? cx + 82 : cx - 82;
        const sy = 382;
        const ex = seamX + (isLeft ? -115 : 115);
        const ey = 370;
        const beamW = 20 + push * 20;
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = isVoid ? 'rgba(56,189,248,0.55)' : 'rgba(239,68,68,0.58)';
        ctx.lineWidth = beamW * 1.8;
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke();
        ctx.strokeStyle = isVoid ? 'rgba(186,230,253,0.9)' : 'rgba(254,202,202,0.9)';
        ctx.lineWidth = beamW * 0.55;
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke();
        // Pulse rings
        for (const pl of c.pulses) {
          if ((isLeft && pl.side === 0) || (!isLeft && pl.side === 1)) {
            const px = lerp(sx, ex, pl.p), py = lerp(sy, ey, pl.p);
            const rr = 14 + (1 - pl.p) * 20;
            ctx.strokeStyle = isVoid ? `rgba(186,230,253,${1 - pl.p})` : `rgba(252,165,165,${1 - pl.p})`;
            ctx.lineWidth = 3;
            ctx.beginPath(); ctx.ellipse(px, py, rr * 0.45, rr, 0, 0, TAU); ctx.stroke();
          }
        }
        ctx.restore();
      };
      drawCaster(true, leftKind, c.pushL);
      drawCaster(false, rightKind, c.pushR);

      // Boundary arc
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = 'rgba(253,230,138,0.35)'; ctx.lineWidth = 14 + c.spark * 8;
      ctx.beginPath(); pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py))); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.92)'; ctx.lineWidth = 3;
      ctx.beginPath(); pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py))); ctx.stroke();
      strokeBolt(boltPts(seamX, 0, seamX, H, 12, 24 + c.spark * 16, sd + 3), 'rgba(186,230,253,0.75)', 2.4);
      strokeBolt(boltPts(seamX, 0, seamX, H, 12, 24 + c.spark * 16, sd + 19), 'rgba(252,165,165,0.75)', 2.4);
      ctx.restore();

      // Central barrier shell
      const r = 132, cy = 370;
      const crack = clamp(Math.abs(c.shown - 0.5) * 2.2 + (1 - c.timer / c.maxTimer) * 0.55, 0.12, 1);
      ctx.save();
      const sg = ctx.createRadialGradient(seamX - 38, cy - 42, 12, seamX, cy, r);
      sg.addColorStop(0, 'rgba(224,242,254,0.32)');
      sg.addColorStop(0.55, 'rgba(14,165,233,0.16)');
      sg.addColorStop(1, 'rgba(2,132,199,0.44)');
      ctx.fillStyle = sg;
      ctx.beginPath(); ctx.arc(seamX, cy, r, 0, TAU); ctx.fill();

      // Barrier grid
      ctx.save();
      ctx.beginPath(); ctx.arc(seamX, cy, r, 0, TAU); ctx.clip();
      ctx.strokeStyle = 'rgba(186,230,253,0.22)'; ctx.lineWidth = 1.4;
      for (const rx of [0.35, 0.7]) {
        ctx.beginPath(); ctx.ellipse(seamX, cy, r * rx, r, 0, 0, TAU); ctx.stroke();
      }
      for (const yy of [-0.45, 0, 0.45]) {
        ctx.beginPath(); ctx.ellipse(seamX, cy + r * yy, r * Math.cos(Math.asin(yy)), r * 0.18, 0, 0, TAU); ctx.stroke();
      }
      ctx.restore();

      // Shell rim
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = 'rgba(56,189,248,0.65)'; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.arc(seamX, cy, r, 0, TAU); ctx.stroke();
      ctx.strokeStyle = 'rgba(224,242,254,0.95)'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.arc(seamX, cy, r, 0, TAU); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(seamX, cy, r - 10, Math.PI * 1.12, Math.PI * 1.46); ctx.stroke();

      // Red slash rain
      const sukOnRight = rightKind === 'shrine';
      const slashSlots = Math.floor(4 + crack * 7);
      for (let i = 0; i < slashSlots; i++) {
        const slot = Math.floor(t * 14) + i * 7;
        if (hash(slot * 3.1) > 0.45) {
          const sa = (sukOnRight ? 0 : Math.PI) + (hash(slot * 5.7) - 0.5) * 1.65;
          const sx = seamX + Math.cos(sa) * (r + 8), sy = cy + Math.sin(sa) * (r + 8);
          const len = 34 + hash(slot * 9.3) * 32;
          const ta = sa + (hash(slot * 2.3) - 0.5) * 1.2 + Math.PI / 2;
          ctx.strokeStyle = 'rgba(239,68,68,0.88)'; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.moveTo(sx - Math.cos(ta) * len, sy - Math.sin(ta) * len); ctx.lineTo(sx + Math.cos(ta) * len, sy + Math.sin(ta) * len); ctx.stroke();
          ctx.strokeStyle = 'rgba(255,255,255,0.88)'; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.moveTo(sx - Math.cos(ta) * len * 0.7, sy - Math.sin(ta) * len * 0.7); ctx.lineTo(sx + Math.cos(ta) * len * 0.7, sy + Math.sin(ta) * len * 0.7); ctx.stroke();
        }
      }

      // Barrier cracks
      const crackN = Math.floor(6 + crack * 12);
      ctx.strokeStyle = `rgba(255,255,255,${0.5 + crack * 0.48})`; ctx.lineWidth = 2.2;
      for (let i = 0; i < crackN; i++) {
        const a = hash(i * 5.7) * TAU;
        const rMid = r * (1 - crack * (0.35 + hash(i * 3.1) * 0.25));
        const rIn = r * (1 - crack * (0.68 + hash(i * 8.3) * 0.26));
        const x1 = seamX + Math.cos(a) * r, y1 = cy + Math.sin(a) * r;
        const xm = seamX + Math.cos(a + 0.14) * rMid, ym = cy + Math.sin(a + 0.14) * rMid;
        const x2 = seamX + Math.cos(a - 0.08) * rIn, y2 = cy + Math.sin(a - 0.08) * rIn;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(xm, ym); ctx.lineTo(x2, y2); ctx.stroke();
        if (i % 2 === 0 && crack > 0.35) {
          const xb = seamX + Math.cos(a + 0.42) * (rMid * 0.85), yb = cy + Math.sin(a + 0.42) * (rMid * 0.85);
          ctx.beginPath(); ctx.moveTo(xm, ym); ctx.lineTo(xb, yb); ctx.stroke();
        }
      }
      ctx.restore();
    } else if (withShards) {
      const age = c.resolveT - 0.26;
      const away = c.winIdx === 0 ? 1 : -1;
      c.shards.forEach(sh => {
        const a = Math.max(0, age - sh.delay);
        drawShard(sh, away * (220 * a + 620 * a * a) * sh.sp, 900 * a * a, sh.spin * a * away, 1 + a * 0.3, clamp(1 - a / 0.55, 0, 1), 'rgba(255,255,255,0.85)');
      });
      if (c.shellShards) {
        c.shellShards.forEach(sh => {
          const ang = Math.atan2(sh.cy - 370, sh.cx - c.shatterX);
          const d = (240 * age + 520 * age * age) * sh.sp;
          drawShard(sh, Math.cos(ang) * d, Math.sin(ang) * d + 480 * age * age, sh.spin * age, 1 + age * 0.2, clamp(1 - age / 0.5, 0, 1), 'rgba(186,230,253,0.95)');
        });
      }
      const winSideKind = c.winIdx === 0 ? leftKind : rightKind;
      const winTitle = winSideKind === 'void' ? 'INFINITE VOID · DOMINATED' : 'SHRINE · DOMINATED';
      const loserName = fighters[1 - c.winIdx].side === 'gojo' ? 'Gojo' : 'Sukuna';
      drawStampText(winTitle, W / 2, H / 2 - 22, 68, seg(c.resolveT, 0.28, 0.48), {
        grad: winSideKind === 'void' ? [[0, '#ffffff'], [0.5, '#bae6fd'], [1, '#38bdf8']] : [[0, '#fff1d1'], [0.5, '#fca5a5'], [1, '#dc2626']],
        stroke: '#050208', glow: winSideKind === 'void' ? '#38bdf8' : '#ef4444'
      });
      drawBrushSubtitle(`${loserName} Burnout 2.8s`, null, W / 2, H / 2 + 46, seg(c.resolveT, 0.32, 0.50), {
        size: 24, fill: '#fde68a', stroke: '#09040e', glow: '#fbbf24', barW: 460
      });
    }
  }

  function drawClash(t) {
    const c = clash;
    const leftKind = fighters[0].side === 'gojo' ? 'void' : 'shrine';
    const rightKind = leftKind === 'void' ? 'shrine' : 'void';

    const s = cam.trauma * cam.trauma;
    const shakeX = 18 * s * wobble(t * 39), shakeY = 12 * s * wobble(t * 31 + 5);
    ctx.save();
    ctx.translate(shakeX, shakeY);

    if (c.introT < 0.90) {
      const p = easeOutExpo(seg(c.introT, 0, 0.28));
      ctx.fillStyle = '#050404'; ctx.fillRect(0, 0, W, H);

      const drawCutinHalf = (kind, poly, centerX, offX) => {
        ctx.save(); pathPoly(poly); ctx.clip();
        if (kind === 'void') {
          ctx.fillStyle = '#020612'; ctx.fillRect(0, 0, W, H);
          if (imgOk(IMG.gojoCutin)) {
            const ih = H * 1.06, iw = ih * IMG.gojoCutin.naturalWidth / IMG.gojoCutin.naturalHeight;
            ctx.drawImage(IMG.gojoCutin, centerX - iw / 2 + offX, -20, iw, ih);
          }
        } else {
          const sg = ctx.createRadialGradient(centerX + offX, 270, 30, centerX + offX, 270, 380);
          sg.addColorStop(0, '#5a0912'); sg.addColorStop(0.55, '#260307'); sg.addColorStop(1, '#090102');
          ctx.fillStyle = sg; ctx.fillRect(0, 0, W, H);
          if (imgOk(IMG.bgShrine)) {
            ctx.save(); ctx.globalAlpha = 0.28; ctx.drawImage(IMG.bgShrine, centerX - W / 2 + offX, 0, W, H); ctx.restore();
          }
          ctx.save(); ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = 'rgba(239,68,68,0.35)'; ctx.lineWidth = 3;
          for (let i = -2; i <= 2; i++) {
            ctx.beginPath(); ctx.moveTo(centerX - 340 + offX, 220 + i * 90); ctx.lineTo(centerX + 340 + offX, 120 + i * 90); ctx.stroke();
          }
          ctx.restore();
          if (imgOk(IMG.sukunaCutin)) {
            const ih = 660, iw = ih * IMG.sukunaCutin.naturalWidth / IMG.sukunaCutin.naturalHeight;
            const x0 = centerX - iw / 2 + offX, y0 = H - ih + 30;
            ctx.drawImage(IMG.sukunaCutin, x0, y0, iw, ih);
            ctx.save(); ctx.globalCompositeOperation = 'lighter';
            const pulse = 0.7 + 0.25 * Math.sin(t * 8);
            [[0.402, 0.335, 34, 12], [0.598, 0.335, 34, 12], [0.358, 0.370, 22, 9], [0.642, 0.370, 22, 9]].forEach(([rx, ry, gw, gh]) => {
              glowAt('rgba(239,68,68,1)', x0 + iw * rx, y0 + ih * ry, gw, gh, 0.55 * pulse);
            });
            ctx.restore();
          }
        }
        ctx.restore();
      };

      drawCutinHalf(leftKind, [[0, 0], [W * 0.53, 0], [W * 0.47, H], [0, H]], 320, (1 - p) * -420);
      drawCutinHalf(rightKind, [[W * 0.53, 0], [W, 0], [W, H], [W * 0.47, H]], 960, (1 - p) * 420);

      // Central crack
      const sd = Math.floor(t * 28);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      strokeBolt(boltPts(W * 0.53, 0, W * 0.47, H, 12, 18, sd), 'rgba(56,189,248,0.85)', 5);
      strokeBolt(boltPts(W * 0.53, 0, W * 0.47, H, 12, 18, sd + 11), 'rgba(239,68,68,0.85)', 5);
      strokeBolt(boltPts(W * 0.53, 0, W * 0.47, H, 10, 10, sd + 23), 'rgba(254,240,138,0.95)', 2.5);
      glowAt('rgba(251,191,36,1)', W / 2, H / 2, 220, 42, 0.72);
      ctx.restore();

      drawCineBars(42, 'rgba(251,191,36,0.34)');
      drawStampText('DOMAIN CLASH', W / 2, H / 2 - 20, 82, seg(c.introT, 0.18, 0.38), { fill: '#fff1d1', stroke: '#000', glow: '#fbbf24' });
      drawBrushSubtitle('PUSH FOR DOMINANCE', null, W / 2, H / 2 + 46, seg(c.introT, 0.24, 0.46), {
        size: 23, fill: '#fde68a', stroke: '#09040e', glow: '#f59e0b', barW: 360
      });
      ctx.restore();
      return;
    }

    drawClashArena(c, t, true);

    // Clash HUD
    const ta = c.resolveT === null ? 1 : 1 - seg(c.resolveT, 0.20, 0.40);
    if (ta > 0) {
      ctx.save(); ctx.globalAlpha = ta;
      const bw = 540, bx = W / 2 - bw / 2, by = 66, bh = 16;
      const lCol = leftKind === 'void' ? '#38bdf8' : '#ef4444';
      const rCol = rightKind === 'void' ? '#38bdf8' : '#ef4444';
      ctx.fillStyle = 'rgba(8,6,4,0.84)';
      ctx.fillRect(bx - 5, by - 5, bw + 10, bh + 10);
      ctx.strokeStyle = 'rgba(230,196,132,0.72)'; ctx.lineWidth = 2;
      ctx.strokeRect(bx - 5, by - 5, bw + 10, bh + 10);

      ctx.fillStyle = lCol; ctx.fillRect(bx, by, bw * c.shown, bh);
      ctx.fillStyle = rCol; ctx.fillRect(bx + bw * c.shown, by, bw * (1 - c.shown), bh);
      const midX = bx + bw * c.shown;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      glowAt('rgba(254,240,138,1)', midX, by + bh / 2, 46, 46, 0.95);
      ctx.restore();
      ctx.fillStyle = '#fffaf0'; ctx.fillRect(midX - 2, by - 7, 4, bh + 14);

      ctx.font = `700 15px ${FONT_BRUSH}`;
      ctx.textAlign = 'left'; ctx.fillStyle = leftKind === 'void' ? '#bae6fd' : '#fecaca';
      ctx.fillText(leftKind === 'void' ? 'Infinite Void' : 'Malevolent Shrine', bx, by - 12);
      ctx.textAlign = 'right'; ctx.fillStyle = rightKind === 'void' ? '#bae6fd' : '#fecaca';
      ctx.fillText(rightKind === 'void' ? 'Infinite Void' : 'Malevolent Shrine', bx + bw, by - 12);

      const urgent = c.timer <= 1.0;
      const tScale = urgent ? 1 + 0.14 * Math.abs(Math.sin(t * 16)) : 1;
      ctx.save();
      ctx.translate(W / 2, by + 44); ctx.scale(tScale, tScale);
      ctx.font = `900 28px ${FONT_NUM}`; ctx.textAlign = 'center';
      ctx.strokeStyle = '#000'; ctx.lineWidth = 5;
      const tStr = Math.max(0, c.timer).toFixed(1);
      ctx.strokeText(tStr, 0, 0);
      ctx.fillStyle = urgent ? '#fca5a5' : '#f6dfa6';
      ctx.fillText(tStr, 0, 0);
      ctx.restore();

      const diff = c.shown - 0.5;
      const statusTxt = Math.abs(diff) < 0.04 ? 'DEAD EVEN — MASH!' : diff > 0 ? 'DOMINATING! KEEP MASHING!' : 'LOSING GROUND! PUSH BACK!';
      ctx.font = `700 16px ${FONT_BRUSH}`; ctx.textAlign = 'center';
      ctx.fillStyle = Math.abs(diff) < 0.04 ? '#fde68a' : diff > 0 ? '#7dd3fc' : '#fca5a5';
      ctx.fillText(statusTxt, W / 2, by + 72);

      const drawCap = (txt, x, align, push, col) => {
        const sc = 1 + push * 0.16;
        ctx.save();
        ctx.translate(x, H - 56); ctx.scale(sc, sc);
        const w = 210, h = 48, rx = align === 'left' ? 0 : -w;
        ctx.fillStyle = push > 0.2 ? 'rgba(251,191,36,0.28)' : 'rgba(10,8,6,0.78)';
        ctx.fillRect(rx, -h / 2, w, h);
        ctx.strokeStyle = push > 0.2 ? '#fde68a' : col; ctx.lineWidth = 2.5;
        ctx.strokeRect(rx, -h / 2, w, h);
        ctx.font = `900 26px ${FONT_BRUSH}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.strokeStyle = '#000'; ctx.lineWidth = 5;
        ctx.strokeText(txt, rx + w / 2, 1);
        ctx.fillStyle = '#fff1d1';
        ctx.fillText(txt, rx + w / 2, 1);
        ctx.restore();
      };
      drawCap(forceTouch ? 'TAP FAST!' : 'MASH J!', 48, 'left', c.pushL, lCol);
      drawCap(gameMode === 'pvp' ? 'MASH N!' : 'AI CLASHING', W - 48, 'right', c.pushR, rCol);
      ctx.restore();
    }
    ctx.restore();
  }

  /* ════════════════ 3-Phase AI ════════════════ */
  function updateAI(f, dt) {
    const opp = fighters[1 - f.idx];
    const slow = domainMoveScale(f);
    // Reaction queue
    if (f.aiReactQueue) {
      f.aiReactQueue.t -= dt;
      if (f.aiReactQueue.t <= 0) {
        const act = f.aiReactQueue.act;
        f.aiReactQueue = null;
        if (act === 'dodgeSide') {
          const goUp = f.y > 510 ? -1 : 1;
          f.vy = goUp * 290 * slow; f.state = 'run';
        } else if (act === 'dodgeDash') {
          triggerAction(f, 'dash');
        }
      }
    } else {
      const beamWarn = zones.find(z => (z.kind === 'worldSlashWarn' || z.kind === 'purpleWarn') && z.owner !== f.idx);
      if (beamWarn && Math.abs(f.y - beamWarn.y) < 95 && aiDiff !== 'easy') {
        const delay = 0.16 + Math.random() * 0.08;
        if (aiDiff === 'hard' && f.cds.dash <= 0 && Math.random() < 0.55) f.aiReactQueue = { t: delay, act: 'dodgeDash' };
        else f.aiReactQueue = { t: delay, act: 'dodgeSide' };
      }
    }

    // Phase switching
    f.aiPhaseT -= dt;
    if (f.aiPhaseT <= 0) {
      f.aiPhase = f.aiPhase === 'press' ? 'poke' : f.aiPhase === 'poke' ? 'seek' : 'press';
      f.aiPhaseT = f.aiPhase === 'press' ? 2.5 : f.aiPhase === 'poke' ? 1.8 : 1.4;
    }

    const dx = opp.x - f.x, dy = opp.y - f.y, d = Math.hypot(dx, dy);
    if (f.state === 'idle' || f.state === 'run') {
      if (f.aiBackOffT > 0) {
        f.aiBackOffT -= dt;
        f.vx = lerp(f.vx, -Math.sign(dx || 1) * 180 * slow, Math.min(1, dt * 8));
        f.vy = lerp(f.vy, 0, Math.min(1, dt * 8));
      } else {
        const idealDist = f.aiPhase === 'poke' ? 240 : (f.side === 'gojo' ? 135 : 105);
        let mx = 0, my = 0;
        if (Math.abs(dx) > idealDist) mx = Math.sign(dx);
        else if (Math.abs(dx) < idealDist - 45) mx = -Math.sign(dx);
        if (Math.abs(dy) > 26) my = Math.sign(dy);
        const sp = (f.side === 'gojo' ? 275 : 255) * slow * (f.awakened && f.side === 'sukuna' ? 1.1 : 1);
        f.vx = lerp(f.vx, mx * sp, Math.min(1, dt * 10));
        f.vy = lerp(f.vy, my * sp * 0.72, Math.min(1, dt * 10));
      }
      if (Math.abs(dx) > 15) f.dir = dx >= 0 ? 1 : -1;
      f.state = (Math.abs(f.vx) + Math.abs(f.vy)) > 25 ? 'run' : 'idle';
    }

    const react = aiDiff === 'easy' ? 0.48 : aiDiff === 'normal' ? 0.24 : 0.16;
    f.aiTimer -= dt;
    if (f.aiTimer > 0) return;
    f.aiTimer = react * (0.85 + Math.random() * 0.35);

    const oppLocked = opp.stunT > 0 || opp.cds.dash > 0.8 || opp.hp <= 330;
    if (f.side === 'sukuna' && f.adaptLevel >= 4 && f.wsArmDelay <= 0 && f.cds.worldSlash <= 0 && f.ce >= 55 && (oppLocked || Math.random() < 0.35)) {
      triggerAction(f, 's1'); return;
    }
    if (f.side === 'gojo' && f.cds.purple <= 0 && f.ce >= 35 && projectiles.some(b => b.kind === 'blue' && b.owner === f.idx) && (oppLocked || Math.random() < 0.45)) {
      triggerAction(f, 's2'); return;
    }
    // Sukuna AI breaks Blue
    if (f.side === 'sukuna' && aiDiff !== 'easy') {
      const oppBlue = projectiles.find(b => b.kind === 'blue' && b.owner === opp.idx);
      if (oppBlue && dist(f.x, f.y, oppBlue.x, oppBlue.y) > 200) {
        if (f.cds.s1 <= 0 && f.ce >= 22) { triggerAction(f, 's1'); return; }
        if (f.cds.s2 <= 0 && f.ce >= 30) { triggerAction(f, 's2'); return; }
      }
    }
    if (f.ce >= 100 && Math.random() < (aiDiff === 'easy' ? 0.35 : 0.7)) { triggerAction(f, 'ult'); return; }
    if (f.hp < f.maxHp * 0.45 && f.ce >= 45 && f.cds.heal <= 0 && Math.random() < 0.5) { triggerAction(f, 'heal'); return; }
    if (d < 145 && Math.abs(dy) < 55) { triggerAction(f, 'atk'); return; }
    if (f.cds.s1 <= 0 && f.ce >= 22 && Math.random() < 0.5) { triggerAction(f, 's1'); return; }
    if (f.cds.s2 <= 0 && f.ce >= 30 && Math.random() < 0.4) { triggerAction(f, 's2'); return; }
    if (f.cds.dash <= 0 && (d > 280 || (f.side === 'gojo' && opp.adaptLevel >= 4 && Math.random() < 0.25))) triggerAction(f, 'dash');
  }

  /* ════════════════ Time Step ════════════════ */
  function step(real) {
    realT += real;
    updateCam(real);
    fx.flash = Math.max(0, fx.flash - real);
    fx.impact = Math.max(0, fx.impact - real);
    if (slowT > 0) {
      slowT -= real;
      if (slowT <= 0 && !ko) timeScale = 1;
    }
    if (!cine) {
      const warn = zones.some(z => z.kind === 'worldSlashWarn' || z.kind === 'purpleWarn');
      const k = 1 - Math.exp(-9 * real);
      fx.desat += ((warn ? 0.5 : 0) - fx.desat) * k;
      fx.dark += ((warn ? 0.15 : 0) - fx.dark) * k;
      fx.letterbox += ((ko ? 60 : 0) - fx.letterbox) * k;
      fx.tintA += (0 - fx.tintA) * k;
    }
    for (let i = stamps.length - 1; i >= 0; i--) if ((stamps[i].life -= real) <= 0) stamps.splice(i, 1);
    if (narratorTimer > 0) {
      narratorTimer -= real;
      if (narratorTimer <= 0) $('narrator').classList.remove('show');
    }
    if (hintTimer > 0) {
      hintTimer -= real;
      if (hintTimer <= 0) $('hintBubble').classList.remove('show');
    }

    if (state === 'clash') { updateClash(real); updateParticles(real); return; }
    if (cine) {
      cine.t += real;
      if (cine.counterAt !== undefined && cine.t >= cine.counterAt) {
        delete cine.counterAt;
        if (executeDomainCounter(cine.target)) return;
      }
      if (CINE[cine.kind].update) CINE[cine.kind].update(cine, real);
      updateParticles(real * 0.6);
      updatePopups(real);
      // 85-CE counter hint
      const showPC = fighters[0] && canCounterDomain(fighters[0]);
      $('counterBanner').classList.toggle('hidden', !showPC || forceTouch);
      $('mobileCounterBtn').classList.toggle('hidden', !showPC || !forceTouch);
      if (showPC) $('counterSec').textContent = `${Math.max(0, 1.8 - cine.t).toFixed(1)}s`;
      if (cine && cine.t >= cine.dur) endCine();
      return;
    }
    if (ko) {
      ko.t += real;
      if (ko.t >= 1.7) { finishMatch(ko.winner, ko.byWorldSlash); return; }
      const dt = real * timeScale;
      advanceMotion(ko.loser, dt);
      updateParticles(dt);
      updatePopups(dt);
      return;
    }
    if (hitstop > 0) { hitstop -= real; return; }
    updateFight(real * timeScale);
  }

  function updateParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.life -= dt;
      if (pt.life <= 0) { particles[i] = particles[particles.length - 1]; particles.pop(); continue; }
      if (pt.kind === 'ring') continue;
      if (pt.kind === 'glyph') {
        const tg = fighters[pt.target];
        if (tg) {
          pt.vx += (tg.x - pt.x) * dt * 3.2; pt.vy += (tg.y - 160 - pt.y) * dt * 3.2;
          pt.vx *= Math.pow(0.4, dt); pt.vy *= Math.pow(0.4, dt);
        }
        pt.x += pt.vx * dt; pt.y += pt.vy * dt;
        continue;
      }
      pt.x += pt.vx * dt; pt.y += pt.vy * dt;
      pt.z += pt.vz * dt; pt.vz -= pt.grav * dt;
      pt.rot += pt.vr * dt;
      if (pt.z < 0) {
        if (pt.kind === 'debris' && pt.vz < -60) { pt.z = 0; pt.vz = -pt.vz * 0.35; pt.vx *= 0.6; pt.vy *= 0.6; }
        else pt.z = 0;
      }
      if (pt.kind === 'smoke') { pt.vx *= Math.pow(0.15, dt); pt.vy *= Math.pow(0.15, dt); pt.size += dt * 22; }
    }
  }
  function updatePopups(dt) {
    for (let i = popups.length - 1; i >= 0; i--) {
      popups[i].life -= dt; popups[i].y -= 46 * dt;
      if (popups[i].life <= 0) popups.splice(i, 1);
    }
  }

  function advanceMotion(f, dt) {
    f.x = clamp(f.x + f.vx * dt, BOUND_L, BOUND_R);
    f.y = clamp(f.y + f.vy * dt, GROUND_TOP, GROUND_BOT);
    if (f.state === 'hurt' || f.state === 'dash') {
      f.vx *= Math.pow(0.06, dt); f.vy *= Math.pow(0.06, dt);
    } else if (f.state === 'attack' && f.stateT > f.stateDur * 0.48) {
      f.vx *= Math.pow(0.04, dt);
    }
    if (f.z > 0 || f.vz !== 0) {
      f.z += f.vz * dt; f.vz -= 1250 * dt;
      if (f.z <= 0) {
        f.z = 0;
        if (Math.abs(f.vz) > 180) {
          spawnParticles(f.x, f.y, 2, 10, 'rgba(120,105,85,0.55)', 160, 14, 0, 'smoke');
          spawnRing(f.x, f.y, 1, 20, 110, 'rgba(255,241,209,0.5)', 0.3, 2.5);
          f.landT = 0.12;
          addTrauma(0.12);
        }
        f.vz = 0;
      }
    }
  }

  function updateFight(dt) {
    elapsed += dt;
    matchTime = Math.max(0, matchTime - dt);
    if (matchTime <= 0) {
      const winner = fighters[0].hp >= fighters[1].hp ? fighters[0] : fighters[1];
      startKO(winner, fighters[1 - winner.idx], false);
      return;
    }

    if (domain) {
      domain.timer -= dt;
      domain.age += dt;
      const target = fighters[1 - domain.owner];
      const caster = fighters[domain.owner];
      if (domain.kind === 'shrine') {
        domain.rain -= dt;
        if (domain.rain <= 0) {
          domain.rain = IS_TOUCH ? 0.07 : 0.045;
          slashLines.push({ rain: true, x: 60 + Math.random() * (W - 120), y: 120 + Math.random() * (H - 160), a: (Math.random() - 0.5) * 2.4, len: 50 + Math.random() * 120, life: 0.16, maxLife: 0.16 });
        }
        const due = Math.floor((Math.min(domain.age, domain.maxTimer) + 1e-9) / 0.50);
        while (domain.ticks < due && !ko) {
          domain.ticks++;
          slashLines.push({ x: target.x + (Math.random() - 0.5) * 70, y: target.y - 110 - target.z, life: 0.25, maxLife: 0.25, grid: false, a: (Math.random() - 0.5) * 1.6, len: 120 });
          addScar('slash', target.x, target.y, 35);
          if (A) A.SFX.slash();
          applyHit(caster, target, { dmg: 25, kbX: (Math.random() - 0.5) * 60, stun: 0.08, isTechnique: true, unblockable: true, ignoreInfinity: true, tag: 'Shrine' });
        }
      } else if (domain.kind === 'void') {
        domain.stunPulse -= dt;
        if (domain.stunPulse <= 0) {
          domain.stunPulse = 1.80;
          voidStun(target, 0.40);
          spawnPopup(target.x, target.y - 240, 'Overload', '#bfe9ff', 0.95);
          spawnRing(target.x, target.y, 150, 20, 140, 'rgba(191,233,255,0.9)', 0.4, 3, 1);
          if (target.side === 'sukuna') addAdapt(target, 16);
        }
        if (Math.random() < dt * (IS_TOUCH ? 7 : 12)) {
          const g = CAMPUSES[campusKey].glyphs;
          const a = Math.random() * TAU;
          pushParticle({ kind: 'glyph', text: g[Math.floor(Math.random() * g.length)], target: target.idx, x: target.x + Math.cos(a) * 520, y: target.y - 160 + Math.sin(a) * 300, z: 0, vx: -Math.cos(a) * 80, vy: -Math.sin(a) * 80, vz: 0, grav: 0, color: '#bfe9ff', size: 15 + Math.random() * 10, life: 1.1, maxLife: 1.1 });
        }
      }
      if (domain.timer <= 1e-9) {
        domainOut = { kind: domain.kind, t: 0 };
        domain = null;
        if (A) { A.SFX.glass(); A.restoreMatchBgm(); }
        $('hudStage').textContent = 'Shinjuku Ruins';
      }
    }
    if (domainOut && (domainOut.t += dt) > 0.6) domainOut = null;

    const ambN = IS_TOUCH ? 22 : 40;
    while (ambient.length < ambN) ambient.push({ x: Math.random() * W, y: H + Math.random() * 200, vx: (Math.random() - 0.5) * 20, vy: -(20 + Math.random() * 50), s: 1 + Math.random() * 2.2, ph: Math.random() * TAU });
    for (const a of ambient) {
      a.x += (a.vx + Math.sin(realT * 0.8 + a.ph) * 14) * dt; a.y += a.vy * dt;
      if (a.y < -20) { a.y = H + 10; a.x = Math.random() * W; }
    }

    // Awakening aura particles
    for (const f of fighters) {
      if (f.awakened && Math.random() < 21 * dt) {
        pushParticle({
          kind: 'ember', x: f.x + (Math.random() - 0.5) * 60, y: f.y + (Math.random() - 0.5) * 18, z: Math.random() * 140,
          vx: 0, vy: 0, vz: 90 + Math.random() * 110, color: f.side === 'gojo' ? '#38bdf8' : '#ef4444', size: 2.5, life: 0.45, maxLife: 0.45, grav: -30, rot: 0, vr: 0
        });
      }
    }

    for (const f of fighters) {
      if (ko || cine || state !== 'fight') return;
      const opp = fighters[1 - f.idx];
      const inOwnDomain = domain && domain.owner === f.idx;
      let ceRegen = f.side === 'gojo' ? (inOwnDomain ? 10.0 : 5.0) : (inOwnDomain ? 9.0 : 4.2);
      if (f.side === 'gojo' && f.awakened) ceRegen += 1.5;
      f.ce = Math.min(f.maxCe, f.ce + ceRegen * dt);

      if (f.side === 'sukuna' && elapsed > 0.2 && f.adaptLevel < 4) {
        addAdapt(f, 1.8 * dt);
      }

      for (const k of Object.keys(f.cds)) f.cds[k] = Math.max(0, f.cds[k] - dt);
      f.invuln = Math.max(0, f.invuln - dt);
      f.justDodgeT = Math.max(0, f.justDodgeT - dt);
      f.justDodgeCd = Math.max(0, f.justDodgeCd - dt);
      f.empT = Math.max(0, f.empT - dt);
      f.infinityT = Math.max(0, f.infinityT - dt);
      f.hitFlash = Math.max(0, f.hitFlash - dt);
      f.stunT = Math.max(0, f.stunT - dt);
      f.burnoutT = Math.max(0, f.burnoutT - dt);
      f.kaizoT = Math.max(0, f.kaizoT - dt);
      f.wsArmDelay = Math.max(0, f.wsArmDelay - dt);
      f.clashCooldown = Math.max(0, f.clashCooldown - dt);
      f.comboWindow = Math.max(0, f.comboWindow - dt);
      f.squash = Math.max(0, f.squash - dt);
      f.landT = Math.max(0, f.landT - dt);
      f.wallT = Math.max(0, (f.wallT || 0) - dt);
      f.wheelPulse = Math.max(0, f.wheelPulse - dt * 2.5);
      f.lagHold = Math.max(0, f.lagHold - dt);
      if (f.lagHold <= 0) f.lagHp = lerp(f.lagHp, f.hp, Math.min(1, dt * 5));
      f.wheelAngle += (f.wheelTarget - f.wheelAngle) * Math.min(1, dt * 10);
      f.hitsPop = Math.max(0, f.hitsPop - dt * 5);
      f.hitsT += dt;
      if (f.hitsT > 1.1 && f.hits) { f.hits = 0; f.hitsDmg = 0; }

      if (f.stunT <= 0 && f.state !== 'hurt') {
        f.comboTakenHits = 0; f.comboTakenDmg = 0;
      }

      if (f.bfRing) {
        f.bfRing.t += dt;
        if (f.bfRing.result) { f.bfRing.resT += dt; if (f.bfRing.resT > 0.35) f.bfRing = null; }
        else if (f.bfRing.t > 0.62 || f.combo !== 2) f.bfRing = null;
      }

      if (f.bowCharge) {
        f.bowCharge.t -= dt;
        if (f.bowCharge.t <= 0) {
          f.bowCharge = null;
          if (A) A.SFX.fire();
          const empowered = f.kaizoT > 0 || (domain && domain.kind === 'shrine' && domain.owner === f.idx);
          projectiles.push({
            kind: 'fuga', owner: f.idx, x: f.x + f.dir * 56, y: f.y,
            vx: f.dir * 660, vy: (opp.y - f.y) * 0.5,
            r: 32, life: 1.4, maxLife: 1.4, trail: [], empowered
          });
        }
      }
      if (f.rctCharge) {
        f.rctCharge.t -= dt;
        if (f.rctCharge.t <= 0) {
          const amt = f.rctCharge.amt;
          f.rctCharge = null;
          performHeal(f, amt);
        }
      }

      if (f.inputBuf) {
        f.inputBuf.t -= dt;
        if (f.inputBuf.t <= 0) f.inputBuf = null;
        else {
          bufRetry = true;
          const fired = triggerAction(f, f.inputBuf.act);
          bufRetry = false;
          if (fired) f.inputBuf = null;
        }
      }

      if (f.state === 'dash' || Math.abs(f.vx) > 380) {
        f.afterimages.push({ x: f.x, y: f.y, z: f.z, dir: f.dir, sprite: pickSprite(f), life: 0.2 });
      }
      for (let i = f.afterimages.length - 1; i >= 0; i--) if ((f.afterimages[i].life -= dt) <= 0) f.afterimages.splice(i, 1);

      if (f.state !== 'idle' && f.state !== 'run') {
        f.stateT += dt;
        if (f.state === 'attack' && f.attackMeta) {
          const ap = f.stateDur ? f.stateT / f.stateDur : 0;
          const needGhost = f.attackMeta.empowered || (f.side === 'gojo' && (f.combo === 1 || f.combo === 3) && ap >= 0.32) || (f.side === 'sukuna' && f.combo === 2 && ap >= 0.22);
          if (!f.attackMeta.ghostDone && needGhost) {
            f.attackMeta.ghostDone = true;
            f.afterimages.push({ x: f.x, y: f.y, z: f.z, dir: f.dir, sprite: pickSprite(f), life: 0.2, gold: !!f.attackMeta.empowered });
          }
          if (f.side === 'sukuna' && f.combo === 3 && !f.attackMeta.slamDone && f.stateT >= f.stateDur * 0.36) {
            f.attackMeta.slamDone = true;
            f.vz = Math.min(f.vz, -280);
            const sx = f.x + f.dir * 82;
            spawnParticles(sx, f.y, 8, 12, '#3a3128', 320, 6, 850, 'debris');
            spawnRing(sx, f.y, 2, 18, 128, 'rgba(239,68,68,0.85)', 0.30, 4.5);
            addScar('slash', sx, f.y, 52);
            addTrauma(0.18, 0, 8);
          }
        }
        if (f.state === 'attack' && f.pendingAttackHit && f.stateT >= f.stateDur * 0.35) {
          const { stage, bf, empowered } = f.pendingAttackHit;
          f.pendingAttackHit = null;
          // Instant clash bounce
          if (opp.state === 'attack' && opp.pendingAttackHit && Math.abs(opp.x - f.x) < 115 && Math.abs(opp.y - f.y) < 58 && f.clashCooldown <= 0 && opp.clashCooldown <= 0) {
            opp.pendingAttackHit = null;
            f.clashCooldown = 0.45; opp.clashCooldown = 0.45;
            f.vx = -f.dir * 260; opp.vx = -opp.dir * 260;
            hitstop = 0.05; addTrauma(0.28);
            if (A) A.SFX.clashSpark();
            const mx = (f.x + opp.x) / 2, my = (f.y + opp.y) / 2;
            spawnSparks(mx, my, 100, 1, 14, '#fbbf24', 560);
            spawnSparks(mx, my, 100, -1, 14, '#fbbf24', 560);
            spawnRing(mx, my, 100, 14, 110, 'rgba(251,191,36,0.9)', 0.25, 3.5, 1);
            spawnPopup(mx, my - 220, 'CLASH!', '#fbbf24', 1.0);
          } else {
            const reach = stage === 3 ? 155 : 132;
            const hitX = f.x + f.dir * 55;
            if (Math.abs(opp.x - hitX) < reach && Math.abs(opp.y - f.y) < 70) {
              const gojoBase = stage === 3 ? 60 : stage === 2 ? 40 : 30;
              const sukBase = stage === 3 ? 70 : stage === 2 ? 44 : 34;
              let dmg = f.side === 'gojo' ? gojoBase : sukBase;
              if (empowered) dmg *= 1.35;
              const hit = applyHit(f, opp, {
                dmg: bf ? dmg * 2.5 : dmg,
                kbX: f.dir * (stage === 3 ? 380 : 120),
                kbZ: stage === 3 ? 250 : 0,
                stun: stage === 3 ? 0.45 : 0.25,
                isBlackFlash: bf
              });
              if (hit) {
                const ceGain = stage === 3 ? 10 : 7;
                f.ce = Math.min(f.maxCe, f.ce + ceGain);
                if (opp.isAI) opp.aiBackOffT = 0.35;
              }
            }
          }
        }
        if (f.stateT >= f.stateDur) {
          f.wallCrushDmg = 0;
          f.state = 'idle';
          f.attackMeta = null;
          f.vx *= 0.3; f.vy *= 0.3;
        }
      } else if (f.stunT <= 0) {
        if (f.isAI) {
          if (!dbg.noAI) updateAI(f, dt); else { f.vx *= 0.8; f.vy *= 0.8; }
        } else {
          const mv = getMoveVec(f);
          const slow = domainMoveScale(f);
          const sp = (f.side === 'gojo' ? 320 : 295) * slow * (f.awakened && f.side === 'sukuna' ? 1.1 : 1);
          f.vx = mv.x * sp;
          f.vy = mv.y * sp * 0.72;
          if (Math.abs(mv.x) > 0.05) f.dir = mv.x > 0 ? 1 : -1;
          f.state = (Math.abs(mv.x) + Math.abs(mv.y)) > 0.05 ? 'run' : 'idle';
        }
      }

      const nx = f.x + f.vx * dt;
      if (f.state === 'hurt' && Math.abs(f.vx) > 300 && f.wallT <= 0 && (nx <= BOUND_L || nx >= BOUND_R)) {
        f.vx = -f.vx * 0.42; f.vz = Math.max(f.vz, 220); f.wallT = 0.4;
        hitstop = Math.max(hitstop, 0.05); addTrauma(0.38); if (A) A.SFX.heavy();
        const wx = nx <= BOUND_L ? BOUND_L : BOUND_R;
        spawnParticles(wx, f.y, 80 + f.z, 14, '#3a3128', 380, 6, 900, 'debris');
        spawnRing(wx, f.y, 90 + f.z, 10, 90, 'rgba(255,241,209,0.8)', 0.24, 3, 1);
        spawnPopup(wx + (nx <= BOUND_L ? 60 : -60), f.y - 200, 'WALL!', '#e6c484', 0.95);
        if (f.wallCrushDmg) {
          const wd = f.wallCrushDmg; f.wallCrushDmg = 0;
          applyHit(opp, f, { dmg: wd, kbX: 0, stun: 0.25, isTechnique: true, tag: 'Wall Crush' });
        }
      }
      advanceMotion(f, dt);
    }
    if (ko || cine || state !== 'fight') return;

    // Soft separation
    if (fighters.length === 2) {
      const [a, b] = fighters;
      const dx = a.x - b.x, dy = a.y - b.y;
      if (Math.abs(dx) < 52 && Math.abs(dy) < 30) {
        const push = (52 - Math.abs(dx)) * 0.5;
        const sgn = dx >= 0 ? 1 : -1;
        a.x = clamp(a.x + sgn * push, BOUND_L, BOUND_R);
        b.x = clamp(b.x - sgn * push, BOUND_L, BOUND_R);
      }
    }

    // Projectile updates
    for (let i = projectiles.length - 1; i >= 0; i--) {
      if (ko || cine) return;
      const p = projectiles[i];
      if (!p) continue;
      p.life -= dt;
      if (p.trail) { p.trail.push([p.x, p.y]); if (p.trail.length > 10) p.trail.shift(); }
      if (p.kind === 'blue') {
        p.vx *= Math.pow(0.22, dt);
        p.x = clamp(p.x + p.vx * dt, BOUND_L + 20, BOUND_R - 20);
        p.spin += dt * 6;
        const opp = fighters[1 - p.owner];
        const d = dist(p.x, p.y, opp.x, opp.y);
        if (d < 250 && d > 12) {
          const pull = 260 * dt;
          opp.x = clamp(opp.x + ((p.x - opp.x) / d) * pull, BOUND_L, BOUND_R);
          opp.y = clamp(opp.y + ((p.y - opp.y) / d) * pull * 0.7, GROUND_TOP, GROUND_BOT);
          if (opp.side === 'sukuna') addAdapt(opp, 5 * dt);
        }
        p.tick -= dt;
        if (p.tick <= 0) {
          p.tick = 0.45;
          if (d < 95) {
            const dmg = p.firstHitDone ? 24 : 38;
            p.firstHitDone = true;
            const hit = applyHit(fighters[p.owner], opp, { dmg, kbX: 0, stun: 0.14, isTechnique: true, tag: 'Blue', silent: true });
            if (hit && opp.side === 'sukuna') addAdapt(opp, dmg === 38 ? 18 : 4);
            if (hit) spawnPopup(opp.x, opp.y - 220, `${dmg}`, '#7dd3fc', 0.95, 'dmg');
          }
        }
      } else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }

      // Blue guard check
      if ((p.kind === 'dismantle' || p.kind === 'fuga') && p.life > 0) {
        const blueOrb = projectiles.find(b => b.kind === 'blue' && b.owner !== p.owner);
        if (blueOrb && dist(p.x, p.y, blueOrb.x, blueOrb.y) < 76) {
          const ownerF = fighters[blueOrb.owner];
          if (ownerF.side === 'gojo' && ownerF.infinityT > 0 && !fighters[p.owner].infinityBroken && dist(ownerF.x, ownerF.y, blueOrb.x, blueOrb.y) < 110) {
            p.life = 0;
            ownerF.ce = Math.min(ownerF.maxCe, ownerF.ce + 12);
            if (A) A.SFX.parry();
            spawnPopup(blueOrb.x, blueOrb.y - 120, 'Blue Guarded +12', '#7dd3fc', 1.0);
          } else if (p.kind === 'fuga' || !blueOrb.hitByCasts.has(p.cast)) {
            if (p.kind === 'dismantle') blueOrb.hitByCasts.add(p.cast);
            blueOrb.shield -= (p.kind === 'fuga' ? 2 : 1);
            p.life = 0;
            spawnSparks(blueOrb.x, blueOrb.y, 55, Math.sign(p.vx), 12, '#7dd3fc', 440);
            if (blueOrb.shield <= 0) {
              blueOrb.life = 0;
              const breaker = fighters[p.owner];
              breaker.ce = Math.min(breaker.maxCe, breaker.ce + 10);
              breaker.stats.blueBreaks++;
              if (breaker.side === 'sukuna') addAdapt(breaker, 15);
              if (A) A.SFX.blueBreak();
              spawnPopup(blueOrb.x, blueOrb.y - 130, 'Blue Shattered!', '#fbbf24', 1.15);
              spawnRing(blueOrb.x, blueOrb.y, 55, 20, 140, 'rgba(125,211,252,0.9)', 0.32, 4, 1);
            }
          }
        }
      }

      // Red-Blue burst
      if (p.kind === 'red' && p.life > 0) {
        const blueIdx = projectiles.findIndex(b => b.kind === 'blue' && b.owner === p.owner && dist(b.x, b.y, p.x, p.y) < 82);
        if (blueIdx >= 0) {
          const b = projectiles[blueIdx];
          projectiles.splice(blueIdx, 1);
          p.life = 0;
          if (A) A.SFX.boom();
          addTrauma(0.5);
          spawnRing(b.x, b.y, 55, 20, 220, 'rgba(192,132,252,0.95)', 0.4, 5, 1);
          const opp = fighters[1 - p.owner];
          if (dist(b.x, b.y, opp.x, opp.y) < 200) applyHit(fighters[p.owner], opp, { dmg: 110, kbX: Math.sign(p.vx) * 320, kbZ: 180, stun: 0.4, isTechnique: true, tag: 'Red-Blue Burst' });
        }
      }

      if (p.kind !== 'blue' && p.life > 0) {
        const opp = fighters[1 - p.owner];
        if (Math.abs(p.x - opp.x) < p.r + 42 && Math.abs(p.y - opp.y) < 58) {
          const caster = fighters[p.owner];
          if (p.kind === 'red') {
            const hit = applyHit(caster, opp, { dmg: 145, kbX: Math.sign(p.vx) * 460, kbZ: 210, stun: 0.45, wallCrushDmg: 40, isTechnique: true, tag: 'Red' });
            if (hit && opp.side === 'sukuna') addAdapt(opp, 22);
          } else if (p.kind === 'dismantle') {
            const dmg = Math.min(46, p.cast.remainingDmg);
            if (applyHit(caster, opp, { dmg, kbX: Math.sign(p.vx) * 140, stun: 0.2, isTechnique: true, tag: 'Dismantle' })) {
              p.cast.remainingDmg -= dmg;
              caster.kaizoT = 10.0;
            }
          } else if (p.kind === 'fuga') {
            if (applyHit(caster, opp, { dmg: p.empowered ? 185 : 145, kbX: Math.sign(p.vx) * 320, kbZ: 260, stun: 0.48, isTechnique: true, tag: p.empowered ? 'Furnace Pillar' : 'Furnace' })) {
              addScar('crater', p.x, p.y, p.empowered ? 95 : 70);
              zones.push({ kind: 'firePillar', owner: p.owner, x: p.x, y: p.y, life: 1.2, maxLife: 1.2, ticks: 0, empowered: p.empowered });
              spawnRing(p.x, p.y, 2, 20, p.empowered ? 210 : 160, 'rgba(255,150,80,0.85)', 0.35, 5);
            }
          }
          p.life = 0;
        }
      }
      if (p.life <= 0 || p.x < -80 || p.x > W + 80) projectiles.splice(i, 1);
    }

    // Zone FX (Purple telegraph / beam / World Slash line / Furnace pillar / Awakening arcs)
    for (let i = zones.length - 1; i >= 0; i--) {
      if (ko || cine) return;
      const z = zones[i];
      z.life -= dt;
      if (z.kind === 'purpleWarn' && z.life <= 0 && !z.fired) {
        z.fired = true;
        zones.splice(i, 1);
        const cx = z.x, cy = z.y;
        const ex = cx + Math.cos(z.ang) * 1500, ey = cy + Math.sin(z.ang) * 1500;
        addScar('trench', { x1: cx, y1: cy, x2: ex, y2: ey });
        if (A) A.SFX.purple();
        addTrauma(0.9);
        zones.push({ kind: 'purpleBeam', owner: z.owner, x: cx, y: cy, bx: cx, by: cy, ang: z.ang, life: 0.42, maxLife: 0.42, hitDone: false });
        continue;
      }
      if (z.kind === 'purpleBeam') {
        const prevX = z.bx, prevY = z.by;
        const ux = Math.cos(z.ang), uy = Math.sin(z.ang);
        const travel = 2800 * dt;
        z.bx += ux * travel;
        z.by += uy * travel;
        // Vaporize projectiles
        for (let pi = projectiles.length - 1; pi >= 0; pi--) {
          if (projectiles[pi].owner !== z.owner && dist(projectiles[pi].x, projectiles[pi].y, z.bx, z.by) < 150) {
            projectiles.splice(pi, 1);
          }
        }
        if (!z.hitDone) {
          const opp = fighters[1 - z.owner];
          const dx = opp.x - prevX, dy = opp.y - prevY;
          const along = dx * ux + dy * uy;
          const dPerp = Math.abs(dy * ux - dx * uy);
          if (along >= 0 && along <= travel && dPerp <= 125) {
            z.hitDone = true;
            if (opp.invuln > 0) {
              if (opp.justDodgeT > 0) triggerJustDodge(opp, fighters[z.owner]);
            } else {
              const isCore = dPerp <= 80;
              applyHit(fighters[z.owner], opp, {
                dmg: isCore ? 280 : 90,
                kbX: Math.cos(z.ang) * 480, kbZ: isCore ? 300 : 160,
                stun: isCore ? 0.65 : 0.35, isTechnique: true, unblockable: true, ignoreInfinity: true,
                finisher: 'purple', tag: isCore ? 'Hollow Purple' : 'Purple Graze'
              });
            }
          }
        }
      } else if (z.kind === 'worldSlashWarn' && z.life <= 0 && !z.fired) {
        z.fired = true;
        zones.splice(i, 1);
        startCine('wsCut', { caster: fighters[z.owner], target: fighters[1 - z.owner], x: z.x, y: z.y });
        return;
      } else if (z.kind === 'firePillar') {
        const age = z.maxLife - Math.max(0, z.life);
        const due = Math.floor((age + 1e-9) / 0.30);
        while (z.ticks < due && !ko) {
          z.ticks++;
          const opp = fighters[1 - z.owner];
          if (dist(z.x, z.y, opp.x, opp.y) < (z.empowered ? 142 : 105)) {
            applyHit(fighters[z.owner], opp, { dmg: z.empowered ? 26 : 20, kbX: 0, stun: 0.08, isTechnique: true, tag: 'Burn' });
          }
        }
      } else if (z.kind === 'crimsonScar' && z.life <= 0) {
        const opp = fighters[1 - z.owner];
        if (dist(z.x, z.y, opp.x, opp.y) < 95) {
          applyHit(fighters[z.owner], opp, { dmg: 35, kbX: 0, stun: 0.16, isTechnique: true, tag: 'King Slash' });
        }
        spawnRing(z.x, z.y, 10, 12, 95, 'rgba(239,68,68,0.85)', 0.25, 3);
      }
      if (z.life <= 0) zones.splice(i, 1);
    }

    updateParticles(dt);
    updatePopups(dt);
    for (let i = slashLines.length - 1; i >= 0; i--) {
      slashLines[i].life -= dt;
      if (slashLines[i].life <= 0) slashLines.splice(i, 1);
    }
  }

  /* ════════════════ Render: Background & Fighters ════════════════ */
  function drawShinjuku(t) {
    if (imgOk(IMG.bgShinjuku)) ctx.drawImage(IMG.bgShinjuku, -24, -14, W + 48, H + 28);
    else { ctx.fillStyle = '#0b0a08'; ctx.fillRect(-30, -30, W + 60, H + 60); }
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    glowAt('rgba(255,120,40,1)', 640, 300, 900, 160, 0.10 + 0.05 * wobble(t * 1.3));
    ctx.restore();
  }
  function drawVoidBackdrop(t) {
    if (imgOk(IMG.bgVoid)) ctx.drawImage(IMG.bgVoid, -24, -14, W + 48, H + 28);
    else { ctx.fillStyle = '#02030a'; ctx.fillRect(-30, -30, W + 60, H + 60); }
    const hx = 640, hy = 212;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    glowAt('rgba(90,170,255,1)', hx, hy, 440, 300, 0.30 + 0.18 * Math.sin(t * 2.2));
    ctx.strokeStyle = '#d6f1ff'; ctx.lineCap = 'round';
    for (let i = 0; i < (IS_TOUCH ? 40 : 68); i++) {
      const sp = 0.16 + hash(i + 3) * 0.3;
      const ph = (hash(i) + t * sp) % 1;
      const a = hash(i + 9) * TAU, r = 40 + ph * ph * 900, len = 4 + ph * 50;
      ctx.globalAlpha = ph * 0.7; ctx.lineWidth = 0.6 + ph * 1.8;
      ctx.beginPath(); ctx.moveTo(hx + Math.cos(a) * r, hy + Math.sin(a) * r * 0.62);
      ctx.lineTo(hx + Math.cos(a) * (r + len), hy + Math.sin(a) * (r + len) * 0.62); ctx.stroke();
    }
    ctx.restore();
  }
  function drawShrineBackdrop(t, rise = 1) {
    ctx.fillStyle = '#140204'; ctx.fillRect(-30, -30, W + 60, H + 60);
    const off = (1 - rise) * 240;
    if (imgOk(IMG.bgShrine)) {
      ctx.drawImage(IMG.bgShrine, -24, -14 + off * 0.35, W + 48, H + 28);
    }
    if (rise < 0.99) {
      ctx.fillStyle = `rgba(40,4,8,${0.55 * (1 - rise)})`;
      ctx.fillRect(-30, 360, W + 60, H - 340);
    }
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    glowAt('rgba(255,50,35,1)', 640, 286 + off * 0.35, 320, 190, (0.32 + 0.14 * wobble(t * 3)) * rise);
    ctx.restore();
  }
  function drawBackground(t) {
    if (domain && domain.kind === 'void') drawVoidBackdrop(t);
    else if (domain && domain.kind === 'shrine') drawShrineBackdrop(t, domain.rise === undefined ? 1 : domain.rise);
    else {
      drawShinjuku(t);
      if (domainOut) {
        const p = domainOut.t / 0.6;
        ctx.save(); ctx.globalAlpha = 1 - easeInCubic(p);
        if (domainOut.kind === 'void') drawVoidBackdrop(t); else drawShrineBackdrop(t, 1);
        ctx.restore();
      }
    }
  }

  function pickSprite(f) {
    const p = f.state === 'attack' && f.stateDur ? f.stateT / f.stateDur : 0;
    if (f.side === 'gojo') {
      if (f.state === 'hurt') return IMG.gojoHurt;
      if (f.state === 'attack') {
        if (f.combo === 2) return IMG.gojoRun;
        if (f.combo === 3) return p < 0.34 ? IMG.gojoRun : IMG.gojoAttack;
        return p < 0.26 ? IMG.gojoIdle : IMG.gojoAttack;
      }
      if (f.state === 'cast') return IMG.gojoCast;
      if (f.state === 'run' || f.state === 'dash') return IMG.gojoRun;
      return IMG.gojoIdle;
    }
    if (f.state === 'hurt') return IMG.sukunaHurt;
    if (f.state === 'attack') {
      if (f.combo === 2) return IMG.sukunaRun;
      return IMG.sukunaAttack;
    }
    if (f.state === 'cast') return IMG.sukunaCast;
    if (f.state === 'run' || f.state === 'dash') return IMG.sukunaRun;
    return IMG.sukunaIdle;
  }

  function attackPose(f) {
    const p = clamp(f.stateT / (f.stateDur || 0.25), 0, 1);
    const wind = (a, b, t) => easeOutCubic(clamp((t - a) / (b - a), 0, 1));
    const ret = (t, a) => 1 - easeInOut(clamp((t - a) / (1 - a), 0, 1));
    let ox = 0, oy = 0, sx = 1, sy = 1, rot = 0;
    if (f.side === 'gojo') {
      if (f.combo === 1) {
        if (p < 0.26) { const k = wind(0, 0.26, p); ox = -14 * k; sx = 1 - 0.10 * k; sy = 1 + 0.07 * k; rot = -0.10 * k; }
        else if (p < 0.68) { const k = wind(0.26, 0.42, p); ox = lerp(-14, 24, k); sx = lerp(0.90, 1.20, k); sy = lerp(1.07, 0.89, k); rot = lerp(-0.10, 0.10, k); }
        else { const k = ret(p, 0.68); ox = 24 * k; sx = 1 + 0.20 * k; sy = 1 - 0.11 * k; rot = 0.10 * k; }
      } else if (f.combo === 2) {
        if (p < 0.24) { const k = wind(0, 0.24, p); ox = -8 * k; oy = 10 * k; sx = 1 + 0.14 * k; sy = 1 - 0.15 * k; rot = 0.14 * k; }
        else if (p < 0.72) { const k = wind(0.24, 0.44, p); ox = lerp(-8, 16, k); oy = lerp(10, -8, k); sx = lerp(1.14, 0.91, k); sy = lerp(0.85, 1.15, k); rot = lerp(0.14, -0.25, k); }
        else { const k = ret(p, 0.72); ox = 16 * k; oy = -8 * k; sx = 1 - 0.09 * k; sy = 1 + 0.15 * k; rot = -0.25 * k; }
      } else {
        if (p < 0.34) { const k = wind(0, 0.34, p); ox = -22 * k; oy = 8 * k; sx = 1 - 0.16 * k; sy = 1 + 0.12 * k; rot = -0.20 * k; }
        else if (p < 0.74) { const k = wind(0.34, 0.48, p); ox = lerp(-22, 34, k); oy = lerp(8, -2, k); sx = lerp(0.84, 1.28, k); sy = lerp(1.12, 0.83, k); rot = lerp(-0.20, 0.16, k); }
        else { const k = ret(p, 0.74); ox = 34 * k; oy = -2 * k; sx = 1 + 0.28 * k; sy = 1 - 0.17 * k; rot = 0.16 * k; }
      }
    } else {
      if (f.combo === 1) {
        if (p < 0.28) { const k = wind(0, 0.28, p); ox = -14 * k; sx = 1 - 0.08 * k; sy = 1 + 0.08 * k; rot = -0.18 * k; }
        else if (p < 0.68) { const k = wind(0.28, 0.44, p); ox = lerp(-14, 22, k); sx = lerp(0.92, 1.18, k); sy = lerp(1.08, 0.90, k); rot = lerp(-0.18, 0.20, k); }
        else { const k = ret(p, 0.68); ox = 22 * k; sx = 1 + 0.18 * k; sy = 1 - 0.10 * k; rot = 0.20 * k; }
      } else if (f.combo === 2) {
        if (p < 0.22) { const k = wind(0, 0.22, p); ox = -10 * k; oy = 10 * k; sx = 1 + 0.16 * k; sy = 1 - 0.16 * k; rot = 0.18 * k; }
        else if (p < 0.72) { const k = wind(0.22, 0.40, p); ox = lerp(-10, 30, k); oy = lerp(10, 4, k); sx = lerp(1.16, 1.24, k); sy = lerp(0.84, 0.86, k); rot = lerp(0.18, -0.08, k); }
        else { const k = ret(p, 0.72); ox = 30 * k; oy = 4 * k; sx = 1 + 0.24 * k; sy = 1 - 0.14 * k; rot = -0.08 * k; }
      } else {
        if (p < 0.36) { const k = wind(0, 0.36, p); ox = -10 * k; oy = -6 * k; sx = 1 - 0.10 * k; sy = 1 + 0.14 * k; rot = -0.34 * k; }
        else if (p < 0.76) { const k = wind(0.36, 0.50, p); ox = lerp(-10, 26, k); oy = lerp(-6, 8, k); sx = lerp(0.90, 1.20, k); sy = lerp(1.14, 0.86, k); rot = lerp(-0.34, 0.34, k); }
        else { const k = ret(p, 0.76); ox = 26 * k; oy = 8 * k; sx = 1 + 0.20 * k; sy = 1 - 0.14 * k; rot = 0.34 * k; }
      }
    }
    return { ox, oy, sx, sy, rot };
  }
  function fighterDims(f) {
    const depth = 0.84 + ((f.y - GROUND_TOP) / (GROUND_BOT - GROUND_TOP)) * 0.28;
    const h = 215 * depth * (f.side === 'sukuna' ? 1.18 : 1.0);
    const spr = pickSprite(f);
    const aspect = imgOk(spr) ? spr.naturalWidth / spr.naturalHeight : 0.82;
    return { depth, h, w: h * aspect };
  }
  function drawShadow(f) {
    const { w, h } = fighterDims(f);
    const s = clamp(1 - f.z / 320, 0.45, 1);
    ctx.globalAlpha = 0.58 * s;
    ctx.drawImage(softTex, f.x - w * 0.48 * s, f.y + 6 - h * 0.09 * s, w * 0.96 * s, h * 0.18 * s);
    ctx.globalAlpha = 0.28;
    ctx.strokeStyle = f.side === 'gojo' ? '#38bdf8' : '#ef4444';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(f.x, f.y + 4, 42 * s, 14 * s, 0, 0, TAU); ctx.stroke();
    ctx.globalAlpha = 1;
    if (gameMode === 'pvp') {
      ctx.fillStyle = f.idx === 0 ? '#7dd3fc' : '#fca5a5';
      ctx.font = `700 11px ${FONT_NUM}`; ctx.textAlign = 'center';
      ctx.fillText(f.idx === 0 ? '1P' : '2P', f.x, f.y + 22);
    }
  }
  function drawFighter(f, t) {
    const { depth, h, w } = fighterDims(f);
    const spr = pickSprite(f);
    const sideCol = f.side === 'gojo' ? '#38bdf8' : '#ef4444';

    if (f.afterimages.length) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (const a of f.afterimages) {
        const tc = tinted(a.sprite, a.gold ? '#fde047' : sideCol);
        if (!tc) continue;
        ctx.save();
        ctx.globalAlpha = (a.life / 0.2) * 0.35;
        ctx.translate(a.x, a.y - a.z); ctx.scale(a.dir, 1);
        ctx.drawImage(tc, -w / 2, -h, w, h);
        ctx.restore();
      }
      ctx.restore();
    }

    let sx = 1, sy = 1, rot = 0, bob = 0, jx = 0, ox = 0, oy = 0;
    if (f.state === 'idle') { sy = 1 + Math.sin(t * 4.5 + f.idx * 2) * 0.022; sx = 2 - sy; }
    else if (f.state === 'run') { bob = Math.abs(Math.sin(t * 16)) * 10; rot = 0.07; }
    else if (f.state === 'hurt') { rot = (f.side === 'sukuna' ? -0.18 : -0.12) + (f.z > 0 ? -0.2 : 0); }
    else if (f.state === 'attack') { const ap = attackPose(f); ox = ap.ox; oy = ap.oy; sx = ap.sx; sy = ap.sy; rot = ap.rot; }
    else if (f.state === 'dash') { sx = 1.12; sy = 0.92; rot = 0.12; }
    if (f.squash > 0) { const k = f.squash / 0.16; sx *= 1 + 0.16 * k; sy *= 1 - 0.13 * k; }
    if (f.landT > 0) { const k = f.landT / 0.12; sx *= 1 + 0.12 * k; sy *= 1 - 0.1 * k; }
    if (hitstop > 0 && f.state === 'hurt') jx = (Math.random() - 0.5) * 7;

    if (imgOk(spr)) {
      ctx.save();
      ctx.translate(f.x + jx + ox * f.dir, f.y - f.z - bob + oy);
      ctx.scale(f.dir * sx, sy);
      ctx.rotate(rot);
      const rimCol = domain ? (domain.kind === 'void' ? '#8fdcff' : '#ff4433') : '#ffa45c';
      const rim = tinted(spr, rimCol);
      if (rim) { ctx.globalAlpha = 0.5; ctx.drawImage(rim, -w / 2 - 3, -h - 2, w, h); ctx.globalAlpha = 1; }
      ctx.drawImage(spr, -w / 2, -h, w, h);

      // Red fingertip glow
      if (f.side === 'gojo' && f.state === 'cast') {
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        glowAt('rgba(239,68,68,1)', w * 0.28, -h * 0.54, 90, 90, 0.92);
        ctx.restore();
      }
      // Furnace flame bow
      if (f.side === 'sukuna' && f.bowCharge) {
        const bp = 1 - f.bowCharge.t / f.bowCharge.total;
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = 'rgba(251,146,60,0.95)'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.arc(w * 0.16, -h * 0.45, 52, -1.1, 1.1); ctx.stroke();
        ctx.strokeStyle = '#fffbeb'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(-18 * bp, -h * 0.45); ctx.lineTo(w * 0.36, -h * 0.45); ctx.stroke();
        glowAt('rgba(255,190,100,1)', w * 0.32, -h * 0.45, 70 * bp, 45 * bp, 0.95);
        ctx.restore();
      }
      if (f.hitFlash > 0) {
        const wt = tinted(spr, '#ffffff');
        if (wt) { ctx.globalAlpha = clamp(f.hitFlash / 0.11, 0, 1) * 0.9; ctx.drawImage(wt, -w / 2, -h, w, h); }
      }
      if (f.burnoutT > 0) {
        const gt = tinted(spr, '#3a3530');
        if (gt) { ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 0.35; ctx.drawImage(gt, -w / 2, -h, w, h); }
      }
      ctx.restore();
    }

    // Close-range Cleave crosshair
    const opp = fighters[1 - f.idx];
    if (f.side === 'sukuna' && opp && dist(f.x, f.y, opp.x, opp.y) < 195 && Math.abs(f.y - opp.y) < 75) {
      ctx.save();
      ctx.strokeStyle = 'rgba(239,68,68,0.65)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(opp.x - 16, opp.y - 6); ctx.lineTo(opp.x + 16, opp.y + 6);
      ctx.moveTo(opp.x + 16, opp.y - 6); ctx.lineTo(opp.x - 16, opp.y + 6); ctx.stroke();
      ctx.restore();
    }


    if (f.side === 'gojo' && f.infinityT > 0) {
      const k = f.infinityT / 0.35;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const cx = f.x, cy = f.y - f.z - h * 0.48;
      glowAt('rgba(56,189,248,1)', cx, cy, w * 1.6, h * 1.3, 0.35 * k);
      ctx.strokeStyle = `rgba(186,230,253,${0.8 * k})`; ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath(); ctx.ellipse(cx, cy, w * (0.62 + i * 0.06), h * (0.54 + i * 0.05), 0, t * (2 + i) % TAU, (t * (2 + i) % TAU) + 4.4); ctx.stroke();
      }
      ctx.restore();
    }
    if (f.side === 'sukuna' && (f.adaptLevel > 0 || f.wheelPulse > 0)) {
      const wx = f.x, wy = f.y - f.z - h * 0.92;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      glowAt('rgba(251,191,36,1)', wx, wy, 60 + f.adaptLevel * 14 + f.wheelPulse * 80, 40 + f.adaptLevel * 8 + f.wheelPulse * 50, 0.25 + f.adaptLevel * 0.1 + f.wheelPulse * 0.5);
      ctx.restore();
    }
    if (f.state === 'attack') {
      const p = clamp(f.stateT / (f.stateDur || 0.25), 0, 1);
      const emp = !!f.attackMeta?.empowered;
      ctx.save();
      ctx.translate(f.x + f.dir * (f.combo === 3 ? 58 : 48), f.y - f.z - h * 0.47);
      ctx.scale(f.dir, 1);
      ctx.globalCompositeOperation = 'lighter';
      if (emp) glowAt('rgba(253,224,71,0.7)', 18, 0, 140, 140, Math.max(0, 1 - p));

      if (f.side === 'gojo') {
        if (f.combo === 1 && p >= 0.24 && p < 0.80) {
          const k = (p - 0.24) / 0.56, a = 1 - k;
          const len = 122 * (0.55 + k * 0.55);
          ctx.fillStyle = `rgba(56,189,248,${0.65 * a})`;
          ctx.beginPath(); ctx.moveTo(-12, -20); ctx.lineTo(len, 0); ctx.lineTo(-12, 20); ctx.closePath(); ctx.fill();
          ctx.fillStyle = `rgba(240,249,255,${0.92 * a})`;
          ctx.beginPath(); ctx.moveTo(-6, -9); ctx.lineTo(len * 0.92, 0); ctx.lineTo(-6, 9); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = `rgba(186,230,253,${0.85 * a})`; ctx.lineWidth = 2;
          [-26, 0, 26].forEach((yy, i) => {
            ctx.beginPath(); ctx.moveTo(-18 + i * 10, yy); ctx.lineTo(len * (0.72 + (i % 2) * 0.22), yy); ctx.stroke();
          });
          glowAt('rgba(186,230,253,1)', len * 0.86, 0, 76, 76, 0.85 * a);
        } else if (f.combo === 2 && p >= 0.22 && p < 0.82) {
          const k = (p - 0.22) / 0.60, a = 1 - k;
          const a0 = 0.95 - k * 1.45, a1 = a0 - 1.75;
          ctx.fillStyle = `rgba(56,189,248,${0.72 * a})`;
          ctx.beginPath(); ctx.arc(0, 8, 86, a0, a1, true); ctx.arc(-8, 12, 62, a1, a0, false); ctx.closePath(); ctx.fill();
          ctx.fillStyle = `rgba(255,255,255,${0.9 * a})`;
          ctx.beginPath(); ctx.arc(0, 8, 86, a0, a1, true); ctx.arc(-4, 10, 76, a1, a0, false); ctx.closePath(); ctx.fill();
          glowAt('rgba(125,211,252,1)', Math.cos(a1) * 76, 8 + Math.sin(a1) * 76, 84, 84, 0.85 * a);
        } else if (f.combo === 3) {
          if (p < 0.34) {
            const c = p / 0.34;
            glowAt(f.attackMeta?.bf ? 'rgba(255,40,60,1)' : 'rgba(56,189,248,1)', -14, 0, 125 * (1.2 - 0.55 * c), 125 * (1.2 - 0.55 * c), 0.75 * c);
          } else if (p < 0.88) {
            const k = (p - 0.34) / 0.54, a = 1 - k;
            ctx.fillStyle = `rgba(56,189,248,${0.62 * a})`;
            ctx.beginPath(); ctx.moveTo(-6, -24); ctx.lineTo(135 * (0.45 + k * 0.65), -8); ctx.lineTo(135 * (0.45 + k * 0.65), 8); ctx.lineTo(-6, 24); ctx.closePath(); ctx.fill();
            ctx.fillStyle = `rgba(255,255,255,${0.88 * a})`;
            ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(120 * (0.45 + k * 0.65), 0); ctx.lineTo(0, 10); ctx.closePath(); ctx.fill();
            for (let i = 0; i < 2; i++) {
              const rx = 22 + k * (74 + i * 38), rad = 32 + k * (52 + i * 18);
              ctx.strokeStyle = i === 0 ? `rgba(255,255,255,${0.92 * a})` : `rgba(56,189,248,${0.85 * a})`;
              ctx.lineWidth = (5 - i * 1.5) * a + 1;
              ctx.beginPath(); ctx.ellipse(rx, 0, rad * 0.34, rad, 0, 0, TAU); ctx.stroke();
            }
          }
        }
      } else {
        if (f.combo === 1 && p >= 0.24 && p < 0.80) {
          const k = (p - 0.24) / 0.56, a = 1 - k;
          [-16, 0, 16].forEach((dy, i) => {
            const ph = clamp((k - i * 0.08) * 1.3, 0, 1);
            if (ph <= 0) return;
            const a0 = -0.95 + ph * 0.35, a1 = a0 + 1.65 * Math.min(1, ph * 2);
            ctx.strokeStyle = `rgba(239,68,68,${0.82 * a})`; ctx.lineWidth = 7;
            ctx.beginPath(); ctx.arc(0, dy, 84, a0, a1); ctx.stroke();
            ctx.strokeStyle = `rgba(255,245,245,${0.95 * a})`; ctx.lineWidth = 2.4;
            ctx.beginPath(); ctx.arc(0, dy, 84, a0, a1); ctx.stroke();
          });
        } else if (f.combo === 2 && p >= 0.20 && p < 0.84) {
          const k = (p - 0.20) / 0.64, a = 1 - k;
          const p1 = Math.min(1, k * 2.1), p2 = Math.min(1, Math.max(0, k - 0.05) * 2.1);
          const drawCross = (ang, pr) => {
            if (pr <= 0) return;
            ctx.save(); ctx.translate(18, 0); ctx.rotate(ang);
            const len = 96 * pr;
            ctx.strokeStyle = `rgba(239,68,68,${0.88 * a})`; ctx.lineWidth = 10;
            ctx.beginPath(); ctx.moveTo(-len, 0); ctx.lineTo(len, 0); ctx.stroke();
            ctx.strokeStyle = `rgba(255,255,255,${0.95 * a})`; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.moveTo(-len * 0.92, 0); ctx.lineTo(len * 0.92, 0); ctx.stroke();
            ctx.restore();
          };
          drawCross(0.62, p1);
          drawCross(-0.62, p2);
          glowAt('rgba(255,140,120,1)', 18, 0, 96, 96, 0.85 * a);
        } else if (f.combo === 3 && p >= 0.32 && p < 0.88) {
          const k = (p - 0.32) / 0.56, a = 1 - k;
          const a0 = -1.75 + k * 0.25, a1 = a0 + 2.45 * Math.min(1, k * 2.3);
          ctx.fillStyle = `rgba(185,28,28,${0.78 * a})`;
          ctx.beginPath(); ctx.arc(8, 10, 122, a0, a1); ctx.arc(-4, 16, 84, a1, a0, true); ctx.closePath(); ctx.fill();
          ctx.fillStyle = `rgba(255,240,235,${0.94 * a})`;
          ctx.beginPath(); ctx.arc(8, 10, 122, a0, a1); ctx.arc(3, 12, 110, a1, a0, true); ctx.closePath(); ctx.fill();
          glowAt('rgba(239,68,68,1)', 36, 56, 130, 56, 0.85 * a);
        }
      }
      ctx.restore();
    }
  }

  function drawProjectiles(t) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const p of projectiles) {
      const py = p.y - 55;
      if (p.kind === 'blue') {
        const pulse = 1 + 0.08 * Math.sin(t * 18);
        glowAt('rgba(37,99,235,1)', p.x, py, 190 * pulse, 190 * pulse, 0.7);
        glowAt('rgba(125,211,252,1)', p.x, py, 90, 90, 0.9);
        // Ground gravity sigil
        ctx.save();
        ctx.strokeStyle = 'rgba(125,211,252,0.55)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(p.x, p.y + 2, 115, 42, 0, p.spin, p.spin + 4.8); ctx.stroke();
        for (let s = 0; s < p.maxShield; s++) {
          ctx.strokeStyle = s < p.shield ? 'rgba(186,230,253,0.95)' : 'rgba(100,116,139,0.28)';
          ctx.lineWidth = s < p.shield ? 4.5 : 2;
          const a0 = s * Math.PI + 0.25, a1 = (s + 1) * Math.PI - 0.25;
          ctx.beginPath(); ctx.ellipse(p.x, p.y + 2, 82, 30, 0, a0, a1); ctx.stroke();
        }
        ctx.restore();
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = '#05122a'; ctx.beginPath(); ctx.arc(p.x, py, 13, 0, TAU); ctx.fill();
        ctx.strokeStyle = '#e0f2fe'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p.x, py, 14, 0, TAU); ctx.stroke();
        ctx.globalCompositeOperation = 'lighter';
      } else if (p.kind === 'red') {
        p.trail.forEach(([tx, ty], i) => glowAt('rgba(239,68,68,1)', tx, ty - 55, 70 * (i + 1) / p.trail.length, 70 * (i + 1) / p.trail.length, 0.5 * (i + 1) / p.trail.length));
        glowAt('rgba(239,68,68,1)', p.x, py, 120, 120, 0.9);
        glowAt('rgba(255,230,220,1)', p.x, py, 44, 44, 1);
      } else if (p.kind === 'dismantle') {
        ctx.save(); ctx.translate(p.x, py); ctx.rotate(Math.atan2(p.vy, p.vx));
        for (let k = 0; k < 4; k++) {
          const o = -k * 16;
          ctx.fillStyle = k === 0 ? 'rgba(255,240,235,0.95)' : `rgba(255,80,60,${0.5 - k * 0.11})`;
          ctx.beginPath(); ctx.arc(o, 0, 30, -1.1, 1.1); ctx.arc(o - 9, 0, 26, 1.1, -1.1, true); ctx.closePath(); ctx.fill();
        }
        glowAt('rgba(255,60,40,1)', 0, 0, 90, 70, 0.5);
        ctx.restore();
      } else if (p.kind === 'fuga') {
        p.trail.forEach(([tx, ty], i) => glowAt('rgba(251,120,40,1)', tx, ty - 55, 80 * (i + 1) / p.trail.length, 50 * (i + 1) / p.trail.length, 0.55 * (i + 1) / p.trail.length));
        ctx.save(); ctx.translate(p.x, py); ctx.rotate(Math.atan2(p.vy, p.vx));
        glowAt('rgba(251,146,60,1)', -10, 0, 150, 70, 0.95);
        glowAt('rgba(255,240,200,1)', 6, 0, 60, 26, 1);
        ctx.restore();
      }
    }
    ctx.restore();
  }

  function drawZones(t) {
    for (const z of zones) {
      if (z.kind === 'purpleWarn') {
        const ex = z.x + Math.cos(z.ang) * 1500, ey = z.y - 55 + Math.sin(z.ang) * 1500;
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = 'rgba(168,85,247,0.85)'; ctx.lineWidth = 14;
        ctx.beginPath(); ctx.moveTo(z.x, z.y - 55); ctx.lineTo(ex, ey); ctx.stroke();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(z.x, z.y - 55); ctx.lineTo(ex, ey); ctx.stroke();
        ctx.restore();
      } else if (z.kind === 'purpleBeam') {
        const k = z.life / z.maxLife;
        const ex = z.x + Math.cos(z.ang) * 1600, ey = z.y - 55 + Math.sin(z.ang) * 1600;
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = k;
        ctx.strokeStyle = 'rgba(147,51,234,0.75)'; ctx.lineWidth = 160; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(z.x, z.y - 55); ctx.lineTo(ex, ey); ctx.stroke();
        ctx.strokeStyle = 'rgba(243,232,255,0.95)'; ctx.lineWidth = 56;
        ctx.beginPath(); ctx.moveTo(z.x, z.y - 55); ctx.lineTo(ex, ey); ctx.stroke();
        glowAt('rgba(168,85,247,1)', z.bx, z.by - 55, 240, 240, 1);
        glowAt('rgba(255,255,255,1)', z.bx, z.by - 55, 140, 140, 1);
        ctx.restore();
      } else if (z.kind === 'worldSlashWarn') {
        const ang = -8 * Math.PI / 180;
        const dx = Math.cos(ang) * 1500, dy = Math.sin(ang) * 1500;
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = 'rgba(239,68,68,0.8)'; ctx.lineWidth = 10;
        ctx.beginPath(); ctx.moveTo(z.x - dx, z.y - 48 - dy); ctx.lineTo(z.x + dx, z.y - 48 + dy); ctx.stroke();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(z.x - dx, z.y - 48 - dy); ctx.lineTo(z.x + dx, z.y - 48 + dy); ctx.stroke();
        ctx.restore();
      } else if (z.kind === 'firePillar') {
        const k = z.life / z.maxLife;
        const sc = z.empowered ? 1.35 : 1.0;
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        glowAt(z.empowered ? 'rgba(255,240,210,1)' : 'rgba(255,90,30,1)', z.x, z.y, 220 * sc, 60 * sc, 0.85 * k);
        for (let i = 0; i < 6; i++) {
          const hgt = (180 + hash(i) * 120) * sc * Math.min(1, (1 - k) * 6) * (0.6 + 0.4 * k);
          const sw = Math.sin(t * 9 + i * 1.7) * 14;
          const x0 = z.x + (i - 2.5) * 13 * sc;
          const g = ctx.createLinearGradient(0, z.y, 0, z.y - hgt);
          g.addColorStop(0, `rgba(255,245,220,${0.85 * k})`);
          g.addColorStop(0.4, `rgba(255,100,40,${0.6 * k})`);
          g.addColorStop(1, 'rgba(160,20,10,0)');
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.moveTo(x0 - 20 * sc, z.y);
          ctx.quadraticCurveTo(x0 - 26 * sc + sw, z.y - hgt * 0.5, x0 + sw * 1.5, z.y - hgt);
          ctx.quadraticCurveTo(x0 + 26 * sc + sw, z.y - hgt * 0.5, x0 + 20 * sc, z.y); ctx.fill();
        }
        ctx.restore();
      } else if (z.kind === 'crimsonScar') {
        ctx.save();
        ctx.strokeStyle = 'rgba(239,68,68,0.85)'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(z.x - 42, z.y - 12); ctx.lineTo(z.x + 42, z.y + 12); ctx.stroke();
        ctx.restore();
      } else if (z.kind === 'wsScar') {
        const k = z.life / z.maxLife;
        const ang = -8 * Math.PI / 180;
        const dx = Math.cos(ang) * 1400, dy = Math.sin(ang) * 1400;
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.55 * k;
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(z.x - dx, z.y - 48 - dy); ctx.lineTo(z.x + dx, z.y - 48 + dy); ctx.stroke();
        ctx.restore();
      }
    }
  }

  function drawAirFx(t) {
    for (const z of zones) {
      if (z.kind !== 'blackSpark') continue;
      const k = z.life / z.maxLife;
      const sd = z.seed + Math.floor(t * 30);
      ctx.save(); ctx.lineCap = 'round';
      for (let i = 0; i < 8; i++) {
        const a = hash(z.seed + i * 2.3) * TAU;
        const len = (90 + hash(sd + i) * 130) * (0.6 + 0.4 * k);
        const pts = boltPts(z.x, z.y - z.z, z.x + Math.cos(a) * len, z.y - z.z + Math.sin(a) * len * 0.8, 7, 18, sd + i * 5);
        ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = k;
        strokeBolt(pts, 'rgba(255,30,50,0.9)', 9);
        ctx.globalCompositeOperation = 'source-over';
        strokeBolt(pts, '#050002', 4);
      }
      ctx.restore();
    }
    slashLines.forEach(s => {
      const k = clamp(s.life / (s.maxLife || 0.25), 0, 1);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      if (s.grid) {
        ctx.strokeStyle = `rgba(255,90,70,${0.8 * k})`; ctx.lineWidth = 6;
        const draw = () => {
          for (let q = -1; q <= 1; q++) {
            ctx.beginPath(); ctx.moveTo(s.x - 55, s.y + q * 20 - 38); ctx.lineTo(s.x + 55, s.y + q * 20 + 38); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(s.x + 55, s.y + q * 20 - 38); ctx.lineTo(s.x - 55, s.y + q * 20 + 38); ctx.stroke();
          }
        };
        draw(); ctx.strokeStyle = `rgba(255,255,255,${k})`; ctx.lineWidth = 2; draw();
      } else {
        const a = s.a || 0.5, len = s.len || 100;
        const dx = Math.cos(a) * len / 2, dy = Math.sin(a) * len / 2;
        const grow = s.rain ? Math.min(1, (1 - k) * 4) : 1;
        ctx.strokeStyle = `rgba(255,70,50,${0.6 * k})`; ctx.lineWidth = s.rain ? 5 : 8;
        ctx.beginPath(); ctx.moveTo(s.x - dx, s.y - dy); ctx.lineTo(s.x - dx + dx * 2 * grow, s.y - dy + dy * 2 * grow); ctx.stroke();
        ctx.strokeStyle = `rgba(255,255,255,${0.95 * k})`; ctx.lineWidth = s.rain ? 1.4 : 2.5; ctx.stroke();
      }
      ctx.restore();
    });
  }

  function drawParticles() {
    ctx.save();
    for (const pt of particles) {
      const a = clamp(pt.life / pt.maxLife, 0, 1);
      const sy = pt.y - pt.z;
      if (pt.kind === 'spark') {
        ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a;
        ctx.strokeStyle = pt.color; ctx.lineWidth = pt.size;
        ctx.beginPath(); ctx.moveTo(pt.x, sy); ctx.lineTo(pt.x - pt.vx * 0.035, sy + pt.vz * 0.035 - pt.vy * 0.02); ctx.stroke();
      } else if (pt.kind === 'dot' || pt.kind === 'ember') {
        ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a;
        const s = pt.size * 4;
        ctx.drawImage(glowTex(pt.color), pt.x - s / 2, sy - s / 2, s, s);
      } else if (pt.kind === 'debris') {
        ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = Math.min(1, a * 2);
        ctx.fillStyle = pt.color;
        ctx.save(); ctx.translate(pt.x, sy); ctx.rotate(pt.rot);
        ctx.fillRect(-pt.size / 2, -pt.size / 3, pt.size, pt.size * 0.66); ctx.restore();
      } else if (pt.kind === 'smoke') {
        ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = a * 0.5;
        const s = pt.size * 2;
        ctx.drawImage(softTex, pt.x - s / 2, sy - s / 2, s, s * 0.7);
      } else if (pt.kind === 'ring') {
        const p = 1 - a, r = lerp(pt.r0, pt.r1, easeOutCubic(p));
        ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a;
        ctx.strokeStyle = pt.color; ctx.lineWidth = pt.width * (0.4 + a * 0.6);
        ctx.beginPath(); ctx.ellipse(pt.x, sy, r, r * pt.flat, 0, 0, TAU); ctx.stroke();
      } else if (pt.kind === 'glyph') {
        ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, a * 2) * 0.85;
        ctx.font = `700 ${pt.size}px ${FONT_BRUSH}`; ctx.textAlign = 'center';
        ctx.fillStyle = pt.color; ctx.fillText(pt.text, pt.x, pt.y);
      }
    }
    ctx.restore();
  }

  function drawBfRings() {
    for (const f of fighters) {
      const r = f.bfRing;
      if (!r) continue;
      const { h } = fighterDims(f);
      const cx = f.x + f.dir * 78, cy = f.y - f.z - h * 0.47;
      const inner = 26;
      ctx.save(); ctx.lineCap = 'round';
      if (r.result) {
        const k = r.resT / 0.35;
        if (r.result === 'hit') {
          ctx.globalCompositeOperation = 'lighter';
          glowAt('rgba(255,215,120,1)', cx, cy, 160 * (1 + k), 160 * (1 + k), 1 - k);
          ctx.strokeStyle = `rgba(255,240,200,${1 - k})`; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.arc(cx, cy, inner + k * 70, 0, TAU); ctx.stroke();
        } else {
          ctx.strokeStyle = `rgba(140,120,100,${1 - k})`; ctx.lineWidth = 2;
          for (let i = 0; i < 6; i++) {
            const a = i / 6 * TAU;
            ctx.beginPath(); ctx.arc(cx + Math.cos(a) * k * 20, cy + Math.sin(a) * k * 20, inner, a, a + 0.7); ctx.stroke();
          }
        }
        ctx.restore(); continue;
      }
      const p = clamp(r.t / BF_PERFECT, 0, 1.4);
      const outer = Math.max(inner * 0.7, inner + (96 - inner) * (1 - p));
      const inWin = Math.abs(r.t - BF_PERFECT) <= BF_WINDOW;
      const fade = r.t > BF_PERFECT + BF_WINDOW ? 1 - seg(r.t, BF_PERFECT + BF_WINDOW, 0.62) : 1;
      ctx.globalAlpha = fade;
      ctx.strokeStyle = inWin ? '#fff7e0' : 'rgba(230,196,132,0.55)'; ctx.lineWidth = inWin ? 3.5 : 2;
      ctx.setLineDash([5, 5]); ctx.beginPath(); ctx.arc(cx, cy, inner, 0, TAU); ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = inWin ? '#ffffff' : '#e6c484'; ctx.lineWidth = inWin ? 5 : 3;
      ctx.beginPath(); ctx.arc(cx, cy, outer, 0, TAU); ctx.stroke();
      if (inWin) { ctx.globalCompositeOperation = 'lighter'; glowAt('rgba(255,210,110,1)', cx, cy, 130, 130, 0.9 * fade); }
      ctx.restore();
    }
  }

  function drawPopups() {
    ctx.save();
    for (const pp of popups) {
      const age = pp.maxLife - pp.life, a = clamp(pp.life / pp.maxLife * 1.6, 0, 1);
      let s = pp.scale;
      if (pp.kind === 'dmg' || pp.kind === 'crit') s *= age < 0.1 ? lerp(1.9, 0.92, age / 0.1) : age < 0.18 ? lerp(0.92, 1, (age - 0.1) / 0.08) : 1;
      ctx.save(); ctx.globalAlpha = a; ctx.translate(pp.x, pp.y); ctx.scale(s, s);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
      if (pp.kind === 'dmg' || pp.kind === 'crit') {
        ctx.font = `italic 900 ${pp.kind === 'crit' ? 40 : 30}px ${FONT_NUM}`;
        ctx.strokeStyle = '#000'; ctx.lineWidth = 6; ctx.strokeText(pp.text, 0, 0);
        const g = ctx.createLinearGradient(0, -16, 0, 16);
        g.addColorStop(0, '#ffffff'); g.addColorStop(1, pp.color);
        ctx.fillStyle = g; ctx.fillText(pp.text, 0, 0);
      } else {
        ctx.font = `700 ${pp.kind === 'tag' ? 17 : 21}px ${pp.kind === 'tag' ? FONT_BRUSH : '"PingFang SC",sans-serif'}`;
        ctx.strokeStyle = '#000'; ctx.lineWidth = 4; ctx.strokeText(pp.text, 0, 0);
        ctx.fillStyle = pp.color; ctx.fillText(pp.text, 0, 0);
      }
      ctx.restore();
    }
    ctx.restore();
  }

  function drawWorld(t) {
    ctx.save();
    applyCamera();
    drawBackground(t);
    ctx.drawImage(scarsCanvas, 0, 0);
    drawZones(t);
    const sorted = [...fighters].sort((a, b) => a.y - b.y);
    sorted.forEach(drawShadow);
    sorted.forEach(f => drawFighter(f, t));
    drawProjectiles(t);
    drawAirFx(t);
    drawParticles();
    drawBfRings();
    drawPopups();
    ctx.restore();
  }

  function drawComboCounters() {
    for (const f of fighters) {
      if (f.hits < 2) continue;
      const fade = 1 - seg(f.hitsT, 0.8, 1.1);
      if (fade <= 0) continue;
      const left = f.idx === 0, x = left ? 44 : W - 44, y = 190, s = 1 + f.hitsPop * 0.45;
      ctx.save(); ctx.globalAlpha = fade; ctx.translate(x, y);
      ctx.textAlign = left ? 'left' : 'right'; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round';
      ctx.save(); ctx.scale(s, s);
      ctx.font = `italic 900 64px ${FONT_NUM}`;
      ctx.strokeStyle = '#000'; ctx.lineWidth = 8; ctx.strokeText(String(f.hits), 0, 0);
      const hot = f.hits >= 8;
      const g = ctx.createLinearGradient(0, -52, 0, 4);
      g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, hot ? '#e9d5ff' : '#f6dfa6'); g.addColorStop(1, hot ? '#a855f7' : '#c8913e');
      ctx.fillStyle = g; ctx.fillText(String(f.hits), 0, 0);
      ctx.restore();
      const numW = ctx.measureText ? (ctx.font = `italic 900 64px ${FONT_NUM}`, ctx.measureText(String(f.hits)).width) : 60;
      ctx.font = `900 22px ${FONT_BRUSH}`; ctx.strokeStyle = '#000'; ctx.lineWidth = 5;
      const lx = left ? numW + 10 : -numW - 10;
      ctx.strokeText('HIT', lx, -6); ctx.fillStyle = '#fff1d1'; ctx.fillText('HIT', lx, -6);
      ctx.font = `600 14px ${FONT_NUM}`; ctx.fillStyle = '#e6c484'; ctx.strokeStyle = '#000'; ctx.lineWidth = 3;
      ctx.strokeText(`DMG ${f.hitsDmg}`, 0, 22); ctx.fillText(`DMG ${f.hitsDmg}`, 0, 22);
      ctx.restore();
    }
  }

  function drawStamps() {
    for (const s of stamps) {
      const age = s.maxLife - s.life, p = seg(age, 0, 0.14);
      drawStampText(s.text, s.x, s.y, s.size, p, { fill: s.color, stroke: s.stroke, glow: s.glow, alpha: clamp(s.life / 0.25, 0, 1), vertical: s.vertical, rot: s.rot, font: s.font, weight: s.weight });
    }
  }
  function drawScreenFx() {
    ctx.save();
    if (fx.desat > 0.005) { ctx.globalCompositeOperation = 'saturation'; ctx.globalAlpha = clamp(fx.desat, 0, 1); ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, W, H); }
    if (fx.tintA > 0.005) { ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = clamp(fx.tintA, 0, 1); ctx.fillStyle = fx.tint || '#880000'; ctx.fillRect(0, 0, W, H); }
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    ctx.drawImage(vignetteTex, 0, 0, W, H);
    if (fx.dark > 0.005) { ctx.globalAlpha = clamp(fx.dark, 0, 1); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); }
    ctx.restore();
  }
  function drawPostFx() {
    ctx.save();
    if (fx.letterbox > 0.5) {
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, fx.letterbox); ctx.fillRect(0, H - fx.letterbox, W, fx.letterbox);
    }
    if (fx.flash > 0) {
      ctx.globalAlpha = clamp(fx.flash * 6, 0, 0.75); ctx.fillStyle = fx.flashColor; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1;
    }
    if (fx.impact > 0) {
      ctx.globalCompositeOperation = 'difference'; ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);
      if (fx.impactMode === 'blackred') { ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = '#ff2a3d'; ctx.fillRect(0, 0, W, H); }
    }
    ctx.restore();
  }
  function render() {
    const t = realT;
    ctx.setTransform(RS, 0, 0, RS, 0, 0);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    if (state === 'clash' && clash) {
      drawClash(t);
      drawScreenFx();
    } else {
      const covered = cine && CINE[cine.kind].covers(cine.t);
      if (!covered) {
        drawWorld(t);
        drawScreenFx();
        if (!cine && !ko) drawComboCounters();
      }
      if (cine) CINE[cine.kind].draw(cine, t);
    }
    drawStamps();
    drawPostFx();
  }

  /* ════════════════ HUD & Skill Bar ════════════════ */
  const hudCache = {};
  function setText(id, v) { if (hudCache[id] !== v) { hudCache[id] = v; $(id).textContent = v; } }
  function setStyle(id, prop, v) { const k = id + prop; if (hudCache[k] !== v) { hudCache[k] = v; $(id).style[prop] = v; } }
  function setClass(id, cls, on) { const k = id + '.' + cls; if (hudCache[k] !== on) { hudCache[k] = on; $(id).classList.toggle(cls, on); } }

  function updateHUD() {
    if (fighters.length < 2) return;
    const setBar = (f, pre) => {
      setText(`${pre}Hp`, String(Math.ceil(f.hp)));
      setStyle(`${pre}Fill`, 'width', `${(f.hp / f.maxHp * 100).toFixed(1)}%`);
      setStyle(`${pre}Lag`, 'width', `${(f.lagHp / f.maxHp * 100).toFixed(1)}%`);
      setStyle(`${pre}Ce`, 'width', `${(f.ce / f.maxCe * 100).toFixed(1)}%`);
      setClass(`${pre}Fill`, 'low', f.hp <= 420);
      setClass(`${pre}Ce`, 'full', f.ce >= 100);
      const badge = `${pre}Badge`;
      if (f.side === 'gojo') {
        setText(badge, f.burnoutT > 0 ? 'Burnout' : f.awakened ? 'Awakened' : f.infinityT > 0 ? 'Infinity ON' : (f.cds.dash <= 0 ? 'Infinity Ready' : 'Dash CD'));
        setClass(badge, 'ready', f.infinityT > 0 || f.ce >= 100);
        setClass(badge, 'awaken', f.awakened);
      } else {
        const dots = $(`${pre}Wheel`).querySelectorAll('.w-dot');
        dots.forEach((d, idx) => d.classList.toggle('on', idx < f.adaptLevel));
        setText(badge, f.burnoutT > 0 ? 'Burnout' : f.adaptLevel >= 4 ? 'World Slash Ready' : f.awakened ? 'Awakened' : `Wheel ${f.adaptLevel}/4`);
        setClass(badge, 'ready', f.adaptLevel >= 4);
        setClass(badge, 'awaken', f.awakened);
      }
    };
    setBar(fighters[0], 'hudP1');
    setBar(fighters[1], 'hudP2');
    setText('hudTimer', String(Math.ceil(matchTime)));
    setClass('hudTimer', 'hot', matchTime < 15);

    const p1 = fighters[0], p2 = fighters[1];
    const p1Blue = p1.side === 'gojo' && projectiles.some(b => b.kind === 'blue' && b.owner === 0);
    if (p1Blue && p1.ce >= 35 && p1.cds.purple <= 0 && !cine) showHint('purple', 'Blue active! Press [I] for Hollow Purple!', 2.4);

    // Desktop skill bar
    document.querySelectorAll('.sk-box').forEach(box => {
      const f = fighters[Number(box.dataset.p)];
      const opp = fighters[1 - Number(box.dataset.p)];
      const act = box.dataset.act;
      const mask = box.querySelector('.cd-mask');
      const lbl = box.querySelector('small');
      if (!f || !mask || !lbl) return;
      box.classList.remove('upg-purple', 'upg-ws', 'exec-ready', 'charge-hint', 'counter-flash', 'bf-sync');

      if (act === 'atk') {
        if (f.bfRing && !f.bfRing.result && Math.abs(f.bfRing.t - BF_PERFECT) <= BF_WINDOW) box.classList.add('bf-sync');
      } else if (act === 's1') {
        if (f.side === 'sukuna' && f.adaptLevel >= 4 && f.wsArmDelay <= 0 && f.cds.worldSlash <= 0 && f.ce >= 55) {
          box.classList.add('upg-ws');
          if (opp.hp <= 330) box.classList.add('exec-ready');
          lbl.textContent = 'World Slash';
          mask.style.transform = 'scaleY(0)';
        } else {
          lbl.textContent = f.side === 'gojo' ? 'Blue' : 'Dismantle';
          mask.style.transform = `scaleY(${(f.cds.s1 / f.maxCds.s1).toFixed(2)})`;
        }
      } else if (act === 's2') {
        const hasBlue = f.side === 'gojo' && projectiles.some(b => b.kind === 'blue' && b.owner === f.idx);
        if (hasBlue && f.ce >= 35 && f.cds.purple <= 0) {
          box.classList.add('upg-purple');
          if (opp.hp <= 280) box.classList.add('exec-ready');
          lbl.textContent = 'Purple';
          mask.style.transform = 'scaleY(0)';
        } else {
          if (hasBlue && f.cds.purple <= 0) box.classList.add('charge-hint');
          lbl.textContent = f.side === 'gojo' ? 'Red' : 'Furnace';
          mask.style.transform = `scaleY(${(f.cds.s2 / f.maxCds.s2).toFixed(2)})`;
        }
      } else if (act === 'ult') {
        const ready = f.ce >= 100;
        box.classList.toggle('ult-ready', ready);
        if (canCounterDomain(f)) box.classList.add('counter-flash');
        mask.style.transform = `scaleY(${ready ? 0 : (1 - f.ce / 100).toFixed(2)})`;
      } else if (f.cds[act] !== undefined) {
        mask.style.transform = `scaleY(${(f.cds[act] / f.maxCds[act]).toFixed(2)})`;
      }
    });

    // Touch pad fade & upgrade
    if (forceTouch) {
      const needAvoid = fighters.some(f => f.x > 920 && f.y > 490);
      $('skillPad').classList.toggle('avoid', needAvoid);
      const bfWindow = p1.bfRing && !p1.bfRing.result && Math.abs(p1.bfRing.t - BF_PERFECT) <= BF_WINDOW;
      const atkBtn = $('skillPad').querySelector('.t-btn.atk');
      const bfTrack = p1.bfRing && !p1.bfRing.result && p1.bfRing.t <= BF_PERFECT + BF_WINDOW ? p1.bfRing : null;
      atkBtn.classList.toggle('bf-track', !!bfTrack);
      if (bfTrack) {
        const k = clamp(bfTrack.t / BF_PERFECT, 0, 1);
        const ring = atkBtn.querySelector('.bf-sync-ring');
        ring.style.transform = `scale(${(1.38 - 0.43 * k).toFixed(3)})`;
        ring.style.opacity = (0.4 + 0.6 * k).toFixed(2);
      }
      atkBtn.classList.toggle('bf-sync', !!bfWindow);
      $('tAtkSub').classList.toggle('hidden', !bfWindow);

      const canPurple = p1Blue && p1.ce >= 35 && p1.cds.purple <= 0;
      const canWs = p1.side === 'sukuna' && p1.adaptLevel >= 4 && p1.wsArmDelay <= 0 && p1.cds.worldSlash <= 0 && p1.ce >= 55;
      $('touchHint').classList.toggle('hidden', !(canPurple || canWs));
      if (canPurple) $('touchHint').textContent = 'Blue active · Tap for Purple!';
      else if (canWs) $('touchHint').textContent = 'Wheel 4/4 · Tap for World Slash!';

      $('skillPad').querySelectorAll('.t-btn').forEach(btn => {
        const act = btn.dataset.act;
        const fill = btn.querySelector('.cd-fill');
        btn.classList.remove('upg-purple', 'upg-ws', 'exec-ready');
        if (act === 's1') {
          if (canWs) {
            btn.classList.add('upg-ws');
            if (p2.hp <= 330) btn.classList.add('exec-ready');
            $('tS1').textContent = 'World Slash';
            if (fill) fill.style.setProperty('--cd', '0%');
          } else {
            $('tS1').textContent = CHAR_META[p1.side].touchNames[0];
            if (fill) fill.style.setProperty('--cd', `${(p1.cds.s1 / p1.maxCds.s1 * 100).toFixed(0)}%`);
          }
        } else if (act === 's2') {
          if (canPurple) {
            btn.classList.add('upg-purple');
            if (p2.hp <= 280) btn.classList.add('exec-ready');
            $('tS2').textContent = 'Purple';
            if (fill) fill.style.setProperty('--cd', '0%');
          } else {
            $('tS2').textContent = CHAR_META[p1.side].touchNames[1];
            if (fill) fill.style.setProperty('--cd', `${(p1.cds.s2 / p1.maxCds.s2 * 100).toFixed(0)}%`);
          }
        } else if (act === 'ult') {
          const ready = p1.ce >= 100;
          btn.classList.toggle('ready', ready);
          if (fill) fill.style.setProperty('--cd', ready ? '0%' : `${(100 - p1.ce).toFixed(0)}%`);
        } else if (fill && p1.cds[act] !== undefined) {
          fill.style.setProperty('--cd', `${(p1.cds[act] / p1.maxCds[act] * 100).toFixed(0)}%`);
        }
      });
    }
  }

  /* ── Result & 720x900 Poster ── */
  function buildAchievements(p1, p2, p1Won, byWorldSlash, byPurple) {
    const list = [];
    if (byWorldSlash && p1Won) list.push('★ World Slash Finish');
    if (byPurple && p1Won) list.push('★ Hollow Purple Finish');
    if (p1.stats.blackFlash >= 1) list.push('★ Black Flash');
    if (p1.stats.justDodges >= 1) list.push('★ Just-Frame Dodge');
    if (p1.stats.blueBreaks >= 1) list.push('★ Blue Breaker');
    if (p1.stats.domainWins >= 1) list.push('★ Domain Dominator');
    if (list.length === 0) list.push(p1Won ? '★ Shinjuku Victor' : '★ Keep Training');
    return list.slice(0, 3);
  }

  function finishMatch(winner, byWorldSlash, byPurple = false) {
    state = 'ending';
    ko = null; cine = null; timeScale = 1;
    cam.follow = true; cam.speed = 7;
    stageEl.classList.remove('cine');
    $('counterBanner').classList.add('hidden');
    $('mobileCounterBtn').classList.add('hidden');
    if (A) { A.setBgmMode('duck'); A.SFX.win(); }

    const p1 = fighters[0], p2 = fighters[1];
    const p1Won = winner.idx === 0;
    const cp = CAMPUSES[campusKey];

    let mode = 'sukunaLose', seal = 'VICTORY SEAL', title = "Nah, I'd Win", quote = '', split = false;
    let showImg = winner.side === 'gojo' ? ASSET_FILES.gojoIdle : ASSET_FILES.sukunaIdle;
    let posterImgKey = winner.side === 'gojo' ? 'gojoIdle' : 'sukunaHurt';

    if (byWorldSlash) {
      mode = 'worldslash';
      seal = p1Won ? 'CURSE KING' : 'DISMISSED';
      title = 'World Slash · Divided';
      split = true;
      showImg = ASSET_FILES.gojoIdle;
      posterImgKey = 'gojoIdle';
      quote = campusKey === 'main'
        ? '"Magnificent, Frog Gojo — now get back to training."'
        : '"Well fought, Frog Gojo!"';
    } else if (p1.side === 'gojo' && p1Won) {
      mode = 'purple';
      seal = 'THE STRONGEST';
      title = byPurple ? '200% Hollow Purple' : 'Infinite Void · Victor';
      showImg = ASSET_FILES.gojoPurple;
      posterImgKey = 'gojoPurple';
      quote = campusKey === 'main'
        ? '"Infinite Void into Hollow Purple — nobody walks that off."'
        : '"One Hollow Purple settles the whole arena."';
    } else if (p1.side === 'gojo' && !p1Won) {
      mode = 'sukunaWin';
      seal = 'DISMISSED';
      title = 'Defeated by Sukuna';
      showImg = ASSET_FILES.sukunaIdle;
      posterImgKey = 'sukunaIdle';
      quote = campusKey === 'main'
        ? '"Even the strongest falls to Malevolent Shrine."'
        : '"Back to the dojo for more training."';
    } else if (p1.side === 'sukuna' && p1Won) {
      mode = 'worldslash';
      seal = 'CURSE KING';
      title = 'Malevolent Shrine · Sweep';
      split = false;
      showImg = ASSET_FILES.sukunaCutin;
      posterImgKey = 'sukunaCutin';
      quote = campusKey === 'main'
        ? '"A thousand blades leave nothing standing."'
        : '"Guaranteed hit across the entire arena!"';
    } else {
      mode = 'sukunaLose';
      seal = 'DISMISSED';
      title = 'Sukuna Defeated';
      showImg = ASSET_FILES.sukunaHurt;
      posterImgKey = 'sukunaHurt';
      quote = campusKey === 'main'
        ? '"Overloaded before Mahoraga could finish adapting."'
        : '"Not even Mahoraga could adapt to that."';
    }

    const badges = buildAchievements(p1, p2, p1Won, byWorldSlash, byPurple);
    const stat1Label = p1.side === 'gojo' ? 'Black Flash' : 'Just Dodge';
    const stat1Val = p1.side === 'gojo' ? `${p1.stats.blackFlash}` : `${p1.stats.justDodges}`;
    lastResult = {
      mode, seal, title, quote, badges, split, posterImgKey,
      stats: [[stat1Label, stat1Val], ['Max Combo', `${p1.stats.maxCombo}`], ['Max Hit', `${p1.stats.maxHit}`], ['Duration', `${elapsed.toFixed(1)}s`]],
      sec: elapsed.toFixed(1),
      maxHit: p1.stats.maxHit,
      combo: p1.stats.maxCombo
    };

    $('endSeal').textContent = seal;
    $('endTitle').textContent = title;
    $('endQuote').textContent = quote;
    $('endBadges').innerHTML = badges.map(b => `<span class="end-badge">${b}</span>`).join('');
    lastResult.stats.forEach(([l, v], idx) => {
      $(`st${idx + 1}L`).textContent = l;
      $(`st${idx + 1}V`).textContent = v;
    });
    $('endSingleImg').classList.toggle('hidden', split);
    $('endSplitBox').classList.toggle('hidden', !split);
    $('endSingleImg').src = showImg;
    $('endSplitTop').src = showImg;
    $('endSplitBot').src = showImg;
    $('endingScreen').classList.remove('hidden');
    syncTouchVisibility();

    // 10s countdown on 1P AI loss
    clearInterval(endingTimer);
    const showCd = gameMode === 'ai' && !p1Won;
    $('cdBar').classList.toggle('hidden', !showCd);
    if (showCd) {
      cdSeconds = 10;
      cdPaused = PREVIEW;
      $('cdText').textContent = PREVIEW ? 'Preview: redirect intercepted' : 'Returning to dojo lobby in 10s';
      $('pauseCdBtn').textContent = cdPaused ? 'Staying' : 'Stay';
      if (!PREVIEW) {
        const stopCd = () => {
          if (cdPaused) return;
          cdPaused = true;
          $('cdText').textContent = 'Staying · Ready for rematch';
          $('pauseCdBtn').textContent = 'Staying';
        };
        ['mousemove', 'pointerdown', 'keydown'].forEach(ev => window.addEventListener(ev, stopCd, { once: true }));
        endingTimer = setInterval(() => {
          if (cdPaused || state !== 'ending') return;
          cdSeconds--;
          if (cdSeconds <= 0) { clearInterval(endingTimer); location.href = cp.url; }
          else $('cdText').textContent = `Returning to dojo lobby in ${cdSeconds}s`;
        }, 1000);
      }
    }
  }

  $('pauseCdBtn').addEventListener('click', () => {
    cdPaused = true;
    $('cdText').textContent = 'Staying · Ready for rematch';
    $('pauseCdBtn').textContent = 'Staying';
  });
  $('rematchBtn').addEventListener('click', () => { cdPaused = true; startMatch(false); });
  $('switchSideBtn').addEventListener('click', () => {
    cdPaused = true;
    p1Side = p1Side === 'gojo' ? 'sukuna' : 'gojo';
    renderLobby();
    startMatch(false);
  });

  function renderPosterCanvas(r) {
    const c = makeCanvas(720, 900);
    const x = c.getContext('2d');
    const PW = 720, PH = 900;
    const accent = r.mode === 'purple' ? '#a855f7' : r.mode === 'sukunaLose' ? '#38bdf8' : '#ef4444';
    const accentSoft = r.mode === 'purple' ? 'rgba(168,85,247,0.25)' : r.mode === 'sukunaLose' ? 'rgba(56,189,248,0.22)' : 'rgba(239,68,68,0.22)';

    const bg = x.createLinearGradient(0, 0, 0, PH);
    bg.addColorStop(0, '#1a140d'); bg.addColorStop(0.5, '#0d0a07'); bg.addColorStop(1, '#060504');
    x.fillStyle = bg; x.fillRect(0, 0, PW, PH);

    const rg = x.createRadialGradient(360, 310, 20, 360, 310, 340);
    rg.addColorStop(0, accentSoft); rg.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = rg; x.fillRect(0, 0, PW, 640);

    x.strokeStyle = '#e6c484'; x.lineWidth = 2.5; x.strokeRect(24, 24, PW - 48, PH - 48);
    x.strokeStyle = 'rgba(230,196,132,0.32)'; x.lineWidth = 1; x.strokeRect(36, 36, PW - 72, PH - 72);
    x.strokeStyle = '#f6dfa6'; x.lineWidth = 3;
    [[24, 24, 1, 1], [PW - 24, 24, -1, 1], [24, PH - 24, 1, -1], [PW - 24, PH - 24, -1, -1]].forEach(([cx, cy, sx, sy]) => {
      x.beginPath(); x.moveTo(cx + sx * 22, cy); x.lineTo(cx, cy); x.lineTo(cx, cy + sy * 22); x.stroke();
    });

    x.fillStyle = '#e6c484'; x.font = '600 18px "PingFang SC",sans-serif'; x.textAlign = 'center';
    x.fillText(CAMPUSES[campusKey].head, 360, 74);

    const lg = x.createLinearGradient(120, 0, 600, 0);
    lg.addColorStop(0, 'rgba(230,196,132,0)'); lg.addColorStop(0.5, 'rgba(230,196,132,0.55)'); lg.addColorStop(1, 'rgba(230,196,132,0)');
    x.fillStyle = lg; x.fillRect(120, 88, 480, 1);

    const tg = x.createLinearGradient(0, 112, 0, 170);
    tg.addColorStop(0, '#fffaf0'); tg.addColorStop(0.55, '#f4d99f'); tg.addColorStop(1, '#b58a42');
    x.fillStyle = tg; x.font = `900 44px ${FONT_BRUSH}`; x.fillText(r.title, 360, 152);

    x.save(); x.translate(595, 134); x.rotate(-0.14);
    x.fillStyle = 'rgba(15,10,8,0.85)'; x.fillRect(-62, -20, 124, 40);
    x.strokeStyle = accent; x.lineWidth = 2.5; x.strokeRect(-62, -20, 124, 40);
    x.fillStyle = accent; x.font = `700 18px ${FONT_BRUSH}`; x.textBaseline = 'middle'; x.fillText(r.seal, 0, 1);
    x.restore(); x.textBaseline = 'alphabetic';

    const av = IMG[r.posterImgKey];
    if (imgOk(av)) {
      if (r.split) {
        const boxH = 290, boxW = boxH * av.naturalWidth / av.naturalHeight, bx = 360 - boxW / 2, by = 198;
        const cutL = by + boxH * 0.56, cutR = by + boxH * 0.42;
        x.save(); x.beginPath(); x.moveTo(0, 0); x.lineTo(PW, 0); x.lineTo(PW, cutR); x.lineTo(0, cutL); x.closePath(); x.clip();
        x.translate(-14, -7); x.drawImage(av, bx, by, boxW, boxH); x.restore();
        x.save(); x.beginPath(); x.moveTo(0, cutL + 6); x.lineTo(PW, cutR + 6); x.lineTo(PW, PH); x.lineTo(0, PH); x.closePath(); x.clip();
        x.translate(14, 7); x.drawImage(av, bx, by, boxW, boxH); x.restore();
        x.save(); x.strokeStyle = 'rgba(239,68,68,0.65)'; x.lineWidth = 10;
        x.beginPath(); x.moveTo(150, cutL + 3); x.lineTo(570, cutR + 3); x.stroke();
        x.strokeStyle = '#ffffff'; x.lineWidth = 3;
        x.beginPath(); x.moveTo(110, cutL + 3); x.lineTo(610, cutR + 3); x.stroke();
        x.restore();
      } else {
        const boxH = 295, boxW = boxH * av.naturalWidth / av.naturalHeight;
        x.drawImage(av, 360 - boxW / 2, 196, boxW, boxH);
      }
    }

    const bw = 152, bh = 34, gap = 14;
    const totalW = r.badges.length * bw + (r.badges.length - 1) * gap;
    let bx0 = 360 - totalW / 2;
    for (const b of r.badges) {
      x.fillStyle = 'rgba(120,53,15,0.45)'; x.strokeStyle = '#fbbf24'; x.lineWidth = 1.5;
      x.beginPath(); x.roundRect(bx0, 514, bw, bh, 17); x.fill(); x.stroke();
      x.fillStyle = '#fde68a'; x.font = `700 16px ${FONT_BRUSH}`; x.textBaseline = 'middle';
      x.fillText(b, bx0 + bw / 2, 531);
      bx0 += bw + gap;
    }
    x.textBaseline = 'alphabetic';

    x.fillStyle = '#d9c6a3'; x.font = '500 20px "PingFang SC",sans-serif';
    if (r.quote.length > 22) {
      x.fillText(r.quote.slice(0, 22), 360, 592);
      x.fillText(r.quote.slice(22), 360, 622);
    } else {
      x.fillText(r.quote, 360, 606);
    }

    const cardW = 144, cardH = 88, cGap = 14, rowW = 4 * cardW + 3 * cGap;
    let cx0 = 360 - rowW / 2;
    for (const [label, val] of r.stats) {
      x.fillStyle = 'rgba(22,17,11,0.92)'; x.strokeStyle = 'rgba(230,196,132,0.32)'; x.lineWidth = 1.2;
      x.beginPath(); x.roundRect(cx0, 656, cardW, cardH, 12); x.fill(); x.stroke();
      x.fillStyle = '#a99576'; x.font = '500 15px "PingFang SC",sans-serif'; x.fillText(label, cx0 + cardW / 2, 686);
      x.fillStyle = '#f6dfa6'; x.font = `800 28px ${FONT_NUM}`; x.fillText(val, cx0 + cardW / 2, 726);
      cx0 += cardW + cGap;
    }

    x.fillStyle = 'rgba(230,196,132,0.22)'; x.fillRect(68, 782, PW - 136, 1);
    x.fillStyle = '#e6c484'; x.font = `700 22px ${FONT_BRUSH}`; x.textAlign = 'left';
    x.fillText('Frog-Fu · Shinjuku Showdown', 68, 824);
    x.fillStyle = '#9d8b6f'; x.font = '500 15px "PingFang SC",sans-serif';
    x.fillText('2.5D Arena · WebGL & Web Audio', 68, 848);
    x.textAlign = 'right'; x.fillStyle = '#cbb896'; x.font = '600 16px "PingFang SC",sans-serif';
    x.fillText(CAMPUSES[campusKey].domainName, PW - 68, 836);
    return c.toDataURL('image/png');
  }

  $('sharePosterBtn').addEventListener('click', () => {
    cdPaused = true;
    if (!lastResult) return;
    const url = renderPosterCanvas(lastResult);
    $('posterImg').src = url;
    $('savePosterLink').href = url;
    $('posterModal').classList.remove('hidden');
  });
  $('copyQuoteBtn').addEventListener('click', () => {
    const txt = `Scored [${lastResult.title}] in Frog-Fu Shinjuku Showdown! Max Combo ${lastResult.combo}, Max Hit ${lastResult.maxHit}, Time ${lastResult.sec}s.`;
    navigator.clipboard?.writeText(txt).catch(() => {});
    $('copyQuoteBtn').textContent = 'Copied ✓';
    setTimeout(() => { $('copyQuoteBtn').textContent = 'Copy Caption'; }, 1500);
  });
  $('closePosterBtn').addEventListener('click', () => $('posterModal').classList.add('hidden'));

  /* ════════════════ Debug Panel & __sj API ════════════════ */
  function runDevAction(action) {
    if (state !== 'fight') return;
    if (A) A.unlock();
    const gojo = fighters.find(f => f.side === 'gojo'), suk = fighters.find(f => f.side === 'sukuna');
    const [p1, p2] = fighters;
    const prep = f => { f.stunT = 0; f.state = 'idle'; f.burnoutT = 0; f.invuln = 0; };
    switch (action) {
      case 'void': cine = null; prep(gojo); domain = null; gojo.ce = 0; activateDomain(gojo); break;
      case 'shrine': cine = null; prep(suk); domain = null; suk.ce = 0; activateDomain(suk); break;
      case 'purple':
        cine = null; prep(gojo);
        gojo.dir = suk.x >= gojo.x ? 1 : -1;
        startCine('purple', { caster: gojo, target: suk, b: { x: gojo.x + gojo.dir * 160, y: gojo.y } });
        break;
      case 'wslash':
        cine = null; prep(suk); suk.adapt = 100; suk.adaptLevel = 4; suk.everMaxAdapt = true; suk.infinityBroken = true;
        suk.dir = gojo.x >= suk.x ? 1 : -1;
        startCine('wsChant', { caster: suk, target: gojo });
        break;
      case 'clash': cine = null; prep(p1); prep(p2); openDomain(p2); p1.ce = 0; startClash(p1); break;
      case 'counter':
        cine = null; prep(p1); prep(p2); p1.ce = 90; p2.ce = 100;
        activateDomain(p2);
        break;
      case 'bf':
        p2.x = clamp(p1.x + p1.dir * 120, BOUND_L, BOUND_R); p2.y = p1.y; p2.stunT = 0.1;
        say(p1.side === 'gojo' ? 'Press J x3: hit the 3rd strike as the gold ring closes' : 'Black Flash is Gojo-only', 2.4);
        break;
      case 'full': fighters.forEach(f => { f.ce = 100; }); suk.adapt = 100; suk.adaptLevel = 4; suk.everMaxAdapt = true; suk.infinityBroken = true; suk.wsArmDelay = 0; break;
      case 'ko': p2.hp = 1; p2.invuln = 0; applyHit(p1, p2, { dmg: 60, kbX: p1.dir * 380, kbZ: 250, stun: 0.5 }); break;
      case 'koPurple': startKOFinisher('koPurple', gojo, suk); break;
      case 'koWs': startKOFinisher('koWorldSlash', suk, gojo); break;
    }
  }
  $('devPanel').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (b) runDevAction(b.dataset.dev);
  });

  let prevTime = performance.now();
  const dbg = { slow: PREVIEW ? (Number(params.get('slow')) || 1) : 1, freeze: false, noAI: PREVIEW && params.get('noai') === '1' };
  if (PREVIEW) window.__sj = {
    slow: v => { dbg.slow = v; },
    freeze: v => { dbg.freeze = v; },
    ai: on => { dbg.noAI = !on; },
    cineT: () => cine && cine.t,
    clashT: () => clash && clash.introT,
    skipIntro: () => { if (cine && cine.kind === 'intro') endCine(); },
    trigger: name => runDevAction(name),
    advance: sec => {
      for (let i = Math.round(sec * 60); i > 0; i--) {
        if (state !== 'fight' && state !== 'clash') break;
        step(1 / 60);
      }
      if (state === 'fight') updateHUD();
      render();
      return { state, cine: cine && cine.kind, t: cine ? +cine.t.toFixed(2) : null, clash: clash ? +clash.introT.toFixed(2) : null };
    },
    info: () => ({
      state, cine: cine && cine.kind, domain: domain && domain.kind, ko: !!ko,
      hp: fighters.map(f => f.hp), ce: fighters.map(f => +f.ce.toFixed(1)),
      adapt: fighters.map(f => f.adaptLevel),
      x: fighters.map(f => Math.round(f.x)), y: fighters.map(f => Math.round(f.y)),
      combo: fighters[0]?.combo, hits: fighters[0]?.hits, paused
    })
  };

  function loop(now) {
    requestAnimationFrame(loop);
    const real = Math.min(Math.max(0, (now - prevTime) / 1000), 0.25) * dbg.slow;
    prevTime = now;
    const frozen = paused || rotateBlock || dbg.freeze;
    if (!frozen && (state === 'fight' || state === 'clash')) {
      // Fixed-step substepping
      for (let left = real; left > 1e-6 && (state === 'fight' || state === 'clash'); left -= 1 / 30) {
        step(Math.min(left, 1 / 30));
      }
      if (state === 'fight') updateHUD();
    }
    // Freeze backdrop frame on pause/end
    const visible = state === 'fight' || state === 'clash' || (state === 'ending' && !$('endingScreen').classList.contains('hidden'));
    if (visible && (!(frozen || state === 'ending') || dbg.freeze || needRedraw)) { render(); needRedraw = false; }
  }
  requestAnimationFrame(loop);

  if (PREVIEW && params.get('autostart') === '1') {
    const go = () => (loadedCount >= totalAssets ? startMatch(true) : setTimeout(go, 100));
    go();
  }
})();
