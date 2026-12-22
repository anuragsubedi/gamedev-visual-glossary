import { C, svg, text, heading, rect, circle, line, path, poly, polygon, arrow, arc, plot, axes, hero, range, clamp, rng } from './lib.mjs';

const TAU = Math.PI * 2;
// Waveform: fn(t) in -1..1 drawn around a centre line.
const wave = (x, y, w, amp, fn, color, o = {}) => poly(range(281, (i) => [x + (w * i) / 280, y - amp * fn(i / 280)]), { stroke: color, strokeWidth: 2.5, ...o });
const env = (t, a, tau) => (t < a ? t / a : Math.exp(-(t - a) / tau));

export default {
  'sound-layering': () => {
    const r = rng(4), noise = range(281, () => r() * 2 - 1);
    const tr = (t) => env(t, 0.004, 0.015) * Math.sin(TAU * 60 * t);
    const body = (t) => 0.8 * env(t, 0.02, 0.12) * Math.sin(TAU * 26 * t);
    const tail = (t) => 0.35 * env(t, 0.1, 0.35) * noise[Math.round(t * 280)];
    const rows = [['transient', tr, C.coral], ['body', body, C.amber], ['tail', tail, C.violet], ['heard', (t) => clamp(tr(t) * 0.7 + body(t) * 0.7 + tail(t), -1, 1), C.blue]];
    return svg({ h: 370, title: 'Transient, body and tail layers adding up to one sound' },
      rows.map(([name, fn, col], i) => [text(24, 62 + i * 82, name, { fill: col }), wave(160, 55 + i * 82, 450, 34, fn, col)]),
      line(30, 260, 610, 260, { stroke: C.dim, strokeDasharray: '4 8' }));
  },
  'adsr-envelope': () => {
    const x0 = 60, base = 280, top = 80, sus = base - (base - top) * 0.55, a = 140, d = 240, off = 440, end = 580;
    return svg({ h: 360, title: 'ADSR envelope: attack, decay, sustain level and release' },
      line(x0, base, 610, base, { stroke: C.dim }), line(x0, base, x0, 60, { stroke: C.dim }), text(24, 44, 'volume', { fill: C.dim }),
      poly([[x0, base], [a, top], [d, sus], [off, sus], [end, base]]),
      [a, d, off].map((x) => line(x, top, x, base, { stroke: C.line, strokeDasharray: '4 8' })),
      text(100, 310, 'A', { anchor: 'middle', size: 26, weight: 700 }), text(190, 310, 'D', { anchor: 'middle', size: 26, weight: 700 }),
      text(340, 310, 'S (a level)', { anchor: 'middle', size: 26, weight: 700 }), text(510, 310, 'R', { anchor: 'middle', size: 26, weight: 700 }),
      arrow(x0, 334, off - 4, 334, 'amber', { both: true }), text(250, 354, 'key held', { anchor: 'middle', fill: C.amber, size: 20 }),
      text(450, 100, 'key released', { fill: C.dim, size: 20 }));
  },
  'sound-variation': () => {
    const burst = (x, y, amp, cycles, col) => wave(x, y, 78, amp, (t) => env(t, 0.03, 0.22) * Math.sin(TAU * cycles * t), col);
    const takes = [[2, 1, 0], [4, 0.72, 2], [1, 0.9, -2], [3, 0.65, 1], [2, 0.95, -1], [4, 0.8, 2]];
    return svg({ h: 340, title: 'Identical repeats compared with varied takes, volume and pitch' },
      heading(24, 44, 'Same file every time', { fill: C.coral }),
      range(6, (i) => [burst(30 + i * 100, 100, 36, 7, C.coral), text(69 + i * 100, 164, '1', { anchor: 'middle', fill: C.dim })]),
      line(24, 180, 616, 180), heading(24, 216, 'Vary take, volume, pitch', { fill: C.green }),
      takes.map(([n, v, st], i) => [burst(30 + i * 100, 268, 40 * v, 7 * 2 ** (st / 4), C.green), text(69 + i * 100, 326, String(n), { anchor: 'middle', fill: C.dim })]));
  },
  'distance-attenuation': () => {
    const f = { x: 70, y: 60, w: 530, h: 220 }, o = { ...f, dom: [0, 20], ran: [0, 1.05], samples: 200 };
    const inv = (d) => 1 / (1 + (Math.max(d, 1) - 1)), lin = (d) => 1 - (clamp(d, 1, 20) - 1) / 19, ex = (d) => Math.max(d, 1) ** -1.5;
    return svg({ h: 350, title: 'Linear, inverse and exponential distance curves with reference distance 1' },
      axes({ ...f, xl: 'distance', yl: 'volume' }),
      plot(lin, { ...o, stroke: C.green }), plot(inv, { ...o, stroke: C.amber }), plot(ex, { ...o, stroke: C.violet, strokeDasharray: '9 7' }),
      text(390, 122, 'solid green: linear', { fill: C.green, size: 20 }), text(390, 150, 'solid amber: inverse', { fill: C.amber, size: 20 }), text(390, 178, 'dashed: exponential', { fill: C.violet, size: 20 }),
      line(96, 66, 96, 280, { stroke: C.line, strokeDasharray: '3 8' }), text(150, 84, 'full volume up to 1', { fill: C.dim, size: 20 }), text(70, 308, '0', { fill: C.dim, size: 20 }), text(600, 70, '20 = max', { fill: C.dim, size: 20, anchor: 'end' }));
  },
  'panning-and-spatialisation': () => {
    const f = { x: 370, y: 90, w: 230, h: 170 }, o = { ...f, ran: [0, 1.15] };
    return svg({ h: 350, title: 'Path difference between the ears, and equal-power panning gains' },
      circle(130, 210, 52, { fill: C.panel2, stroke: C.dim, strokeWidth: 3 }), polygon([[118, 162], [130, 142], [142, 162]], { fill: C.dim }),
      circle(78, 210, 9), circle(182, 210, 9), circle(268, 100, 16, { fill: C.amber }),
      line(255, 112, 186, 202, { stroke: C.amber }), path('M253 98 L150 130 Q 80 150 78 198', { stroke: C.amber, strokeDasharray: '7 8', strokeWidth: 3 }),
      text(24, 44, 'Far ear: later, duller'), text(268, 74, 'source', { fill: C.amber, anchor: 'middle' }),
      text(78, 296, 'L', { anchor: 'middle' }), text(182, 296, 'R', { anchor: 'middle' }),
      line(330, 30, 330, 320), axes({ ...f }),
      plot((x) => Math.cos((x * Math.PI) / 2), { ...o, stroke: C.blue }), plot((x) => Math.sin((x * Math.PI) / 2), { ...o, stroke: C.green }),
      plot((x) => Math.cos((x * Math.PI) / 2) ** 2 + Math.sin((x * Math.PI) / 2) ** 2, { ...o, stroke: C.text, strokeDasharray: '6 8', strokeWidth: 3 }),
      text(486, 74, 'total power', { anchor: 'middle', size: 20 }), text(384, 140, 'L', { fill: C.blue }), text(572, 140, 'R', { fill: C.green }),
      text(370, 292, 'pan left', { size: 20, fill: C.dim }), text(600, 292, 'right', { size: 20, fill: C.dim, anchor: 'end' }));
  },
  'occlusion-and-obstruction': () => {
    const src = (x, y) => circle(x, y, 14, { fill: C.amber }), ear = (x, y) => hero(x, y + 20);
    const cross = (x, y) => line(x - 10, y - 10, x + 10, y + 10, { stroke: C.coral, strokeWidth: 6 }) + line(x + 10, y - 10, x - 10, y + 10, { stroke: C.coral, strokeWidth: 6 });
    return svg({ h: 340, title: 'A full wall blocks direct and echo paths; a pillar blocks only the direct path' },
      line(320, 30, 320, 310), heading(24, 44, 'Occlusion'), heading(344, 44, 'Obstruction'),
      rect(20, 70, 280, 200, { fill: 'none', stroke: C.line, strokeWidth: 4 }), rect(150, 70, 20, 200, { fill: C.dim, rx: 0 }),
      src(60, 190), ear(260, 190), line(78, 190, 138, 190, { stroke: C.amber }), cross(146, 190), poly([[66, 175], [110, 80], [142, 130]], { stroke: C.violet, strokeDasharray: '7 8' }), cross(150, 146),
      rect(340, 70, 280, 200, { fill: 'none', stroke: C.line, strokeWidth: 4 }), rect(468, 165, 24, 50, { fill: C.dim }),
      src(380, 190), ear(580, 190), line(398, 190, 450, 190, { stroke: C.amber }), cross(466, 190), poly([[386, 176], [480, 78], [574, 164]], { stroke: C.violet, strokeDasharray: '7 8' }),
      text(160, 306, 'all muffled', { anchor: 'middle', size: 20 }), text(480, 306, 'echoes get through', { anchor: 'middle', size: 20 }));
  },
  'reverb-zones': () => {
    const ir = (x, w, tau, seed, col) => { const r = rng(seed); return [line(x, 320, x + w, 320), line(x, 320, x, 262, { stroke: col, strokeWidth: 5 }), range(Math.floor(w / 7), (i) => { const t = (i + 2) * 7, h = 46 * Math.exp(-t / tau) * (0.45 + 0.55 * r()); return t < w && h > 2 ? line(x + t, 320, x + t, 320 - h, { stroke: col }) : ''; })]; };
    return svg({ h: 360, title: 'A small room with a short echo and a large cave with a long echo' },
      rect(30, 70, 170, 130, { fill: C.blue, opacity: 0.2 }), polygon([[260, 60], [380, 30], [560, 55], [610, 140], [560, 215], [400, 225], [260, 190]], { fill: C.violet, opacity: 0.22 }),
      rect(200, 118, 60, 40, { fill: C.panel2, rx: 0 }),
      text(115, 110, 'room', { anchor: 'middle', fill: C.blue }), text(440, 110, 'cave', { anchor: 'middle', fill: C.violet }), hero(230, 158, { s: 0.8 }), arrow(100, 160, 185, 148, 'text'),
      ir(30, 200, 25, 7, C.blue), ir(300, 310, 140, 8, C.violet),
      text(30, 350, 'short decay', { size: 20, fill: C.dim }), text(300, 350, 'long decay', { size: 20, fill: C.dim }), text(230, 232, 'echoes over time', { anchor: 'middle', size: 20, fill: C.dim }));
  },
  'buses-and-mixing': () => {
    const fader = (x, name, db, col) => { const y = 80 + -db * 9; return [rect(x - 4, 80, 8, 180, { fill: C.panel2, rx: 4 }), rect(x - 30, y - 9, 60, 18, { fill: col }), text(x, 296, name, { anchor: 'middle' }), text(x, 326, `${db} dB`, { anchor: 'middle', size: 20, fill: C.dim })]; };
    return svg({ h: 380, title: 'Music, effects and voice bus faders feeding a master fader' },
      fader(80, 'music', -6, C.violet), fader(210, 'effects', -3, C.amber), fader(340, 'voice', 0, C.green), fader(540, 'master', -3, C.blue),
      path('M80 66 V40 H470 V170 H502', { stroke: C.dim, strokeWidth: 3, markerEnd: 'url(#a-dim)' }), line(210, 66, 210, 40, { stroke: C.dim }), line(340, 66, 340, 40, { stroke: C.dim }),
      text(320, 362, 'music total: -6 + -3 = -9 dB', { anchor: 'middle' }));
  },
  'ducking': () => {
    const talk = (t) => (t > 0.25 && t < 0.62 ? 1 : 0);
    let y = 0; const gain = range(301, (i) => { const t = i / 300, target = talk(t), tau = target > y ? 0.02 : 0.09; y += (target - y) * (1 - Math.exp(-(1 / 300) / tau)); return 1 - 0.65 * y; });
    const r = rng(3), v = range(281, () => r() * 2 - 1);
    return svg({ h: 340, title: 'Music volume dips quickly while a voice line plays and recovers slowly' },
      text(24, 46, 'voice', { fill: C.green }), line(40, 110, 600, 110), wave(180, 110, 207, 36, (t) => v[Math.round(t * 280)] * Math.sin(Math.PI * t) ** 0.3, C.green),
      text(24, 176, 'music volume', { fill: C.violet }), line(40, 300, 600, 300, { stroke: C.dim }),
      poly(gain.map((g, i) => [40 + (560 * i) / 300, 300 - g * 90]), { stroke: C.violet }),
      line(180, 70, 180, 300, { stroke: C.line, strokeDasharray: '4 8' }), line(387, 70, 387, 300, { stroke: C.line, strokeDasharray: '4 8' }),
      text(192, 328, 'fast attack', { size: 20 }), text(400, 328, 'slow release', { size: 20 }), text(283, 250, 'ducked', { anchor: 'middle' }));
  },
  'loudness-and-headroom': () => {
    const r = rng(11), n = range(281, () => r());
    const spiky = (t) => { const i = Math.round(t * 280), hit = i % 56 === 14 || i % 56 === 15; return (hit ? 1 : 0.12 * n[i]) * (i % 2 ? 1 : -1); };
    const dense = (t) => { const i = Math.round(t * 280), v = i % 56 === 14 || i % 56 === 15 ? 1 : 0.55 + 0.4 * n[i]; return v * (i % 2 ? 1 : -1); };
    const panel = (x, fn, col, label) => [wave(x, 210, 260, 100, fn, col, { strokeWidth: 2 }), line(x, 110, x + 260, 110, { stroke: C.coral, strokeDasharray: '8 6' }), line(x, 310, x + 260, 310, { stroke: C.coral, strokeDasharray: '8 6' }), text(x + 130, 346, label, { anchor: 'middle', fill: col })];
    return svg({ h: 370, title: 'Two signals with equal peaks but very different loudness, below a headroom gap' },
      rect(30, 60, 580, 50, { fill: C.coral, opacity: 0.12, rx: 0 }), line(30, 60, 610, 60, { stroke: C.dim }),
      text(34, 44, 'digital maximum: 0 dB', { size: 20, fill: C.dim }), text(320, 94, 'headroom below maximum', { anchor: 'middle', size: 20 }),
      panel(40, spiky, C.blue, 'same peak, quiet'), panel(340, dense, C.amber, 'same peak, loud'));
  },
  'compression-and-limiting': () => {
    const f = { x: 90, y: 50, w: 400, h: 260 }, o = { ...f, dom: [-48, 0], ran: [-48, 0], samples: 192 };
    const comp = (ratio) => (x) => (x < -24 ? x : -24 + (x + 24) / ratio);
    return svg({ h: 370, title: 'Input against output level with a 4 to 1 compressor and a limiter above the threshold' },
      axes({ ...f, xl: 'input level', yl: 'output level' }),
      plot((x) => x, { ...o, stroke: C.line, strokeDasharray: '5 8' }), plot(comp(4), { ...o, stroke: C.green }), plot(comp(20), { ...o, stroke: C.coral }),
      line(290, 50, 290, 310, { stroke: C.dim, strokeDasharray: '3 9' }), text(290, 338, 'threshold', { anchor: 'middle', size: 20 }),
      text(503, 58, 'unchanged', { size: 20, fill: C.dim }), text(503, 122, '4 : 1', { fill: C.green }), text(503, 182, 'limiter', { fill: C.coral }));
  },
  'filters-and-frequency-masking': () => {
    const bell = (t, c, s) => Math.exp(-(((t - c) / s) ** 2));
    const panel = (x, notch) => { const o = { x, y: 80, w: 260, h: 190, ran: [0, 1.1] }; const music = (t) => 0.9 * bell(t, 0.45, 0.33) * (notch ? 1 - 0.75 * bell(t, 0.62, 0.11) : 1);
      return [line(x, 270, x + 260, 270, { stroke: C.dim }), plot(music, { ...o, stroke: C.violet }), plot((t) => 0.55 * bell(t, 0.62, 0.07), { ...o, stroke: C.amber }), text(x, 298, 'low', { size: 20, fill: C.dim }), text(x + 260, 298, 'high pitch', { size: 20, fill: C.dim, anchor: 'end' })]; };
    return svg({ h: 340, title: 'A warning sound hidden under music, then revealed by cutting a dip in the music' },
      heading(30, 48, 'Masked', { fill: C.coral }), heading(350, 48, 'Music dipped', { fill: C.green }), line(320, 30, 320, 310), panel(30, false), panel(350, true),
      text(30, 328, 'violet: music', { size: 20, fill: C.violet }), text(350, 328, 'amber: warning', { size: 20, fill: C.amber }));
  },
  'seamless-loops': () => {
    const bad = (x) => Math.sin(TAU * 2.3 * x + 0.2), good = (x) => Math.sin(TAU * 2 * x + 0.2);
    const two = (fn, y, col) => [wave(40, y, 280, 46, fn, col, { strokeWidth: 4 }), wave(320, y, 280, 46, fn, col, { strokeWidth: 4 })];
    const jy = (fn, t, y) => y - 46 * fn(t);
    return svg({ h: 340, title: 'A loop join with a jump that clicks and a join that matches' },
      line(320, 60, 320, 310, { stroke: C.dim, strokeDasharray: '5 8' }),
      text(24, 40, 'Ends do not match: click', { fill: C.coral }), two(bad, 115, C.coral), circle(320, (jy(bad, 1, 115) + jy(bad, 0, 115)) / 2, 36, { fill: 'none', stroke: C.text, strokeWidth: 3 }),
      line(320, jy(bad, 1, 115), 320, jy(bad, 0, 115), { stroke: C.text, strokeWidth: 4 }),
      text(24, 208, 'Height and slope match', { fill: C.green }), two(good, 265, C.green), text(320, 334, 'loop restarts here', { anchor: 'middle', size: 20, fill: C.dim }));
  },
  'ambient-beds-and-one-shots': () => {
    const r = rng(21); let t = 70; const shots = [];
    while (t < 570) { shots.push([t, r() * 2 - 1]); t += 45 + r() * 90; }
    return svg({ h: 340, title: 'A looping background bed with short sounds at irregular times and positions' },
      text(24, 40, 'one-shots', { fill: C.amber }), text(616, 40, 'up = left, down = right', { anchor: 'end', size: 20, fill: C.dim }),
      line(40, 140, 600, 140, { stroke: C.line, strokeDasharray: '4 8' }),
      shots.map(([x, p]) => [line(x, 140, x, 140 + p * 55, { stroke: C.amber }), circle(x, 140 + p * 55, 11, { fill: C.amber })]),
      text(24, 238, 'bed: one loop, repeating', { fill: C.blue }),
      range(3, (i) => [rect(40 + i * 188, 254, 182, 46, { fill: C.panel2 }), wave(46 + i * 188, 277, 170, 14, (u) => 0.6 * Math.sin(TAU * 9 * u) + 0.4 * Math.sin(TAU * 23 * u), C.blue)]),
      arrow(40, 322, 600, 322, 'dim'));
  },
  'synthesis-and-retro-sfx': () => {
    const rows = [
      ['sine', (p) => Math.sin(TAU * p), (n) => (n === 1 ? 1 : 0), C.blue],
      ['square', (p) => (p % 1 < 0.5 ? 1 : -1), (n) => (n % 2 ? 1 / n : 0), C.amber],
      ['saw', (p) => 2 * ((p + 0.5) % 1) - 1, (n) => 1 / n, C.green],
      ['triangle', (p) => (2 / Math.PI) * Math.asin(Math.sin(TAU * p)), (n) => (n % 2 ? 1 / n ** 2 : 0), C.violet]];
    return svg({ h: 380, title: 'Sine, square, saw and triangle waves with their harmonic strengths' },
      text(130, 38, 'wave', { fill: C.dim }), text(420, 38, 'harmonics 1 to 9', { fill: C.dim }),
      rows.map(([name, fn, amp, col], i) => { const y = 92 + i * 80; return [text(24, y + 8, name, { fill: col }), wave(130, y, 250, 24, (t) => fn(t * 3), col),
        line(420, y + 26, 610, y + 26), range(9, (k) => (amp(k + 1) ? rect(424 + k * 21, y + 26 - 54 * amp(k + 1), 13, Math.max(54 * amp(k + 1), 1), { fill: col, rx: 1 }) : ''))]; }));
  },
  'diegetic-and-non-diegetic-sound': () => svg({ h: 340, title: 'A radio inside the game world is diegetic; score and menu clicks reach only the player' },
    rect(24, 56, 400, 260, { fill: C.panel, stroke: C.blue, strokeWidth: 4 }), text(40, 92, 'game world', { fill: C.blue }),
    rect(70, 220, 90, 60, { fill: C.amber }), line(90, 220, 140, 180, { stroke: C.amber }), circle(95, 250, 14, { fill: C.ink }), text(115, 304, 'radio', { anchor: 'middle', size: 20 }),
    [30, 55, 80].map((d) => path(`M${160 + d} ${250 - d * 0.7} Q ${175 + d} 250 ${160 + d} ${250 + d * 0.5}`, { stroke: C.amber })),
    hero(350, 290, { s: 1.6 }), text(234, 140, 'character hears', { anchor: 'middle', size: 20 }),
    text(530, 112, 'score', { anchor: 'middle', fill: C.violet }), text(530, 140, 'menu click', { anchor: 'middle', fill: C.violet }),
    arrow(530, 158, 530, 218, 'violet'), circle(530, 262, 30, { fill: C.violet }), text(530, 320, 'player only', { anchor: 'middle' })),
  'audio-formats-and-latency': () => {
    const pcm = (48000 * 2 * 2 * 60) / 1e6;
    return svg({ h: 360, title: 'Memory per minute for PCM and ADPCM, and buffer delay at three buffer sizes' },
      heading(24, 44, 'One minute, stereo 48 kHz'),
      text(24, 86, 'PCM'), rect(130, 66, 360, 28, { fill: C.blue }), text(502, 88, `${pcm.toFixed(1)} MB`),
      text(24, 126, 'ADPCM'), rect(130, 106, 360 / 3.5, 28, { fill: C.green }), text(246, 128, `${(pcm / 3.5).toFixed(1)} MB`),
      line(24, 160, 616, 160), heading(24, 200, 'Buffer delay at 48 kHz'),
      [256, 512, 1024].map((n, i) => { const ms = (n / 48000) * 1000, y = 224 + i * 40; return [text(24, y + 22, String(n)), rect(130, y, ms * 16, 28, { fill: C.amber }), text(142 + ms * 16, y + 22, `${ms.toFixed(1)} ms`)]; }));
  },
};
