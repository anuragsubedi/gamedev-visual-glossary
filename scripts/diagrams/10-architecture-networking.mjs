import { C, svg, text, heading, rect, circle, line, path, polygon, arrow, box, hero, ground, range, rng, el } from './lib.mjs';

const cross = (x, y, r = 12) => line(x - r, y - r, x + r, y + r, { stroke: C.coral, strokeWidth: 6 }) + line(x + r, y - r, x - r, y + r, { stroke: C.coral, strokeWidth: 6 });
const dash = { strokeDasharray: '6 7' };

/** A small cave-like map that depends only on the seed. */
function map(ox, oy, seed) {
  const r = rng(seed), cols = 8, rows = 8, S = 22, out = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) out.push(rect(ox + x * S, oy + y * S, S - 2, S - 2, { rx: 2, fill: r() < 0.32 ? C.dim : C.panel2 }));
  const chest = [Math.floor(r() * cols), Math.floor(r() * rows)];
  out.push(circle(ox + chest[0] * S + 10, oy + chest[1] * S + 10, 9, { fill: C.amber }));
  return out.join('');
}

export default {
  'delta-time': () => {
    // Distance covered in one second on a slow and a fast machine.
    const row = (y, label, fps, px, col) => text(24, y + 8, label) + line(150, y, 600, y, { stroke: C.grid }) + rect(150, y - 9, px, 18, { fill: col, rx: 3 }) + hero(150 + px + 16, y + 14, { s: 0.7, fill: col }) + (fps ? '' : '');
    return svg({ h: 350, title: 'Without delta time a faster machine moves much further in one second; with it both move the same distance' },
      heading(24, 40, 'Per frame: move 2 px', { fill: C.coral }), row(78, '30 fps', 30, 30 * 2, C.coral), row(130, '144 fps', 144, 144 * 2, C.coral),
      line(24, 168, 616, 168), heading(24, 208, 'Per second: 200 px × dt', { fill: C.green }), row(248, '30 fps', 30, 200, C.green), row(300, '144 fps', 144, 200, C.green),
      text(616, 336, 'after 1 second', { anchor: 'end', fill: C.dim, size: 20 }));
  },
  'component-pattern': () => {
    const part = { move: ['Move', C.blue], health: ['Health', C.green], input: ['Input', C.amber], ai: ['AI', C.violet] };
    const ent = (x, name, parts, draw) => [heading(x + 90, 44, name, { anchor: 'middle' }), draw,
      parts.map((p, i) => box(x + 15, 150 + i * 56, 150, 46, part[p][0], { stroke: part[p][1], size: 22 }))];
    return svg({ h: 340, title: 'Player, enemy and crate are built from different sets of reusable parts' },
      ent(20, 'Player', ['input', 'move', 'health'], hero(110, 122, { s: 1.4, fill: C.blue })),
      ent(230, 'Enemy', ['ai', 'move', 'health'], hero(320, 122, { s: 1.4, fill: C.coral, face: -1 })),
      ent(440, 'Crate', ['health'], rect(502, 70, 56, 52, { fill: C.dim, rx: 3 })));
  },
  'entity-component-system': () => {
    const cols = ['Position', 'Velocity', 'Health'], rows = [['#1 player', [1, 1, 1]], ['#2 arrow', [1, 1, 0]], ['#3 tree', [1, 0, 1]], ['#4 bat', [1, 1, 1]]];
    return svg({ h: 370, title: 'A table of entities and their components; the movement system processes only rows with both position and velocity' },
      rect(168, 52, 236, 236, { fill: C.blue, opacity: 0.14 }),
      text(24, 40, 'entity', { fill: C.dim }), cols.map((c, i) => text(226 + i * 120, 40, c, { anchor: 'middle', weight: 700 })),
      rows.map(([name, has], j) => { const y = 90 + j * 56, move = has[0] && has[1];
        return [line(20, y - 30, 600, y - 30, { stroke: C.grid }), text(24, y + 7, name, { fill: move ? C.text : C.dim }),
          has.map((h, i) => (h ? circle(226 + i * 120, y, 13, { fill: move && i < 2 ? C.green : C.dim }) : line(216 + i * 120, y, 236 + i * 120, y, { stroke: C.line }))),
          move ? text(600, y + 7, 'moves', { anchor: 'end', fill: C.green, size: 20 }) : '']; }),
      text(322, 322, 'movement system reads these two', { anchor: 'middle', fill: C.blue }),
      text(322, 352, 'entity = an ID, components = data', { anchor: 'middle', fill: C.dim, size: 20 }));
  },
  'scenes-and-prefabs': () => {
    const bot = (x, y, s, fill) => hero(x, y, { s, fill }) + line(x, y - 42 * s, x, y - 58 * s, { stroke: fill }) + circle(x, y - 60 * s, 5 * s, { fill });
    return svg({ h: 350, title: 'One enemy prefab is placed three times; one copy overrides its colour and size' },
      rect(24, 70, 160, 200, { fill: C.panel, stroke: C.blue, strokeWidth: 3, rx: 12 }), heading(104, 52, 'Prefab', { anchor: 'middle', fill: C.blue }),
      bot(104, 190, 1.5, C.coral), text(104, 240, 'hp 30', { anchor: 'middle' }),
      arrow(196, 170, 262, 170, 'blue'), heading(290, 52, 'Instances in a level'),
      ground(270, 250, 350), bot(320, 250, 1.3, C.coral), bot(420, 250, 1.3, C.coral), bot(545, 250, 2.1, C.violet),
      text(370, 308, 'copies', { anchor: 'middle', fill: C.dim }), text(545, 308, 'override', { anchor: 'middle', fill: C.violet }), text(545, 334, 'hp 90', { anchor: 'middle', fill: C.violet }));
  },
  'events-and-observers': () => svg({ h: 340, title: 'The player announces one event and three independent listeners react to it' },
    hero(80, 205, { s: 1.6 }), text(80, 240, 'player', { anchor: 'middle', fill: C.blue }),
    box(170, 145, 160, 56, 'coin taken', { stroke: C.amber }), arrow(116, 173, 164, 173, 'amber'),
    [['score +1', 60, C.green], ['play sound', 173, C.violet], ['sparkle', 286, C.coral]].map(([s, y, col]) => arrow(336, 173, 424, y, 'dim') + box(432, y - 28, 184, 56, s, { stroke: col })),
    text(24, 46, 'announce once'), text(170, 300, 'sender knows no listeners', { fill: C.dim, size: 20 })),
  'data-driven-design': () => {
    const rows = [['slime', 20, 1, C.green], ['wolf', 45, 4, C.amber], ['golem', 120, 1, C.violet]];
    return svg({ h: 350, title: 'Rows in a data table become different enemies through the same code' },
      rect(20, 56, 280, 220, { fill: C.panel }), ['name', 'hp', 'speed'].map((h, i) => text([40, 160, 225][i], 92, h, { fill: C.dim, weight: 700 })),
      rows.map(([n, hp, sp, col], j) => { const y = 142 + j * 50; return text(40, y, n, { fill: col }) + text(160, y, String(hp)) + text(225, y, String(sp)); }),
      arrow(312, 166, 368, 166, 'blue'),
      ground(382, 240, 240), rows.map(([n, hp, sp, col], j) => { const x = [415, 480, 565][j], s = 0.6 + Math.sqrt(hp) / 8; return hero(x, 240, { s, fill: col }); }),
      text(20, 40, 'data file'), text(382, 40, 'same code'),
      text(320, 322, 'add an enemy by adding a row', { anchor: 'middle', fill: C.blue }));
  },
  'seeded-randomness': () => svg({ h: 320, title: 'The same seed builds an identical map twice; a different seed builds another' },
    [[24, 7, 'seed 7'], [232, 7, 'seed 7 again'], [440, 8, 'seed 8']].map(([x, s, label]) => heading(x, 50, label, { fill: s === 7 ? C.green : C.amber }) + map(x, 72, s)),
    text(200, 292, 'identical', { anchor: 'middle', fill: C.green }), text(528, 292, 'different', { anchor: 'middle', fill: C.amber })),
  'authoritative-server': () => svg({ h: 340, title: 'The server accepts a move input, computes the result, and rejects a claimed teleport' },
    heading(24, 44, 'Client'), heading(616, 44, 'Server', { anchor: 'end' }), line(150, 60, 150, 310), line(490, 60, 490, 310),
    arrow(162, 92, 478, 112, 'green'), text(320, 82, '"I pressed right"', { anchor: 'middle', fill: C.green }),
    arrow(478, 140, 162, 164, 'blue'), text(320, 192, '"you are at x = 5"', { anchor: 'middle', fill: C.blue }),
    arrow(162, 228, 430, 248, 'coral'), cross(458, 250), text(320, 220, '"I am at the goal"', { anchor: 'middle', fill: C.coral }),
    text(320, 302, 'rejected', { anchor: 'middle', fill: C.coral, weight: 700 }),
    hero(80, 140, { s: 1.1 }), rect(520, 100, 80, 120, { fill: C.panel2, stroke: C.dim, strokeWidth: 3 }), range(3, (i) => line(534, 125 + i * 30, 586, 125 + i * 30, { stroke: C.green }))),
  'client-prediction': () => {
    const track = (y, x, col, label) => line(150, y, 600, y, { stroke: C.grid }) + text(24, y - 6, label, { fill: col }) + hero(x, y, { s: 0.8, fill: col });
    return svg({ h: 380, title: 'With prediction the character moves at once on the key press; the server confirmation arrives a round trip later' },
      line(200, 56, 200, 300, { stroke: C.text, ...dash }), line(480, 56, 480, 300, { stroke: C.dim, ...dash }),
      text(200, 40, 'press', { anchor: 'middle' }), text(480, 40, 'reply', { anchor: 'middle', fill: C.dim }),
      track(110, 200, C.coral, 'waiting'), arrow(212, 90, 468, 90, 'coral'), hero(530, 110, { s: 0.8, fill: C.coral }), text(340, 138, 'nothing moves', { anchor: 'middle', fill: C.coral }),
      track(230, 200, C.green, 'predict'), range(3, (i) => hero(270 + i * 70, 230, { s: 0.8, fill: C.green, opacity: 0.45 + i * 0.15 })), text(340, 262, 'moves at once', { anchor: 'middle', fill: C.green }),
      arrow(200, 318, 480, 318, 'dim', { both: true }), text(340, 348, 'round trip, 100 ms', { anchor: 'middle', fill: C.dim }),
      text(492, 204, 'check, fix', { fill: C.dim, size: 20 }));
  },
  'entity-interpolation': () => {
    const snap = [[90, 't = 0'], [250, '100 ms'], [410, '200 ms']];
    return svg({ h: 320, title: 'The other player is drawn between two received snapshots, slightly in the past' },
      text(24, 44, 'server snapshots every 100 ms'), ground(24, 190, 590),
      snap.map(([x, s]) => hero(x, 190, { fill: C.dim, opacity: 0.45 }) + line(x, 196, x, 214, { stroke: C.dim }) + text(x, 240, s, { anchor: 'middle', fill: C.dim })),
      hero(330, 190, { fill: C.green }), arrow(262, 118, 398, 118, 'green'), text(330, 100, 'drawn here: 150 ms', { anchor: 'middle', fill: C.green }),
      line(490, 80, 490, 262, { stroke: C.amber, ...dash }), text(500, 100, 'now:', { fill: C.amber }), text(500, 128, '250 ms', { fill: C.amber }),
      arrow(488, 276, 334, 276, 'amber'), text(410, 306, '100 ms behind', { anchor: 'middle', fill: C.amber }));
  },
  'lag-compensation': () => {
    const panel = (y, label, col) => heading(24, y, label, { fill: col }) + ground(24, y + 90, 590, 14) + hero(70, y + 90, { s: 1.1 });
    const target = (x, y, o) => hero(x, y, { s: 1.1, fill: C.coral, face: -1, ...o });
    return svg({ h: 380, title: 'The server moves the target back to where the shooter saw it, so the shot counts' },
      panel(40, 'Shooter saw', C.blue), target(380, 130), line(90, 108, 368, 108, { stroke: C.amber, strokeWidth: 4 }), text(410, 80, 'aim: on target', { fill: C.amber }),
      line(24, 190, 616, 190),
      panel(230, 'Server, 100 ms later', C.green), target(530, 320, { opacity: 0.55 }), target(380, 320),
      arrow(516, 256, 396, 256, 'green'), text(456, 240, 'rewind', { anchor: 'middle', fill: C.green }),
      line(90, 298, 368, 298, { stroke: C.amber, strokeWidth: 4 }), text(230, 358, 'hit confirmed', { anchor: 'middle', fill: C.green, weight: 700 }), text(545, 358, 'target now', { anchor: 'middle', fill: C.dim, size: 20 }));
  },
  'lockstep-and-rollback': () => {
    const cell = (x, y, n, fill, o = {}) => rect(x, y, 58, 46, { fill, ...o }) + text(x + 29, y + 31, n, { anchor: 'middle', weight: 700, fill: fill === C.panel2 || fill === C.panel ? C.text : C.ink });
    const X = (i) => 40 + i * 64;
    return svg({ h: 380, title: 'Lockstep pauses until the remote input arrives; rollback guesses, then replays the frames when the guess was wrong' },
      heading(24, 40, 'Lockstep: wait'),
      cell(X(0), 60, '1', C.blue), cell(X(1), 60, '2', C.blue), range(3, (i) => cell(X(2 + i), 60, '…', C.panel, { stroke: C.coral, strokeWidth: 3 })), cell(X(5), 60, '3', C.blue), cell(X(6), 60, '4', C.blue),
      text(232, 134, 'frozen until input', { anchor: 'middle', fill: C.coral }), line(24, 158, 616, 158),
      heading(24, 196, 'Rollback: guess'),
      cell(X(0), 216, '1', C.blue), cell(X(1), 216, '2', C.blue), range(3, (i) => cell(X(2 + i), 216, String(3 + i), C.amber)), cell(X(5), 216, '6', C.blue),
      arrow(X(5) + 20, 204, X(2) + 34, 204, 'coral'), range(3, (i) => cell(X(2 + i), 288, String(3 + i), C.green)),
      arrow(X(4) + 66, 312, X(5) + 30, 270, 'green'),
      text(X(5) + 30, 196, 'wrong!', { anchor: 'middle', fill: C.coral }), text(232, 362, 're-run 3 to 5 with real input', { anchor: 'middle', fill: C.green }),
      text(440, 320, 'then go on', { fill: C.dim, size: 20 }));
  },
};
