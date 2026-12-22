// The same jump twice: a bare simulation on the left, the glossary's techniques on the right.
(() => {
  const cv = document.querySelector('.play canvas'), btn = document.querySelector('.jump'), opt = (n) => document.querySelector(`.play [name=${n}]`).checked;
  if (!cv) return;
  const c = cv.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (calm) document.querySelector('.play [name=shake]').checked = false;
  const H = 120, UP = 0.42, G = (2 * H) / UP ** 2, V0 = (2 * H) / UP;
  const make = (juicy) => ({ juicy, y: 0, v: 0, sx: 1, sy: 1, trail: [], bits: [], buffer: 0, trauma: 0, air: false });
  const A = make(false), B = make(true);
  let held = false, last = 0, acc = 0, run = false, clock = 0;
  const STEP = 1 / 120;
  const launch = (p) => { p.v = V0; p.air = true; p.buffer = 0; p.trail = []; if (p.juicy && opt('stretch')) { p.sx = 0.72; p.sy = 1.32; } };
  const press = () => { held = true; for (const p of [A, B]) { if (!p.air) launch(p); else if (p.juicy && opt('buffer')) p.buffer = 0.14; } if (!run) { run = true; last = 0; requestAnimationFrame(frame); } };
  const step = (p, dt) => {
    p.buffer = Math.max(0, p.buffer - dt); p.trauma = Math.max(0, p.trauma - dt * 1.8);
    if (p.air) {
      let g = G;
      if (p.juicy && opt('gravity')) { if (p.v < 0) g *= 2.2; else if (!held) g *= 2.4; if (held && Math.abs(p.v) < V0 * 0.18) g *= 0.5; }
      p.v -= g * dt; p.y += p.v * dt;
      if (p.y <= 0) {
        const hit = -p.v; p.y = 0; p.v = 0; p.air = false;
        if (p.juicy) {
          if (opt('stretch')) { p.sx = 1.38; p.sy = 0.66; }
          if (opt('shake')) p.trauma = Math.min(1, hit / 1100);
          if (opt('dust')) for (let i = 0; i < 12; i++) p.bits.push({ x: (i % 2 ? 1 : -1) * 14, y: 2, vx: (i % 2 ? 1 : -1) * (40 + 14 * i), vy: 30 + ((i * 37) % 70), t: 0.45 });
          if (p.buffer > 0) launch(p);
        }
      }
    }
    const k = 1 - Math.exp(-13 * dt); p.sx += (1 - p.sx) * k; p.sy += (1 - p.sy) * k;
    for (const b of p.bits) { b.x += b.vx * dt; b.y = Math.max(0, b.y + b.vy * dt); b.vy -= 260 * dt; b.vx *= 1 - 3 * dt; b.t -= dt; }
    p.bits = p.bits.filter((b) => b.t > 0);
  };
  const draw = () => {
    const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2), w = r.width, h = r.height;
    if (cv.width !== Math.round(w * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); }
    c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, h);
    const floor = h - 34, s = Math.min(1.45, (h - 130) / H);
    [[A, w * 0.25, 'Plain'], [B, w * 0.75, 'With techniques']].forEach(([p, x, name], i) => {
      c.save(); c.beginPath(); c.rect((i * w) / 2, 0, w / 2, h); c.clip();
      const sh = p.trauma ** 2 * 7; c.translate(Math.sin(clock * 71) * sh, Math.sin(clock * 93 + 1) * sh);
      c.fillStyle = '#26324a'; c.fillRect((i * w) / 2 - 20, floor, w / 2 + 40, 60); c.fillStyle = '#b7c3d8'; c.fillRect((i * w) / 2 - 20, floor, w / 2 + 40, 3);
      c.fillStyle = '#b7c3d8'; for (const b of p.bits) { c.globalAlpha = Math.min(1, b.t * 3); c.beginPath(); c.arc(x + b.x, floor - b.y - 3, 4, 0, 7); c.fill(); } c.globalAlpha = 1;
      c.save(); c.translate(x, floor - p.y * s); c.scale(p.sx, p.sy); c.fillStyle = i ? '#ffc24b' : '#5cc8ff'; c.beginPath(); c.roundRect(-20, -56, 40, 56, 12); c.fill(); c.fillStyle = '#0f1522'; c.beginPath(); c.arc(8, -38, 5, 0, 7); c.fill(); c.restore();
      c.restore();
      c.fillStyle = '#f3f6fb'; c.textAlign = 'center'; c.font = '700 17px Bricolage, sans-serif'; c.fillText(name, x, 30);
    });
    c.fillStyle = '#4a5b7a'; c.fillRect(w / 2 - 1, 0, 2, h);
  };
  const frame = (t) => {
    const dt = last ? Math.min(0.05, (t - last) / 1000) : 0; last = t; acc += dt; clock += dt;
    while (acc >= STEP) { step(A, STEP); step(B, STEP); acc -= STEP; }
    draw();
    run = A.air || B.air || B.bits.length > 0 || B.trauma > 0 || Math.abs(B.sy - 1) > 0.004;
    if (run) requestAnimationFrame(frame);
  };
  const up = () => { held = false; };
  btn.addEventListener('pointerdown', (e) => { if (e.button === 0) press(); }); cv.addEventListener('pointerdown', press);
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  btn.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); press(); } }); btn.addEventListener('keyup', up); btn.addEventListener('blur', up);
  btn.addEventListener('click', (e) => { if (e.detail === 0 && !A.air) { press(); setTimeout(up, 150); } }); // assistive tech clicks
  addEventListener('resize', draw); document.fonts?.ready.then(draw); draw();
  if (!calm) setTimeout(() => { if (!A.air && !document.hidden) { press(); setTimeout(up, 260); } }, 700); // one demo jump
})();
