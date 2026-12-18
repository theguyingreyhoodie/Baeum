// Strokes: the standard stroke order of every jamo (as taught in Korean schools), laid out inside a
// syllable block. Coordinates are 0–100 in the block, y downwards. Each stroke is a polyline drawn in
// its writing direction: horizontals left → right, verticals top → bottom, ㅇ anticlockwise from the
// top. A letter may list `alt` stroke orders that are also accepted (ㅈ as 3 strokes, the top of ㅎ
// as a short horizontal).

import { decompose, CLUSTERS, DOUBLES, VOWEL_PARTS } from './hangul.js';

const quad = (p0, c, p1, n = 10) => {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, a = (1 - t) * (1 - t), b = 2 * (1 - t) * t, d = t * t;
    out.push([a * p0[0] + b * c[0] + d * p1[0], a * p0[1] + b * c[1] + d * p1[1]]);
  }
  return out;
};
const circle = (cx, cy, r, n = 28) => {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * Math.PI * 2;
    out.push([cx - r * Math.sin(t), cy - r * Math.cos(t)]); // top, then left: anticlockwise on screen
  }
  return out;
};

// Consonants in a unit box. `circle` entries are placed later so that ㅇ stays round in any box.
// Each entry: { strokes: [...], alt: [[...strokes in another accepted order/shape]] }
function consonantUnit(j, pos) {
  const curved = pos === 'L'; // ㄱ ㅋ beside a vertical vowel lean their descender
  const G = curved
    ? [[0.08, 0.12], [0.84, 0.12], ...quad([0.84, 0.12], [0.8, 0.62], [0.42, 0.94], 8).slice(1)]
    : [[0.08, 0.14], [0.9, 0.14], [0.9, 0.92]];
  const ZA = [[0.1, 0.12], [0.8, 0.12], ...quad([0.8, 0.12], [0.58, 0.58], [0.08, 0.94], 8).slice(1)]; // フ
  const ZB = quad([0.47, 0.5], [0.66, 0.76], [0.94, 0.92], 6);
  const zAlt = [[[0.08, 0.12], [0.92, 0.12]], quad([0.5, 0.12], [0.42, 0.64], [0.08, 0.94], 8), quad([0.48, 0.44], [0.64, 0.74], [0.94, 0.92], 6)];
  const shrink = (strokes, y0) => strokes.map((s) => s.map(([x, y]) => [x, y0 + y * (1 - y0)]));
  switch (j) {
    case 'ㄱ': return { strokes: [G] };
    case 'ㄴ': return { strokes: [[[0.12, 0.08], [0.12, 0.88], [0.92, 0.88]]] };
    case 'ㄷ': return { strokes: [[[0.1, 0.12], [0.88, 0.12]], [[0.12, 0.12], [0.12, 0.88], [0.92, 0.88]]] };
    case 'ㄹ': return { strokes: [[[0.1, 0.1], [0.86, 0.1], [0.86, 0.48]], [[0.12, 0.48], [0.86, 0.48]], [[0.12, 0.48], [0.12, 0.9], [0.92, 0.9]]] };
    case 'ㅁ': return { strokes: [[[0.12, 0.12], [0.12, 0.88]], [[0.12, 0.12], [0.88, 0.12], [0.88, 0.88]], [[0.12, 0.88], [0.88, 0.88]]] };
    case 'ㅂ': return { strokes: [[[0.14, 0.08], [0.14, 0.9]], [[0.86, 0.08], [0.86, 0.9]], [[0.14, 0.48], [0.86, 0.48]], [[0.14, 0.9], [0.86, 0.9]]] };
    case 'ㅅ': return { strokes: [quad([0.54, 0.08], [0.46, 0.62], [0.06, 0.94]), quad([0.47, 0.42], [0.64, 0.74], [0.94, 0.92], 6)] };
    case 'ㅇ': return { strokes: [{ circle: [0.5, 0.5, 0.42] }] };
    case 'ㅈ': return { strokes: [ZA, ZB], alt: [zAlt] };
    case 'ㅊ': {
      const top = [[0.5, 0.0], [0.5, 0.16]];
      const rest = shrink([ZA, ZB], 0.26);
      return { strokes: [top, ...rest], alt: [[[[0.36, 0.08], [0.64, 0.08]], ...rest], [top, ...shrink(zAlt, 0.26)]] };
    }
    case 'ㅋ': return { strokes: [G, curved ? [[0.1, 0.5], [0.76, 0.5]] : [[0.1, 0.52], [0.88, 0.52]]] };
    case 'ㅌ': {
      const s1 = [[0.1, 0.1], [0.88, 0.1]], s2 = [[0.12, 0.49], [0.86, 0.49]], s3 = [[0.12, 0.1], [0.12, 0.9], [0.92, 0.9]];
      return { strokes: [s1, s2, s3], alt: [[s1, s3, s2]] };
    }
    case 'ㅍ': return { strokes: [[[0.06, 0.12], [0.94, 0.12]], [[0.32, 0.12], [0.36, 0.88]], [[0.68, 0.12], [0.64, 0.88]], [[0.04, 0.88], [0.96, 0.88]]] };
    case 'ㅎ': {
      const top = [[0.5, 0.0], [0.5, 0.14]], bar = [[0.12, 0.27], [0.88, 0.27]], ring = { circle: [0.5, 0.66, 0.27] };
      return { strokes: [top, bar, ring], alt: [[[[0.36, 0.07], [0.64, 0.07]], bar, ring]] };
    }
    default: return null;
  }
}

// Place unit strokes into a box [x, y, w, h]; circles stay round.
function place(unit, box) {
  const [bx, by, bw, bh] = box;
  const map = (s) => {
    if (s.circle) {
      const [cx, cy, r] = s.circle;
      const rad = r * Math.min(bw, bh);
      return circle(bx + cx * bw, by + cy * bh, rad);
    }
    return s.map(([x, y]) => [bx + x * bw, by + y * bh]);
  };
  return { strokes: unit.strokes.map(map), alt: (unit.alt || []).map((a) => a.map(map)) };
}

// A consonant (single, double or cluster) in a box; doubles and clusters split the box in two.
function consonantIn(j, box, pos) {
  const parts = DOUBLES[j] ? [DOUBLES[j], DOUBLES[j]] : CLUSTERS[j] || [j];
  if (parts.length === 1) return place(consonantUnit(j, pos), box);
  const [x, y, w, h] = box;
  const gap = w * 0.08, half = (w - gap) / 2;
  const a = place(consonantUnit(parts[0], pos), [x, y, half, h]);
  const b = place(consonantUnit(parts[1], pos), [x + half + gap, y, half, h]);
  // a two-part consonant accepts the alternates of either part, one at a time
  const alt = [...a.alt.map((s) => [...s, ...b.strokes]), ...b.alt.map((s) => [...a.strokes, ...s])];
  return { strokes: [...a.strokes, ...b.strokes], alt };
}

// ---- vowels, drawn straight in block coordinates ------------------------------------------------
const H = (x1, x2, y) => [[x1, y], [x2, y]];
const Vt = (x, y1, y2) => [[x, y1], [x, y2]];

function verticalVowel(v, fin) {
  const top = fin ? 5 : 6, bot = fin ? 60 : 94, mid = fin ? 31 : 50;
  const two = fin ? [24, 40] : [38, 61];
  const x = 70, xa = 60, xb = 84, len = 16;
  switch (v) {
    case 'ㅏ': return { strokes: [Vt(x, top, bot), H(x, x + len, mid)], lbox: 'wide' };
    case 'ㅑ': return { strokes: [Vt(x, top, bot), H(x, x + len, two[0]), H(x, x + len, two[1])], lbox: 'wide' };
    case 'ㅓ': return { strokes: [H(x - len, x, mid), Vt(x, top, bot)], lbox: 'narrow' };
    case 'ㅕ': return { strokes: [H(x - len, x, two[0]), H(x - len, x, two[1]), Vt(x, top, bot)], lbox: 'narrow' };
    case 'ㅣ': return { strokes: [Vt(68, top, bot)], lbox: 'wide' };
    case 'ㅐ': return { strokes: [Vt(xa, top, bot), H(xa, xb, mid), Vt(xb, top, bot)], lbox: 'mid' };
    case 'ㅒ': return { strokes: [Vt(xa, top, bot), H(xa, xb, two[0]), H(xa, xb, two[1]), Vt(xb, top, bot)], lbox: 'mid' };
    case 'ㅔ': return { strokes: [H(xa - 15, xa, mid), Vt(xa, top, bot), Vt(xb, top, bot)], lbox: 'tight' };
    case 'ㅖ': return { strokes: [H(xa - 15, xa, two[0]), H(xa - 15, xa, two[1]), Vt(xa, top, bot), Vt(xb, top, bot)], lbox: 'tight' };
    default: return null;
  }
}

function horizontalVowel(v, fin, x1 = 8, x2 = 92, sx = [50], dx = [36, 64]) {
  switch (v) {
    case 'ㅗ': { const y = fin ? 50 : 70; return { strokes: [Vt(sx[0], y - (fin ? 12 : 20), y), H(x1, x2, y)], y }; }
    case 'ㅛ': { const y = fin ? 50 : 70; return { strokes: [Vt(dx[0], y - (fin ? 12 : 20), y), Vt(dx[1], y - (fin ? 12 : 20), y), H(x1, x2, y)], y }; }
    case 'ㅜ': { const y = fin ? 40 : 52; return { strokes: [H(x1, x2, y), Vt(sx[0] + 4, y, y + (fin ? 18 : 32))], y }; }
    case 'ㅠ': { const y = fin ? 40 : 52; return { strokes: [H(x1, x2, y), Vt(dx[0], y, y + (fin ? 16 : 30)), Vt(dx[1], y, y + (fin ? 16 : 30))], y }; }
    case 'ㅡ': { const y = fin ? 46 : 62; return { strokes: [H(x1, x2, y)], y }; }
    default: return null;
  }
}

function mixedVowel(v, fin) {
  const [h, r] = VOWEL_PARTS[v];
  const top = 4, bot = fin ? 62 : 96;
  const out = [];
  let lboxBottom;
  // the horizontal half, on the left
  if (h === 'ㅗ') {
    const y = fin ? 46 : 64, x2 = r === 'ㅐ' ? 64 : 72;
    out.push(Vt(36, y - (fin ? 10 : 16), y), H(6, x2, y));
    lboxBottom = fin ? 30 : 42;
  } else if (h === 'ㅜ') {
    const y = fin ? 36 : 46, x2 = r === 'ㅓ' || r === 'ㅔ' ? 56 : 72;
    out.push(H(6, x2, y), Vt(34, y, y + (fin ? 18 : 30)));
    lboxBottom = fin ? 28 : 36;
  } else {
    const y = fin ? 44 : 60;
    out.push(H(6, 72, y));
    lboxBottom = fin ? 34 : 44;
  }
  // the vertical half, on the right
  const mid = fin ? 42 : 58;
  if (r === 'ㅏ') out.push(Vt(82, top, bot), H(82, 95, fin ? 30 : 50));
  else if (r === 'ㅓ') out.push(H(62, 82, mid), Vt(82, top, bot));
  else if (r === 'ㅣ') out.push(Vt(82, top, bot));
  else if (r === 'ㅐ') out.push(Vt(74, top, bot), H(74, 92, fin ? 30 : 50), Vt(92, top, bot));
  else if (r === 'ㅔ') out.push(H(60, 74, mid), Vt(74, top, bot), Vt(92, top, bot));
  return { strokes: out, lboxBottom, right: r === 'ㅐ' || r === 'ㅔ' ? 60 : 66 };
}

const LBOX_VERTICAL = { wide: [8, 54], mid: [6, 48], narrow: [6, 46], tight: [4, 36] };

// Every stroke of a syllable, in writing order, with the parts named for the screen.
export function syllableStrokes(ch) {
  const d = decompose(ch);
  if (!d) return jamoStrokes(ch);
  const fin = !!d.t;
  const parts = [];
  let vowel, lbox, fbox = fin ? [18, 66, 64, 28] : null;
  const shape = ['ㅗ', 'ㅛ', 'ㅜ', 'ㅠ', 'ㅡ'].includes(d.v) ? 'h' : VOWEL_PARTS[d.v] ? 'm' : 'v';
  if (shape === 'v') {
    vowel = verticalVowel(d.v, fin);
    const [x0, x1] = LBOX_VERTICAL[vowel.lbox];
    lbox = fin ? [x0 + 2, 8, x1 - x0 - 2, 44] : [x0, 16, x1 - x0, 68];
    parts.push({ part: 'initial', jamo: d.l, ...consonantIn(d.l, lbox, 'L') });
  } else if (shape === 'h') {
    vowel = horizontalVowel(d.v, fin);
    const bottom = d.v === 'ㅜ' || d.v === 'ㅠ' ? vowel.y - 10 : d.v === 'ㅡ' ? vowel.y - 12 : vowel.y - (fin ? 16 : 24);
    lbox = [24, fin ? 6 : 8, 52, bottom - (fin ? 6 : 8)];
    parts.push({ part: 'initial', jamo: d.l, ...consonantIn(d.l, lbox, 'T') });
  } else {
    vowel = mixedVowel(d.v, fin);
    lbox = [8, fin ? 5 : 6, vowel.right - 14, vowel.lboxBottom - (fin ? 5 : 6)];
    parts.push({ part: 'initial', jamo: d.l, ...consonantIn(d.l, lbox, 'T') });
    if (fin) fbox = [18, 70, 64, 25];
  }
  parts.push({ part: 'vowel', jamo: d.v, strokes: vowel.strokes, alt: [] });
  if (fin) parts.push({ part: 'final', jamo: d.t, ...consonantIn(d.t, fbox, 'F') });
  return finish(parts);
}

// A single jamo drawn alone, large in the block.
export function jamoStrokes(j) {
  let parts;
  if (VOWEL_PARTS[j] || ['ㅏ', 'ㅐ', 'ㅑ', 'ㅒ', 'ㅓ', 'ㅔ', 'ㅕ', 'ㅖ', 'ㅗ', 'ㅛ', 'ㅜ', 'ㅠ', 'ㅡ', 'ㅣ'].includes(j)) {
    let v;
    if (['ㅗ', 'ㅛ', 'ㅜ', 'ㅠ', 'ㅡ'].includes(j)) {
      v = horizontalVowel(j, false, 10, 90, [50], [34, 66]);
      // centre a horizontal vowel in the block
      const ys = v.strokes.flat().map((p) => p[1]);
      const dy = 50 - (Math.min(...ys) + Math.max(...ys)) / 2;
      v.strokes = v.strokes.map((s) => s.map(([x, y]) => [x, y + dy]));
    } else if (VOWEL_PARTS[j]) {
      v = mixedVowel(j, false);
      v.strokes = v.strokes.map((s) => s.map(([x, y]) => [x - 2, y]));
    } else {
      v = verticalVowel(j, false);
      const xs = v.strokes.flat().map((p) => p[0]);
      const dx = 50 - (Math.min(...xs) + Math.max(...xs)) / 2;
      v.strokes = v.strokes.map((s) => s.map(([x, y]) => [x + dx, y]));
    }
    parts = [{ part: 'vowel', jamo: j, strokes: v.strokes, alt: [] }];
  } else {
    const wide = DOUBLES[j] || CLUSTERS[j];
    const box = wide ? [6, 22, 88, 56] : [18, 14, 64, 72];
    parts = [{ part: 'consonant', jamo: j, ...consonantIn(j, box, 'T') }];
  }
  return finish(fitParts(parts, DOUBLES[j] || CLUSTERS[j] ? 74 : 62));
}

// Scale a lone letter so its larger side is `size` units, centred in the block.
function fitParts(parts, size) {
  const pts = parts.flatMap((p) => p.strokes.flat());
  const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const k = size / Math.max(x1 - x0, y1 - y0, 1);
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const tf = (s) => s.map(([x, y]) => [50 + (x - cx) * k, 50 + (y - cy) * k]);
  return parts.map((p) => ({ ...p, strokes: p.strokes.map(tf), alt: (p.alt || []).map((a) => a.map(tf)) }));
}

// Flatten parts into one ordered stroke list; alternates are whole-syllable orders built by swapping
// one part's strokes for one of its accepted alternates.
function finish(parts) {
  const strokes = [], owner = [];
  parts.forEach((p, i) => p.strokes.forEach((s) => { strokes.push(s); owner.push(i); }));
  const alts = [];
  parts.forEach((p, i) => {
    for (const a of p.alt || []) {
      const list = [];
      parts.forEach((q, k) => list.push(...(k === i ? a : q.strokes)));
      alts.push(list);
    }
  });
  return { parts: parts.map(({ part, jamo, strokes: s }) => ({ part, jamo, count: s.length })), strokes, owner, alts };
}

export function strokeCount(ch) { return syllableStrokes(ch).strokes.length; }

// ---- geometry for matching ------------------------------------------------------------------------
export const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export function length(pts) { let L = 0; for (let i = 1; i < pts.length; i++) L += dist(pts[i - 1], pts[i]); return L; }
export function resample(pts, n = 32) {
  if (pts.length === 1) return Array.from({ length: n }, () => pts[0]);
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + dist(pts[i - 1], pts[i]));
  const L = cum[cum.length - 1];
  if (!L) return Array.from({ length: n }, () => pts[0]);
  const out = [];
  let j = 0;
  for (let k = 0; k < n; k++) {
    const t = (L * k) / (n - 1);
    while (j < cum.length - 2 && cum[j + 1] < t) j++;
    const seg = cum[j + 1] - cum[j] || 1, r = Math.min(1, Math.max(0, (t - cum[j]) / seg));
    out.push([pts[j][0] + (pts[j + 1][0] - pts[j][0]) * r, pts[j][1] + (pts[j + 1][1] - pts[j][1]) * r]);
  }
  return out;
}
const signedArea = (p) => { let s = 0; for (let i = 0; i < p.length - 1; i++) s += p[i][0] * p[i + 1][1] - p[i + 1][0] * p[i][1]; return s / 2; };
const centroid = (p) => [p.reduce((a, q) => a + q[0], 0) / p.length, p.reduce((a, q) => a + q[1], 0) / p.length];
const isClosed = (p) => dist(p[0], p[p.length - 1]) < 0.25 * length(p);

// Compare a drawn stroke with the expected one. Returns { ok, reason } where reason is one of
// 'ok', 'direction', 'position', 'shape', 'short', 'long'. leniency > 1 accepts rougher strokes.
export function matchStroke(drawn, expected, leniency = 1) {
  if (drawn.length < 2) return { ok: false, reason: 'short', score: 0 };
  const E = resample(expected, 32), U = resample(drawn, 32);
  const lenE = length(expected), lenU = length(drawn);
  if (isClosed(expected)) {
    const cE = centroid(E), cU = centroid(U);
    const rE = E.reduce((a, q) => a + dist(q, cE), 0) / E.length, rU = U.reduce((a, q) => a + dist(q, cU), 0) / U.length;
    const centreOk = dist(cE, cU) < Math.max(9, rE * 0.7) * leniency;
    const sizeOk = rU > rE * 0.45 / leniency && rU < rE * 1.9 * leniency;
    const closedEnough = dist(U[0], U[U.length - 1]) < Math.max(14, rU * 1.3) * leniency;
    const sameTurn = Math.sign(signedArea(U)) === Math.sign(signedArea(E));
    if (!centreOk) return { ok: false, reason: 'position', score: 0 };
    if (!sizeOk || !closedEnough) return { ok: false, reason: 'shape', score: 0 };
    if (!sameTurn) return { ok: false, reason: 'direction', score: 0.5 };
    return { ok: true, reason: 'ok', score: 1 };
  }
  const avg = averageDistance(E, U);
  const avgRev = E.reduce((a, q, i) => a + dist(q, U[U.length - 1 - i]), 0) / E.length;
  const startD = dist(E[0], U[0]), endD = dist(E[E.length - 1], U[U.length - 1]);
  const short = lenE < 16;
  const tolAvg = (short ? 11 : 13) * leniency, tolEnd = (short ? 13 : 19) * leniency;
  const ratio = lenU / lenE;
  // which way the stroke travels, start to end: a reversed short stroke still lies in the right place
  const dE = [E[E.length - 1][0] - E[0][0], E[E.length - 1][1] - E[0][1]];
  const dU = [U[U.length - 1][0] - U[0][0], U[U.length - 1][1] - U[0][1]];
  const nE = Math.hypot(...dE), nU = Math.hypot(...dU);
  const cos = nE > 0 && nU > 0 ? (dE[0] * dU[0] + dE[1] * dU[1]) / (nE * nU) : 1;
  if (nE > 5 && nU > 3 && cos < 0.1 && avgRev <= tolAvg * 1.2) return { ok: false, reason: 'direction', score: 0.3 };
  if (avg <= tolAvg && startD <= tolEnd && endD <= tolEnd) {
    if (ratio < 0.4 / leniency && !short) return { ok: false, reason: 'short', score: 0.5 };
    if (ratio > 2.2 * leniency) return { ok: false, reason: 'long', score: 0.5 };
    return { ok: true, reason: 'ok', score: Math.max(0, 1 - avg / (tolAvg * 1.6)), avg };
  }
  if (avgRev <= tolAvg) return { ok: false, reason: 'direction', score: 0.3 };
  const cE = centroid(E), cU = centroid(U);
  if (dist(cE, cU) > 18 * leniency) return { ok: false, reason: 'position', score: 0 };
  return { ok: false, reason: 'shape', score: 0 };
}

function averageDistance(E, U) {
  return E.reduce((a, q, i) => a + dist(q, U[i]), 0) / E.length;
}

// Judge a drawn stroke when stroke `expected` is due. Accept it only when it matches that stroke and
// no other stroke of the character fits it clearly better; when another stroke fits better, report it
// so the screen can say "that is stroke 4 — keep the order".
export function judge(drawn, strokes, expected, leniency = 1) {
  const res = matchStroke(drawn, strokes[expected], leniency);
  const U = resample(drawn, 32);
  let best = -1, bestAvg = Infinity;
  strokes.forEach((s, i) => {
    if (isClosed(s)) { if (matchStroke(drawn, s, leniency).ok && i !== expected && bestAvg > 4) { best = i; bestAvg = 4; } return; }
    const a = averageDistance(resample(s, 32), U);
    if (a < bestAvg) { bestAvg = a; best = i; }
  });
  if (res.ok) {
    if (best !== expected && best > -1 && !isClosed(strokes[expected]) && bestAvg < res.avg * 0.7 && matchStroke(drawn, strokes[best], leniency).ok) {
      return { ok: false, reason: 'order', other: best };
    }
    return { ...res, other: null };
  }
  if (best > -1 && best !== expected && matchStroke(drawn, strokes[best], leniency).ok) return { ok: false, reason: 'order', other: best };
  return { ...res, other: null };
}

// Turn a polyline into an SVG path.
export const toPath = (pts) => 'M' + pts.map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L');
