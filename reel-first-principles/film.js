// First principles: what's your square? Poster / neo-brutalist 9:16 reel. Pure function of time.
// 120 bpm: u = beats (0.5 s). Sections: hook 0-16, solution 16-28, rule 28-46, ask 46-56.
import * as M from './lib/motion.js';

const { W, H, E, prog, lerp, clamp, springU, SPRING, bump, font, layout, fitSize, text, rrect, zoomAbout, noise1, TAU } = M;

const C = { blue: '#2433FF', cream: '#FFF3DC', yellow: '#FFE23B', ink: '#0C0C14', red: '#FF5A3C' };
const DISPLAY = 'Display', UI = 'UI', SERIF = 'Serif';
const SLAM = { stiffness: 300, damping: 21 };
const SNAP = { stiffness: 380, damping: 26 };
const TRK = -0.03;

const HITS = [
  [0, 'hook impact', 'impact'],
  [0.15, 'line 2', 'pop', { pitch: 'A5' }], [0.45, 'line 3', 'pop', { pitch: 'D6' }],
  [1, 'A seg1', 'tick'], [2, 'A seg2', 'tick'], [3, 'A seg3', 'tick'], [4, 'A seg4', 'tick'],
  [5, 'X1', 'thud'],
  [6, 'EVERYONE + frame', 'thud', { pitch: 'A2' }], [6.25, 'FAILS', 'pop', { pitch: 'E6' }],
  [6.5, 'B seg1', 'tick'], [7.375, 'B seg2', 'tick'], [8.25, 'B seg3', 'tick'], [9.125, 'B seg4', 'tick'],
  [10, 'X2', 'thud'],
  [11, 'C seg1', 'tick'], [11.85, 'C seg2', 'tick'], [12.7, 'C seg3', 'tick'], [13.55, 'C seg4', 'tick'],
  [12, 'THE SQUARE', 'thud', { pitch: 'A2' }], [12.25, "ISN'T REAL", 'pop', { pitch: 'F#6' }],
  [14.5, 'X3', 'thud'],
  [16, 'riser to solve', 'riser', { len: 2 }],
  [15.5, 'wipe 1', 'whoosh', { len: 0.5 }],
  [16, 'the solve', 'impact'],
  [16.5, 'WAS AN', 'pop', { pitch: 'A5' }], [17, 'ASSUMPTION', 'pop', { pitch: 'D6' }],
  [16, 'S seg1', 'tick'], [18, 'S seg2', 'tick'], [20, 'S seg3', 'tick'], [22, 'S seg4', 'tick'],
  [18.9, 'highlighter', 'whoosh', { len: 0.3, from: 1200, to: 3200 }],
  [24, 'SOLVED stamp', 'thud'],
  [26, 'bell', 'bell', { pitch: 'D6' }],
  [27.5, 'wipe 2', 'whoosh', { len: 0.5 }],
  [28, 'FIRST', 'impact'], [29, 'PRINCIPLES', 'pop', { pitch: 'A5' }],
  [31, 'pill 1', 'click'], [32.5, 'pill 2', 'click'],
  [34, 'card 1', 'click'], [35, 'stamp 1', 'thud'],
  [36, 'card 2', 'click'], [37, 'stamp 2', 'thud', { pitch: 'D3' }],
  [38, 'card 3', 'click'], [39, 'stamp 3', 'thud'],
  [40, 'habits fly', 'whoosh', { len: 0.4 }],
  [42, 'REBUILD', 'pop', { pitch: 'A5' }], [43, "FROM WHAT'S", 'pop', { pitch: 'D6' }], [44, 'TRUE', 'thud', { pitch: 'A2' }],
  [45.5, 'wipe 3', 'whoosh', { len: 0.5 }],
  [46, 'ask', 'impact'], [46.5, 'YOUR', 'pop', { pitch: 'A5' }], [47, 'SQUARE?', 'pop', { pitch: 'D6' }],
  [51.3, 'break seg1', 'tick'], [52, 'bell', 'bell', { pitch: 'A5' }],
  [54, 'pill', 'pop', { pitch: 'D6' }],
  [55.5, 'wipe loop', 'whoosh', { len: 0.5 }],
];

const bg = (ctx, c) => { ctx.fillStyle = c; ctx.fillRect(-80, -80, W + 160, H + 160); };

// ---------------------------------------------------------------- type
// Poster stack, left aligned at x=72, each line fitted to the width. Lines slam in (scale-down, opaque).
function stack(ctx, u, lines, top, o = {}) {
  const x = o.x ?? 72, w = o.w ?? 846, gap = o.gap ?? 26, off = o.off ?? 12;
  let y = top;
  for (const ln of lines) {
    const fam = ln.fam || DISPLAY, wt = fam === SERIF ? 400 : 900, trk = fam === SERIF ? -0.01 : TRK;
    const size = fitSize(ctx, ln.t, wt, fam, w, ln.max || 420, trk);
    const f = font(size, wt, fam);
    const cap = size * (fam === SERIF ? 0.7 : 0.72);
    const base = y + cap; y = base + gap;
    if (u < ln.u0) continue;
    const k = springU(u, ln.u0, SLAM);
    const L = layout(ctx, ln.t, f, trk * size);
    let ox = 0, oy = 0;
    if (ln.out) { const q = E.inCubic(prog(u, ln.out.u0, ln.out.u1)); ox = (ln.out.dx || 0) * q; oy = (ln.out.dy || 0) * q; }
    ctx.save();
    ctx.translate(x + L.width / 2 + ox, base - cap / 2 + oy);
    ctx.rotate((ln.rot ?? 0.03) * (1 - k)); const s = 1 + 0.45 * (1 - k); ctx.scale(s, s);
    if (ln.hi) {
      const q = E.outCubic(prog(u, ln.hi.u0, ln.hi.u1));
      ctx.save(); ctx.rotate(-0.012); ctx.fillStyle = C.yellow;
      ctx.fillRect(-L.width / 2 - 16, -cap / 2 - 18, (L.width + 32) * q, cap + 36); ctx.restore();
    }
    text(ctx, ln.t, -L.width / 2 + off, cap / 2 + off, f, ln.sh || C.ink, 'left', trk * size);
    text(ctx, ln.t, -L.width / 2, cap / 2, f, ln.c, 'left', trk * size);
    ctx.restore();
  }
  return y;
}

function stamp(ctx, u, u0, cx, cy, word, { fillc, txt, rot = -0.1, size = 54, off = 9 }) {
  if (u < u0) return;
  const k = springU(u, u0, SLAM);
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot * (1 + (1 - k) * 0.8)); const s = 1 + 1.1 * (1 - k); ctx.scale(s, s);
  const f = font(size, 900, DISPLAY);
  const tw = layout(ctx, word, f, 0).width, w = tw + 60, h = size * 1.5;
  rrect(ctx, -w / 2 + off, -h / 2 + off, w, h, 16); ctx.fillStyle = C.ink; ctx.fill();
  rrect(ctx, -w / 2, -h / 2, w, h, 16); ctx.fillStyle = fillc; ctx.fill(); ctx.lineWidth = 8; ctx.strokeStyle = C.ink; ctx.stroke();
  text(ctx, word, 0, size * 0.36, f, txt, 'center');
  ctx.restore();
}

function pill(ctx, cx, y, w, h, str, fillc, txtc, size, sh = C.blue, off = 8) {
  rrect(ctx, cx - w / 2 + off, y + off, w, h, h / 2); ctx.fillStyle = sh; ctx.fill();
  rrect(ctx, cx - w / 2, y, w, h, h / 2); ctx.fillStyle = fillc; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = C.ink; ctx.stroke();
  text(ctx, str, cx, y + h / 2 + size * 0.36, font(size, 700, UI), txtc, 'center');
}

// ---------------------------------------------------------------- dots, lines
const pt = (c, r, cx, cy, sp) => [cx + (c - 1) * sp, cy + (r - 1) * sp];
const segP = (p, n) => { if (p >= n) return n; const i = Math.floor(p); return i + E.inOutCubic(p - i); };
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
function drawPath(ctx, P, p, color, lw, off, geo) {
  if (p <= 0) return null;
  const S = P.map(([c, r]) => pt(c, r, geo.cx, geo.cy, geo.sp));
  let head = S[0];
  for (const pass of off ? [[off, off, C.ink], [0, 0, color]] : [[0, 0, color]]) {
    ctx.save(); ctx.translate(pass[0], pass[1]); ctx.strokeStyle = pass[2]; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(S[0][0], S[0][1]);
    for (let i = 0; i < S.length - 1; i++) {
      const t = clamp(p - i); if (t <= 0) break;
      head = [lerp(S[i][0], S[i + 1][0], t), lerp(S[i][1], S[i + 1][1], t)];
      ctx.lineTo(head[0], head[1]);
    }
    ctx.stroke(); ctx.restore();
  }
  return head;
}
function penHead(ctx, h, color, r = 15) {
  if (!h) return;
  ctx.beginPath(); ctx.arc(h[0] + 5, h[1] + 5, r, 0, TAU); ctx.fillStyle = C.ink; ctx.fill();
  ctx.beginPath(); ctx.arc(h[0], h[1], r, 0, TAU); ctx.fillStyle = color; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = C.ink; ctx.stroke();
}
function dots(ctx, u, g) {
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
    const k = springU(u, g.u0 + (r * 3 + c) * 0.03, SLAM);
    if (k <= 0) continue;
    const [x, y] = pt(c, r, g.cx, g.cy, g.sp);
    const on = g.P && lit(g.P, g.p, c, r);
    const rad = g.rad * Math.max(0, k) * (on ? 1.18 : 1);
    if (g.shadow) { ctx.beginPath(); ctx.arc(x + 7, y + 7, rad, 0, TAU); ctx.fillStyle = C.ink; ctx.fill(); }
    ctx.beginPath(); ctx.arc(x, y, rad, 0, TAU); ctx.fillStyle = on ? g.litc : g.fillc; ctx.fill();
    ctx.lineWidth = g.ring; ctx.strokeStyle = C.ink; ctx.stroke();
  }
}
function xmark(ctx, x, y, s) {
  const a = s * 0.5;
  for (const [ox, oy, col, lw] of [[s * 0.05, s * 0.05, C.ink, s * 0.3], [0, 0, C.ink, s * 0.3], [0, 0, C.red, s * 0.17]]) {
    ctx.save(); ctx.translate(x + ox, y + oy); ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-a, -a); ctx.lineTo(a, a); ctx.moveTo(a, -a); ctx.lineTo(-a, a); ctx.stroke(); ctx.restore();
  }
}

// ---------------------------------------------------------------- S1 hook (u -.. 16)
const G1 = { cx: 540, cy: 1080, sp: 240 };
const PA = [[0, 0], [2, 0], [2, 2], [0, 2], [0, 1]];
const PB = [[0, 0], [2, 2], [2, 0], [0, 2], [0, 0]];
const PC = [[0, 0], [2, 0], [0, 2], [2, 2], [2, 1]];
const TALLY = [[405, 700], [540, 700], [675, 700]];
function sc1(ctx, u) {
  bg(ctx, C.blue);
  // poster stack
  const wh = { c: C.cream };
  if (u < 6) stack(ctx, u, [
    { t: '9 DOTS.', c: C.cream, u0: -0.3 }, { t: '4 LINES.', c: C.cream, u0: 0.0 }, { t: 'NO LIFTING.', c: C.cream, u0: 0.3 }], 250);
  else if (u < 12) stack(ctx, u, [
    { t: 'EVERYONE', c: C.cream, u0: 6 }, { t: 'FAILS.', c: C.yellow, u0: 6.25, max: 260 }], 250);
  else stack(ctx, u, [
    { t: 'THE SQUARE', c: C.cream, u0: 12 }, { t: "ISN'T REAL.", c: C.yellow, u0: 12.25, fam: SERIF, max: 150 }], 250);
  void wh;

  // active attempt
  let P = null, p = 0, color = C.yellow;
  if (u >= 1 && u < 5.95) { P = PA; p = u < 5.3 ? segP(u - 1, 4) : 4 * (1 - E.inOutCubic(prog(u, 5.3, 5.9))); }
  else if (u >= 6.5 && u < 10.95) { P = PB; p = u < 10.3 ? segP(4 * prog(u, 6.5, 10), 4) : 4 * (1 - E.inOutCubic(prog(u, 10.3, 10.9))); }
  else if (u >= 11) { P = PC; p = segP(4 * prog(u, 11, 14.4), 4); }
  // yellow square frame
  if (u >= 6) {
    const k = springU(u, 6, SLAM), half = G1.sp + 72;
    const amp = 3 + 22 * E.inQuad(prog(u, 14.5, 16));
    const jx = amp * noise1(u * 30, 5), jy = amp * noise1(u * 30, 8);
    ctx.save(); ctx.translate(G1.cx + jx, G1.cy + jy); const s = 1 + 0.7 * (1 - k); ctx.scale(s, s); ctx.rotate(0.05 * (1 - k) + 0.004 * amp * noise1(u * 20, 2));
    ctx.lineWidth = 22; ctx.lineJoin = 'miter';
    ctx.strokeStyle = C.ink; ctx.strokeRect(-half + 12, -half + 12, half * 2, half * 2);
    ctx.strokeStyle = C.yellow; ctx.strokeRect(-half, -half, half * 2, half * 2);
    ctx.restore();
  }
  const geo = G1;
  const head = P ? drawPath(ctx, P, p, C.yellow, 24, 11, geo) : null;
  dots(ctx, u, { ...G1, rad: 30, ring: 8, fillc: C.cream, litc: C.yellow, P, p, u0: -0.5, shadow: true });
  if (head && p > 0.02 && !(u > 5.3 && u < 5.95 && p < 0.1)) penHead(ctx, head, C.cream);

  // X marks: slam on the grid, then fly to the tally row
  [[5, 0], [10, 1], [14.5, 2]].forEach(([x0, i]) => {
    if (u < x0) return;
    const k = springU(u, x0, SLAM), q = E.inOutCubic(prog(u, x0 + 0.5, x0 + 1.0));
    const [tx, ty] = TALLY[i];
    const s = lerp(300, 76, q) * (1 + 0.8 * (1 - k) * (1 - q));
    xmark(ctx, lerp(G1.cx, tx, q), lerp(G1.cy, ty, q), s);
  });
}

// ---------------------------------------------------------------- S2 solution (16 .. 28)
function sc2(ctx, u) {
  bg(ctx, C.cream);
  const p0 = prog(u, 16, 21);
  const s = 1.5 * (1 / 1.5) ** p0 * (1 + 0.05 * bump(u, 24, 0.7) + 0.05 * bump(u, 26, 0.7));
  const PS = [[0, 0], [3, 0], [0, 3], [0, 0], [2, 2]];
  const p = segP(clamp((u - 16) / 2, 0, 4), 4);
  ctx.save(); zoomAbout(ctx, s, 540, 1080);
  // the box, dashed: the line visibly leaves it
  const half = G1.sp + 72;
  ctx.setLineDash([30, 24]); ctx.lineWidth = 9; ctx.strokeStyle = C.ink; ctx.strokeRect(G1.cx - half, G1.cy - half, half * 2, half * 2); ctx.setLineDash([]);
  const head = drawPath(ctx, PS, p, C.blue, 28, 12, G1);
  dots(ctx, u, { ...G1, rad: 28, ring: 7, fillc: C.cream, litc: C.blue, P: PS, p, u0: -9, shadow: true });
  if (p < 4) penHead(ctx, head, C.yellow, 17);
  ctx.restore();
  // frame explodes into 4 bars (screen space, original size)
  if (u >= 15.9 && u < 17.8) {
    const q = E.inCubic(prog(u, 16.2, 17.6)) * 1300, hf = G1.sp + 72, lw = 22;
    const bars = [[-hf, -hf, hf * 2, lw, 0, -1], [-hf, hf - lw, hf * 2, lw, 0, 1], [-hf, -hf, lw, hf * 2, -1, 0], [hf - lw, -hf, lw, hf * 2, 1, 0]];
    bars.forEach(([x, y, w, h, dx, dy], i) => {
      ctx.save(); ctx.translate(G1.cx + dx * q, G1.cy + dy * q); ctx.rotate((i % 2 ? 1 : -1) * 0.5 * prog(u, 16.2, 17.6));
      ctx.fillStyle = C.ink; ctx.fillRect(x + 12, y + 12, w, h); ctx.fillStyle = C.yellow; ctx.fillRect(x, y, w, h); ctx.restore();
    });
  }
  const out = { u0: 27.1, u1: 27.6, dy: -1100 };
  stack(ctx, u, [
    { t: 'THE BOX', c: C.ink, sh: C.blue, u0: 15.75 },
    { t: 'WAS AN', c: C.blue, sh: C.ink, u0: 16.5, fam: SERIF, max: 170 },
    { t: 'ASSUMPTION.', c: C.ink, sh: C.blue, u0: 17, hi: { u0: 18.8, u1: 19.4 } }].map((l) => ({ ...l, out })), 250);
  stamp(ctx, u, 24, 740, 1440, 'SOLVED', { fillc: C.blue, txt: C.cream, rot: -0.12, size: 64 });
}

// ---------------------------------------------------------------- S3 the rule (28 .. 46)
const CARDS = [
  { u0: 34, top: 760, l: ['Batteries are', 'expensive.'], w: 'HABIT', su: 35, habit: true, dir: -1, rot: -0.02 },
  { u0: 36, top: 990, l: ['Cells are made of', 'a few cheap metals.'], w: 'FACT', su: 37, rot: 0.015 },
  { u0: 38, top: 1220, l: ['Suppliers set', 'the price.'], w: 'HABIT', su: 39, habit: true, dir: 1, rot: -0.012 },
];
function sc3(ctx, u) {
  bg(ctx, C.ink);
  stack(ctx, u, [
    { t: 'FIRST', c: C.yellow, sh: C.blue, u0: 27.9 },
    { t: 'PRINCIPLES', c: C.cream, sh: C.blue, u0: 29 }].map((l) => ({ ...l, out: { u0: 40, u1: 40.5, dy: -1500 } })), 250);
  // pills
  const pe = E.inCubic(prog(u, 40, 40.5));
  if (u >= 31 && u < 40.6) {
    const a = springU(u, 31, SNAP), b = springU(u, 32.5, SNAP);
    ctx.save(); ctx.translate(0, -pe * 1500);
    ctx.save(); ctx.translate(-(1 - a) * 1100, 0); pill(ctx, 501, 620, 858, 100, 'TAKE ANY BELIEF.', C.cream, C.ink, 62); ctx.restore();
    if (b > 0) { ctx.save(); ctx.translate((1 - b) * 1100, 0); pill(ctx, 501, 620, 858, 100, 'HABIT OR FACT?', C.yellow, C.ink, 62, C.blue); ctx.restore(); }
    ctx.restore();
  }
  if (u >= 28.4 && u < 40.7) {
    const k = springU(u, 28.4, SNAP), q = E.inCubic(prog(u, 40, 40.5));
    ctx.save(); ctx.translate(0, (1 - k) * 900 + q * 1600);
    rrect(ctx, 72 + 12, 760 + 12, 858, 660, 30); ctx.fillStyle = C.yellow; ctx.fill();
    rrect(ctx, 72, 760, 858, 660, 30); ctx.fillStyle = C.blue; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = C.cream; ctx.stroke();
    dots(ctx, u, { cx: 501, cy: 1090, sp: 190, rad: 26 + 8 * (bump(u, 30, 0.5) + bump(u, 32, 0.5) + bump(u, 33, 0.5)), ring: 7, fillc: C.cream, litc: C.yellow, P: null, p: 0, u0: 28.6, shadow: true });
    ctx.restore();
  }
  CARDS.forEach((c, i) => {
    if (u < c.u0) return;
    const k = springU(u, c.u0, SNAP);
    let slide = (1 - k) * (i % 2 ? 1 : -1) * 1100, extra = 0;
    let cy = c.top + 100, h = 200, ts = 62;
    if (c.habit && u > 40) { const q = E.inBack(prog(u, 40, 40.7), 1.1); slide += c.dir * q * 1400; extra = c.dir * q * 0.5; }
    if (!c.habit) { const q = springU(u, 40.3, { stiffness: 140, damping: 18 }); cy = lerp(cy, 400, q); h = lerp(200, 270, q); ts = lerp(62, 70, q); }
    ctx.save(); ctx.translate(540 + slide, cy); ctx.rotate(c.rot + extra);
    rrect(ctx, -429 + 12, -h / 2 + 12, 858, h, 22); ctx.fillStyle = C.yellow; ctx.fill();
    rrect(ctx, -429, -h / 2, 858, h, 22); ctx.fillStyle = C.cream; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = C.ink; ctx.stroke();
    const f = font(ts, 700, UI); const tl = ts * 1.2;
    [[c.l[0], -0.25 * ts], [c.l[1], -0.25 * ts + tl]].forEach(([str, by]) => {
      text(ctx, str, -429 + 44, by, f, C.ink, 'left');
      if (c.habit) {
        const q = E.outCubic(prog(u, c.su + 0.1, c.su + 0.5)), w = layout(ctx, str, f, 0).width;
        ctx.strokeStyle = C.red; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-429 + 40, by - ts * 0.3); ctx.lineTo(-429 + 48 + w * q, by - ts * 0.3); ctx.stroke();
      }
    });
    stamp(ctx, u, c.su, c.habit ? 250 : 275, -h / 2 + 8, c.w, c.habit ? { fillc: C.red, txt: C.cream, rot: 0.1 } : { fillc: C.yellow, txt: C.ink, rot: -0.08 });
    ctx.restore();
  });
  stack(ctx, u, [
    { t: 'REBUILD', c: C.cream, sh: C.blue, u0: 42 },
    { t: "FROM WHAT'S", c: C.cream, sh: C.blue, u0: 43, fam: SERIF, max: 150 },
    { t: 'TRUE.', c: C.yellow, sh: C.blue, u0: 44, max: 330 }], 660, { gap: 34 });
  if (u >= 44.2) {
    const k = springU(u, 44.2, SLAM); ctx.save(); ctx.translate(540, 1370); ctx.scale(k, k);
    ctx.lineWidth = 12; ctx.strokeStyle = C.yellow; ctx.strokeRect(-190, -190, 380, 380);
    ctx.restore();
    dots(ctx, u, { cx: 540, cy: 1370, sp: 100, rad: 22, ring: 6, fillc: C.cream, litc: C.yellow, P: null, p: 0, u0: 44.3, shadow: false });
  }
}

// ---------------------------------------------------------------- S4 the ask (46 .. 56)
const G4 = { cx: 540, cy: 1050, sp: 125 };
function sc4(ctx, u) {
  bg(ctx, C.yellow);
  stack(ctx, u, [
    { t: "WHAT'S", c: C.ink, sh: C.blue, u0: 45.7, max: 240 },
    { t: 'YOUR', c: C.ink, sh: C.blue, u0: 46.4, fam: SERIF, max: 230 },
    { t: 'SQUARE?', c: C.ink, sh: C.blue, u0: 47 }], 250, { gap: 22 });
  const half = G4.sp + 90;
  ctx.save(); ctx.translate(G4.cx, G4.cy); ctx.rotate(0.022 * Math.sin(u * 2.2) + 0.012 * Math.sin(u * 5.3));
  ctx.lineWidth = 16; ctx.lineJoin = 'miter';
  ctx.strokeStyle = C.blue; ctx.strokeRect(-half + 10, -half + 10, half * 2, half * 2);
  ctx.strokeStyle = C.ink; ctx.strokeRect(-half, -half, half * 2, half * 2); ctx.restore();
  const PS = [[0, 0], [3, 0], [0, 3], [0, 0], [2, 2]];
  const p = u < 51.3 ? 0 : segP(4 * prog(u, 51.3, 54.1), 4);
  const head = drawPath(ctx, PS, p, C.blue, 22, 9, G4);
  dots(ctx, u, { ...G4, rad: 22, ring: 6, fillc: C.ink, litc: C.blue, P: PS, p, u0: 46.2, shadow: false });
  if (p > 0 && p < 4) penHead(ctx, head, C.cream, 13);
  if (u >= 54) {
    const k = springU(u, 54, SNAP);
    ctx.save(); ctx.translate(0, (1 - k) * 300);
    pill(ctx, 540, 1325, 858, 104, 'FOLLOW FOR MORE STARTUP THINKING', C.ink, C.yellow, 40, C.blue);
    ctx.restore();
  }
  if (u >= 53) {
    const k = E.outQuint(prog(u, 53, 53.5));
    ctx.save(); ctx.globalAlpha = k; text(ctx, 'Idea: Startup Business Guide, J. P. Henderson', 540, 1474, font(34, 700, UI), C.ink, 'center'); ctx.restore();
  }
}

// ---------------------------------------------------------------- compose + transitions
const SHAKES = [[0, 10], [5, 14], [6, 12], [10, 14], [12, 8], [14.5, 14], [16, 14], [24, 12], [28, 14], [29, 8], [35, 16], [37, 16], [39, 16], [42, 8], [43, 8], [44, 14], [46, 14], [52, 6]];
function circle(ctx, cx, cy, r, drawNew) {
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.clip(); drawNew(); ctx.restore();
  ctx.beginPath(); ctx.arc(cx, cy, r + 8, 0, TAU); ctx.lineWidth = 16; ctx.strokeStyle = C.ink; ctx.stroke();
}
M.film({
  fonts: [font(100, 900, DISPLAY), font(40, 700, UI), font(100, 400, SERIF)],
  hits: HITS,
  samples: 10,
  draw(ctx, u) {
    SHAKES.forEach(([b, a], i) => M.shake(ctx, u, b, a, 3 + i, 0.35));
    if (u < 15.6) sc1(ctx, u);
    else if (u < 16) { sc1(ctx, u); circle(ctx, G1.cx, G1.cy, 1500 * E.outCubic(prog(u, 15.6, 16)) + 1, () => sc2(ctx, u)); }
    else if (u < 27.6) sc2(ctx, u);
    else if (u < 28) {
      sc2(ctx, u); const y = H * (1 - E.outCubic(prog(u, 27.6, 28)));
      ctx.save(); ctx.beginPath(); ctx.rect(-80, y, W + 160, H + 160 - y); ctx.clip(); sc3(ctx, u); ctx.restore();
      ctx.fillStyle = C.yellow; ctx.fillRect(-80, y - 14, W + 160, 14);
    }
    else if (u < 45.6) sc3(ctx, u);
    else if (u < 46) { sc3(ctx, u); circle(ctx, 540, 400, 1500 * E.outCubic(prog(u, 45.6, 46)) + 1, () => sc4(ctx, u)); }
    else if (u < 55.5) sc4(ctx, u);
    else { sc4(ctx, u); circle(ctx, G1.cx, G1.cy, 1500 * E.outCubic(prog(u, 55.5, 56)) + 1, () => sc1(ctx, u - 56)); }
  },
});
