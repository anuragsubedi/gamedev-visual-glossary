import { C, svg, text, heading, rect, circle, line, path, poly, polygon, arrow, box, plot, axes, range, clamp, rng } from './lib.mjs';

// ---- Grid search shared by three diagrams ----
const key = (x, y) => `${x},${y}`;
const STEPS = [[1, 0], [0, 1], [0, -1], [-1, 0]];
/** Uniform-cost search; with a heuristic it is A*. Ties prefer the node that is further along. */
function search({ cols, rows, start, goal, walls = new Set(), cost = () => 1, h = () => 0 }) {
  const g = new Map([[key(...start), 0]]), from = new Map(), done = [];
  const open = [{ p: start, g: 0, f: h(...start) }];
  while (open.length) {
    open.sort((a, b) => a.f - b.f || b.g - a.g);
    const { p, g: gp } = open.shift(), k = key(...p);
    if (gp > g.get(k) || done.includes(k)) continue;
    done.push(k);
    if (goal && k === key(...goal)) break;
    for (const [dx, dy] of STEPS) {
      const x = p[0] + dx, y = p[1] + dy, nk = key(x, y);
      if (x < 0 || y < 0 || x >= cols || y >= rows || walls.has(nk)) continue;
      const ng = gp + cost(x, y);
      if (g.has(nk) && ng >= g.get(nk)) continue;
      g.set(nk, ng); from.set(nk, p); open.push({ p: [x, y], g: ng, f: ng + h(x, y) });
    }
  }
  const route = [];
  if (goal) for (let p = goal; p; p = from.get(key(...p))) route.unshift(p);
  return { g, done, route };
}
const CELL = 29, COLS = 10, ROWS = 8;
const cellRect = (ox, oy, x, y, o) => rect(ox + x * CELL, oy + y * CELL, CELL - 2, CELL - 2, { rx: 3, ...o });
const centre = (ox, oy, [x, y]) => [ox + x * CELL + CELL / 2 - 1, oy + y * CELL + CELL / 2 - 1];
function gridPanel(ox, oy, res, { walls = new Set(), mud = new Set(), start, goal }) {
  const out = [];
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const k = key(x, y);
    out.push(cellRect(ox, oy, x, y, { fill: walls.has(k) ? C.dim : mud.has(k) ? '#6b5330' : C.panel }));
    if (res.done.includes(k)) out.push(cellRect(ox, oy, x, y, { fill: C.blue, opacity: 0.3 }));
    if (mud.has(k)) out.push(circle(...centre(ox, oy, [x, y]), 3, { fill: C.amber }));
  }
  out.push(poly(res.route.map((p) => centre(ox, oy, p)), { stroke: C.green, strokeWidth: 5 }),
    circle(...centre(ox, oy, start), 10, { fill: C.text }), rect(centre(ox, oy, goal)[0] - 10, centre(ox, oy, goal)[1] - 10, 20, 20, { fill: C.coral, rx: 2 }));
  return out.join('');
}
const rectSet = (x0, x1, y0, y1) => new Set(range(x1 - x0 + 1, (i) => range(y1 - y0 + 1, (j) => key(x0 + i, y0 + j))).flat());

// ---- Steering (Reynolds model: force and speed are both truncated) ----
const trunc = ([x, y], m) => { const l = Math.hypot(x, y); return l > m ? [(x / l) * m, (y / l) * m] : [x, y]; };
function steer(slowRadius) {
  let p = [70, 280], v = [90, -150]; const target = [400, 200], pts = [p];
  for (let i = 0; i < 330; i++) {
    const to = [target[0] - p[0], target[1] - p[1]], d = Math.hypot(...to) || 1e-6;
    const speed = slowRadius ? Math.min(240, 240 * (d / slowRadius)) : 240;
    const desired = [(to[0] / d) * speed, (to[1] / d) * speed];
    const push = trunc([desired[0] - v[0], desired[1] - v[1]], 420 / 60); // force limit of 420 px/s² per step
    v = trunc([v[0] + push[0], v[1] + push[1]], 240);
    p = [p[0] + v[0] / 60, p[1] + v[1] / 60]; pts.push(p);
  }
  return pts;
}

// ---- Flocking (boids in a wrapping square) ----
function flock(steps) {
  const S = 270, r = rng(11);
  let b = range(34, () => { const a = r() * Math.PI * 2; return { x: r() * S, y: r() * S, vx: Math.cos(a) * 1.6, vy: Math.sin(a) * 1.6 }; });
  const wrap = (d) => d - S * Math.round(d / S);
  for (let s = 0; s < steps; s++) {
    b = b.map((me) => {
      let n = 0, cx = 0, cy = 0, ax = 0, ay = 0, sx = 0, sy = 0;
      for (const o of b) {
        if (o === me) continue;
        const dx = wrap(o.x - me.x), dy = wrap(o.y - me.y), d = Math.hypot(dx, dy);
        if (d > 70) continue;
        n++; cx += dx; cy += dy; ax += o.vx; ay += o.vy;
        if (d < 24) { sx -= dx / (d * d + 0.01); sy -= dy / (d * d + 0.01); }
      }
      let { vx, vy } = me;
      if (n) { vx += (cx / n) * 0.002 + (ax / n - vx) * 0.06 + sx * 0.9; vy += (cy / n) * 0.002 + (ay / n - vy) * 0.06 + sy * 0.9; }
      const l = Math.hypot(vx, vy) || 1; vx *= 1.6 / l; vy *= 1.6 / l;
      return { x: (me.x + vx + S) % S, y: (me.y + vy + S) % S, vx, vy };
    });
  }
  return { b, order: Math.hypot(b.reduce((a, o) => a + o.vx, 0), b.reduce((a, o) => a + o.vy, 0)) / (1.6 * b.length) };
}
const boid = (x, y, a, fill = C.blue) => polygon([[9, 0], [-7, 6], [-7, -6]].map(([px, py]) => [x + px * Math.cos(a) - py * Math.sin(a), y + px * Math.sin(a) + py * Math.cos(a)]), { fill });

export default {
  'utility-ai': () => {
    const f = { x: 36, y: 92, w: 260, h: 180 };
    const heal = (hp) => (1 - hp) ** 2, attack = (hp) => clamp(0.15 + 0.7 * hp), flee = (hp) => 1 / (1 + Math.exp(18 * (hp - 0.22)));
    const hp = 0.4, scores = [['heal', heal(hp), C.green], ['attack', attack(hp), C.coral], ['flee', flee(hp), C.violet]];
    const best = Math.max(...scores.map((s) => s[1]));
    return svg({ h: 340, title: 'Response curves turn health into a score for each action; the highest score wins' },
      text(24, 40, 'Curves score each action', { fill: C.text }), axes({ ...f, xl: 'health', yl: 'score' }),
      plot(heal, { ...f, stroke: C.green }), plot(attack, { ...f, stroke: C.coral }), plot(flee, { ...f, stroke: C.violet }),
      line(f.x + f.w * hp, f.y, f.x + f.w * hp, f.y + f.h, { stroke: C.text, strokeDasharray: '4 7' }), text(f.x + f.w * hp + 8, f.y - 12, '40%', { fill: C.text }),
      scores.map(([name, v, col], i) => [text(350, 122 + i * 66, name, { fill: col }), rect(440, 102 + i * 66, 110 * v, 28, { fill: col }),
        text(448 + 110 * v, 123 + i * 66, v.toFixed(2), { fill: C.text }),
        v === best ? text(440, 156 + i * 66, 'winner', { fill: col, weight: 700 }) : ''].join('')));
  },
  'goap': () => {
    // Actions have preconditions and an effect; the cheapest chain is found by searching forward.
    const acts = [['get axe', [], 'axe', 2], ['chop wood', ['axe'], 'wood', 3], ['gather twigs', [], 'wood', 8], ['light fire', ['wood'], 'fire', 1]];
    const plans = [];
    const walk = (have, plan, total) => {
      if (have.includes('fire')) return plans.push({ plan, total });
      for (const [name, needs, gives, c] of acts) if (!have.includes(gives) && needs.every((q) => have.includes(q))) walk([...have, gives], [...plan, [name, c]], total + c);
    };
    walk([], [], 0);
    const cheap = plans.sort((a, b) => a.total - b.total)[0], dear = plans.find((p) => p.plan.some(([n]) => n === 'gather twigs') && p.plan.length === 2);
    const row = (p, y, col) => { let x = 24; return p.plan.map(([name, c], i) => {
      const w = 150, out = box(x, y, w, 70, [name, `cost ${c}`], { size: 20, stroke: col }) + (i < p.plan.length - 1 ? arrow(x + w + 4, y + 35, x + w + 28, y + 35, 'dim') : '');
      x += w + 34; return out; }).join(''); };
    return svg({ h: 330, title: 'A planner compares two action chains that reach the goal and picks the cheaper one' },
      heading(24, 40, 'Goal: a lit fire'),
      text(24, 80, `chosen plan, total ${cheap.total}`, { fill: C.green }), row(cheap, 96, C.green),
      text(24, 216, `other plan, total ${dear.total}`, { fill: C.dim }), row(dear, 232, C.line));
  },
  'grid-search': () => {
    const mud = rectSet(3, 6, 2, 6), start = [0, 4], goal = [9, 4];
    const base = { cols: COLS, rows: ROWS, start, goal };
    const bfs = search(base), dij = search({ ...base, cost: (x, y) => (mud.has(key(x, y)) ? 5 : 1) });
    const price = (r) => r.route.slice(1).reduce((a, [x, y]) => a + (mud.has(key(x, y)) ? 5 : 1), 0);
    return svg({ h: 350, title: 'BFS walks straight through costly mud; Dijkstra goes around it' },
      heading(20, 40, 'BFS'), heading(330, 40, 'Dijkstra'),
      gridPanel(20, 58, bfs, { mud, start, goal }), gridPanel(330, 58, dij, { mud, start, goal }),
      text(20, 320, `${bfs.route.length - 1} steps, cost ${price(bfs)}`, { fill: C.coral }),
      text(330, 320, `${dij.route.length - 1} steps, cost ${price(dij)}`, { fill: C.green }),
      circle(30, 336, 4, { fill: C.amber }), text(44, 342, 'dot = mud, costs 5', { fill: C.dim, size: 20 }));
  },
  'a-star': () => {
    const walls = rectSet(5, 5, 1, 6), start = [1, 4], goal = [8, 4];
    const base = { cols: COLS, rows: ROWS, walls, start, goal };
    const a = search(base), b = search({ ...base, h: (x, y) => Math.abs(x - goal[0]) + Math.abs(y - goal[1]) });
    return svg({ h: 340, title: 'Dijkstra and A-star find equally short paths around a wall, but A-star examines fewer cells' },
      heading(20, 40, 'Dijkstra'), heading(330, 40, 'A*'),
      gridPanel(20, 58, a, { walls, start, goal }), gridPanel(330, 58, b, { walls, start, goal }),
      text(20, 320, `${a.done.length} cells examined`, { fill: C.coral }), text(330, 320, `${b.done.length} cells examined`, { fill: C.green }));
  },
  'navmesh': () => {
    const polys = [[[30, 70], [230, 70], [230, 300], [30, 300]], [[230, 70], [410, 70], [410, 140], [230, 140]],
      [[230, 230], [410, 230], [410, 300], [230, 300]], [[410, 70], [610, 70], [610, 300], [410, 300]]];
    const route = [[80, 260], [230, 140], [410, 140], [560, 120]];
    return svg({ h: 340, title: 'Walkable floor divided into four large convex polygons with a short path around an obstacle' },
      polys.map((p) => polygon(p, { fill: C.panel2, stroke: C.blue, strokeWidth: 3 })),
      rect(233, 143, 174, 84, { fill: C.bg, stroke: C.coral, strokeWidth: 3 }), text(320, 192, 'obstacle', { anchor: 'middle', fill: C.coral }),
      poly(route, { stroke: C.green, strokeWidth: 6 }), circle(80, 260, 12, { fill: C.text }), rect(549, 109, 22, 22, { fill: C.amber, rx: 2 }),
      [[130, 130, '1'], [320, 110, '2'], [320, 275, '3'], [510, 230, '4']].map(([x, y, s]) => text(x, y, s, { anchor: 'middle', size: 26, fill: C.blue, weight: 700 })),
      text(30, 44, 'walkable floor as 4 polygons'), text(30, 328, 'start', { fill: C.dim }), text(610, 328, 'goal', { anchor: 'end', fill: C.amber }));
  },
  'flow-field': () => {
    const cols = 15, rows = 7, S = 40, ox = 20, oy = 62, goal = [13, 3];
    const walls = new Set([...rectSet(5, 5, 0, 4), ...rectSet(9, 9, 2, 6)]);
    const { g } = search({ cols, rows, start: goal, walls });
    const mid = (x, y) => [ox + x * S + S / 2, oy + y * S + S / 2];
    const free = (x, y) => g.has(key(x, y));
    const dir = (x, y) => {
      let best = null, bv = g.get(key(x, y));
      for (const [dx, dy] of [...STEPS, [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        if (!free(x + dx, y + dy) || (dx && dy && (!free(x + dx, y) || !free(x, y + dy)))) continue;
        const v = g.get(key(x + dx, y + dy)) + (dx && dy ? 0.01 : 0);
        if (v < bv) { bv = v; best = [dx, dy]; }
      }
      return best;
    };
    const cells = [];
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      cells.push(rect(ox + x * S, oy + y * S, S - 2, S - 2, { fill: walls.has(key(x, y)) ? C.dim : C.panel, rx: 3 }));
      const d = !walls.has(key(x, y)) && dir(x, y);
      if (d) { const [cx, cy] = mid(x, y), a = Math.atan2(d[1], d[0]), c = Math.cos(a), s = Math.sin(a);
        cells.push(line(cx - 10 * c, cy - 10 * s, cx + 6 * c, cy + 6 * s, { stroke: C.blue, strokeWidth: 3 }),
          polygon([[cx + 13 * c, cy + 13 * s], [cx + 3 * c - 6 * s, cy + 3 * s + 6 * c], [cx + 3 * c + 6 * s, cy + 3 * s - 6 * c]], { fill: C.blue })); }
    }
    const trail = (p) => { const pts = [p]; for (let i = 0; i < 60 && key(...p) !== key(...goal); i++) { const d = dir(...p); p = [p[0] + d[0], p[1] + d[1]]; pts.push(p); } return pts.map((q) => mid(...q)); };
    return svg({ h: 390, title: 'Every cell stores an arrow toward the goal, and agents from different places just follow the arrows' },
      cells, [[0, 0], [1, 6], [7, 6]].map((s) => { const t = trail(s); return poly(t, { stroke: C.amber, strokeWidth: 4, opacity: 0.85 }) + circle(...t[0], 10, { fill: C.amber }); }),
      rect(mid(...goal)[0] - 12, mid(...goal)[1] - 12, 24, 24, { fill: C.coral, rx: 3 }),
      text(20, 40, 'one search, many followers'), text(20, 374, 'orange: agents', { fill: C.amber }), text(620, 374, 'red: goal', { anchor: 'end', fill: C.coral }));
  },
  'steering-behaviours': () => {
    const seek = steer(0), arrive = steer(160);
    return svg({ h: 390, title: 'Seek overshoots the target and swings back and forth; arrive slows down and stops on it' },
      circle(400, 200, 160, { fill: 'none', stroke: C.line, strokeDasharray: '4 9', strokeWidth: 2 }),
      poly(seek, { stroke: C.coral, strokeWidth: 4 }), text(486, 196, 'overshoot', { fill: C.coral }), poly(arrive, { stroke: C.green, strokeWidth: 5 }),
      circle(400, 200, 10, { fill: C.amber }), boid(70, 280, Math.atan2(-150, 90), C.text),
      arrow(70, 280, 118, 200, 'dim'), text(30, 184, 'velocity', { fill: C.dim }),
      text(24, 40, 'seek: full speed, overshoots', { fill: C.coral }), text(24, 72, 'arrive: slows, then stops', { fill: C.green }),
      text(400, 290, 'slowing circle', { anchor: 'middle', fill: C.dim }), text(400, 326, 'gold dot: target', { anchor: 'middle', fill: C.amber }));
  },
  'flocking': () => {
    const panel = (ox, steps, label, col) => { const { b, order } = flock(steps);
      return [rect(ox, 56, 290, 290, { fill: C.panel }), b.map((o) => boid(ox + 10 + o.x, 66 + o.y, Math.atan2(o.vy, o.vx), col)).join(''),
        text(ox, 40, label), text(ox, 376, `heading agreement ${order.toFixed(2)}`, { fill: col, size: 20 })].join(''); };
    return svg({ h: 390, title: 'Simulated boids: random headings at the start become one aligned group after 400 steps' },
      panel(20, 0, 'start: random', C.coral), panel(330, 400, 'after 400 steps', C.green));
  },
  'perception': () => {
    const eye = [90, 190], half = (30 * Math.PI) / 180, R = 330, wall = { x: 300, y0: 190, y1: 320 };
    const hit = (a) => { const c = Math.cos(a), s = Math.sin(a); let t = R; const tw = (wall.x - eye[0]) / c, y = eye[1] + s * tw; if (y >= wall.y0 && y <= wall.y1) t = Math.min(t, tw); return [eye[0] + c * t, eye[1] + s * t]; };
    const view = [eye, ...range(161, (i) => hit(-half + (2 * half * i) / 160))];
    const target = (x, y, col) => circle(x, y, 13, { fill: col });
    return svg({ h: 370, title: 'A view cone with a wall casting a blind area: one target is seen, one is hidden by the wall, one is behind the guard' },
      polygon(view, { fill: C.amber, opacity: 0.22 }), line(wall.x, wall.y0, wall.x, wall.y1, { stroke: C.dim, strokeWidth: 10 }),
      line(...eye, 370, 130, { stroke: C.green, strokeDasharray: '8 6' }), line(...eye, wall.x, 190 + (210 / 310) * 60, { stroke: C.coral, strokeDasharray: '8 6' }),
      circle(...eye, 18, { fill: C.blue }), arrow(108, 190, 150, 190, 'blue'),
      target(370, 130, C.green), target(400, 250, C.coral), target(40, 110, C.dim),
      text(392, 124, 'seen', { fill: C.green }), text(424, 258, 'behind wall', { fill: C.coral }), text(24, 76, 'out of cone', { fill: C.dim }),
      text(24, 236, 'guard', { fill: C.blue }), text(288, 318, 'wall', { anchor: 'end', fill: C.dim }), text(24, 40, 'range, then angle, then ray'));
  },
  'attack-tokens': () => {
    const c = [235, 195];
    const at = (deg, r) => [c[0] + r * Math.cos((deg * Math.PI) / 180), c[1] + r * Math.sin((deg * Math.PI) / 180)];
    return svg({ h: 370, title: 'Six enemies surround the player but only the two holding tokens attack; the rest wait further out' },
      circle(...c, 135, { fill: 'none', stroke: C.line, strokeDasharray: '5 9', strokeWidth: 2 }),
      circle(...c, 20, { fill: C.blue }),
      [200, 20].map((d) => circle(...at(d, 68), 16, { fill: C.coral }) + arrow(...at(d, 48), ...at(d, 27), 'coral') + rect(at(d, 68)[0] - 7, at(d, 68)[1] - 7, 14, 14, { fill: C.amber, rx: 2 })),
      [80, 140, 265, 320].map((d) => circle(...at(d, 135), 16, { fill: C.dim })),
      text(235, 240, 'player', { anchor: 'middle', fill: C.blue }),
      rect(430, 110, 20, 20, { fill: C.amber, rx: 2 }), text(462, 128, 'token held'), circle(440, 172, 12, { fill: C.coral }), text(462, 180, 'attacking'),
      circle(440, 224, 12, { fill: C.dim }), text(462, 232, 'waiting'), text(430, 290, '2 tokens', { fill: C.amber, size: 26, weight: 700 }));
  },
};
