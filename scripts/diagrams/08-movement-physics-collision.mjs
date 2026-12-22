import { C, svg, text, heading, rect, circle, line, path, poly, polygon, arrow, arc, box, plot, axes, hero, ground, bar, range, lerp, clamp, el, g } from './lib.mjs';

// Jump simulation: returns [time, height] samples. h in px, tUp seconds, fall = gravity multiplier going down.
const jump = (h, tUp, fall = 1) => {
  const gUp = (2 * h) / tUp ** 2, tDown = Math.sqrt((2 * h) / (gUp * fall)), T = tUp + tDown;
  return { T, at: (t) => (t < tUp ? h - 0.5 * gUp * (tUp - t) ** 2 : h - 0.5 * gUp * fall * (t - tUp) ** 2) };
};
const arcPts = (j, x0, y0, pxPerSec, end = j.T) => range(61, (i) => { const t = (end * i) / 60; return [x0 + t * pxPerSec, y0 - j.at(t)]; });

export default {
  'jump-arc': () => {
    const j = jump(190, 0.5), x0 = 110, y0 = 280, v = 420;
    return svg({ h: 350, title: 'Jump arc labelled with apex height h and time to apex t' },
      ground(20, y0, 600), poly(arcPts(j, x0, y0, v)),
      range(3, (i) => { const t = [0, 0.5, 1][i]; return hero(x0 + t * v, y0 - j.at(t), { opacity: i === 1 ? 1 : 0.55 }); }),
      line(320, 90, 578, 90, { stroke: C.dim, strokeDasharray: '4 8' }),
      arrow(572, 272, 572, 96, 'amber', { both: true }), text(588, 192, 'h', { fill: C.amber, size: 28, weight: 700 }),
      arrow(x0, 328, x0 + 0.5 * v, 328, 'green', { both: true }), text(332, 336, 't = time to apex', { fill: C.green }),
      text(24, 44, 'g = 2h / t²', { size: 26, weight: 700 }), text(24, 78, 'v₀ = 2h / t', { size: 26, weight: 700 }));
  },
  'asymmetric-gravity': () => {
    const a = jump(170, 0.45), b = jump(170, 0.45, 2.5), x0 = 70, y0 = 280, v = 480;
    return svg({ h: 340, title: 'Symmetric jump arc compared with a faster-falling arc' },
      ground(20, y0, 600), poly(arcPts(a, x0, y0, v), { stroke: C.line, strokeDasharray: '4 10' }), poly(arcPts(b, x0, y0, v)),
      hero(x0, y0), hero(x0 + b.T * v, y0, { opacity: 0.6 }),
      text(24, 46, 'rise: 1× gravity', { fill: C.blue }), text(400, 46, 'fall: 2.5× gravity', { fill: C.blue }),
      text(500, 150, 'same up', { fill: C.dim, size: 20 }), text(500, 176, 'and down', { fill: C.dim, size: 20 }));
  },
  'variable-jump-height': () => {
    const f = jump(180, 0.5), y0 = 260;
    const cut = (x0, hold, full) => { // release halves upward speed (common "jump cut")
      const G = (2 * 180) / 0.25, v0 = 720; let y = 0, v = v0, done = false; const pts = [[x0, y0]];
      for (let t = 0; t < 1.2; t += 0.005) { if (!full && !done && t >= hold) { v *= 0.45; done = true; } v -= G * 0.005; y += v * 0.005; if (y < 0) break; pts.push([x0 + t * 200, y0 - y]); }
      return pts; };
    return svg({ h: 350, title: 'A tap gives a low jump and a hold gives a high jump' },
      ground(20, y0, 600), poly(cut(70, 0.1), { stroke: C.amber }), poly(cut(360, 1, true)), hero(70, y0, { fill: C.amber }), hero(360, y0),
      heading(150, 40, 'Tap', { anchor: 'middle', fill: C.amber }), heading(465, 40, 'Hold', { anchor: 'middle', fill: C.blue }),
      rect(60, 308, 24, 22, { fill: C.amber }), text(98, 326, 'released early', { size: 20 }), rect(350, 308, 100, 22, { fill: C.blue }), text(464, 326, 'held to apex', { size: 20 }));
  },
  'coyote-time': () => {
    const y0 = 150;
    return svg({ h: 330, title: 'The player may still jump for about 100 ms after leaving a ledge' },
      rect(20, y0, 270, 160, { fill: C.panel2, rx: 3 }), line(22, y0, 288, y0, { stroke: C.dim, strokeWidth: 4 }),
      rect(290, 60, 130, 250, { fill: C.green, opacity: 0.16, rx: 0 }),
      hero(160, y0, { opacity: 0.4 }), hero(265, y0), hero(330, y0 + 6, { opacity: 0.85 }), hero(395, y0 + 26, { opacity: 0.6 }), hero(500, y0 + 100, { fill: C.coral, opacity: 0.7 }),
      arc('M330 98 C 345 50 400 40 440 70', 'green'), text(450, 82, 'jump still works', { fill: C.green }),
      text(355, 296, '0–100 ms', { fill: C.green, anchor: 'middle', weight: 700 }), text(530, 296, 'too late', { fill: C.coral, anchor: 'middle' }),
      text(24, 46, 'Left the ledge a moment ago?'));
  },
  'jump-buffering': () => svg({ h: 330, title: 'A jump press just before landing is stored and fires on touchdown' },
    ground(20, 210, 600), poly(range(31, (i) => { const t = i / 30; return [60 + 270 * t, 70 + 140 * t * t]; }), { stroke: C.dim, strokeDasharray: '4 9' }),
    hero(250, 139, { opacity: 0.8 }), hero(330, 210), poly(range(31, (i) => { const t = i / 30; return [330 + 210 * t, 210 - 140 * (1 - (1 - t) ** 2)]; }), { stroke: C.green }),
    text(24, 46, 'Pressed slightly early'), text(470, 46, 'jump fires', { fill: C.green }),
    line(40, 280, 600, 280, { stroke: C.line }), rect(250, 268, 80, 24, { fill: C.amber, rx: 3 }), circle(250, 280, 11, { fill: C.amber }), circle(330, 280, 11, { fill: C.green }),
    text(236, 318, 'press', { fill: C.amber, anchor: 'end' }), text(344, 318, 'land', { fill: C.green }), text(24, 262, 'buffer', { fill: C.dim, size: 20 })),
  'apex-hang': () => {
    const sim = (half) => { let y = 0, v = 620, t = 0; const G = 1500, p = [[0, 0]]; while (y >= 0 && t < 3) { const gg = half && Math.abs(v) < 170 ? G * 0.5 : G; v -= gg * 0.004; y += v * 0.004; t += 0.004; p.push([t, y]); } return p; };
    const m = (p) => p.filter(([, y]) => y >= 0).map(([t, y]) => [60 + t * 460, 270 - y * 1.25]);
    return svg({ h: 330, title: 'Halving gravity near the apex flattens the top of the jump' },
      rect(196, 60, 230, 210, { fill: C.amber, opacity: 0.12 }), ground(20, 270, 600),
      poly(m(sim(false)), { stroke: C.line, strokeDasharray: '4 9' }), poly(m(sim(true))),
      text(311, 44, 'half gravity while |vᵧ| is small', { anchor: 'middle', fill: C.amber }), text(311, 180, 'extra time', { anchor: 'middle' }), text(311, 208, 'to steer', { anchor: 'middle' }));
  },
  'acceleration-curves': () => {
    const f = { x: 60, y: 60, w: 540, h: 200 };
    const v = (up, dn) => (t) => (t < 0.55 ? clamp(t / up) : clamp(1 - (t - 0.55) / dn));
    return svg({ h: 330, title: 'Speed over time for snappy and heavy acceleration' }, axes({ ...f, xl: 'time', yl: 'speed' }),
      line(60 + 540 * 0.55, 60, 60 + 540 * 0.55, 260, { stroke: C.line, strokeDasharray: '4 8' }), text(376, 66, 'stick released', { size: 20, fill: C.dim }),
      plot(v(0.06, 0.05), { ...f, ran: [0, 1.15], stroke: C.green }), plot(v(0.4, 0.38), { ...f, ran: [0, 1.15], stroke: C.violet }),
      text(110, 116, 'snappy', { fill: C.green }), text(222, 190, 'heavy', { fill: C.violet }));
  },
  'dash': () => svg({ h: 300, title: 'Dash phases: startup, active burst, end, cooldown' },
    ground(20, 190, 600), range(6, (i) => hero(110 + i * 62, 190, { opacity: 0.15 + i * 0.15, sx: 1.15, sy: 0.9 })), hero(70, 190, { sx: 0.85, sy: 1.1, fill: C.amber }),
    arrow(120, 125, 430, 125, 'blue'), text(275, 108, 'fixed velocity, no gravity', { anchor: 'middle', fill: C.blue }), text(24, 46, 'Short, fixed-length burst'),
    bar(40, 240, 36, [[80, 'wind', C.amber], [280, 'active', C.blue], [200, 'cooldown', C.line]])),
  'corner-correction': () => {
    const side = (x, fix) => [rect(x + 120, 70, 150, 60, { fill: C.panel2, stroke: C.line, strokeWidth: 3 }),
      fix ? [hero(x + 131, 200, { opacity: 0.3, s: 1.3 }), hero(x + 96, 120, { s: 1.3 }), arrow(x + 131, 232, x + 100, 232, 'green'), arc(`M${x + 100} 190 L${x + 97} 132`, 'green')]
        : [hero(x + 131, 188, { s: 1.3 }), line(x + 112, 121, x + 136, 145, { stroke: C.coral, strokeWidth: 6 }), line(x + 136, 121, x + 112, 145, { stroke: C.coral, strokeWidth: 6 })]];
    return svg({ h: 300, title: 'Clipping a corner stops the jump; nudging sideways lets it continue' }, line(320, 30, 320, 270),
      heading(30, 48, 'Without', { fill: C.coral }), heading(350, 48, 'With', { fill: C.green }), side(20, false), side(340, true),
      text(30, 270, 'head bonks, jump dies', { size: 20 }), text(350, 270, 'nudged a few px clear', { size: 20 }));
  },
  'slopes-and-sliding': () => svg({ h: 320, title: 'Movement into a wall keeps only the part along the surface; ground snapping keeps feet on slopes' },
    line(320, 30, 320, 290), heading(30, 48, 'Slide on walls'), rect(230, 80, 40, 200, { fill: C.panel2 }), line(230, 80, 230, 280, { stroke: C.dim, strokeWidth: 4 }),
    circle(90, 230, 9), arrow(90, 230, 216, 140, 'coral'), arrow(216, 230, 216, 146, 'green'), text(42, 150, 'wanted', { fill: C.coral }), text(118, 268, 'kept', { fill: C.green }), line(166, 256, 210, 200, { stroke: C.green, strokeWidth: 2 }),
    heading(350, 48, 'Snap on slopes'), polygon([[350, 130], [610, 260], [610, 285], [350, 285]]), line(350, 130, 610, 260, { stroke: C.dim, strokeWidth: 4 }),
    hero(440, 160, { opacity: 0.35 }), hero(440, 175), arrow(520, 160, 520, 208, 'amber'), text(532, 160, 'snap', { fill: C.amber }), arrow(400, 155, 432, 91, 'violet'), text(446, 100, 'normal', { fill: C.violet })),
  'one-way-platform': () => svg({ h: 320, title: 'A one-way platform lets the player rise through it and land on top' },
    [40, 350].map((x) => rect(x, 150, 250, 16, { fill: C.amber })), heading(30, 48, 'Moving up: pass'), heading(350, 48, 'Moving down: land'),
    hero(165, 250, { opacity: 0.4 }), hero(165, 190, { opacity: 0.7 }), arrow(110, 270, 110, 100, 'green'), hero(475, 150), arrow(420, 80, 420, 138, 'coral'),
    line(320, 30, 320, 290), text(30, 300, 'feet below the top', { size: 20, fill: C.dim }), text(350, 300, 'feet were above the top', { size: 20, fill: C.dim })),
  'overlap-tests': () => svg({ h: 330, title: 'Boxes overlap when their ranges overlap on both axes; circles overlap when distance is less than the radii sum' },
    line(320, 30, 320, 300), heading(30, 48, 'Boxes (AABB)'), rect(60, 80, 130, 100, { fill: C.blue, opacity: 0.55 }), rect(150, 130, 120, 100, { fill: C.amber, opacity: 0.55 }),
    line(60, 256, 190, 256, { stroke: C.blue, strokeWidth: 8 }), line(150, 268, 270, 268, { stroke: C.amber, strokeWidth: 8 }), text(30, 306, 'overlap on x and on y', { size: 20 }),
    heading(350, 48, 'Circles'), circle(430, 150, 62, { opacity: 0.55 }), circle(520, 170, 50, { fill: C.amber, opacity: 0.55 }), arrow(430, 150, 520, 170, 'text', { both: true }),
    text(478, 142, 'd', { size: 24, weight: 700 }), text(350, 306, 'd < r₁ + r₂', { size: 22 })),
  'raycast-shapecast': () => svg({ h: 320, title: 'A thin ray slips past a corner that a swept circle hits' },
    rect(420, 60, 110, 70, { fill: C.panel2, stroke: C.line, strokeWidth: 3 }), rect(420, 190, 110, 100, { fill: C.panel2, stroke: C.line, strokeWidth: 3 }), text(475, 104, 'wall', { anchor: 'middle' }),
    text(24, 46, 'Ray: fits the gap', { fill: C.green }), arrow(60, 148, 600, 148, 'green'),
    circle(80, 250, 32, { fill: 'none', stroke: C.amber, strokeWidth: 4 }), circle(384, 250, 32, { fill: C.amber, opacity: 0.6 }), line(80, 218, 384, 218, { stroke: C.amber, strokeDasharray: '4 8' }), line(80, 282, 384, 282, { stroke: C.amber, strokeDasharray: '4 8' }),
    text(130, 258, 'Shape: hits', { fill: C.amber }), circle(418, 250, 8, { fill: C.coral })),
  'layers-masks': () => {
    const L = ['Player', 'Enemy', 'Bullet', 'Wall'], on = [[0, 1, 0, 1], [1, 0, 1, 1], [0, 1, 0, 1], [1, 1, 1, 0]];
    return svg({ h: 350, title: 'Matrix of which layers collide with which' }, L.map((s, i) => [text(240 + i * 100, 50, s, { anchor: 'middle' }), text(170, 104 + i * 66, s, { anchor: 'end' }),
      on[i].map((v, k) => [rect(200 + k * 100, 70 + i * 66, 80, 52, { fill: v ? C.green : C.panel }), v ? path(`M${226 + k * 100} ${96 + i * 66}l10 11l20 -22`, { stroke: C.ink, strokeWidth: 6 }) : line(230 + k * 100, 96 + i * 66, 250 + k * 100, 96 + i * 66, { stroke: C.line, strokeWidth: 5 })])]));
  },
  'hitbox-hurtbox': () => svg({ h: 330, title: 'An attacker hitbox overlapping a defender hurtbox' },
    ground(20, 260, 600), hero(170, 260, { s: 3 }), hero(440, 260, { s: 3, fill: C.violet, face: -1 }),
    line(208, 190, 366, 180, { stroke: C.text, strokeWidth: 9 }), rect(270, 146, 140, 66, { fill: C.coral, opacity: 0.45, stroke: C.coral, strokeWidth: 3 }),
    [120, 384].map((x, i) => rect(x, 126, i ? 112 : 100, 134, { fill: C.green, opacity: 0.22, stroke: C.green, strokeWidth: 3 })),
    text(30, 48, 'hitbox: deals damage', { fill: C.coral }), line(200, 60, 300, 142, { stroke: C.coral, strokeWidth: 2 }), text(610, 98, 'hurtbox: takes damage', { fill: C.green, anchor: 'end' })),
  'invincibility-frames': () => svg({ h: 280, title: 'Timeline: a hit starts an invincible window during which other hits are ignored' },
    range(6, (i) => hero(90 + i * 92, 120, { s: 1.6, opacity: i > 0 && i < 5 ? (i % 2 ? 0.35 : 0.8) : 1, fill: i > 0 && i < 5 ? C.amber : C.blue })),
    bar(50, 160, 40, [[60, '', C.panel2], [370, 'invincible', C.amber], [120, 'normal', C.panel2]]),
    arrow(110, 246, 110, 208, 'coral'), text(126, 250, 'hit counts', { fill: C.coral }), arrow(330, 246, 330, 208, 'dim'), text(346, 250, 'ignored', { fill: C.dim })),
  'fixed-timestep': () => {
    const fr = [0, 105, 172, 330, 402, 520], y = 120;
    return svg({ h: 320, title: 'Uneven render frames consume fixed-size physics steps and blend between them' },
      text(30, 48, 'Render frames: uneven', { fill: C.amber }), line(30, 90, 610, 90), fr.map((x) => circle(40 + x, 90, 11, { fill: C.amber })),
      text(30, 170, 'Physics steps: always equal', { fill: C.blue }), range(9, (i) => rect(40 + i * 62, 188, 58, 30, { fill: C.blue })),
      line(442, 104, 442, 236, { stroke: C.dim, strokeDasharray: '4 7' }), text(30, 270, 'Leftover time sets the blend:'), text(30, 300, 'draw = lerp(previous, current, leftover / step)', { size: 20, fill: C.green }));
  },
  'integration-methods': () => {
    const sim = (m) => { let x = 1, v = 0; const dt = 0.16, p = [[0, 1]]; for (let i = 1; i <= 90; i++) { if (m === 'ex') { const a = -x; x += v * dt; v += a * dt; } else { v += -x * dt; x += v * dt; } p.push([i, x]); } return p; };
    const m = (p) => p.map(([i, x]) => [40 + i * 6.2, 170 - x * 52]).filter(([, y]) => y > 62 && y < 290);
    const e = sim('ex'); const k = e.findIndex(([, x]) => Math.abs(x) > 2);
    return svg({ h: 330, title: 'A spring simulated with explicit Euler grows without limit; semi-implicit Euler stays bounded' },
      line(40, 170, 610, 170), poly(m(e.slice(0, k + 1)), { stroke: C.coral }), poly(m(sim('si')), { stroke: C.green }),
      text(30, 42, 'Explicit Euler: gains energy', { fill: C.coral }), text(30, 312, 'Semi-implicit Euler: stays bounded', { fill: C.green }));
  },
  'tunnelling': () => svg({ h: 320, title: 'A fast bullet skips past a thin wall between steps; a swept test catches it' },
    [40, 200].map((y, i) => [rect(330, y + 24, 16, 80, { fill: C.dim, rx: 2 }), range(4, (k) => circle(90 + k * 150, y + 64, 13, { fill: i ? C.green : C.coral, opacity: i && k > 1 ? 0.15 : 1 }))]),
    text(24, 48, 'Checked at each step only: missed', { fill: C.coral }), text(24, 200, 'Swept along the path: caught', { fill: C.green }),
    line(90, 264, 316, 264, { stroke: C.green, strokeWidth: 26, opacity: 0.3 }), circle(316, 264, 13, { fill: C.green })),
};
