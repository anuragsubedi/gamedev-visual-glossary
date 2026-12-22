import { C, svg, text, heading, rect, circle, line, path, poly, polygon, arrow, arc, plot, axes, hero, ground, bar, range, lerp, clamp, el, g } from './lib.mjs';

// Stick figure: hip at (x, y). Angles in degrees, 0 = straight down, positive = towards +x.
const P = (x, y, len, deg) => [x + len * Math.sin((deg * Math.PI) / 180), y + len * Math.cos((deg * Math.PI) / 180)];
const limb = (pts, col, o = {}) => poly(pts, { stroke: col, strokeWidth: 9, ...o });
const leg = (x, y, hip, knee, col, o) => { const k = P(x, y, 34, hip), f = P(...k, 34, knee); return limb([[x, y], k, f], col, o); };
const torso = (x, y, col, o = {}) => [limb([[x, y], [x, y - 48]], col, o), circle(x, y - 68, 14, { fill: col, opacity: o.opacity })];
const arm = (x, y, a, b, col, o) => { const k = P(x, y - 42, 24, a), h = P(...k, 24, b); return limb([[x, y - 42], k, h], col, o); };

export default {
  'animation-principles-for-games': () => svg({ h: 380, title: 'Anticipation, squash and stretch, follow-through and arcs' },
    line(320, 20, 320, 360), line(20, 190, 620, 190),
    heading(30, 46, 'Anticipation'), heading(340, 46, 'Squash'), heading(30, 222, 'Follow-through'), heading(340, 222, 'Arcs'),
    ground(30, 160, 270, 10), hero(90, 160, { s: 1.3, opacity: 0.4 }), hero(165, 160, { s: 1.3, sy: 0.65, sx: 1.25 }), hero(255, 118, { s: 1.3, sy: 1.25, sx: 0.85 }),
    ground(340, 160, 270, 10), el('ellipse', { cx: 410, cy: 90, rx: 22, ry: 36, fill: C.amber }), el('ellipse', { cx: 525, cy: 141, rx: 44, ry: 18, fill: C.amber }), arrow(445, 95, 490, 122, 'dim'),
    ground(30, 340, 270, 10), hero(200, 340, { s: 1.6 }), path('M190 296 C 150 292 130 264 80 270', { stroke: C.coral, strokeWidth: 9 }), path('M190 296 C 160 314 135 300 100 320', { stroke: C.coral, strokeWidth: 9, opacity: 0.35 }),
    path('M370 330 Q450 190 580 320', { stroke: C.line, strokeDasharray: '4 9' }), [0, 0.25, 0.5, 0.75, 1].map((t) => circle((1 - t) ** 2 * 370 + 2 * t * (1 - t) * 450 + t * t * 580, (1 - t) ** 2 * 330 + 2 * t * (1 - t) * 190 + t * t * 320, 11, { fill: C.green, opacity: 0.35 + 0.65 * t }))),

  'timing-and-spacing': () => {
    const smooth = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
    const row = (y, k, f, col) => [line(60, y, 580, y, { stroke: C.grid }), range(k + 1, (i) => circle(60 + 520 * f(i / k), y, 9, { fill: col, opacity: 0.85 }))];
    return svg({ h: 290, title: 'A light move with few even steps and a heavy move with many uneven steps' },
      text(60, 52, 'light: 6 frames, 100 ms', { fill: C.blue }), row(94, 6, (t) => t, C.blue),
      text(60, 164, 'heavy: 24 frames, 400 ms', { fill: C.amber }), row(208, 24, smooth, C.amber),
      text(60, 260, 'packed = slow', { size: 20, fill: C.dim }), text(320, 260, 'wide = fast', { size: 20, anchor: 'middle', fill: C.dim }), text(580, 260, 'packed = slow', { size: 20, anchor: 'end', fill: C.dim }));
  },

  'sprite-animation': () => {
    // [name, hip height offset, front hip, front knee, back hip, back knee]
    const poses = [['contact', 28, 20, -28, -38], ['down', 40, -20, -20, -65], ['passing', 14, -14, 18, -55], ['up', -5, -5, 30, 0]];
    const reach = (hip, knee) => 34 * (Math.cos((hip * Math.PI) / 180) + Math.cos((knee * Math.PI) / 180));
    return svg({ h: 320, title: 'Four walk poses: contact, down, passing, up' },
      text(24, 42, 'One step, four drawings'),
      poses.map(([name, a, b, c, d], i) => { const x = 90 + i * 153, y = 253 - reach(a, b); return [rect(x - 68, 62, 136, 200, { fill: C.panel }), leg(x, y, c, d, C.violet), torso(x, y, C.blue), leg(x, y, a, b, C.blue), arm(x, y, -a * 0.7, -a * 0.4, C.blue), text(x, 298, name, { anchor: 'middle' })]; }),
      line(30, 258, 610, 258, { stroke: C.dim }));
  },

  'startup-active-and-recovery': () => svg({ h: 320, title: 'An 18 frame attack split into startup, active and recovery' },
    ground(20, 180, 600), hero(100, 180, { s: 1.8 }), line(92, 130, 55, 80, { stroke: C.text, strokeWidth: 9 }),
    hero(275, 180, { s: 1.8 }), line(290, 138, 355, 142, { stroke: C.text, strokeWidth: 9 }), rect(310, 115, 65, 52, { fill: C.coral, opacity: 0.45, stroke: C.coral, strokeWidth: 3 }),
    hero(500, 180, { s: 1.8 }), line(515, 140, 560, 172, { stroke: C.text, strokeWidth: 9 }),
    bar(50, 210, 40, [[150, 'startup 5', C.amber], [90, '3', C.coral], [300, 'recovery 10', C.blue]]),
    text(125, 282, '83 ms', { anchor: 'middle', fill: C.amber }), text(245, 282, 'active 50 ms', { anchor: 'middle', fill: C.coral }), text(440, 282, '167 ms', { anchor: 'middle', fill: C.blue }),
    text(24, 42, '60 fps: 18 frames = 300 ms')),

  'frame-advantage': () => svg({ h: 300, title: 'Attacker busy 12 frames and defender stunned 16 frames after contact' },
    text(24, 44, 'From the moment of contact (60 fps)'),
    line(150, 70, 150, 230, { stroke: C.text, strokeDasharray: '5 7' }), text(150, 260, 'contact', { anchor: 'middle' }),
    text(136, 112, 'attacker', { anchor: 'end', fill: C.blue }), bar(150, 86, 40, [[312, 'busy 12 frames', C.blue]]),
    text(136, 188, 'defender', { anchor: 'end', fill: C.violet }), bar(150, 162, 40, [[416, 'stunned 16 frames', C.violet]]),
    rect(462, 80, 104, 70, { fill: C.green, opacity: 0.2 }), arrow(466, 140, 562, 140, 'green', { both: true }), text(514, 116, '+4', { anchor: 'middle', fill: C.green, weight: 800, size: 26 }),
    text(514, 260, '67 ms free', { anchor: 'middle', fill: C.green })),

  'animation-cancelling': () => svg({ h: 320, title: 'A press inside the cancel window skips the rest of recovery and starts the next attack' },
    text(30, 46, 'First attack'), bar(40, 62, 40, [[100, 'start', C.amber], [70, 'hit', C.coral], [90, 'recov.', C.blue]]),
    rect(300, 62, 200, 40, { fill: 'none', stroke: C.line, strokeWidth: 3, strokeDasharray: '7 6' }), text(400, 89, 'skipped', { anchor: 'middle', fill: C.dim }),
    line(230, 118, 300, 118, { stroke: C.green, strokeWidth: 8 }), text(215, 126, 'cancel window', { anchor: 'end', size: 20, fill: C.green }),
    arc('M300 108 C 310 140 300 160 300 188', 'green'), circle(300, 118, 9, { fill: C.text }), text(318, 144, 'press', { size: 20 }),
    text(30, 222, 'Next attack'), bar(300, 200, 40, [[100, 'start', C.amber], [70, 'hit', C.coral], [110, 'recov.', C.blue]]),
    arrow(40, 280, 600, 280, 'dim'), text(600, 308, 'time', { size: 20, anchor: 'end', fill: C.dim })),

  'blend-trees': () => {
    const A = [120, 290], B = [320, 60], Cc = [520, 290], w = [0.2, 0.5, 0.3];
    const p = [0, 1].map((k) => w[0] * A[k] + w[1] * B[k] + w[2] * Cc[k]);
    return svg({ h: 360, title: 'A blend space triangle with a sample point weighted 20, 50 and 30 percent' },
      polygon([A, B, Cc], { fill: C.panel, stroke: C.line, strokeWidth: 4 }),
      [[A, C.blue], [B, C.amber], [Cc, C.violet]].map(([v, col], i) => [line(p[0], p[1], v[0], v[1], { stroke: col, strokeWidth: 2 + w[i] * 12, opacity: 0.8 }), circle(v[0], v[1], 14, { fill: col })]),
      circle(p[0], p[1], 13, { fill: C.green }),
      text(120, 334, 'idle 20%', { anchor: 'middle', fill: C.blue }), text(346, 58, 'run forward 50%', { fill: C.amber }), text(520, 334, 'strafe 30%', { anchor: 'middle', fill: C.violet }),
      text(30, 100, 'green dot:', { size: 20 }), text(30, 128, 'current input', { size: 20 }));
  },

  'animation-layers': () => {
    const legs = (x, col, o) => [leg(x, 190, 40, 5, col, o), leg(x, 190, -30, -80, col, o)];
    const up = (x, col, o) => [torso(x, 190, col, o), arm(x, 190, 140, 170, col, o)];
    const faint = { opacity: 0.22 };
    return svg({ h: 320, title: 'Running legs plus a raised arm combine into one pose' },
      legs(100, C.blue), torso(100, 190, C.line, faint), up(300, C.amber), legs(300, C.line, faint), legs(520, C.blue), up(520, C.amber),
      text(200, 180, '+', { size: 44, anchor: 'middle' }), text(412, 180, '=', { size: 44, anchor: 'middle' }),
      text(100, 296, 'base: legs', { anchor: 'middle', fill: C.blue }), text(300, 296, 'upper: arm', { anchor: 'middle', fill: C.amber }), text(520, 296, 'combined', { anchor: 'middle' }),
      text(24, 46, 'A mask picks which bones each layer moves', { size: 20 }));
  },

  'root-motion': () => {
    const even = range(5, (i) => i / 4), lunge = [0, 0.04, 0.45, 0.93, 1];
    const row = (y, xs, col) => [ground(20, y, 600, 12), xs.map((u, i) => hero(70 + u * 480, y, { s: 1.3, fill: col, opacity: 0.3 + i * 0.175 }))];
    return svg({ h: 340, title: 'Code-driven movement is evenly spaced; root motion is uneven like the drawn lunge' },
      text(30, 46, 'In place: code moves it evenly', { fill: C.blue }), row(140, even, C.blue),
      text(30, 204, 'Root motion: animation moves it', { fill: C.amber }), row(298, lunge, C.amber),
      text(130, 250, 'windup', { size: 20 }), arrow(225, 245, 430, 245, 'amber'), text(520, 232, 'stop', { size: 20 }));
  },

  'inverse-kinematics': () => {
    const S = [150, 200], a = 150, b = 130;
    const solve = ([tx, ty]) => { const d = clamp(Math.hypot(tx - S[0], ty - S[1]), Math.abs(a - b), a + b); const base = Math.atan2(ty - S[1], tx - S[0]) - Math.acos((a * a + d * d - b * b) / (2 * a * d)); return [S, [S[0] + a * Math.cos(base), S[1] + a * Math.sin(base)], [tx, ty]]; };
    return svg({ h: 360, title: 'A two-bone arm solved for three targets' },
      [[[390, 130], C.blue], [[350, 270], C.amber], [[250, 210], C.violet]].map(([t, col]) => { const p = solve(t); return [poly(p, { stroke: col, strokeWidth: 9 }), circle(p[1][0], p[1][1], 9, { fill: col }), circle(t[0], t[1], 16, { fill: 'none', stroke: C.text, strokeWidth: 3 })]; }),
      circle(S[0], S[1], 15, { fill: C.text }), text(70, 250, 'shoulder', { anchor: 'middle' }), text(422, 136, 'target'), text(382, 276, 'target'),
      text(610, 340, 'elbow angle is solved', { size: 20, anchor: 'end', fill: C.dim }));
  },

  'springs': () => {
    const w = 12, f = { x: 60, y: 60, w: 540, h: 210 };
    const under = (t, z = 0.25) => { const wd = w * Math.sqrt(1 - z * z); return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + (z / Math.sqrt(1 - z * z)) * Math.sin(wd * t)); };
    const crit = (t) => 1 - Math.exp(-w * t) * (1 + w * t);
    const over = (t, z = 2.5) => { const s = Math.sqrt(z * z - 1), r1 = -w * (z - s), r2 = -w * (z + s); return 1 + (r2 * Math.exp(r1 * t) - r1 * Math.exp(r2 * t)) / (r1 - r2); };
    const P2 = (fn, o) => plot((u) => fn(u * 1.5), { ...f, ran: [0, 1.6], samples: 200, ...o });
    return svg({ h: 350, title: 'Under-damped, critically damped and over-damped springs' },
      axes({ ...f, xl: 'time', yl: 'position' }), line(60, 270 - 210 / 1.6, 600, 270 - 210 / 1.6, { stroke: C.line, strokeDasharray: '4 8' }),
      P2(under, { stroke: C.coral }), P2(crit, { stroke: C.green }), P2(over, { stroke: C.violet, strokeDasharray: '9 7' }),
      text(190, 70, 'under-damped', { fill: C.coral }), text(330, 200, 'critical (solid)', { fill: C.green }), text(330, 236, 'over-damped (dashed)', { fill: C.violet }),
      text(600, 130, 'target', { anchor: 'end', size: 20, fill: C.dim }));
  },

  'procedural-animation': () => {
    const headAt = (u) => [70 + 500 * u, 175 + 70 * Math.sin(u * Math.PI * 3)];
    const L = 27, pts = range(10, (i) => [70 - i * L, 175]);
    for (let s = 1; s <= 300; s++) { pts[0] = headAt(s / 300); for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i], d = Math.hypot(bx - ax, by - ay) || 1; pts[i] = [ax + ((bx - ax) / d) * L, ay + ((by - ay) / d) * L]; } }
    return svg({ h: 320, title: 'A chain of segments follows its head along a wavy path' },
      poly(range(101, (i) => headAt(i / 100)), { stroke: C.line, strokeDasharray: '4 9' }),
      pts.map(([x, y], i) => circle(x, y, 22 - i * 1.6, { fill: i ? C.violet : C.green })).reverse(),
      circle(pts[0][0] + 7, pts[0][1] - 5, 5, { fill: C.ink }), text(24, 46, 'Each part follows the one ahead'), text(610, 300, 'head path', { anchor: 'end', fill: C.dim }));
  },
};
