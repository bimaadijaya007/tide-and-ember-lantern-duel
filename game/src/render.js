
// All painting for Tide & Ember: Lantern Duel — a lantern-lit harbour table,
// ornate procedurally-drawn cards (rank, suit art, lantern cost, face gift),
// life/shield/lantern HUD, trump banner, duel log, title / win / loss screens.
import { SUITS, LANES, suitById, rankLabel, FACE_GIFTS, effectivePower } from './cards.js';
import { trumpOf, nextTrumpOf, START_LIFE, MAX_ENERGY } from './state.js';

export const W = 1280, H = 720;
const GOLD = '#e8c476', CREAM = '#f6ead2', INK = '#1c2438';
export const handRect = (i, n, selected) => {
  const w = 108, gap = 10, total = n * w + (n - 1) * gap;
  return { x: (W - total) / 2 + i * (w + gap), y: selected ? 474 : 500, w, h: 168 };
};
export const laneRect = (i) => ({ x: 430 + i * 150, y: 228, w: 132, h: 168 });
export const BUTTONS = {
  play: { x: 490, y: 520, w: 300, h: 62, label: 'LIGHT THE LANTERNS' },
  how: { x: 540, y: 596, w: 200, h: 44, label: 'How to play' },
  pass: { x: 972, y: 618, w: 260, h: 50, label: 'Bank lantern (Space)' },
  again: { x: 490, y: 540, w: 300, h: 60, label: 'DUEL AGAIN' },
};
export const DIFFS = ['story', 'duel', 'master'];
export const diffRect = (i) => ({ x: 400 + i * 170, y: 452, w: 150, h: 46 });

function rr(c, x, y, w, h, r) {
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function text(c, s, x, y, size, color = CREAM, align = 'center', weight = 700, font = 'Georgia, serif') {
  c.fillStyle = color; c.font = `${weight} ${size}px ${font}`; c.textAlign = align; c.textBaseline = 'middle';
  c.fillText(s, x, y);
}
function wrap(c, s, x, y, maxW, size, color, lh = size + 5) {
  c.font = `600 ${size}px Georgia, serif`;
  const words = s.split(' '); let line = '', yy = y;
  for (const w of words) {
    if (c.measureText(line + ' ' + w).width > maxW && line) { text(c, line, x, yy, size, color, 'center', 600); line = w; yy += lh; }
    else line = line ? line + ' ' + w : w;
  }
  if (line) text(c, line, x, yy, size, color, 'center', 600);
  return yy;
}

// ---- backdrop: night harbour, moon, hills, hanging lanterns, felt table ----
export function drawBackdrop(c, t) {
  const sky = c.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#0a1226'); sky.addColorStop(0.45, '#12233f'); sky.addColorStop(1, '#0d2b2e');
  c.fillStyle = sky; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 90; i++) { // deterministic starfield
    const x = (i * 173) % W, y = (i * 97) % 300, r = (i % 3) * 0.7 + 0.6;
    c.globalAlpha = 0.35 + 0.3 * Math.sin(t / 900 + i); c.fillStyle = '#cfe6ff';
    c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  }
  c.globalAlpha = 1;
  const moon = c.createRadialGradient(1140, 84, 8, 1140, 84, 90);
  moon.addColorStop(0, 'rgba(246,234,210,.95)'); moon.addColorStop(0.35, 'rgba(246,234,210,.55)'); moon.addColorStop(1, 'rgba(246,234,210,0)');
  c.fillStyle = moon; c.beginPath(); c.arc(1140, 84, 90, 0, 7); c.fill();
  c.fillStyle = '#f2e3bd'; c.beginPath(); c.arc(1140, 84, 34, 0, 7); c.fill();
  c.fillStyle = '#0a1226'; c.beginPath(); c.arc(1124, 74, 30, 0, 7); c.fill();
  c.fillStyle = '#0e1d33'; // far hills + harbour masts
  c.beginPath(); c.moveTo(0, 300);
  for (let x = 0; x <= W; x += 80) c.lineTo(x, 268 - 42 * Math.sin(x / 190) - 18 * Math.cos(x / 71));
  c.lineTo(W, 340); c.lineTo(0, 340); c.fill();
  c.strokeStyle = 'rgba(160,200,230,.35)'; c.lineWidth = 2;
  for (const mx of [90, 180, 1090, 1190]) { c.beginPath(); c.moveTo(mx, 330); c.lineTo(mx, 210); c.moveTo(mx, 230); c.lineTo(mx + 34, 300); c.stroke(); }
  // felt table
  const felt = c.createRadialGradient(W / 2, 430, 120, W / 2, 430, 780);
  felt.addColorStop(0, '#17615a'); felt.addColorStop(0.6, '#0f4748'); felt.addColorStop(1, '#082f38');
  c.fillStyle = felt; c.beginPath(); c.ellipse(W / 2, 470, 760, 330, 0, 0, 7); c.fill();
  c.strokeStyle = GOLD; c.lineWidth = 3; c.globalAlpha = 0.75;
  c.beginPath(); c.ellipse(W / 2, 470, 742, 316, 0, 0, 7); c.stroke(); c.globalAlpha = 1;
  c.strokeStyle = 'rgba(232,196,118,.28)'; c.lineWidth = 1.5;
  c.beginPath(); c.ellipse(W / 2, 470, 560, 232, 0, 0, 7); c.stroke();
  // hanging lanterns
  for (let i = 0; i < 7; i++) {
    const x = 90 + i * 183, sway = Math.sin(t / 1400 + i * 1.7) * 5, y = 44 + (i % 2) * 22;
    c.strokeStyle = 'rgba(232,196,118,.5)'; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + sway, y); c.stroke();
    const g = c.createRadialGradient(x + sway, y + 16, 2, x + sway, y + 16, 46);
    const col = SUITS[i % 4].color;
    g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.globalAlpha = 0.5 + 0.14 * Math.sin(t / 500 + i); c.fillStyle = g;
    c.beginPath(); c.arc(x + sway, y + 16, 46, 0, 7); c.fill(); c.globalAlpha = 1;
    c.fillStyle = col; rr(c, x + sway - 11, y, 22, 32, 9); c.fill();
    c.fillStyle = 'rgba(255,255,255,.75)'; rr(c, x + sway - 5, y + 6, 10, 20, 5); c.fill();
  }
}

// ---- suit art, drawn as vector emblems ----
function suitArt(c, suit, cx, cy, s) {
  c.save(); c.translate(cx, cy); c.scale(s, s);
  c.fillStyle = suit.color; c.strokeStyle = suit.deep; c.lineWidth = 2.4;
  if (suit.id === 'ember') {
    c.beginPath(); c.moveTo(0, -30); c.bezierCurveTo(20, -6, 24, 8, 14, 22);
    c.bezierCurveTo(6, 32, -6, 32, -14, 22); c.bezierCurveTo(-24, 8, -18, -8, -7, -18);
    c.bezierCurveTo(-5, -10, -2, -7, 2, -6); c.bezierCurveTo(0, -15, 0, -22, 0, -30); c.fill(); c.stroke();
    c.fillStyle = '#ffe9a8'; c.beginPath(); c.ellipse(0, 15, 7, 12, 0, 0, 7); c.fill();
  } else if (suit.id === 'tide') {
    for (let r = 0; r < 3; r++) {
      c.strokeStyle = r === 1 ? suit.deep : suit.color; c.lineWidth = 6; c.beginPath();
      for (let x = -28; x <= 28; x += 4) { const y = -14 + r * 15 + Math.sin(x / 9 + r) * 6; x === -28 ? c.moveTo(x, y) : c.lineTo(x, y); }
      c.stroke();
    }
    c.fillStyle = '#dff7ff'; c.beginPath(); c.arc(16, -24, 5, 0, 7); c.fill();
  } else if (suit.id === 'thorn') {
    c.beginPath(); c.moveTo(0, -32); c.bezierCurveTo(24, -10, 26, 18, 0, 32);
    c.bezierCurveTo(-26, 18, -24, -10, 0, -32); c.fill(); c.stroke();
    c.strokeStyle = '#eaffdf'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -26); c.quadraticCurveTo(4, 0, 0, 28); c.stroke();
    c.lineWidth = 2; for (const yy of [-12, 2, 15]) { c.beginPath(); c.moveTo(1, yy); c.lineTo(13, yy - 8); c.moveTo(1, yy); c.lineTo(-12, yy - 8); c.stroke(); }
  } else {
    c.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? 13 : 30; const x = Math.cos(a) * rad, y = Math.sin(a) * rad; i ? c.lineTo(x, y) : c.moveTo(x, y); }
    c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#fff6d8'; c.beginPath(); c.arc(0, 0, 7, 0, 7); c.fill();
  }
  c.restore();
}

export function drawCard(c, card, x, y, w, h, opts = {}) {
  const suit = suitById(card.suit);
  c.save();
  if (opts.angle) { c.translate(x + w / 2, y + h / 2); c.rotate(opts.angle); c.translate(-w / 2, -h / 2); x = 0; y = 0; }
  c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = opts.selected ? 26 : 14; c.shadowOffsetY = 7;
  const face = c.createLinearGradient(x, y, x, y + h);
  face.addColorStop(0, '#fffaf0'); face.addColorStop(1, '#f0dfbc');
  c.fillStyle = opts.dim ? '#cfc4ab' : face; rr(c, x, y, w, h, 13); c.fill();
  c.shadowBlur = 0; c.shadowOffsetY = 0;
  c.strokeStyle = opts.selected ? GOLD : suit.deep; c.lineWidth = opts.selected ? 4 : 2.4; rr(c, x + 1, y + 1, w - 2, h - 2, 12); c.stroke();
  c.strokeStyle = suit.color; c.lineWidth = 1.2; rr(c, x + 7, y + 7, w - 14, h - 14, 9); c.stroke();
  // corner rank + suit
  text(c, rankLabel(card.value), x + 19, y + 22, 25, suit.deep);
  text(c, suit.glyph, x + 19, y + 45, 17, suit.color);
  text(c, rankLabel(card.value), x + w - 19, y + h - 22, 25, suit.deep);
  text(c, suit.glyph, x + w - 19, y + h - 45, 17, suit.color);
  // lantern cost gem, top-right
  c.fillStyle = '#173a5e'; c.beginPath(); c.arc(x + w - 20, y + 20, 14, 0, 7); c.fill();
  c.strokeStyle = GOLD; c.lineWidth = 2; c.stroke();
  text(c, String(card.cost), x + w - 20, y + 21, 17, '#ffe9a8');
  text(c, 'cost', x + w - 20, y + 42, 9, suit.deep, 'center', 600);
  // centre art + pips / face gift
  suitArt(c, suit, x + w / 2, y + h * 0.42, Math.min(w, h) / 118);
  text(c, suit.name.toUpperCase(), x + w / 2, y + h * 0.66, 14, suit.deep);
  const gift = FACE_GIFTS[card.value];
  if (gift) {
    c.fillStyle = suit.deep; rr(c, x + 10, y + h - 44, w - 20, 34, 8); c.fill();
    text(c, gift.name, x + w / 2, y + h - 35, 14, '#ffe9a8');
    text(c, gift.text, x + w / 2, y + h - 19, 11, CREAM, 'center', 600);
  } else {
    const pips = Math.min(card.value, 10);
    for (let i = 0; i < pips; i++) {
      const px = x + w / 2 + ((i % 5) - 2) * 15, py = y + h - 34 + Math.floor(i / 5) * 15;
      text(c, suit.glyph, px, py, 13, suit.color);
    }
  }
  if (opts.trump) { c.fillStyle = GOLD; rr(c, x + w / 2 - 34, y - 11, 68, 22, 11); c.fill(); text(c, 'TRUMP +3', x + w / 2, y, 12, INK); }
  if (opts.unaffordable) { c.fillStyle = 'rgba(20,26,44,.45)'; rr(c, x, y, w, h, 13); c.fill(); text(c, 'needs ' + card.cost + ' lanterns', x + w / 2, y + h / 2 + 34, 13, '#ffd9d9'); }
  c.restore();
}

export function drawCardBack(c, x, y, w, h, angle = 0) {
  c.save(); c.translate(x + w / 2, y + h / 2); c.rotate(angle); c.translate(-w / 2, -h / 2);
  c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 12; c.shadowOffsetY = 5;
  const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#274b73'); g.addColorStop(1, '#122a4a');
  c.fillStyle = g; rr(c, 0, 0, w, h, 12); c.fill(); c.shadowBlur = 0;
  c.strokeStyle = GOLD; c.lineWidth = 2.4; rr(c, 1, 1, w - 2, h - 2, 11); c.stroke();
  c.strokeStyle = 'rgba(232,196,118,.55)'; c.lineWidth = 1.2; rr(c, 8, 8, w - 16, h - 16, 8); c.stroke();
  for (const [sx, sy, id] of [[0.3, 0.3, 'ember'], [0.7, 0.3, 'tide'], [0.3, 0.7, 'thorn'], [0.7, 0.7, 'star']])
    suitArt(c, suitById(id), w * sx, h * sy, 0.34);
  text(c, '✦', w / 2, h / 2, 26, GOLD);
  c.restore();
}

function panel(c, x, y, w, h) {
  c.fillStyle = 'rgba(8,20,38,.78)'; rr(c, x, y, w, h, 16); c.fill();
  c.strokeStyle = 'rgba(232,196,118,.65)'; c.lineWidth = 1.6; rr(c, x, y, w, h, 16); c.stroke();
}
function lifeBar(c, x, y, w, side, label) {
  text(c, label, x, y - 4, 17, CREAM, 'left');
  text(c, `${Math.max(0, side.life)} / ${START_LIFE} life`, x + w, y - 4, 16, '#ffe9a8', 'right');
  c.fillStyle = 'rgba(255,255,255,.16)'; rr(c, x, y + 8, w, 16, 8); c.fill();
  const frac = Math.max(0, side.life) / START_LIFE;
  const g = c.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, frac > 0.35 ? '#57d977' : '#ff5d5d'); g.addColorStop(1, frac > 0.35 ? '#2fae5f' : '#c22f2f');
  c.fillStyle = g; if (frac > 0) { rr(c, x, y + 8, Math.max(16, w * frac), 16, 8); c.fill(); }
  if (side.shield > 0) text(c, `shield ${side.shield}`, x + w / 2, y - 4, 15, '#9fd8ff');
}
function lanterns(c, x, y, energy, label) {
  text(c, label, x, y, 14, CREAM, 'left', 600);
  for (let i = 0; i < MAX_ENERGY; i++) {
    const lx = x + 86 + i * 26;
    c.globalAlpha = i < energy ? 1 : 0.22;
    const g = c.createRadialGradient(lx, y, 1, lx, y, 15);
    g.addColorStop(0, '#ffe9a8'); g.addColorStop(1, 'rgba(255,170,60,0)');
    c.fillStyle = g; c.beginPath(); c.arc(lx, y, 15, 0, 7); c.fill();
    c.fillStyle = '#ffb347'; rr(c, lx - 7, y - 10, 14, 20, 6); c.fill();
    c.fillStyle = '#fff3cf'; rr(c, lx - 3, y - 6, 6, 12, 3); c.fill();
    c.globalAlpha = 1;
  }
  text(c, `${energy}`, x + 86 + MAX_ENERGY * 26 + 4, y, 16, '#ffe9a8', 'left');
}
function button(c, b, hot, primary = true) {
  const g = c.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
  if (primary) { g.addColorStop(0, hot ? '#ffd98a' : '#e8c476'); g.addColorStop(1, hot ? '#e0a83e' : '#b9832e'); }
  else { g.addColorStop(0, 'rgba(23,58,94,.95)'); g.addColorStop(1, 'rgba(13,38,66,.95)'); }
  c.fillStyle = g; rr(c, b.x, b.y, b.w, b.h, 16); c.fill();
  c.strokeStyle = primary ? '#fff0c4' : GOLD; c.lineWidth = 2; rr(c, b.x, b.y, b.w, b.h, 16); c.stroke();
  text(c, b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, b.h > 54 ? 21 : 17, primary ? INK : CREAM);
}

// ---- main table ----
export function drawTable(c, state, ui, t) {
  drawBackdrop(c, t);
  const trump = suitById(trumpOf(state)), next = suitById(nextTrumpOf(state));
  // opponent header
  panel(c, 28, 84, 300, 122);
  text(c, 'MIRA, KEEPER OF LANTERNS', 48, 112, 16, GOLD, 'left');
  lifeBar(c, 48, 134, 260, state.foe, 'Opponent');
  lanterns(c, 48, 184, state.foe.energy, 'Lanterns');
  // opponent hand (backs)
  const foeN = state.foe.hand.length;
  state.foe.hand.forEach((_, i) => {
    const x = W / 2 + (i - (foeN - 1) / 2) * 84 - 38;
    drawCardBack(c, x, 74, 76, 106, (i - (foeN - 1) / 2) * 0.05);
  });
  text(c, `Mira's hand · ${foeN} cards`, W / 2, 190, 14, 'rgba(246,234,210,.85)', 'center', 600);
  // trump / round panel
  panel(c, 952, 84, 300, 122);
  text(c, `ROUND ${state.round}`, 1102, 106, 17, GOLD);
  suitArt(c, trump, 992, 148, 0.8);
  text(c, `${trump.name} is TRUMP`, 1102, 140, 22, trump.color);
  text(c, `${trump.glyph} cards gain +3 power`, 1102, 166, 15, CREAM, 'center', 600);
  text(c, `next trump: ${next.name} ${next.glyph} · deck ${state.deck.length}`, 1102, 188, 13, 'rgba(246,234,210,.75)', 'center', 600);
  // lanes
  LANES.forEach((lane, i) => {
    const r = laneRect(i), active = ui.hoverLane === i && state.phase === 'choose' && ui.selected >= 0;
    const chosen = state.lane === i && state.phase !== 'choose';
    c.fillStyle = active ? 'rgba(232,196,118,.22)' : 'rgba(6,26,34,.55)';
    rr(c, r.x - 8, r.y - 34, r.w + 16, r.h + 78, 18); c.fill();
    c.strokeStyle = active || chosen ? GOLD : 'rgba(232,196,118,.4)'; c.lineWidth = active ? 3 : 1.6;
    rr(c, r.x - 8, r.y - 34, r.w + 16, r.h + 78, 18); c.stroke();
    text(c, `${lane.name}  [${lane.key}]`, r.x + r.w / 2, r.y - 18, 15, suitById(lane.suit).color);
    text(c, lane.bonus, r.x + r.w / 2, r.y + r.h + 24, 12.5, 'rgba(246,234,210,.85)', 'center', 600);
    if (chosen) {
      if (state.committed.foe) drawCard(c, state.committed.foe, r.x - 2, r.y - 16, 96, 136, { trump: state.committed.foe.suit === trump.id });
      if (state.committed.you) drawCard(c, state.committed.you, r.x + 38, r.y + 40, 96, 136, { trump: state.committed.you.suit === trump.id, selected: true });
      const res = state.lastResult;
      if (res) {
        text(c, String(res.foePow.total), r.x + r.w - 6, r.y + 18, 30, res.winner === 'foe' ? '#ff8a7a' : CREAM);
        text(c, 'vs', r.x + r.w - 6, r.y + 62, 16, GOLD);
        text(c, String(res.myPow.total), r.x + 8, r.y + 150, 30, res.winner === 'you' ? '#8affa1' : CREAM);
      }
    } else {
      c.strokeStyle = 'rgba(246,234,210,.35)'; c.setLineDash([7, 7]); c.lineWidth = 2;
      rr(c, r.x + 14, r.y + 8, 104, 146, 12); c.stroke(); c.setLineDash([]);
      text(c, ui.selected >= 0 ? 'play here' : 'lane', r.x + r.w / 2, r.y + 80, 15, 'rgba(246,234,210,.6)', 'center', 600);
    }
  });
  // suit cycle reminder, left of lanes
  panel(c, 28, 228, 300, 196);
  text(c, 'SUIT CYCLE  (+2 edge)', 178, 252, 16, GOLD);
  SUITS.forEach((s, i) => {
    const y = 284 + i * 34;
    suitArt(c, s, 78, y, 0.5);
    text(c, `${s.name} ${s.glyph}  beats  ${suitById(s.beats).name}`, 112, y, 16, s.color, 'left', 600);
  });
  // duel log, right of lanes
  panel(c, 952, 228, 300, 196);
  text(c, 'DUEL LOG', 1102, 252, 16, GOLD);
  { let ly = 280; const lines = state.log.slice(-5); lines.forEach((line, i) => { ly = wrap(c, line, 1102, ly, 272, 13, i === lines.length - 1 ? '#ffe9a8' : 'rgba(246,234,210,.85)', 16) + 21; }); }
  // message banner
  const msg = ui.message || (state.phase === 'choose'
    ? (ui.selected >= 0 ? 'Now click a lane (or press Q / W / E) to commit your card.' : 'Pick a card from your hand — keys 1–5 or click. Trump and suit edge add power.')
    : state.lastResult ? state.lastResult.headline + (state.lastResult.damage ? `  (−${state.lastResult.damage} life)` : '') : '');
  c.fillStyle = 'rgba(8,20,38,.82)'; rr(c, 290, 428, 700, 38, 19); c.fill();
  c.strokeStyle = 'rgba(232,196,118,.6)'; rr(c, 290, 428, 700, 38, 19); c.stroke();
  text(c, msg, W / 2, 448, 16.5, '#ffe9a8', 'center', 600);
  // player HUD
  panel(c, 28, 492, 300, 196);
  text(c, 'YOU — THE CHALLENGER', 48, 518, 16, GOLD, 'left');
  lifeBar(c, 48, 544, 260, state.you, 'Your life');
  lanterns(c, 48, 592, state.you.energy, 'Lanterns');
  text(c, `Score ${state.score}  ·  Tricks ${state.you.tricks}  ·  Streak ${state.you.streak}`, 48, 626, 15, CREAM, 'left', 600);
  text(c, `Damage dealt ${state.you.damageDealt} · Mira's tricks ${state.foe.tricks}`, 48, 656, 14, 'rgba(246,234,210,.8)', 'left', 600);
  // selected-card forecast
  panel(c, 952, 492, 300, 196);
  const sel = ui.selected >= 0 ? state.you.hand[ui.selected] : null;
  if (sel) {
    const pow = effectivePower(sel, null, trump.id);
    text(c, `${rankLabel(sel.value)} of ${suitById(sel.suit).name}`, 1102, 518, 20, suitById(sel.suit).color);
    text(c, `cost ${sel.cost} lanterns · base power ${pow.total}`, 1102, 544, 15, CREAM, 'center', 600);
    text(c, pow.parts.map((p) => `${p.label} +${p.n}`).join('  ·  '), 1102, 568, 13.5, 'rgba(246,234,210,.85)', 'center', 600);
    text(c, `+2 suit edge if ${suitById(sel.suit).name} beats Mira's suit`, 1102, 590, 13, 'rgba(246,234,210,.75)', 'center', 600);
    text(c, 'then click a lane — Hearth, Harbour or Grove', 1102, 612, 12.5, 'rgba(246,234,210,.6)', 'center', 600);
  } else {
    text(c, 'CARD FORECAST', 1102, 518, 16, GOLD);
    wrap(c, 'Select a card to see its cost, power breakdown and gift before you commit it to a lane.', 1102, 550, 262, 14, 'rgba(246,234,210,.85)');
  }
  if (state.phase === 'choose') button(c, BUTTONS.pass, ui.hover === 'pass', false);
  // player hand
  state.you.hand.forEach((card, i) => {
    const r = handRect(i, state.you.hand.length, ui.selected === i);
    drawCard(c, card, r.x, r.y, r.w, r.h, {
      selected: ui.selected === i, trump: card.suit === trump.id,
      unaffordable: card.cost > state.you.energy && state.phase === 'choose',
      dim: state.phase !== 'choose',
    });
    text(c, String(i + 1), r.x + r.w / 2, r.y + r.h + 16, 14, 'rgba(246,234,210,.8)');
  });
  if (ui.particles) for (const p of ui.particles) {
    c.globalAlpha = Math.max(0, p.life); c.fillStyle = p.color;
    c.beginPath(); c.arc(p.x, p.y, p.r, 0, 7); c.fill();
  }
  c.globalAlpha = 1;
  if (ui.floaters) for (const f of ui.floaters) text(c, f.s, f.x, f.y, 30, f.color);
}

// ---- title / help / end screens ----
export function drawTitle(c, ui, t) {
  drawBackdrop(c, t);
  const hero = [
    { suit: 'ember', value: 14, cost: 4 }, { suit: 'tide', value: 13, cost: 3 },
    { suit: 'star', value: 12, cost: 3 }, { suit: 'thorn', value: 11, cost: 3 },
  ];
  hero.forEach((card, i) => drawCard(c, card, 352 + i * 108, 162 + Math.abs(i - 1.5) * 12, 140, 196, { angle: (i - 1.5) * 0.1, trump: i === 0 }));
  drawCardBack(c, 800, 174, 140, 196, 0.1);
  text(c, 'TIDE & EMBER', W / 2, 74, 68, '#ffe9a8');
  text(c, '—  L A N T E R N   D U E L  —', W / 2, 122, 27, GOLD);
  wrap(c, 'Outplay Mira, Keeper of Lanterns. Spend lanterns to commit cards to three lanes — trump suit and the suit cycle bend every trick. First to snuff the other\'s 24 life wins.', W / 2, 392, 860, 19, CREAM, 26);
  DIFFS.forEach((d, i) => {
    const r = diffRect(i), on = ui.difficulty === d;
    c.fillStyle = on ? 'rgba(232,196,118,.92)' : 'rgba(8,20,38,.8)'; rr(c, r.x, r.y, r.w, r.h, 14); c.fill();
    c.strokeStyle = GOLD; c.lineWidth = on ? 3 : 1.5; rr(c, r.x, r.y, r.w, r.h, 14); c.stroke();
    text(c, d.toUpperCase(), r.x + r.w / 2, r.y + r.h / 2, 18, on ? INK : CREAM);
  });
  button(c, BUTTONS.play, ui.hover === 'play');
  button(c, BUTTONS.how, ui.hover === 'how', false);
  text(c, 'Mouse or keys 1–5 + Q/W/E · Space banks a lantern · H help · M mute · fully offline', W / 2, 678, 15, 'rgba(246,234,210,.8)', 'center', 600);
  if (ui.help) drawHelp(c);
}
export function drawHelp(c) {
  c.fillStyle = 'rgba(4,10,22,.72)'; c.fillRect(0, 0, W, H);
  panel(c, 290, 96, 700, 528);
  text(c, 'HOW THE DUEL WORKS', W / 2, 140, 30, '#ffe9a8');
  const lines = [
    'Each round: pick 1 card from your hand of 5, pay its lantern cost (blue gem), then commit it to a lane. Mira answers face-down; both cards flip.',
    'Power = card value, +3 if its suit is this round\'s trump, +2 if its suit beats Mira\'s in the cycle Ember→Thorn→Star→Tide→Ember, +2 for a Crown (K).',
    'Higher power wins the trick and deals damage (1 + half the margin, max 8). Shield absorbs damage first — except a Crown pierces it.',
    'Lane blessings: Hearth heals the winner 1, Harbour draws a card, Grove grants +1 lantern. Lanterns refill +2 each round (max 6).',
    'Face gifts: Jack (Spark) draws, Queen (Ward) +3 shield, King (Crown) +2 power & pierce, Ace (Lantern) heals 3.',
    'Bank a lantern (Space) to discard, redraw and gain energy instead of playing — but Mira still strikes. Reduce Mira to 0 life to win; fall to 0 and the harbour goes dark.',
    'Keys: 1–5 select · Q/W/E lanes · Space bank · H help · M mute · R restart · Enter start/again.',
  ];
  let y = 182;
  for (const line of lines) { y = wrap(c, line, W / 2, y, 620, 16.5, CREAM, 22) + 30; }
  text(c, 'Click anywhere or press H to close', W / 2, 592, 15, GOLD, 'center', 600);
}
export function drawEnd(c, state, ui, t) {
  drawTable(c, state, { ...ui, selected: -1, message: '' }, t);
  const won = state.winner === 'you';
  c.fillStyle = won ? 'rgba(20,40,16,.55)' : 'rgba(40,8,14,.62)'; c.fillRect(0, 0, W, H);
  panel(c, 340, 150, 600, 470);
  suitArt(c, suitById(won ? 'star' : 'ember'), W / 2, 228, 1.5);
  text(c, won ? 'THE HARBOUR BLAZES!' : 'THE LANTERNS GO DARK', W / 2, 308, 42, won ? '#ffe9a8' : '#ff9a8a');
  text(c, won ? 'You win the Lantern Duel' : 'Mira wins — you lose this duel', W / 2, 352, 23, CREAM);
  wrap(c, won
    ? `Mira's last lantern gutters out in round ${state.round}. The harbour folk hang your banner over the water.`
    : `Your light sinks beneath the tide in round ${state.round}. Mira bows, and relights one small lantern for the walk home.`, W / 2, 396, 500, 17, 'rgba(246,234,210,.9)', 24);
  text(c, `Final score  ${state.score}`, W / 2, 458, 26, GOLD);
  text(c, `Life  you ${Math.max(0, state.you.life)} — Mira ${Math.max(0, state.foe.life)}   ·   Tricks  ${state.you.tricks} — ${state.foe.tricks}   ·   Damage  ${state.you.damageDealt} — ${state.foe.damageDealt}`, W / 2, 496, 16, CREAM, 'center', 600);
  button(c, BUTTONS.again, ui.hover === 'again');
}
