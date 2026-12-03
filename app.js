/* Hämta rätt antal — precis så många som siffran
   Siffran på skylten visar hur många saker barnet ska hämta. Saken ligger i gläntan, barnet
   trycker på den och den flyger ner i korgen — en sak per fack. När alla fack är fyllda stannar
   leken av sig själv: "precis tre!" Trycker barnet på en fjärde sak vinkas det vänligt av
   ("Stopp! Det räcker.") utan att något tas bort eller straffas.

   Tränar: ett-till-ett (en sak per fack), kardinalitet (sista talet = hur många) och att kunna
   SLUTA räkna på rätt tal — "counting out", som är svårare än att räkna en färdig hög
   (Oregon Object Counting Progression; HeadStart P-MATH 3). Ingen förlust, ingen tidspress.
   Figuren är Kotten (kotten.js). Allt ritas i canvas, inget CDN, inget att läsa för att spela. */
'use strict';

/* Skolappars kodsnutt: rapportera omgångar */
function skolStart() { try { window.skolappar?.event('round_start'); } catch (e) {} }
function skolKlar(pct) { try { window.skolappar?.event('round_done', Math.max(0, Math.min(100, Math.round(pct)))); } catch (e) {} }
function skolNiva(n) { try { window.skolappar?.event('level', Math.max(1, Math.min(50, Math.round(n)))); } catch (e) {} }

const cv = document.getElementById('c');
const ctx = cv.getContext('2d');

/* ---------------- färger ---------------- */
const COL = {
  ink: '#3f3a34', dim: '#7d766c', cream: '#fffaf3',
  sky1: '#fdf4e6', sky2: '#f7e0be',
  grass: '#c6d9a5', grassD: '#a4bd7f', grassL: '#dbe8be',
  tree: '#93b16d', treeD: '#6f8f4f', trunk: '#a9793f',
  leaf: '#d98b45', leafD: '#b4642c', berry: '#c94b48',
  wood: '#c39a63', woodD: '#9a7038', woodL: '#d9b383',
  star: '#f7c948', starD: '#dfa616',
  mint: '#7bcbb6', mintD: '#4fae94'
};

/* ---------------- slag av saker ---------------- */
const SLAG = {
  blabar: { plural: 'blåbär', singel: 'ett blåbär', farg: '#4b5fa8' },
  svamp: { plural: 'svampar', singel: 'en svamp', farg: '#d2493f' },
  sten: { plural: 'stenar', singel: 'en sten', farg: '#9aa0a6' },
  ekollon: { plural: 'ekollon', singel: 'ett ekollon', farg: '#b78b4f' }
};

/* sex rundor: siffra och sak. Antalet saker i gläntan är alltid siffran + 3,
   så det finns något att välja bort. */
const RUNDOR = [
  { d: 'blabar', n: 2 },
  { d: 'svamp', n: 3 },
  { d: 'sten', n: 4 },
  { d: 'ekollon', n: 1 },
  { d: 'blabar', n: 5 },
  { d: 'svamp', n: 4 }
];
const ANTAL = RUNDOR.length;
const ORD = ['', 'ett', 'två', 'tre', 'fyra', 'fem', 'sex', 'sju', 'åtta', 'nio', 'tio'];
const EXTRA = 3;
const FRI_MAX = 8;

/* ---------------- tillstånd ---------------- */
let W = 0, H = 0, DPR = 1;
const L = {};
const G = {
  screen: 'intro', runda: 0, stjarnor: 0,
  n: 3, slag: 'blabar', items: [], count: 0, landed: 0,
  picks: [], phase: 'samla', taken: 0, until: 0,
  bubble: null, wig: null, wigT: 0, pop: -9, conf: [],
  t: 0, lastTap: 0, said: 0, free: false
};

function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function runda() { return RUNDOR[Math.min(G.runda, ANTAL - 1)]; }
function plural() { return SLAG[G.slag].plural; }

/* ---------------- canvas och layout ---------------- */
function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2.5);
  W = Math.max(300, window.innerWidth || 300);
  H = Math.max(300, window.innerHeight || 300);
  cv.width = Math.round(W * DPR);
  cv.height = Math.round(H * DPR);
  cv.style.width = W + 'px';
  cv.style.height = H + 'px';
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  layout();
}
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 140));

function layout() {
  L.portrait = H >= W;
  L.titleFs = clamp(Math.min(W * 0.052, 31), 17, 31);
  L.starR = clamp(Math.min(W, H) * 0.0135, 6, 11);
  L.titleY = Math.max(L.titleFs * 1.05, L.starR * 3.9 + 10, H * 0.042);
  L.qFs = clamp(Math.min(W * 0.038, 23), 13, 23);
  L.qY = L.titleY + L.titleFs * 1.55 + L.qFs * 0.55;

  const n = Math.max(1, G.n);
  L.bh = clamp(H * 0.105, 58, 96);
  L.by = H - Math.max(14, H * 0.028);
  L.bw = clamp(Math.max(n, 3) * 92 + 74, W * 0.52, Math.min(W * 0.86, 520));
  L.basketTop = L.by - L.bh * 1.30;
  L.bx = W * (L.portrait ? 0.575 : 0.56);
  L.bw = Math.min(L.bw, W * 0.86);
  L.bx = clamp(L.bx, L.bw / 2 + 6, W - L.bw / 2 - 6);
  L.slotGap = Math.min((L.bw - 56) / Math.max(n, 1), 88);
  L.slotR = clamp(Math.min(L.slotGap * 0.36, L.bh * 0.28), 12, 27);
  L.slotY = L.basketTop + L.bh * 0.50;
  L.digitR = clamp(L.bh * 0.58, 24, 42);
  L.digitY = L.basketTop - L.digitR - 6;

  const top = L.qY + L.qFs * 1.35;
  const bot = L.digitY - L.digitR - 12;
  L.area = { x0: W * 0.06, x1: W * 0.94, y0: top, y1: Math.max(top + 80, bot) };
  const k = Math.max(4, G.items.length);
  L.cols = W >= 560 ? 4 : 3;
  L.rows = Math.ceil(k / L.cols);
  L.cellW = (L.area.x1 - L.area.x0) / L.cols;
  L.cellH = (L.area.y1 - L.area.y0) / L.rows;
  L.itemS = clamp(Math.min(L.cellW * 0.54, L.cellH * 0.52), 28, 82);
  L.hitR = Math.max(42, L.itemS * 0.72);

  L.kottenW = clamp(W * 0.10, 58, 104);
  L.kottenX = Math.max(L.kottenW * 0.55 + 8, W * 0.115);
  L.kottenFeet = H - Math.max(8, H * 0.016);
}

function itemPos(it) {
  const x = L.area.x0 + (it.col + 0.5) * L.cellW + it.jx * L.cellW * 0.17;
  const y = L.area.y0 + (it.row + 0.5) * L.cellH + it.jy * L.cellH * 0.15;
  return { x: x, y: y };
}
function slotPos(i) {
  return { x: L.bx + (i - (G.n - 1) / 2) * L.slotGap, y: L.slotY };
}

/* ---------------- små hjälpare ---------------- */
function rr(x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function el(x, y, rx, ry, fill) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.5, rx), Math.max(0.5, ry), 0, 0, Math.PI * 2);
  ctx.fillStyle = fill; ctx.fill();
}
function elR(x, y, rx, ry, rot, fill) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.5, rx), Math.max(0.5, ry), rot, 0, Math.PI * 2);
  ctx.fillStyle = fill; ctx.fill();
}
function tri(a, b, c, fill) {
  ctx.beginPath();
  ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c[0], c[1]);
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}
function setFont(fs, bold) {
  ctx.font = (bold === false ? '' : 'bold ') + fs.toFixed(1) + 'px ui-rounded, "Trebuchet MS", system-ui, sans-serif';
}
function mw(str, fs, bold) { setFont(fs, bold); return ctx.measureText(str).width; }
function text(str, x, y, fs, col, align, bold) {
  setFont(fs, bold);
  ctx.textAlign = align || 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = col || COL.ink;
  ctx.fillText(str, x, y);
}
/* Centrerad text som pa smala skarmar inte far borja i Kottens 80x80-horn */
function cornerSafe(str, fs, bold) {
  let f = fs, tw = mw(str, f, bold);
  const maxW = Math.max(120, W - 92);
  while (tw > maxW && f > 11) { f -= 0.5; tw = mw(str, f, bold); }
  return { x: Math.max(W / 2, 84 + tw / 2), fs: f };
}
function starPath(x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5;
    const rad = i % 2 ? r * 0.45 : r;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
}
function starP(x, y, r, fill, stroke) {
  starPath(x, y, r);
  ctx.fillStyle = fill; ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = Math.max(1, r * 0.16); ctx.stroke(); }
}

/* ---------------- ljud ---------------- */
let actx = null;
function audio() {
  if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { actx = null; } }
  if (actx && actx.state === 'suspended') actx.resume().catch(() => {});
  return actx;
}
function tone(freq, dur, type, vol, delay, slideTo) {
  const a = actx; if (!a) return;
  const t0 = a.currentTime + (delay || 0);
  const o = a.createOscillator(), g = a.createGain();
  o.type = type || 'sine';
  o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol || 0.05, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(a.destination);
  o.start(t0); o.stop(t0 + dur + 0.03);
}
const SND = {
  tryck: () => tone(520, 0.07, 'sine', 0.028),
  plock: () => { tone(660, 0.10, 'triangle', 0.045, 0, 880); },
  tick: (i) => tone(520 + (i || 1) * 70, 0.10, 'triangle', 0.042),
  stopp: () => { tone(300, 0.12, 'sine', 0.03, 0, 240); tone(240, 0.14, 'sine', 0.022, 0.11, 190); },
  ratt: () => { [784, 988, 1319].forEach((f, i) => tone(f, 0.16, 'triangle', 0.05, i * 0.07)); },
  win: () => { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.30, 'triangle', 0.05, i * 0.12)); }
};

/* ---------------- röst ---------------- */

function speak(str, now) {
  /* rösten är en inspelad mp3-fil (Shipholm TTS) – saknas den är appen tyst */
  if (!str) return;
  if (window.__rost && window.__rost(str)) return;
}
function say(str, sec) { G.bubble = { text: str, t: sec || 1.8 }; }
function fraga() {
  if (G.free) return 'Hur många har du i korgen?';
  if (G.n === 1) return 'Hämta ' + SLAG[G.slag].singel + '.';
  return 'Hämta ' + ORD[G.n] + ' ' + plural() + '.';
}

/* ---------------- gläntan ---------------- */
function drawSky() {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, COL.sky1); g.addColorStop(1, COL.sky2);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const sr = Math.min(W, H) * 0.055;
  // solen halls under Skolappars Kotten-horn (80×80 uppe till vanster), kvar till vanster
  const sx = W * 0.10, sy = Math.max(H * 0.075, 84 + sr * 1.55);
  ctx.save(); ctx.globalAlpha = 0.45;
  el(sx, sy, sr * 1.5, sr * 1.5, '#fbe6b4');
  ctx.restore();
  el(sx, sy, sr, sr, '#f7d47a');
}

function drawTree(x, baseY, h, seed, host) {
  const w = h * 0.52;
  ctx.fillStyle = COL.trunk;
  rr(x - w * 0.09, baseY - h * 0.44, w * 0.18, h * 0.44, w * 0.07); ctx.fill();
  const green = host ? COL.treeD : COL.leafD;
  const light = host ? COL.tree : COL.leaf;
  ctx.fillStyle = green;
  for (let i = 0; i < 3; i++) {
    const t = i / 3;
    ctx.beginPath();
    ctx.ellipse(x + Math.sin(seed + i) * w * 0.05, baseY - h * (0.30 + t * 0.24),
      w * (1 - t * 0.42) * 0.55, h * 0.44 * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = light;
  for (let i = 0; i < 3; i++) {
    const t = i / 3;
    ctx.beginPath();
    ctx.ellipse(x - w * 0.05 + Math.sin(seed + i) * w * 0.06, baseY - h * (0.34 + t * 0.24) - h * 0.05,
      w * (0.86 - t * 0.4) * 0.5, h * 0.4 * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawGround() {
  const fy = H * (L.portrait ? 0.58 : 0.62);
  ctx.fillStyle = COL.grass;
  ctx.beginPath();
  ctx.moveTo(0, fy);
  ctx.quadraticCurveTo(W * 0.3, fy - H * 0.03, W * 0.55, fy);
  ctx.quadraticCurveTo(W * 0.8, fy + H * 0.028, W, fy - H * 0.012);
  ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COL.grassL;
  ctx.beginPath();
  ctx.moveTo(0, fy + 4);
  ctx.quadraticCurveTo(W * 0.3, fy + 4 - H * 0.03, W * 0.55, fy + 4);
  ctx.quadraticCurveTo(W * 0.8, fy + 4 + H * 0.028, W, fy + 4 - H * 0.012);
  ctx.lineTo(W, fy + 13); ctx.lineTo(0, fy + 13); ctx.closePath();
  ctx.fill();
  const n = Math.round(W / 96);
  for (let i = 0; i < n; i++) {
    const x = (i + 0.4 + Math.sin(i * 2.3) * 0.22) * (W / n);
    const y = fy + H * 0.035 + ((i * 37) % 11) / 11 * (H - fy) * 0.5;
    if (y > L.area.y1 + 40 && y < H - 10) continue;
    ctx.strokeStyle = COL.grassD; ctx.lineWidth = 2; ctx.lineCap = 'round';
    for (let k = -1; k <= 1; k++) {
      ctx.beginPath(); ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + k * 5, y - 7, x + k * 9, y - 13);
      ctx.stroke();
    }
    if (i % 4 === 1 && y < L.area.y1) { el(x + 12, y - 4, 3.2, 3.2, COL.berry); }
  }
}

/* ---------------- sakerna (ritas i en 100×100-ruta kring mitten) ---------------- */
function drawSak(id, x, y, s) {
  ctx.save();
  ctx.translate(x - s / 2, y - s / 2);
  ctx.scale(s / 100, s / 100);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (id === 'blabar') {
    /* tre bär i en klase */
    ctx.strokeStyle = '#5f8f4c'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(50, 22); ctx.quadraticCurveTo(50, 34, 44, 42); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(50, 22); ctx.quadraticCurveTo(56, 34, 62, 44); ctx.stroke();
    elR(64, 18, 14, 7, -0.5, '#6aa652');
    [[38, 50, 18], [63, 48, 17], [51, 70, 18]].forEach(function (b) {
      el(b[0], b[1], b[2], b[2] * 0.96, '#4b5fa8');
      el(b[0] - b[2] * 0.3, b[1] - b[2] * 0.34, b[2] * 0.30, b[2] * 0.22, 'rgba(255,255,255,.42)');
      /* stjärnformen ovanpå bäret */
      ctx.strokeStyle = '#2f3f7d'; ctx.lineWidth = 1.8;
      var a = b[0], c = b[1] - b[2] * 0.72;
      for (var q = 0; q < 5; q++) {
        var ang = -Math.PI / 2 + q * Math.PI * 2 / 5;
        ctx.beginPath(); ctx.moveTo(a, c);
        ctx.lineTo(a + Math.cos(ang) * b[2] * 0.34, c + Math.sin(ang) * b[2] * 0.34);
        ctx.stroke();
      }
    });
  } else if (id === 'svamp') {
    /* fot och hatt */
    rr(41, 46, 18, 44, 8); ctx.fillStyle = '#f4e7cd'; ctx.fill();
    ctx.strokeStyle = '#d8c39f'; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(14, 52);
    ctx.bezierCurveTo(14, 20, 86, 20, 86, 52);
    ctx.quadraticCurveTo(50, 60, 14, 52);
    ctx.closePath();
    ctx.fillStyle = '#d2493f'; ctx.fill();
    ctx.strokeStyle = '#a83b34'; ctx.lineWidth = 2.4; ctx.stroke();
    el(34, 40, 7, 5.4, '#fdf1e4');
    el(56, 34, 6, 4.8, '#fdf1e4');
    el(68, 45, 5, 4, '#fdf1e4');
    el(46, 46, 4, 3.2, '#fdf1e4');
  } else if (id === 'sten') {
    ctx.beginPath();
    ctx.moveTo(18, 66);
    ctx.bezierCurveTo(14, 44, 30, 24, 52, 24);
    ctx.bezierCurveTo(74, 24, 88, 44, 84, 66);
    ctx.bezierCurveTo(80, 84, 26, 84, 18, 66);
    ctx.closePath();
    ctx.fillStyle = '#9aa0a6'; ctx.fill();
    ctx.strokeStyle = '#7c8288'; ctx.lineWidth = 2.4; ctx.stroke();
    el(40, 40, 15, 9, 'rgba(255,255,255,.34)');
    el(66, 60, 6, 4, 'rgba(255,255,255,.20)');
    ctx.strokeStyle = 'rgba(90,95,100,.45)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(58, 30); ctx.lineTo(62, 46); ctx.lineTo(56, 54); ctx.stroke();
  } else {
    /* ekollon */
    ctx.strokeStyle = '#7a5330'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(50, 24); ctx.lineTo(54, 14); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(50, 26);
    ctx.bezierCurveTo(76, 28, 78, 66, 50, 88);
    ctx.bezierCurveTo(22, 66, 24, 28, 50, 26);
    ctx.closePath();
    ctx.fillStyle = '#c79a5e'; ctx.fill();
    ctx.strokeStyle = '#9a7038'; ctx.lineWidth = 2.2; ctx.stroke();
    /* hatten */
    ctx.beginPath();
    ctx.moveTo(22, 34);
    ctx.quadraticCurveTo(50, 8, 78, 34);
    ctx.quadraticCurveTo(50, 46, 22, 34);
    ctx.closePath();
    ctx.fillStyle = '#8a6038'; ctx.fill();
    ctx.strokeStyle = '#6b4a2a'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.18)';
    for (var r = 0; r < 3; r++) el(36 + r * 13, 28 + (r % 2) * 3, 2.6, 2.2, 'rgba(255,255,255,.22)');
    el(40, 52, 9, 6, 'rgba(255,255,255,.30)');
  }
  ctx.restore();
}

/* ---------------- skärmdelar ---------------- */
function drawStars() {
  const n = ANTAL, r = L.starR, gap = r * 2.4;
  const x0 = W - 12 - r - (n - 1) * gap, y = Math.max(r + 6, L.titleY * 0.55);
  for (let i = 0; i < n; i++) {
    const x = x0 + i * gap;
    if (i < G.stjarnor) {
      const pop = (i === G.stjarnor - 1) ? 1 + Math.max(0, 0.5 - G.pop * 0.8) : 1;
      starP(x, y, r * pop, COL.star, COL.starD);
    } else {
      starPath(x, y, r * 0.9);
      ctx.strokeStyle = 'rgba(63,58,52,.22)'; ctx.lineWidth = 2; ctx.stroke();
    }
  }
}

function header() {
  text('Hämta rätt antal', W / 2, L.titleY + L.titleFs * 0.5, L.titleFs, COL.ink);
  if (G.screen !== 'spel') return;
  let q;
  if (G.phase === 'full') q = 'Precis ' + ORD[G.n] + '!';
  else q = fraga();
  text(q, W / 2, L.qY, L.qFs, G.phase === 'full' ? '#3f8a7a' : COL.dim, 'center', G.phase === 'full');
}

function drawBubble() {
  if (!G.bubble || G.bubble.t <= 0) return;
  const b = G.bubble;
  const fs = clamp(Math.min(W, H) * 0.030, 13, 19);
  const tw = Math.min(W - 24, mw(b.text, fs) + fs * 2.2);
  const h = fs * 2.0;
  const x = clamp(W / 2 - tw / 2, 8, W - tw - 8);
  const y = Math.max(L.qY + L.qFs * 1.4, L.area.y0 + (L.area.y1 - L.area.y0) * 0.06);
  ctx.save(); ctx.globalAlpha = clamp(b.t / 0.3, 0, 1);
  rr(x, y, tw, h, h / 2);
  ctx.fillStyle = 'rgba(255,250,243,.97)'; ctx.fill();
  ctx.strokeStyle = 'rgba(63,58,52,.15)'; ctx.lineWidth = 2; ctx.stroke();
  text(b.text, x + tw / 2, y + h / 2, fs, COL.ink);
  ctx.restore();
}

/* korgen: bakkant, fack, saker, framkant — i den ordningen */
function drawKorg() {
  const n = G.n, w = L.bw, cx = L.bx, topY = L.basketTop, h = L.bh;
  const ins = w * 0.035;
  const full = G.phase === 'full';

  /* skugga */
  el(cx, L.by - 2, w * 0.52, h * 0.14, 'rgba(80,70,55,.16)');

  /* öppningen: trapets, bredare upptill, mörk insida */
  ctx.beginPath();
  ctx.moveTo(cx - w / 2 - ins, topY);
  ctx.lineTo(cx + w / 2 + ins, topY);
  ctx.lineTo(cx + w / 2 - ins * 0.2, topY + h * 1.02);
  ctx.lineTo(cx - w / 2 + ins * 0.2, topY + h * 1.02);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, topY, 0, topY + h);
  g.addColorStop(0, '#6b4a2a'); g.addColorStop(1, '#9a7038');
  ctx.fillStyle = g; ctx.fill();

  /* ljus bakkant */
  ctx.strokeStyle = 'rgba(255,246,226,.55)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(cx - w / 2 - ins, topY + 1.5); ctx.lineTo(cx + w / 2 + ins, topY + 1.5); ctx.stroke();

  /* facken: ett tomt fack per sak som ska hämtas */
  for (let i = 0; i < n; i++) {
    const p = slotPos(i);
    ctx.beginPath(); ctx.arc(p.x, L.slotY, L.slotR, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,250,243,.10)'; ctx.fill();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = 'rgba(255,246,226,.50)'; ctx.lineWidth = 2;
    ctx.stroke();
    ctx.setLineDash([]);
  }

  /* sakerna som redan landat */
  const size = Math.min(L.slotR * 2.25, h * 0.95);
  for (let i = 0; i < G.landed && i < n; i++) {
    const p = slotPos(i);
    drawSak(G.slots[i] || G.slag, p.x, L.slotY + size * 0.04, size);
  }

  /* framsidan: flätad korgkant som skär sakenas nederdel */
  const fy = topY + h * 0.60;
  const fh = h * 0.70;
  ctx.beginPath();
  ctx.moveTo(cx - w / 2, fy);
  ctx.lineTo(cx + w / 2, fy);
  ctx.lineTo(cx + w / 2 - ins, fy + fh);
  ctx.lineTo(cx - w / 2 + ins, fy + fh);
  ctx.closePath();
  const gf = ctx.createLinearGradient(0, fy, 0, fy + fh);
  gf.addColorStop(0, COL.woodL); gf.addColorStop(1, COL.wood);
  ctx.fillStyle = gf; ctx.fill();
  ctx.strokeStyle = COL.woodD; ctx.lineWidth = 2; ctx.stroke();
  /* flätrader */
  ctx.strokeStyle = 'rgba(154,112,56,.45)'; ctx.lineWidth = 1.6;
  for (let r = 1; r < 4; r++) {
    const yy = fy + (fh * r) / 4;
    ctx.beginPath();
    ctx.moveTo(cx - w / 2 + ins * (r + 1) / 4, yy);
    ctx.lineTo(cx + w / 2 - ins * (r + 1) / 4, yy);
    ctx.stroke();
  }
  for (let c2 = 0; c2 <= 6; c2++) {
    const xx = cx - w / 2 + (w * c2) / 6;
    ctx.beginPath();
    ctx.moveTo(xx, fy + 2);
    ctx.lineTo(cx + (xx - cx) * 0.94, fy + fh - 2);
    ctx.stroke();
  }
  /* överkant */
  ctx.strokeStyle = COL.woodD; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(cx - w / 2, fy); ctx.lineTo(cx + w / 2, fy); ctx.stroke();

  /* skylten med siffran */
  const dy = L.digitY;
  el(cx, dy + 3, L.digitR * 1.04, L.digitR * 1.0, 'rgba(80,70,55,.14)');
  el(cx, dy, L.digitR, L.digitR, full ? '#8fd9c4' : COL.star);
  ctx.strokeStyle = full ? COL.mintD : COL.starD; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, dy, L.digitR, 0, Math.PI * 2); ctx.stroke();
  const ds = G.free ? String(G.count) : String(G.n);
  text(ds, cx, dy + L.digitR * 0.04, L.digitR * 1.30, COL.ink);
  if (full) {
    const pr = L.digitR * (1.25 + 0.10 * Math.sin(G.t * 6));
    ctx.strokeStyle = 'rgba(247,201,72,' + (0.45 + 0.35 * Math.sin(G.t * 6)) + ')';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(cx, dy, pr, 0, Math.PI * 2); ctx.stroke();
  }
  G.hits.push({ id: 'korg', kind: 'korg', x: cx, y: L.slotY + h * 0.30, r: Math.min(w * 0.44, h * 0.85) });
}

function drawMossa() {
  const a = L.area, pad = L.itemS * 0.40;
  rr(a.x0 - pad, a.y0 - pad * 0.55, (a.x1 - a.x0) + pad * 2, (a.y1 - a.y0) + pad * 1.1, Math.min(46, L.itemS * 0.55));
  ctx.fillStyle = 'rgba(219,232,190,.62)'; ctx.fill();
  ctx.strokeStyle = 'rgba(164,189,127,.50)'; ctx.lineWidth = 3; ctx.stroke();
  /* några grästuvor i mossan så sakerna ligger på mark, inte i luften */
  const n = Math.max(3, Math.round((a.x1 - a.x0) / (L.itemS * 1.9)));
  ctx.strokeStyle = 'rgba(142,170,102,.55)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const x = a.x0 + ((i + 0.5) / n) * (a.x1 - a.x0) + Math.sin(i * 3.1) * 14;
    const y = a.y1 - 6 - ((i * 29) % 9);
    for (let k = -1; k <= 1; k++) {
      ctx.beginPath(); ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + k * 4, y - 6, x + k * 7, y - 12);
      ctx.stroke();
    }
  }
}

function drawGlade() {
  if (G.items.length) drawMossa();
  for (let i = 0; i < G.items.length; i++) {
    const it = G.items[i];
    if (it.taken) continue;
    const p = itemPos(it);
    const wig = (G.wig === i && G.wigT > 0) ? Math.sin(G.t * 42) * L.itemS * 0.10 : 0;
    const bob = Math.sin(G.t * 2 + i * 0.9) * L.itemS * 0.012;
    el(p.x + wig, p.y + L.itemS * 0.40, L.itemS * 0.40, L.itemS * 0.11, 'rgba(80,70,55,.13)');
    drawSak(it.id, p.x + wig, p.y + bob, L.itemS);
    G.hits.push({
      id: 'sak:' + i, kind: 'sak', idx: i,
      x: p.x, y: p.y, r: Math.max(L.hitR, L.itemS * 0.62)
    });
  }
}

/* saken som flyger från gläntan ner i facket */
function drawPicks() {
  for (let i = 0; i < G.picks.length; i++) {
    const pk = G.picks[i];
    const to = slotPos(pk.idx);
    const p = pk.p;
    const mx = (pk.x0 + to.x) / 2;
    const my = Math.min(pk.y0, to.y) - H * 0.10;
    const ip = 1 - p;
    const x = ip * ip * pk.x0 + 2 * ip * p * mx + p * p * to.x;
    const y = ip * ip * pk.y0 + 2 * ip * p * my + p * p * to.y;
    const s = L.itemS * (1 - 0.30 * p);
    ctx.save(); ctx.globalAlpha = 0.25 + 0.75 * (1 - p * 0.3);
    drawSak(pk.id, x, y, s);
    ctx.restore();
  }
}

function drawKotten() {
  const wave = G.phase === 'full' ? 0.6 + Math.sin(G.t * 6) * 0.28 : 0.14 + Math.sin(G.t * 1.8) * 0.08;
  const hop = G.phase === 'full' ? Math.abs(Math.sin(G.t * 5.2)) * L.kottenW * 0.10 : 0;
  el(L.kottenX, L.kottenFeet + 2, L.kottenW * 0.34, L.kottenW * 0.085, 'rgba(80,70,55,.16)');
  KOTTEN.drawAtFeet(ctx, L.kottenX, L.kottenFeet - hop, L.kottenW, { wave: wave });
}

function drawConfetti() {
  for (let i = 0; i < G.conf.length; i++) {
    const c = G.conf[i];
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    ctx.fillStyle = c.col;
    ctx.fillRect(-c.s / 2, -c.s / 4, c.s, c.s / 2);
    ctx.restore();
  }
}

function drawVidare(cx, cy, r, typ, tint, tintD) {
  const pulse = 1 + 0.035 * Math.sin(G.t * 6.2);
  el(cx, cy + r * 0.12, r * 0.98, r * 0.32, 'rgba(80,70,55,.16)');
  el(cx, cy, r * 1.02 * pulse, r * 1.02 * pulse, tintD);
  el(cx, cy - r * 0.03, r * 0.94 * pulse, r * 0.94 * pulse, tint);
  ctx.fillStyle = '#fff';
  if (typ === 'play') {
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.22, cy - r * 0.34);
    ctx.lineTo(cx + r * 0.42, cy);
    ctx.lineTo(cx - r * 0.22, cy + r * 0.34);
    ctx.closePath(); ctx.fill();
  } else if (typ === 'again') {
    ctx.strokeStyle = '#fff'; ctx.lineWidth = r * 0.17; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.40, Math.PI * 0.35, Math.PI * 1.85); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + r * 0.14, cy - r * 0.56);
    ctx.lineTo(cx + r * 0.50, cy - r * 0.36);
    ctx.lineTo(cx + r * 0.20, cy - r * 0.08);
    ctx.closePath(); ctx.fillStyle = '#fff'; ctx.fill();
  } else {
    /* hand som plockar */
    ctx.strokeStyle = '#fff'; ctx.lineWidth = r * 0.15; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(cx + r * 0.05, cy + r * 0.18, r * 0.34, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - r * 0.34, cy - r * 0.30); ctx.lineTo(cx + r * 0.10, cy + r * 0.06); ctx.stroke();
  }
}

/* ---------------- skärmar ---------------- */
function drawIntro() {
  text('Hämta rätt antal', W / 2, L.titleY + L.titleFs * 0.5, L.titleFs, COL.ink);
  const fy = H * (L.portrait ? 0.70 : 0.74);
  const s = clamp(Math.min(W * 0.13, H * 0.10), 34, 74);
  const xs = [W * 0.30, W * 0.50, W * 0.70];
  for (let i = 0; i < 3; i++) {
    el(xs[i], fy + s * 0.42, s * 0.36, s * 0.10, 'rgba(80,70,55,.13)');
    drawSak(i === 0 ? 'blabar' : i === 1 ? 'svamp' : 'ekollon', xs[i], fy, s);
  }
  el(W * 0.50, fy + s * 0.95, s * 0.90, s * 0.24, COL.wood);
  const tIntro = cornerSafe('Hämta precis så många som siffran säger.', L.qFs, false);
  text('Hämta precis så många som siffran säger.', tIntro.x, L.qY, tIntro.fs, COL.dim, 'center', false);

  const r = clamp(Math.min(W * 0.125, H * 0.09), 40, 88);
  const by = Math.min(H * 0.875, H - r - 40);   /* "SPELA" under knappen ska synas */
  drawVidare(W / 2, by, r, 'play', COL.mint, COL.mintD);
  text('SPELA', W / 2, by + r + 22, clamp(r * 0.30, 13, 20), COL.ink);
  G.hits.push({ id: 'start', kind: 'knapp', x: W / 2, y: by, r: r * 1.12 });
  if (G.stjarnor > 0) {
    text('Du har ' + G.stjarnor + ' av ' + ANTAL + ' stjärnor', W / 2, by - r - 20, clamp(H * 0.021, 11, 15), COL.dim, 'center', false);
  }
}

function drawKlar() {
  text('Bra jobbat!', W / 2, L.titleY + L.titleFs * 0.5, L.titleFs * 1.15, COL.ink);
  const tKlar = cornerSafe('Du hämtade precis rätt varje gång.', L.qFs, false);
  text('Du hämtade precis rätt varje gång.', tKlar.x, L.qY, tKlar.fs, '#3f8a7a', 'center', false);
  const sr = clamp(Math.min(W, H) * 0.030, 11, 22), gap = sr * 2.5;
  const x0 = W / 2 - ((ANTAL - 1) * gap) / 2;
  for (let i = 0; i < ANTAL; i++) {
    starP(x0 + i * gap, L.qY + L.qFs * 2.0 + Math.sin(G.t * 2.2 + i * 0.55) * sr * 0.18, sr, COL.star, COL.starD);
  }
  /* fri lek: alla fyra slagen i gläntan */
  const ids = ['blabar', 'svamp', 'sten', 'ekollon'];
  const fw = clamp(Math.min(W / 6.2, H * 0.14), 34, 68);
  const gapX = Math.min(W * 0.82 / 4, fw * 2.0);
  const topY = H * (L.portrait ? 0.50 : 0.52);
  for (let i = 0; i < ids.length; i++) {
    const px = W / 2 + (i - 1.5) * gapX;
    const bob = Math.sin(G.t * 2 + i) * fw * 0.05;
    el(px, topY + fw * 0.44, fw * 0.34, fw * 0.10, 'rgba(80,70,55,.12)');
    drawSak(ids[i], px, topY + bob, fw * 1.5);
    G.hits.push({ id: 'fri:' + ids[i], kind: 'fri', x: px, y: topY, r: Math.max(42, fw * 1.1) });
  }
  text('Tryck på en sak för att leka fritt', W / 2, topY + fw * 1.5, clamp(Math.min(W, H) * 0.026, 11, 16), COL.dim, 'center', false);

  const br = clamp(Math.min(W * 0.10, H * 0.068), 30, 58), by = Math.min(H * 0.905, H - br - 32);
  drawVidare(W / 2, by, br, 'again', COL.mint, COL.mintD);
  text('SPELA IGEN', W / 2, by + br + 18, clamp(br * 0.27, 11, 17), COL.ink);
  G.hits.push({ id: 'start', kind: 'knapp', x: W / 2, y: by, r: br * 1.15 });
}

function drawSpel() {
  drawGlade();
  drawKotten();
  drawPicks();
  drawKorg();
  drawConfetti();
  drawStars();
}

/* ---------------- ritning ---------------- */
function draw() {
  try {
    G.hits = [];
    drawSky();
    const baseY = H * (L.portrait ? 0.60 : 0.64);
    const th = Math.min(H * 0.30, W * 0.20);
    drawTree(W * 0.08, baseY, th, 1.2, true);
    drawTree(W * 0.24, baseY, th * 0.66, 2.4, true);
    drawTree(W * 0.88, baseY, th * 0.92, 3.1, false);
    drawTree(W * 0.99, baseY, th * 0.66, 4.2, false);
    drawGround();

    if (G.screen === 'intro') { drawIntro(); }
    else if (G.screen === 'klar') { drawKlar(); }
    else { header(); drawSpel(); }
    drawBubble();
  } catch (e) {
    window.__errs = window.__errs || [];
    if (window.__errs.length < 40) window.__errs.push(String((e && e.stack) || e));
  }
}

/* ---------------- spellogik ---------------- */
function nyRunda() {
  skolStart();
  const r = runda();
  G.slag = r.d;
  G.n = r.n;
  G.count = 0; G.landed = 0; G.picks = []; G.slots = []; G.phase = 'samla';
  G.until = 0; G.bubble = null; G.wig = null; G.wigT = 0; G.conf = [];
  const k = Math.min(8, G.n + EXTRA);
  G.items = [];
  for (let i = 0; i < k; i++) {
    G.items.push({
      id: r.d, col: 0, row: 0, taken: false,
      jx: ((i * 37 + G.runda * 13) % 11) / 10 - 0.5,
      jy: ((i * 53 + G.runda * 7) % 13) / 12 - 0.5
    });
  }
  layout();
  /* placera i rutnätet, men blanda ordningen så det inte ser ut som en rad */
  const ord = [];
  for (let i = 0; i < k; i++) ord.push(i);
  for (let i = ord.length - 1; i > 0; i--) {
    const j = (i * 7 + G.runda * 5) % (i + 1);
    const tmp = ord[i]; ord[i] = ord[j]; ord[j] = tmp;
  }
  for (let i = 0; i < ord.length; i++) {
    const it = G.items[ord[i]];
    it.col = i % L.cols;
    it.row = Math.floor(i / L.cols);
  }
  speak(fraga(), true);
}

function startSpel() {
  audio(); SND.tryck();
  G.screen = 'spel'; G.runda = 0; G.stjarnor = 0; G.free = false;
  nyRunda();
}

function startFri() {
  audio(); SND.tryck();
  G.screen = 'spel'; G.free = true;
  G.slag = 'blabar'; G.n = FRI_MAX;
  G.count = 0; G.landed = 0; G.picks = []; G.slots = []; G.phase = 'samla';
  G.until = 0; G.conf = []; G.bubble = null;
  G.items = [];
  const ids = ['blabar', 'svamp', 'sten', 'ekollon'];
  for (let i = 0; i < FRI_MAX; i++) {
    G.items.push({
      id: ids[i % 4], col: i % 4, row: Math.floor(i / 4), taken: false,
      jx: ((i * 29) % 9) / 9 - 0.5, jy: ((i * 17) % 7) / 7 - 0.5
    });
  }
  layout();
  for (let i = 0; i < FRI_MAX; i++) {
    const it = G.items[i];
    it.col = i % L.cols;
    it.row = Math.floor(i / L.cols);
  }
  say('Lek fritt! Tryck på sakerna.', 2.2);
  speak('Lek fritt! Lägg sakerna i korgen.', true);
}

function burst() {
  for (let i = 0; i < 26; i++) {
    const a = Math.random() * Math.PI * 2, sp = 60 + Math.random() * 190;
    G.conf.push({
      x: L.bx, y: L.digitY,
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 120,
      rot: Math.random() * 6, vr: (Math.random() - 0.5) * 8,
      s: 6 + Math.random() * 8,
      col: ['#f7c948', '#7bcbb6', '#e8892f', '#d8544c', '#8fbf5a'][i % 5]
    });
  }
}

function full() {
  skolKlar(100);
  G.phase = 'full';
  G.stjarnor = Math.min(ANTAL, G.stjarnor + 1);
  G.pop = 0;
  SND.ratt();
  burst();
  const ord = ORD[G.n];
  say('Precis ' + ord + '!', 2.2);
  setTimeout(() => speak('Precis ' + ord + '! Bra!', true), 220);
  G.until = G.t + 2.0;
}

function nastaRunda() {
  G.runda++;
  if (G.runda >= ANTAL) {
    G.screen = 'klar'; G.phase = 'klar';
    SND.win();
    speak('Bra jobbat! Du hämtade precis rätt varje gång.', true);
    G.conf = [];
  } else {
    nyRunda();
  }
}

function ta(idx) {
  const it = G.items[idx];
  if (!it || it.taken) return;
  const p = itemPos(it);
  if (G.free) {
    if (G.count >= FRI_MAX) { say('Korgen är full!', 1.6); speak('Korgen är full. Töm den!', true); return; }
    it.taken = true;
    G.picks.push({ id: it.id, x0: p.x, y0: p.y, p: 0, idx: G.count });
    G.count++;
    SND.plock();
    return;
  }
  if (G.screen !== 'spel') return;
  if (G.phase !== 'samla') { say('Korgen är full!', 1.4); return; }
  if (G.count >= G.n) {
    /* för många: vänligt nej, inget tas bort */
    G.wig = idx; G.wigT = 0.7;
    SND.stopp();
    say('Stopp! Det räcker.', 1.9);
    speak('Stopp! Det räcker.', true);
    return;
  }
  it.taken = true;
  G.picks.push({ id: it.id, x0: p.x, y0: p.y, p: 0, idx: G.count });
  G.count++;
  SND.plock();
  G.lastTap = G.t;
}

function tomKorg() {
  if (!G.free) {
    if (G.count === 0) { say('Korgen är tom.', 1.6); speak('Korgen är tom.', true); return; }
    say('Du har ' + ORD[G.count] + ' i korgen.', 1.8); speak('Du har ' + ORD[G.count] + ' i korgen.', true); return;
  }
  if (G.count === 0) return;
  for (let i = 0; i < G.items.length; i++) G.items[i].taken = false;
  G.count = 0; G.landed = 0; G.picks = []; G.slots = [];
  SND.stopp();
  say('Tomt igen — hämta nya!', 1.8);
}

function update(dt) {
  G.t += dt;
  if (G.pop > -5) G.pop += dt;
  if (G.bubble && G.bubble.t > 0) G.bubble.t -= dt;
  if (G.wigT > 0) G.wigT = Math.max(0, G.wigT - dt);

  for (let i = G.picks.length - 1; i >= 0; i--) {
    const pk = G.picks[i];
    pk.p = Math.min(1, pk.p + dt / 0.42);
    if (pk.p >= 1) {
      G.slots[pk.idx] = pk.id;
      G.landed = Math.max(G.landed, pk.idx + 1);
      G.picks.splice(i, 1);
      SND.tick(G.landed);
      if (G.free) {
        speak(ORD[G.landed], false);
      } else {
        speak(ORD[G.landed], false);
        if (G.count >= G.n && G.landed >= G.n && G.phase === 'samla') full();
      }
    }
  }
  if (G.screen === 'spel' && G.until && G.t > G.until) {
    G.until = 0;
    nastaRunda();
  }
  for (let i = G.conf.length - 1; i >= 0; i--) {
    const c = G.conf[i];
    c.vy += 520 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.rot += c.vr * dt;
    if (c.y > H + 40) G.conf.splice(i, 1);
  }
  if (Math.abs(window.innerWidth - W) > 2 || Math.abs(window.innerHeight - H) > 2) resize();
}

/* ---------------- pek ---------------- */
function hit(x, y) {
  for (let i = G.hits.length - 1; i >= 0; i--) {
    const h = G.hits[i];
    const dx = x - h.x, dy = y - h.y;
    if (dx * dx + dy * dy <= h.r * h.r) return h;
  }
  return null;
}

function onDown(x, y) {
  audio(); SND.tryck();
  if (!G.hits.length) return;
  const h = hit(x, y);
  if (!h) {
    if (G.screen === 'spel') { speak(fraga(), true); say(fraga(), 1.6); }
    return;
  }
  if (h.id === 'start') { startSpel(); return; }
  if (h.kind === 'sak') { ta(h.idx); return; }
  if (h.kind === 'korg') { tomKorg(); return; }
  if (h.kind === 'fri') { startFri(); return; }
}

cv.addEventListener('pointerdown', e => { e.preventDefault(); onDown(e.clientX, e.clientY); }, { passive: false });
cv.addEventListener('contextmenu', e => e.preventDefault());
window.addEventListener('keydown', e => {
  if (e.key === ' ' || e.key === 'Enter') { if (G.screen !== 'spel') startSpel(); }
});

/* ---------------- loop ---------------- */
let last = 0;
function frame(ts) {
  const now = ts / 1000;
  let dt = last ? now - last : 0.016;
  last = now;
  dt = Math.min(dt, 0.05);
  update(dt);
  draw();
  requestAnimationFrame(frame);
}

resize();
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });
}
requestAnimationFrame(frame);

/* ---------------- testkrok ---------------- */
window.__h = {
  state: () => ({
    screen: G.screen, runda: G.runda, slag: G.slag, n: G.n, free: G.free,
    phase: G.phase, count: G.count, landed: G.landed, stjarnor: G.stjarnor,
    items: G.items.map(it => ({ id: it.id, taken: it.taken })),
    picks: G.picks.length
  }),
  hits: () => G.hits.map(h => ({ id: h.id, kind: h.kind, x: Math.round(h.x), y: Math.round(h.y), r: Math.round(h.r) })),
  itemPos: (i) => itemPos(G.items[i]),
  itemPosAll: () => G.items.map((it, i) => itemPos(it)),
  tap: (i) => ta(i),
  tapAt: (x, y) => onDown(x, y),
  start: startSpel,
  fri: startFri,
  korg: tomKorg,
  next: nastaRunda,
  speak: speak,
  errs: () => window.__errs || []
};