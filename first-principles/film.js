// First Principles Thinking: pure function of time. window.seek(t) paints frame t (see lib/motion.js).
// Timing is in beats (u) at 96 bpm; docs/shotlist.md is the approved plan this file follows.
import * as M from './lib/motion.js';

const { W, H, E, prog, lerp, clamp, springU, SPRING, wobble, bump, kf, font, layout, glyph, text, fill, rrect, hash01, noise1, zoomAbout } = M;

const C = { ink: '#0E1116', paper: '#F2EDE4', amber: '#FFB020', mute: '#9AA3B2', dim: '#3A4150', panel: '#1A202B' };
const DISPLAY = 'Display', UI = 'UI';

// Every visual accent: [beat, label, sfx, opts].
const HITS = [
  [0, 'hook', 'impact'],
  [2.5, 'line 1', 'tick'], [4.5, 'line 2', 'tick'], [6.2, 'line 3', 'tick'], [7.2, 'line 4', 'tick'],
  [7.6, 'fail', 'thud'],
  [8.5, 'square in', 'pop', { pitch: 'A5' }],
  [10.5, 'b1', 'tick'], [11.8, 'b2', 'tick'], [12.9, 'b3', 'tick'], [13.9, 'b4', 'tick'],
  [14.2, 'fail 2', 'thud'],
  [12, 'riser to drop', 'riser', { len: 2.5 }],
  [16, 'the solve', 'impact'],
  [18, 's1', 'tick'], [20, 's2', 'tick'], [22, 's3', 'tick'], [24, 's4', 'tick'],
  [26, 'solved', 'bell', { pitch: 'D6' }],
  [28, 'FIRST', 'pop', { pitch: 'A5' }], [30, 'PRINCIPLES', 'pop', { pitch: 'D6' }], [32, 'THINKING', 'pop', { pitch: 'F#6' }],
  [34, 'rule', 'thud'],
  [40, 'def 1', 'tick'], [46, 'crack', 'click'], [50, 'rebuild', 'bell', { pitch: 'A5' }],
  [56, 'stamp', 'click'], [58, 'stamp', 'click'], [60, 'stamp', 'click'], [62, 'stamp', 'click'],
  [64, 'crash', 'crash', { len: 0.8 }],
  [71, 'tweak', 'pop', { pitch: 'F#5' }],
  [78, 'rebuild whoosh', 'whoosh', { len: 0.5 }], [82, 'rebuilt', 'thud'], [90, 'row pulse', 'bell', { pitch: 'A5' }], [94, 'labels', 'pop', { pitch: 'D6' }],
  [102, 'push', 'whoosh', { len: 0.5 }],
  [104, 'base', 'thud'], [108, 'plate', 'tick'], [110, 'plate', 'tick'], [112, 'plate', 'tick'],
  [120, 'weight', 'thud'], [124, 'collapse', 'whoosh', { len: 0.5 }],
  [132, 'count', 'tick'], [134, 'count', 'tick'], [136, 'count', 'tick'], [138, 'count', 'tick'], [140, 'count', 'tick'], [142, 'count', 'tick'], [144, 'count', 'tick'],
  [148, 'gap', 'thud'], [152, 'opportunity', 'bell', { pitch: 'D6' }],
  [156, 'to S', 'whoosh', { len: 0.4 }],
  [160, 'S', 'blip', { pitch: 'D5' }], [168, 'P', 'blip', { pitch: 'F#5' }], [176, 'A', 'blip', { pitch: 'A5' }], [184, 'D', 'blip', { pitch: 'D6' }], [192, 'E', 'blip', { pitch: 'F#6' }],
  [177.5, 'stamp', 'click'], [179, 'stamp', 'click'], [180.5, 'stamp', 'click'], [182, 'stamp', 'click'],
  [197.5, 'to dots', 'whoosh', { len: 0.5 }],
  [200, 'dots', 'impact'],
  [208, 'riser to end', 'riser', { len: 2.5 }],
  [212, 'end card', 'impact'], [212.5, 'end bell', 'bell', { pitch: 'D6' }],
];

// ------------------------------------------------------------------ helpers
const CX = 1230, CY = 560, S = 170;                   // the nine-dot grid
const dotPos = (c, r) => [CX + (c - 1) * S, CY + (r - 1) * S];
const PATH_A = [[0, 0], [2, 0], [2, 2], [0, 2], [0, 1]];    // fails: misses the centre
const PATH_B = [[0, 0], [2, 2], [2, 0], [0, 2], [0, 0]];    // fails faster
const PATH_SOL = [[0, 0], [3, 0], [0, 3], [0, 0], [2, 2]];  // the solve: leaves the square
const pts = (P) => P.map(([c, r]) => dotPos(c, r));

// Draw a polyline drawn p segments long; returns the head point.
function drawPath(ctx, P, p, color, lw) {
  if (p <= 0) return null;
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(P[0][0], P[0][1]);
  let head = P[0];
  for (let i = 0; i < P.length - 1; i++) {
    const t = clamp(p - i);
    if (t <= 0) break;
    head = [lerp(P[i][0], P[i + 1][0], t), lerp(P[i][1], P[i + 1][1], t)];
    ctx.lineTo(head[0], head[1]);
  }
  ctx.stroke(); ctx.restore();
  return head;
}
// Is grid dot (c,r) already passed by a path drawn p segments long?
function lit(P, p, c, r) {
  for (let i = 0; i < P.length - 1; i++) {
    const [ax, ay] = P[i], [bx, by] = P[i + 1];
    const dx = bx - ax, dy = by - ay, ex = c - ax, ey = r - ay;
    if (Math.abs(dx * ey - dy * ex) > 1e-6) continue;
    const t = (dx * ex + dy * ey) / (dx * dx + dy * dy);
    if (t < -1e-6 || t > 1 + 1e-6) continue;
    if (p >= i + t - 1e-6) return true;
  }
  return false;
}
function pen(ctx, head, color = C.paper) {
  if (!head) return;
  ctx.save(); ctx.fillStyle = color; ctx.beginPath(); ctx.arc(head[0], head[1], 12, 0, M.TAU); ctx.fill();
  ctx.strokeStyle = C.ink; ctx.lineWidth = 4; ctx.stroke(); ctx.restore();
}
function dots(ctx, u, { P = null, p = 0, scale = 1, shakeAmp = 0, litColor = C.amber, u0 = -1.5, sx = 0, sy = 0 } = {}) {
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
    const k = springU(u, u0 + (r * 3 + c) * 0.08, SPRING.bouncy) * scale;
    if (k <= 0) continue;
    let [x, y] = dotPos(c, r);
    x += sx + Math.sin(u * 37 + c * 2.1) * shakeAmp; y += sy + Math.cos(u * 41 + r * 1.7) * shakeAmp;
    const on = P && lit(P, p, c, r);
    ctx.fillStyle = on ? litColor : C.paper;
    ctx.beginPath(); ctx.arc(x, y, 16 * k * (on ? 1.15 : 1), 0, M.TAU); ctx.fill();
  }
}

let CU = 0;   // the current beat, set once per frame in draw()
// Text that rises out of a clip band, glyph by glyph. o.exit=[a,b] drops it back out.
function rise(ctx, str, x, base, size, u0, o = {}) {
  const { weight = 700, fam = DISPLAY, color = C.paper, hi = [], hiColor = C.amber, per = 0.035, align = 'left', exit = null, spr = SPRING.bouncy, track = -0.015, gfx = null, clip = true } = o;
  const u = CU;
  const f = font(size, weight, fam), tr = track * size;
  const L = layout(ctx, str, f, tr);
  const x0 = align === 'center' ? x - L.width / 2 : align === 'right' ? x - L.width : x;
  const hiSet = new Set(hi.map((w) => w.toLowerCase()));
  const words = str.split(' ').map((w) => w.toLowerCase().replace(/[^a-z0-9']/g, ''));
  let wi = 0;
  const ex = exit ? E.inCubic(prog(0, 0, 1)) : 0; void ex;
  ctx.save();
  if (clip) { ctx.beginPath(); ctx.rect(x0 - 40, base - size * 1.2, L.width + 80, size * 1.2 + size * 0.38); ctx.clip(); }
  L.glyphs.forEach((g, j) => {
    if (g.ch === ' ') { wi++; return; }
    const k = springU(u, u0 + j * per * 0.5, spr);
    if (k <= 0) return;
    const out = exit ? E.inCubic(prog(u, exit[0] + j * 0.012, exit[1] + j * 0.012)) : 0;
    if (out >= 1) return;
    let dx = 0, dy = (1 - k) * size * 1.0 + out * size * 1.3, rot = 0, col = hiSet.has(words[wi]) ? hiColor : color;
    if (gfx) { const r = gfx(g, j, wi); if (r) { dx += r.dx || 0; dy += r.dy || 0; rot = r.rot || 0; col = r.color || col; } }
    glyph(ctx, g.ch, x0 + g.cx + dx, base + dy, f, col, 1, 1, rot);
  });
  ctx.restore();
}

// ------------------------------------------------------------------ S1-S3: the puzzle  (u 0..28)
function scenePuzzle(ctx, u) {
  if (u > 34) return;
  const left = 130;
  // text, three beats of copy
  rise(ctx, 'Connect all 9 dots.', left, 400, 80, -1.2, { exit: [7.3, 8] });
  rise(ctx, '4 straight lines.', left, 510, 80, -0.9, { exit: [7.4, 8.1] });
  rise(ctx, 'Pen never lifts.', left, 620, 80, -0.6, { exit: [7.5, 8.2] });
  rise(ctx, 'Most people', left, 420, 96, 8.4, { exit: [15.2, 15.9] });
  rise(ctx, 'never leave', left, 540, 96, 8.6, { exit: [15.3, 16] });
  rise(ctx, 'the square.', left, 660, 96, 8.8, { hi: ['square'], exit: [15.4, 16.1] });
  rise(ctx, 'The square', left, 400, 112, 16.3, { exit: [27, 27.7] });
  rise(ctx, 'was an', left, 525, 112, 16.5, { exit: [27.1, 27.8] });
  rise(ctx, 'assumption.', left, 655, 112, 16.7, { hi: ['assumption'], exit: [27.2, 27.9] });

  // attempts
  const retA = E.inCubic(prog(u, 7.5, 8.3)), retB = E.inCubic(prog(u, 14.3, 15.3));
  const pA = kf(u, [[1.5, 0], [2.5, 1], [3, 1], [4.5, 2], [5, 2], [6.2, 3], [6.5, 3], [7.2, 4]], E.inOutSine) * (1 - retA);
  const pB = kf(u, [[9.5, 0], [10.5, 1], [11, 1], [11.8, 2], [12.1, 2], [12.9, 3], [13.1, 3], [13.9, 4]], E.inOutSine) * (1 - retB);
  const pS = kf(u, [[16, 0], [18, 1], [18.3, 1], [20, 2], [20.3, 2], [22, 3], [22.3, 3], [24, 4]], E.inOutSine);
  const shakeA = 4 * bump(u, 7.6, 0.8), shakeB = 4 * bump(u, 14.4, 0.8);
  const zigMorph = E.inOutCubic(prog(u, 29.5, 33));

  // the square outline
  if (u >= 8.5 && u < 18.2) {
    const k = springU(u, 8.5, SPRING.snappy);
    const out = u >= 16 ? E.inCubic(prog(u, 16, 18)) : 0;
    const s = lerp(1.35, 1, k) * (1 + out * 0.6);
    const pad = 80, x0 = CX - S - pad, y0 = CY - S - pad, w = 2 * S + 2 * pad, h = 2 * S + 2 * pad;
    ctx.save(); ctx.globalAlpha = (1 - out) * clamp(k * 2);
    zoomAbout(ctx, s, CX, CY);
    ctx.strokeStyle = C.amber; ctx.lineWidth = 4 + 5 * bump(u, 13.5, 1.8); ctx.setLineDash([16, 12]);
    rrect(ctx, x0, y0, w, h, 14); ctx.stroke(); ctx.restore();
  }

  const dotsOut = u >= 28 ? E.inBack(prog(u, 28, 29.6), 1.2) : 0;
  const mainP = u < 8.5 ? pA : u < 16 ? pB : pS;
  const mainP2 = u < 8.5 ? PATH_A : u < 16 ? PATH_B : PATH_SOL;
  if (dotsOut < 1) dots(ctx, u, { P: mainP2, p: mainP, scale: 1 - dotsOut, shakeAmp: u < 8.5 ? shakeA : u < 16 ? shakeB : 0 });

  if (u < 16) {
    const A = u < 8.5 ? pts(PATH_A) : pts(PATH_B);
    const p = u < 8.5 ? pA : pB;
    const sh = u < 8.5 ? shakeA : shakeB;
    ctx.save(); ctx.translate(Math.sin(u * 55) * sh, 0);
    const head = drawPath(ctx, A, p, '#C9CFDA', 7);
    if (p > 0) pen(ctx, head);
    ctx.restore();
  } else if (u < 28) {
    const head = drawPath(ctx, pts(PATH_SOL), pS, C.amber, 10);
    if (pS > 0 && pS < 3.99) pen(ctx, head, C.amber);
  }
  void zigMorph;
}

// ------------------------------------------------------------------ S4: title, and the zigzag becomes the rule (u 28..40)
const RULE_Y = (u) => kf(u, [[34, 800], [38.5, 800], [40, 900]], E.inOutCubic);
function sceneTitle(ctx, u) {
  if (u < 28 || u > 56) return;
  const left = 130;
  if (u < 40) {
    const ex = (a) => [a, a + 0.8];
    rise(ctx, 'FIRST', left, 330, 170, 28.2, { exit: ex(38.3), per: 0.06 });
    rise(ctx, 'PRINCIPLES', left, 510, 170, 30.2, { exit: ex(38.45), per: 0.06 });
    rise(ctx, 'THINKING', left, 690, 170, 32.2, { exit: ex(38.6), per: 0.06, hi: ['thinking'] });
  }
  // the zigzag morphs into a horizontal rule
  const m = E.inOutCubic(prog(u, 29.5, 33));
  const sol = pts(PATH_SOL);
  const y = RULE_Y(u);
  const line = [0, 0.25, 0.5, 0.75, 1].map((q) => [130 + q * 1660, y]);
  if (u < 54.4) {
    const P = sol.map((p, i) => [lerp(p[0], line[i][0], m), lerp(p[1], y, m)]);
    drawPath(ctx, P, 4, C.amber, lerp(10, 8, m));
  }
}

// ------------------------------------------------------------------ S5: the definition (u 40..56)
function sceneDefinition(ctx, u) {
  if (u < 40 || u > 56) return;
  const left = 130;
  const cr = (u0, a, b) => E.inCubic(prog(u, u0, u0 + 1)) * 0 + (u >= a ? E.inCubic(prog(u, a, b)) : 0);
  void cr;
  // crack: the word "assumptions" breaks apart on beat 46
  const crack = (g, j, wi) => {
    if (wi !== 2) return null;
    const k = E.outCubic(prog(u, 46, 47.2));
    const hh = hash01(j, 7) - 0.5;
    return { dy: k * (8 + 16 * hash01(j, 3)), dx: k * hh * 6, rot: k * hh * 0.35, color: k > 0.05 ? C.mute : undefined };
  };
  rise(ctx, 'Find the assumptions', left, 290, 124, 40, { hi: ['assumptions'], gfx: crack, exit: [54, 54.7], clip: false });
  rise(ctx, "you didn't know you were making.", left, 425, 94, 41.5, { weight: 700, exit: [54.1, 54.9], clip: false });
  rise(ctx, 'Rebuild from', left, 690, 124, 50, { exit: [54.2, 55], spr: SPRING.wobbly });
  rise(ctx, 'what is actually true.', left, 830, 124, 50.8, { hi: ['true'], exit: [54.3, 55.1], spr: SPRING.wobbly });
}

// ------------------------------------------------------------------ S6-S7: two paths (u 54..104)
const BLK = 70, GAP = 8;
const TOWER = []; for (let j = 0; j < 16; j++) TOWER.push([1440 - (4 * (BLK + GAP) - GAP) / 2 + (j % 4) * (BLK + GAP), 700 - (Math.floor(j / 4) + 1) * (BLK + GAP) + GAP]);
const AMBER_IDS = [0, 3, 5, 10, 12, 15];
const ORDER = [...AMBER_IDS, ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15].filter((i) => !AMBER_IDS.includes(i))];
const PYR_ROWS = [6, 5, 3, 2];
const PYR = []; PYR_ROWS.forEach((n, r) => { const w = n * (BLK + GAP) - GAP; for (let i = 0; i < n; i++) PYR.push([1440 - w / 2 + i * (BLK + GAP), 770 - (r + 1) * (BLK + GAP) + GAP]); });
const SCATTER = TOWER.map((_, j) => [1050 + hash01(j, 11) * 740, 700 + (hash01(j, 5) - 0.5) * 10, (hash01(j, 9) - 0.5) * 1.2]);
// block j -> its slot in the rebuilt pyramid
const SLOT = {}; ORDER.forEach((id, k) => { SLOT[id] = k; });
function blockColor(j) { return AMBER_IDS.includes(j) ? C.amber : '#4B5567'; }

function sceneSplit(ctx, u) {
  if (u < 54 || u > 106) return;
  // everything on the left slides away, and the right blocks push toward the foundation, from u98
  const push = E.inCubic(prog(u, 98.5, 103.5));
  const leftOff = -push * 1100;
  // divider: horizontal rule rotates into a vertical split
  const dm = E.inOutCubic(prog(u, 54.4, 57.5));
  const dOut = E.inCubic(prog(u, 98, 100));
  if (dOut < 1) {
    const cx = 960, cy = lerp(900, 540, dm), a = dm * Math.PI / 2, len = lerp(1660, 880, dm) * (1 - dOut);
    ctx.save(); ctx.strokeStyle = C.amber; ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx - Math.cos(a) * len / 2, cy - Math.sin(a) * len / 2); ctx.lineTo(cx + Math.cos(a) * len / 2, cy + Math.sin(a) * len / 2); ctx.stroke(); ctx.restore();
  }
  // left side
  ctx.save(); ctx.translate(leftOff, 0);
  rise(ctx, 'Reasoning by analogy', 130, 170, 60, 57.4, { color: C.paper });
  for (let i = 0; i < 12; i++) {
    const u0 = 57 + i * 0.9;
    const k = springU(u, u0, SPRING.snappy);
    if (k <= 0) continue;
    const c = i % 4, r = Math.floor(i / 4);
    const x = 247 + c * 122, y = 300 + r * 122, s = 1 + 0.5 * (1 - k);
    ctx.save(); zoomAbout(ctx, s, x + 50, y + 50);
    const tw = i === 6 ? springU(u, 70.5, SPRING.bouncy) : 0;
    if (i === 6) { ctx.translate(x + 50, y + 50); ctx.rotate(tw * 0.16); ctx.translate(-(x + 50), -(y + 50)); }
    rrect(ctx, x, y, 100, 100, 10); ctx.fillStyle = i === 6 && tw > 0.05 ? C.amber : C.dim; ctx.fill();
    ctx.restore();
  }
  rise(ctx, 'the same shape', 130, 330, 40, 94, { weight: 400, fam: UI, color: C.mute, exit: [97.3, 98.1] });
  if (u >= 71) rise(ctx, 'a small tweak', 590, 690, 40, 71, { weight: 400, fam: UI, color: C.amber, align: 'left' });
  rise(ctx, "Copy what's done.", 130, 860, 58, 66, { exit: [97, 98] });
  rise(ctx, 'Tweak it.', 130, 930, 58, 66.5, { exit: [97.2, 98] });
  ctx.restore();

  // right side
  rise(ctx, 'First principles', 1010, 170, 60, 57.8, { color: C.amber });
  rise(ctx, 'a different shape', 1010, 330, 40, 94, { weight: 400, fam: UI, color: C.amber, exit: [97.4, 98.2] });
  if (u >= 94) ctx.save(), ctx.restore();
  const framePush = push;
  ctx.save();
  const pushS = 1 + framePush * 0.0;
  void pushS;
  for (let j = 0; j < 16; j++) {
    const [tx, ty] = TOWER[j];
    const [sx, sy, srot] = SCATTER[j];
    const land = springU(u, 57 + j * 0.25, { stiffness: 220, damping: 15 });
    const fall = E.outBounce(prog(u, 64 + hash01(j, 2) * 0.6, 65.8 + hash01(j, 2) * 0.6));
    const rb = springU(u, 78 + SLOT[j] * 0.22, SPRING.bouncy);
    let x, y, rot = 0;
    if (u < 64) { x = tx; y = lerp(-120, ty, land); }
    else if (u < 78) { x = lerp(tx, sx, E.outCubic(prog(u, 64 + hash01(j, 2) * 0.6, 65.5 + hash01(j, 2) * 0.6))); y = lerp(ty, sy, fall); rot = srot * fall; }
    else { const [px, py] = PYR[SLOT[j]]; x = lerp(sx, px, rb); y = lerp(sy, py, rb) - 60 * Math.sin(Math.min(1, rb) * Math.PI) * (1 - rb); rot = srot * (1 - clamp(rb)); }
    // push: bottom row becomes the foundation plate; the rest shrink away
    let w = BLK, h = BLK, col = blockColor(j);
    if (push > 0) {
      const slot = SLOT[j];
      if (slot < 6) { const k = E.inOutCubic(prog(u, 100, 104)); x = lerp(x, 510 + slot * 150, k); y = lerp(y, 860, k); w = lerp(BLK, 150, k); h = lerp(BLK, 96, k); rot *= 1 - k; }
      else { const k = E.inCubic(prog(u, 99, 102.5)); w = h = BLK * (1 - k); x += BLK * k / 2; y += BLK * k / 2; }
    }
    if (w <= 1) continue;
    ctx.save(); ctx.translate(x + w / 2, y + h / 2); ctx.rotate(rot); rrect(ctx, -w / 2, -h / 2, w, h, 8 * (1 - clamp(push * 1.2))); ctx.fillStyle = col; ctx.fill(); ctx.restore();
  }
  ctx.restore();
  rise(ctx, 'Break it into facts', 1010, 860, 56, 72, { exit: [97.4, 98.2] });
  rise(ctx, "you can't reduce.", 1010, 925, 56, 72.5, { exit: [97.5, 98.3] });
  rise(ctx, 'Build up.', 1010, 990, 56, 83, { color: C.amber, exit: [97.6, 98.4] });
}

// ------------------------------------------------------------------ S8: foundations (u 103..128)
const PLATES = [['First principles', C.amber, C.ink], ['Physics', C.panel, C.paper], ['Math', C.panel, C.paper], ['Business', C.panel, C.paper]];
const PX = 510, PW = 900, PH = 96, PBASE = 860;
function sceneTower(ctx, u) {
  if (u < 103.5 || u > 130) return;
  const zoom = 1 + 0.05 * prog(u, 114, 124);
  rise(ctx, 'Aristotle: a first principle is', 130, 170, 58, 104.3, { weight: 400, fam: UI, hi: ['aristotle'], exit: [121.5, 122.3] });
  rise(ctx, 'the starting point everything else rests on.', 130, 245, 58, 105, { weight: 400, fam: UI, exit: [121.6, 122.4] });
  ctx.save(); zoomAbout(ctx, zoom, 960, 860);
  const collapse = E.inCubic(prog(u, 122, 124));
  const shrink = E.inOutCubic(prog(u, 124.2, 128));
  for (let i = PLATES.length - 1; i >= 0; i--) {
    const [label, fillC, txtC] = PLATES[i];
    let y = PBASE - i * (PH + 12), h = PH, plateK = 1;
    if (i > 0) {
      const k = i === 1 ? springU(u, 108, SPRING.bouncy) : i === 2 ? springU(u, 110, SPRING.bouncy) : springU(u, 112, SPRING.bouncy);
      if (k <= 0) continue;
      y = lerp(y, PBASE, collapse); if (collapse > 0.98) continue; plateK = clamp(k, 0, 1.08);
    }
    // base plate contracts into the price tag
    let x = PX, w = PW, r = 14;
    if (i === 0) { x = lerp(PX, 130, shrink); y = lerp(y, 150, shrink); w = lerp(PW, 560, shrink); h = lerp(PH, 120, shrink); }
    const pulse = i === 0 ? 1 + 0.03 * wobble(u - 104, 1.2, 3) : 1;
    ctx.save(); zoomAbout(ctx, pulse * (i > 0 ? 0.55 + 0.45 * plateK : 1), x + w / 2, y + h / 2);
    rrect(ctx, x, y, w, h, r); ctx.fillStyle = fillC; ctx.fill();
    if (i > 0) { rrect(ctx, x, y, w, h, r); ctx.strokeStyle = C.dim; ctx.lineWidth = 3; ctx.stroke(); }
    ctx.restore();
    if (i > 0 && collapse < 0.4) text(ctx, label, x + 40, y + h / 2 + 18, font(54, 700, DISPLAY), txtC);
    if (i === 0 && shrink < 0.2) text(ctx, label, x + 40, y + h / 2 + 18, font(54, 700, DISPLAY), txtC);
  }
  ctx.restore();
}

// ------------------------------------------------------------------ S9: the battery example (u 128..160)
function sceneBattery(ctx, u) {
  if (u < 127.5 || u > 160.5) return;
  const out = (a) => E.inCubic(prog(u, a, a + 2)) * (H + 300);
  const tagText = springU(u, 128, SPRING.bouncy);
  // tag: stays put (the shrunken base plate), text pops in
  ctx.save(); ctx.translate(0, -out(154.5));
  if (u >= 128) { rrect(ctx, 130, 150, 560, 120, 14); ctx.fillStyle = C.amber; ctx.fill(); }
  if (tagText > 0) text(ctx, 'Battery pack', 130 + 40, 150 + 78, font(60 * clamp(tagText, 0, 1.05), 700, DISPLAY), C.ink);
  ctx.restore();
  ctx.save(); ctx.translate(0, out(155));
  const base = 960, p1 = E.outCubic(prog(u, 130, 136)), p2 = E.outCubic(prog(u, 136, 146));
  const h1 = 540 * p1, h2 = 72 * p2;
  rrect(ctx, 300, base - h1, 330, Math.max(h1, 1), 10); ctx.fillStyle = C.paper; ctx.fill();
  rrect(ctx, 760, base - h2, 330, Math.max(h2, 1), 10); ctx.fillStyle = '#7C879B'; ctx.fill();
  if (u > 130) text(ctx, '$' + Math.round(600 * p1) + ' / kWh', 465, base - h1 - 24, font(52, 700, DISPLAY), C.paper, 'center');
  if (u > 136) text(ctx, '≈ $' + Math.round(80 * p2) + ' / kWh', 925, base - Math.max(h2, 120) - 24 - (u > 148 ? 0 : 0), font(46, 700, DISPLAY), C.mute, 'center');
  rise(ctx, 'Sells for', 465, 1030, 40, 131, { weight: 400, fam: UI, color: C.mute, align: 'center' });
  rise(ctx, 'Made of', 925, 1030, 40, 137, { weight: 400, fam: UI, color: C.mute, align: 'center' });
  // the gap
  const g = E.outCubic(prog(u, 148, 150.5));
  if (g > 0) {
    const top = base - 540, bot = base - 72, y = lerp(bot, top, g), pulse = 1 + 0.025 * wobble(u - 152, 1.1, 3);
    ctx.save(); zoomAbout(ctx, pulse, 925, (y + bot) / 2);
    rrect(ctx, 760, y, 330, bot - y, 8); ctx.fillStyle = C.amber; ctx.fill(); ctx.restore();
    if (g > 0.6) {
      text(ctx, '= the', 925, (y + bot) / 2 - 6, font(56, 700, DISPLAY), C.ink, 'center');
      text(ctx, 'opportunity', 925, (y + bot) / 2 + 50, font(46, 700, DISPLAY), C.ink, 'center');
    }
  }
  // raw materials list
  rise(ctx, 'Raw materials:', 1250, 350, 48, 135.5, { weight: 400, fam: UI, color: C.mute });
  ['Carbon', 'Nickel', 'Aluminum', 'Polymers', 'Steel'].forEach((w, i) => rise(ctx, w, 1250, 450 + i * 88, 56, 136.5 + i * 1.5, { spr: SPRING.snappy }));
  rise(ctx, 'Commonly cited figures. Verify before publishing.', 1250, 940, 34, 138, { weight: 400, fam: UI, color: C.mute });
  ctx.restore();
}

// ------------------------------------------------------------------ S10: five steps (u 155..200)
const STEPS = [['S', 'Situation'], ['P', 'Problem'], ['A', 'Analysis'], ['D', 'Decision'], ['E', 'Explain']];
const TILE = (i) => [140 + i * 340, 130, 280, 200];
const ASSUME = [['Batteries are expensive.', 'HABIT'], ['Cells are made of a few cheap metals.', 'FACT'], ['Suppliers set the price.', 'HABIT'], ['Physics sets the energy limit.', 'FACT']];
function sceneSteps(ctx, u) {
  if (u < 155.5 || u > 201) return;
  const left = 140;
  const toDots = E.inOutCubic(prog(u, 197.5, 200));
  // S tile receives the amber gap bar during 156..159
  const carry = E.inOutCubic(prog(u, 156, 159));
  if (u < 159) {
    const g0 = [760, 960 - 540, 330, 468], t = TILE(0);
    const x = lerp(g0[0], t[0], carry), y = lerp(g0[1], t[1], carry), w = lerp(g0[2], t[2], carry), h = lerp(g0[3], t[3], carry);
    rrect(ctx, x, y, w, h, 14); ctx.fillStyle = C.amber; ctx.fill();
  }
  STEPS.forEach(([L, name], i) => {
    const t = TILE(i), start = 160 + i * 8, end = start + 8;
    if (u < 159 && i === 0) return;
    const act = u >= start && u < end, past = u >= end;
    const pulse = act ? 1 + 0.06 * wobble(u - start, 1.3, 3) : 1;
    let [x, y, w, h] = t, r = 14, cx2 = null;
    if (toDots > 0) {
      const n = [0, 2, 4, 6, 8][i], [dx, dy] = dotPos(n % 3, Math.floor(n / 3));
      x = lerp(x, dx - 16, toDots); y = lerp(y, dy - 16, toDots); w = lerp(w, 32, toDots); h = lerp(h, 32, toDots); r = lerp(14, 16, toDots); cx2 = 1 - toDots;
    }
    ctx.save(); zoomAbout(ctx, pulse, x + w / 2, y + h / 2);
    rrect(ctx, x, y, w, h, r);
    if (act || (i === 0 && u < 160)) { ctx.fillStyle = C.amber; ctx.fill(); }
    else if (past) { ctx.fillStyle = toDots > 0 ? C.paper : C.panel; ctx.fill(); ctx.strokeStyle = C.amber; ctx.lineWidth = 3 * (1 - (toDots || 0)); ctx.stroke(); }
    else { ctx.fillStyle = C.ink; ctx.fill(); ctx.strokeStyle = C.dim; ctx.lineWidth = 3; ctx.stroke(); }
    if (cx2 === null || cx2 > 0.5) {
      ctx.globalAlpha = cx2 === null ? 1 : clamp((cx2 - 0.5) * 2);
      text(ctx, L, x + w / 2, y + 120, font(120, 700, DISPLAY), act || i === 0 && u < 160 ? C.ink : past ? C.amber : C.mute, 'center');
      text(ctx, name, x + w / 2, y + 178, font(38, 400, UI), act || i === 0 && u < 160 ? C.ink : C.mute, 'center');
    }
    ctx.restore();
  });

  const ex = 197;   // everything under the tiles leaves together
  const X = (a) => [a, a + 0.8];
  rise(ctx, 'Define the situation.', left, 520, 90, 160.4, { exit: X(167.2) });
  rise(ctx, 'What is happening, and what do we know?', left, 610, 44, 161, { weight: 400, fam: UI, color: C.mute, exit: X(167.3) });
  rise(ctx, 'State the problem.', left, 520, 90, 168.4, { exit: X(175.2) });
  rise(ctx, 'What exactly are we trying to solve?', left, 610, 44, 169, { weight: 400, fam: UI, color: C.mute, exit: X(175.3) });
  rise(ctx, 'Fact or habit?', left, 460, 84, 176.4, { hi: ['habit?'], exit: X(183.2) });
  rise(ctx, 'Keep what survives.', left, 460, 84, 184.4, { exit: X(191.2), hi: ['survives.'] });
  rise(ctx, 'Explain your reasoning.', left, 460, 84, 192.4, { exit: [ex, ex + 1] });
  rise(ctx, 'So others can check it.', left, 760, 56, 193.4, { weight: 400, fam: UI, color: C.mute, exit: [ex, ex + 1] });

  // the assumption list
  if (u >= 176.2 && u < 198.5) {
    const rowOut = E.inCubic(prog(u, 197, 198.2));
    ASSUME.forEach(([label, kind], i) => {
      const stampU = 177.5 + i * 1.5, isHabit = kind === 'HABIT';
      const keep = ASSUME.slice(0, i).filter((a) => a[1] === 'FACT').length;
      const y0 = 560 + i * 84, y1 = 560 + keep * 84 + 20;
      const slideP = E.inOutCubic(prog(u, 184.5, 186.5));
      const gone = isHabit ? E.inCubic(prog(u, 184.2, 185.8)) : 0;
      if (gone >= 1) return;
      const y = isHabit ? y0 : lerp(y0, y1, slideP);
      ctx.save(); ctx.translate(-gone * 1300 - rowOut * 1300, 0);
      const k = springU(u, 176.4 + i * 0.35, SPRING.snappy);
      if (k > 0) {
        ctx.beginPath(); ctx.rect(0, y - 60, W, 90); ctx.clip();
        text(ctx, label, left, y + (1 - k) * 70, font(46, 400, UI), isHabit && u > stampU ? C.mute : C.paper);
        if (isHabit && u > stampU) { const sp = E.outCubic(prog(u, stampU, stampU + 0.5)); ctx.strokeStyle = C.mute; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(left, y - 16); ctx.lineTo(left + sp * layout(ctx, label, font(46, 400, UI), 0).width, y - 16); ctx.stroke(); }
      }
      ctx.restore();
      // stamp
      if (u > stampU && u < 184.5) {
        const sk = springU(u, stampU, SPRING.bouncy);
        const sx = 1360, sy = y - 20;
        ctx.save(); ctx.translate(sx + 110, sy); ctx.rotate(-0.07); ctx.scale(1.6 - 0.6 * clamp(sk, 0, 1.2), 1.6 - 0.6 * clamp(sk, 0, 1.2));
        ctx.strokeStyle = isHabit ? C.mute : C.amber; ctx.lineWidth = 5; rrect(ctx, -110, -34, 220, 68, 8); ctx.stroke();
        text(ctx, kind, 0, 16, font(46, 700, DISPLAY), isHabit ? C.mute : C.amber, 'center');
        ctx.restore();
      }
      if (!isHabit && u >= 184.5) {
        const dk = prog(u, 186.5, 187);
        void dk;
      }
    });
  }
}

// ------------------------------------------------------------------ S11-S12: back to the square, end card (u 200..216)
function sceneEnd(ctx, u) {
  if (u < 199.5) return;
  const lift = E.inCubic(prog(u, 209, 211)) * (H + 300);
  if (u < 211.6) {
    const p = kf(u, [[200.5, 0], [203.5, 4]], E.inOutSine);
    ctx.save(); ctx.translate(0, -lift);
    const pulse = 1 + 0.12 * bump(u, 200.3, 0.7);
    dots(ctx, u, { P: PATH_SOL, p, scale: pulse, u0: 200 });
    drawPath(ctx, pts(PATH_SOL), p, C.amber, 10);
    ctx.restore();
    rise(ctx, "What's your", 130, 440, 124, 201, { exit: [210.4, 211.2] });
    rise(ctx, 'square?', 130, 585, 124, 202, { hi: ['square?'], exit: [210.5, 211.3] });
  }
  if (u >= 212) {
    rise(ctx, 'What assumption is', 960, 440, 104, 212, { align: 'center', hi: ['assumption'], spr: SPRING.gentle });
    rise(ctx, 'your startup carrying?', 960, 570, 104, 212.5, { align: 'center', spr: SPRING.gentle });
    const lw = E.outQuint(prog(u, 213, 214.4));
    ctx.save(); ctx.strokeStyle = C.amber; ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(960 - lw * 560, 650); ctx.lineTo(960 + lw * 560, 650); ctx.stroke(); ctx.restore();
    rise(ctx, 'Nine dots and SPADE: Startup Business Guide, Joel Parker Henderson', 960, 960, 30, 214, { weight: 400, fam: UI, color: C.mute, align: 'center' });
    rise(ctx, 'github.com/SixArm/startup-business-guide', 960, 1005, 30, 214.3, { weight: 400, fam: UI, color: C.mute, align: 'center' });
  }
}

M.film({
  fonts: [font(100, 700, DISPLAY), font(40, 400, UI)],
  images: {},
  hits: HITS,
  draw(ctx, u) {
    CU = u;
    fill(ctx, C.ink);
    scenePuzzle(ctx, u);
    sceneTitle(ctx, u);
    sceneDefinition(ctx, u);
    sceneSplit(ctx, u);
    sceneTower(ctx, u);
    sceneBattery(ctx, u);
    sceneSteps(ctx, u);
    sceneEnd(ctx, u);
  },
});
