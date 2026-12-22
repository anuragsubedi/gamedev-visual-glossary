import { C, svg, text, heading, rect, circle, line, path, poly, polygon, arrow, arc, box, plot, axes, hero, ground, range, lerp, clamp, rng, el, g } from './lib.mjs';

const cross = (x, y, r = 8, w = 5) => line(x - r, y - r, x + r, y + r, { stroke: C.coral, strokeWidth: w }) + line(x + r, y - r, x - r, y + r, { stroke: C.coral, strokeWidth: w });

// Pseudo-random distribution: chance on the n-th try since the last success is C*n. C = 0.08474 averages 25%.
const PRD_C = 0.08474;
const firstHit = (chance, max) => { let alive = 1; return range(max, (i) => { const p = Math.min(1, chance(i + 1)), hit = alive * p; alive -= hit; return hit; }); };

// Fire spread on a grid: 0 grass, 1 water, 2 burning, 3 ash. Wind blows east.
const fire = (steps) => {
  const W_ = 13, H = 14, r = rng(12);
  let m = range(H, (j) => range(W_, (i) => ((i === 6 && j > 1 && j < 11) ? 1 : 0)));
  m[6][2] = 2;
  for (let s = 0; s < steps; s++) {
    const n = m.map((row) => row.map((v) => (v === 2 ? 3 : v)));
    m.forEach((row, j) => row.forEach((v, i) => { if (v !== 2) return;
      for (const [dx, dy, p] of [[1, 0, 0.9], [-1, 0, 0.25], [0, 1, 0.5], [0, -1, 0.5]]) if (m[j + dy]?.[i + dx] === 0 && r() < p) n[j + dy][i + dx] = 2; }));
    m = n;
  }
  return m;
};

export default {
  'meaningful-choice': () => {
    const bars = (x, y, label, v, fill) => text(x, y + 16, label, { size: 20, fill: C.dim }) + rect(x + 80, y, 150, 18, { fill: C.panel2 }) + rect(x + 80, y, 150 * v, 18, { fill });
    const card = (x, y, name, a, b, fill) => [rect(x, y, 260, 110, { fill: C.panel }), text(x + 14, y + 32, name, { weight: 700 }), bars(x + 14, y + 46, 'power', a, fill), bars(x + 14, y + 74, 'speed', b, fill)];
    return svg({ h: 350, title: 'When one sword beats the other at everything there is no decision; when a hammer hits hard but slowly and a dagger is quick but weak, there is one' },
      line(320, 25, 320, 325), heading(30, 46, 'No choice', { fill: C.coral }), heading(350, 46, 'Real choice', { fill: C.green }),
      card(30, 66, 'Old sword', 0.4, 0.5, C.line), card(30, 196, 'New sword', 0.8, 0.8, C.blue), card(350, 66, 'Hammer', 0.95, 0.25, C.amber), card(350, 196, 'Dagger', 0.3, 0.95, C.violet),
      text(30, 334, 'always pick the new one', { size: 20 }), text(350, 334, 'depends on the enemy', { size: 20 }));
  },
  'flow-channel': () => {
    const X = (s) => 70 + s * 530, Y = (c) => 290 - c * 240;
    return svg({ h: 350, title: 'Chart of challenge against skill: above a broad band lies anxiety, below it boredom, and a good game path weaves up through the band' },
      polygon([[X(0), Y(0)], [X(0), Y(0.22)], [X(0.78), Y(1)], [X(1), Y(1)], [X(1), Y(0.78)], [X(0.22), Y(0)]], { fill: C.green, opacity: 0.18 }),
      axes({ x: 70, y: 50, w: 530, h: 240, xl: 'player skill', yl: 'challenge' }),
      poly(range(101, (i) => { const t = 0.05 + 0.9 * (i / 100), w = 0.045 * Math.sin((i / 100) * Math.PI * 6); return [X(t - w), Y(t + w)]; }), { stroke: C.amber }),
      text(150, 108, 'anxiety', { fill: C.coral, size: 26 }), text(440, 250, 'boredom', { fill: C.blue, size: 26 }), text(470, 76, 'flow zone', { fill: C.green, anchor: 'end' }));
  },
  'difficulty-curves': () => {
    const f = { x: 60, y: 60, w: 540, h: 230, dom: [0, 4], ran: [0, 1.1] };
    const diff = (t) => { const k = Math.min(3, Math.floor(t)), u = t - k; return 0.12 + 0.17 * k + (u < 0.75 ? 0.36 * (u / 0.75) : 0.36 - 0.76 * (u - 0.75)); };
    return svg({ h: 340, title: 'Difficulty rises in waves, each peak higher, with an easier stretch after each, while player skill climbs steadily' },
      axes({ x: 60, y: 60, w: 540, h: 230, xl: 'level', yl: '' }),
      plot((t) => 0.2 + 0.17 * t, { ...f, stroke: C.blue, strokeDasharray: '8 9' }), plot(diff, { ...f, samples: 320, stroke: C.amber }),
      text(24, 42, 'difficulty', { fill: C.amber }), text(200, 42, 'player skill (dashed)', { fill: C.blue }),
      [1, 2, 3, 4].map((k) => text(60 + k * 135 - 68, 318, String(k), { size: 20, anchor: 'middle', fill: C.dim })));
  },
  'feedback-loops': () => {
    const run = (step, a = 12, b = 10) => { const out = [[a, b]]; for (let i = 0; i < 14; i++) { [a, b] = step(a, b); out.push([a, b]); } return out; };
    const pos = run((a, b) => [a * 1.14, b * 1.1]), neg = run((a, b) => [a + 3 - 0.25 * (a - b - 1), b + 3 + 0.25 * (a - b - 1)], 26, 4);
    const panel = (x, d, max) => [axes({ x, y: 80, w: 250, h: 190, xl: 'turns' }), [0, 1].map((k) => poly(d.map((v, i) => [x + (i * 250) / 14, 270 - (v[k] / max) * 180]), { stroke: k ? C.violet : C.amber, strokeDasharray: k ? '9 7' : undefined }))];
    return svg({ h: 360, title: 'Two simulations of two players: with positive feedback the leader pulls further away; with negative feedback the trailing player catches up' },
      heading(40, 44, 'Positive: snowball', { fill: C.coral }), heading(360, 44, 'Negative: catch-up', { fill: C.green }),
      panel(40, pos, 80), panel(360, neg, 66), text(40, 342, 'solid: leader', { fill: C.amber }), text(360, 342, 'dashed: rival', { fill: C.violet }));
  },
  'economy-sources-and-sinks': () => {
    const run = (sink) => { let v = 0; return range(41, (i) => { const out = v; v = Math.max(0, v + 10 - sink(v, i)); return out; }); };
    const none = run(() => 0), sinks = run((v) => 0.12 * v);
    const pts = (d) => d.map((v, i) => [360 + i * 6, 280 - (v / 400) * 210]);
    return svg({ h: 350, title: 'Money flows from sources into the player wallet and out through sinks; without sinks the total grows without end, with them it levels off' },
      rect(70, 130, 160, 140, { fill: C.panel2 }), rect(78, 190, 144, 72, { fill: C.amber, rx: 3 }), text(150, 234, 'wallet', { anchor: 'middle', fill: C.ink, weight: 700 }),
      arrow(110, 70, 110, 122, 'green'), arrow(190, 70, 190, 122, 'green'), arrow(150, 278, 150, 312, 'coral'),
      text(150, 46, 'sources: quests, drops', { anchor: 'middle', fill: C.green, size: 20 }), text(150, 340, 'sinks: repairs, shop', { anchor: 'middle', fill: C.coral, size: 20 }),
      axes({ x: 360, y: 60, w: 250, h: 220, xl: 'time', yl: 'money held' }), poly(pts(none), { stroke: C.coral, strokeDasharray: '9 7' }), poly(pts(sinks), { stroke: C.green }),
      text(512, 110, 'no sinks', { fill: C.coral, anchor: 'end' }), text(600, 228, 'with sinks', { fill: C.green, anchor: 'end' }));
  },
  'xp-curves': () => {
    const f = { x: 80, y: 60, w: 510, h: 220, dom: [1, 60], ran: [0, 30000] };
    const rs = (L) => Math.floor(L + 300 * 2 ** (L / 7)) / 4; // RuneScape step from level L to L+1
    return svg({ h: 350, title: 'XP needed for each next level: a straight line, a squared curve and the exponential RuneScape curve, which starts lowest and ends far steepest' },
      axes({ x: 80, y: 60, w: 510, h: 220, xl: 'level (1 to 60)', yl: 'XP for next level' }),
      plot((L) => 150 * L, { ...f, stroke: C.blue }), plot((L) => 5 * L * L, { ...f, stroke: C.green, strokeDasharray: '10 7' }), plot(rs, { ...f, stroke: C.amber, strokeDasharray: '2 9', strokeWidth: 6 }),
      text(72, 68, '30k', { anchor: 'end', size: 20, fill: C.dim }), text(72, 286, '0', { anchor: 'end', size: 20, fill: C.dim }),
      text(560, 92, 'exponential', { fill: C.amber, anchor: 'end' }), text(470, 188, 'squared', { fill: C.green, anchor: 'end' }), text(590, 260, 'linear', { fill: C.blue, anchor: 'end' }));
  },
  'loot-tables': () => {
    const T = [[60, 'common 60', C.line], [30, 'rare 30', C.blue], [9, '', C.violet], [1, '', C.amber]]; let x = 40;
    const segs = T.map(([w, label, fill]) => { const s = rect(x, 70, w * 5.6, 50, { fill, rx: 3 }) + (label ? text(x + w * 2.8, 102, label, { anchor: 'middle', fill: fill === C.line ? C.text : C.ink, weight: 700 }) : ''); x += w * 5.6; return s; });
    return svg({ h: 370, title: 'A weighted loot bar with a random roll landing on it, and the chance of seeing a one percent item at least once rising with the number of drops' },
      segs, arrow(292, 40, 292, 66, 'text'), text(306, 50, 'roll = 45', { size: 20 }), text(40, 50, 'weights sum to 100', { size: 20, fill: C.dim }),
      text(490, 150, 'epic 9', { anchor: 'end', fill: C.violet }), text(600, 150, 'gold 1', { anchor: 'end', fill: C.amber }),
      axes({ x: 70, y: 190, w: 520, h: 130, xl: 'drops (0 to 300)' }), plot((n) => 1 - 0.99 ** n, { x: 70, y: 190, w: 520, h: 130, dom: [0, 300], stroke: C.amber }),
      circle(70 + 520 / 3, 320 - 130 * (1 - 0.99 ** 100), 7, { fill: C.text }), text(260, 280, '100 drops: only 63%'), text(70, 176, 'chance of at least one gold', { size: 20, fill: C.amber }));
  },
  'pity-and-pseudo-random-distribution': () => {
    const flat = firstHit(() => 0.25, 12), prd = firstHit((n) => PRD_C * n, 12);
    return svg({ h: 360, title: 'With a flat 25 percent chance long dry streaks happen; with pseudo-random distribution, averaging the same 25 percent, most successes arrive by the sixth try and none later than the twelfth' },
      text(24, 42, 'Which try succeeds first?'), rect(24, 62, 22, 18, { fill: 'none', stroke: C.coral, strokeWidth: 3 }), text(54, 78, 'flat 25%', { size: 20, fill: C.coral }), rect(190, 62, 22, 18, { fill: C.green }), text(220, 78, 'PRD, same average', { size: 20, fill: C.green }),
      line(40, 300, 620, 300, { stroke: C.dim }),
      range(12, (i) => [rect(48 + i * 48, 300 - flat[i] * 760, 18, flat[i] * 760, { fill: 'none', stroke: C.coral, strokeWidth: 3, rx: 1 }), rect(68 + i * 48, 300 - prd[i] * 760, 18, prd[i] * 760, { fill: C.green, rx: 1 }), text(67 + i * 48, 326, String(i + 1), { size: 20, anchor: 'middle', fill: C.dim })]),
      text(320, 352, 'try number since last success', { anchor: 'middle', size: 20, fill: C.dim }), text(610, 190, 'flat: 3% still', { anchor: 'end', size: 20, fill: C.coral }), text(610, 216, 'waiting after 12', { anchor: 'end', size: 20, fill: C.coral }));
  },
  'balance-and-counters': () => {
    const units = [[1, 3], [2, 5], [3, 7], [4, 9], [5, 11]];
    const X = (c) => 370 + c * 38, Y = (p) => 300 - p * 16;
    return svg({ h: 360, title: 'Left: three units that each beat one and lose to one. Right: power plotted against cost, where one unit far above the line is too strong' },
      line(320, 25, 320, 335), heading(24, 44, 'Counters'), heading(350, 44, 'Cost curve'),
      circle(160, 105, 30, { fill: C.coral }), rect(52, 235, 56, 56, { fill: C.blue }), polygon([[250, 230], [284, 292], [216, 292]], { fill: C.green }),
      arrow(134, 130, 90, 222, 'text'), arrow(120, 264, 204, 264, 'text'), arrow(235, 218, 184, 132, 'text'),
      text(198, 112, 'rock'), text(34, 322, 'scissors'), text(250, 322, 'paper', { anchor: 'middle' }), text(160, 204, 'beats', { anchor: 'middle', fill: C.dim }),
      axes({ x: 370, y: 92, w: 230, h: 208, xl: 'cost', yl: 'power' }), line(X(0), Y(1), X(5.6), Y(12.2), { stroke: C.dim, strokeDasharray: '6 8' }),
      units.map(([c, p]) => circle(X(c), Y(p), 9, { fill: C.blue })), polygon([[X(1), Y(10.5)], [X(1) + 11, Y(10.5) + 18], [X(1) - 11, Y(10.5) + 18]], { fill: C.coral }),
      text(X(1) + 20, Y(10.5) + 10, 'too strong', { fill: C.coral }));
  },
  'emergent-gameplay': () => {
    const col = [C.green, C.blue, C.amber, C.line];
    const snap = (x, s) => fire(s).map((row, j) => row.map((v, i) => [rect(x + i * 14.5, 70 + j * 14.5, 13.5, 13.5, { fill: col[v], rx: 2 }), v === 2 ? circle(x + i * 14.5 + 7, 70 + j * 14.5 + 7, 3, { fill: C.ink }) : '', v === 1 ? line(x + i * 14.5 + 2, 77 + j * 14.5, x + i * 14.5 + 11, 77 + j * 14.5, { stroke: C.ink, strokeWidth: 2 }) : '']));
    return svg({ h: 350, title: 'A simulation with three simple rules: fire spreads through grass, mostly downwind, and water stops it; the fire finds its own way around the river' },
      [0, 5, 14].map((s, k) => [snap(18 + k * 208, s), text(112 + k * 208, 48, ['spark', 'turn 5', 'turn 14'][k], { anchor: 'middle' })]),
      text(24, 304, 'green grass · blue river · amber fire · grey ash', { size: 20 }), text(24, 334, 'wind →  no one scripted this shape', { size: 20, fill: C.amber }));
  },
  'playtesting': () => {
    const r = rng(6), deaths = [[150, 2], [300, 3], [455, 17], [560, 2]];
    return svg({ h: 350, title: 'Where playtesters died along a level: a few scattered deaths, and a dense cluster at the third gap that shows the problem' },
      ground(20, 210, 110), ground(170, 210, 110), ground(320, 210, 80), ground(520, 210, 100), hero(55, 210),
      deaths.map(([x, n]) => range(n, () => cross(x + (r() - 0.5) * 34, 222 + r() * 45, 6, 3.5))),
      circle(460, 245, 62, { fill: 'none', stroke: C.amber, strokeWidth: 4, strokeDasharray: '8 7' }),
      text(24, 46, 'Each ✕ is one death'), text(460, 140, '17 die here', { anchor: 'middle', fill: C.amber }), arrow(460, 150, 460, 178, 'amber'),
      text(24, 336, 'watch quietly · note · fix · test again', { size: 22 }));
  },
  'dark-patterns': () => {
    const row = (y, kind, bad1, bad2, good1, good2) => [text(24, y - 8, kind, { size: 20, fill: C.dim }),
      rect(24, y, 285, 66, { fill: C.panel, stroke: C.coral, strokeWidth: 2 }), cross(46, y + 33), text(68, y + 28, bad1, { size: 20 }), text(68, y + 54, bad2, { size: 20 }),
      rect(331, y, 285, 66, { fill: C.panel, stroke: C.green, strokeWidth: 2 }), path(`M${343} ${y + 34}l7 8l13 -17`, { stroke: C.green, strokeWidth: 5 }), text(375, y + 28, good1, { size: 20 }), text(375, y + 54, good2, { size: 20 })];
    return svg({ h: 370, title: 'Three dark patterns beside fair alternatives: withering crops against crops that wait, hidden gem prices against clear prices, and required friend requests against optional gifts' },
      heading(24, 34, 'Dark', { fill: C.coral }), heading(331, 34, 'Fair', { fill: C.green }),
      row(78, 'Time', 'Crops die unless', 'you return in 2 h', 'Crops wait', 'until you return'),
      row(184, 'Money', '“80 gems”, real', 'price hidden', 'Price shown', 'in real money'),
      row(290, 'Social', 'Ask 5 friends', 'or stay stuck', 'Gifts welcome,', 'never required'));
  },
};
