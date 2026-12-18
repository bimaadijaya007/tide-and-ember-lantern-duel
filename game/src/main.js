
// Tide & Ember: Lantern Duel — input, turn flow, particles and screenshot presets.
// Rules live in state.js, painting in render.js; this file only wires them together.
import { newMatch, playExchange, passTurn, nextRound } from './state.js';
import { drawTitle, drawTable, drawEnd, drawHelp, handRect, laneRect, BUTTONS, DIFFS, diffRect, W, H } from './render.js';
import { sfx, toggleMute } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7) || 7;
const shot = params.get('shot');

let screen = 'title'; // title | table
let state = newMatch(seed, 'duel');
const ui = { selected: -1, hover: null, hoverLane: -1, difficulty: 'duel', help: false, message: '', particles: [], floaters: [] };
let revealAt = 0;

function announce(s) { status.textContent = s; }
function burst(x, y, color, n = 26) {
  for (let i = 0; i < n; i++) ui.particles.push({
    x, y, vx: (Math.random() - 0.5) * 7, vy: -Math.random() * 5 - 1,
    r: 2 + Math.random() * 3.5, life: 1, color,
  });
}
function startMatch() {
  state = newMatch((Math.random() * 1e9) | 0, ui.difficulty);
  screen = 'table'; ui.selected = -1; ui.message = ''; ui.help = false;
  announce('Duel started. Choose a card.');
  sfx.play();
}
function afterExchange() {
  const res = state.lastResult;
  if (!res) return;
  sfx.flip();
  const r = laneRect(res.lane);
  if (res.winner === 'you') { sfx.hit(); burst(r.x + 66, r.y + 40, '#8affa1'); ui.floaters.push({ s: `-${res.damage} Mira`, x: r.x + 66, y: r.y - 30, life: 1, color: '#8affa1' }); }
  else if (res.winner === 'foe') { sfx.hit(); burst(r.x + 66, r.y + 120, '#ff8a7a'); ui.floaters.push({ s: `-${res.damage} you`, x: r.x + 66, y: r.y + 210, life: 1, color: '#ff8a7a' }); }
  else sfx.tie();
  announce(res.headline);
  revealAt = performance.now() + 2100;
  if (state.phase === 'over') setTimeout(() => (state.winner === 'you' ? sfx.win() : sfx.lose()), 500);
}
function commit(lane) {
  if (screen !== 'table' || state.phase !== 'choose' || ui.selected < 0) return;
  const card = state.you.hand[ui.selected];
  if (!card || card.cost > state.you.energy) { ui.message = 'Not enough lanterns for that card — pick a cheaper one or bank a lantern (Space).'; sfx.tie(); return; }
  ui.selected = -1; ui.message = '';
  playExchange(state, state.you.hand.indexOf(card), lane);
  sfx.play(); afterExchange();
}
function bank() {
  if (screen !== 'table' || state.phase !== 'choose') return;
  const idx = ui.selected >= 0 ? ui.selected : 0;
  ui.selected = -1; ui.message = '';
  passTurn(state, idx); sfx.select(); afterExchange();
}

// ---- deterministic screenshot presets (?shot=title|play|win|loss&seed=n) ----
function stageShot(name) {
  ui.difficulty = 'duel';
  if (name === 'title') { screen = 'title'; return; }
  screen = 'table';
  state = newMatch(seed, 'duel');
  // Play a few honest exchanges so hands, life, log and trump all look mid-duel.
  for (let i = 0; i < 4 && state.phase !== 'over'; i++) {
    const idx = state.you.hand.findIndex((cd) => cd.cost <= state.you.energy);
    if (idx < 0) passTurn(state, 0); else playExchange(state, idx, i % 3);
    if (state.phase === 'reveal') nextRound(state);
  }
  if (name === 'play') {
    state.you.energy = 6; state.foe.energy = 6;
    let idx = 0; state.you.hand.forEach((cd, i) => { if (cd.value > state.you.hand[idx].value) idx = i; });
    playExchange(state, idx, 1); // reveal moment: both cards + power totals
    ui.selected = state.you.hand.findIndex((cd) => cd.cost <= state.you.energy);
  } else if (name === 'win' || name === 'loss') {
    if (name === 'win') { state.foe.life = 0; state.you.life = Math.max(9, state.you.life); state.winner = 'you'; state.score += 250; }
    else { state.you.life = 0; state.foe.life = Math.max(8, state.foe.life); state.winner = 'foe'; }
    state.phase = 'over'; state.committed = { you: null, foe: null }; state.lane = null; state.lastResult = null;
  }
}
if (shot) stageShot(shot);

// ---- pointer + keyboard ----
function toGame(e) {
  const r = canvas.getBoundingClientRect();
  const scale = Math.min(r.width / W, r.height / H);
  return { x: (e.clientX - r.left - (r.width - W * scale) / 2) / scale, y: (e.clientY - r.top - (r.height - H * scale) / 2) / scale };
}
const inRect = (p, r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
canvas.addEventListener('pointermove', (e) => {
  const p = toGame(e); ui.hover = null; ui.hoverLane = -1;
  if (screen === 'title') {
    if (inRect(p, BUTTONS.play)) ui.hover = 'play';
    if (inRect(p, BUTTONS.how)) ui.hover = 'how';
  } else if (state.phase === 'over') { if (inRect(p, BUTTONS.again)) ui.hover = 'again'; }
  else {
    if (inRect(p, BUTTONS.pass)) ui.hover = 'pass';
    for (let i = 0; i < 3; i++) { const r = laneRect(i); if (inRect(p, { x: r.x - 8, y: r.y - 34, w: r.w + 16, h: r.h + 78 })) ui.hoverLane = i; }
  }
});
canvas.addEventListener('pointerdown', (e) => {
  const p = toGame(e);
  if (ui.help) { ui.help = false; return; }
  if (screen === 'title') {
    for (let i = 0; i < 3; i++) if (inRect(p, diffRect(i))) { ui.difficulty = DIFFS[i]; sfx.select(); return; }
    if (inRect(p, BUTTONS.play)) startMatch();
    else if (inRect(p, BUTTONS.how)) ui.help = true;
    return;
  }
  if (state.phase === 'over') { if (inRect(p, BUTTONS.again)) startMatch(); return; }
  if (state.phase !== 'choose') return;
  if (inRect(p, BUTTONS.pass)) { bank(); return; }
  for (let i = 0; i < state.you.hand.length; i++) {
    if (inRect(p, handRect(i, state.you.hand.length, ui.selected === i))) {
      ui.selected = ui.selected === i ? -1 : i; ui.message = ''; sfx.select(); return;
    }
  }
  for (let i = 0; i < 3; i++) {
    const r = laneRect(i);
    if (inRect(p, { x: r.x - 8, y: r.y - 34, w: r.w + 16, h: r.h + 78 })) { commit(i); return; }
  }
});
addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'm') { toggleMute(); return; }
  if (k === 'h') { ui.help = !ui.help; return; }
  if (ui.help) { ui.help = false; return; }
  if (screen === 'title') { if (k === 'enter' || k === ' ') startMatch(); return; }
  if (k === 'r') { startMatch(); return; }
  if (state.phase === 'over') { if (k === 'enter' || k === ' ') startMatch(); return; }
  if (state.phase !== 'choose') return;
  if (k >= '1' && k <= '7') { const i = Number(k) - 1; if (i < state.you.hand.length) { ui.selected = i; ui.message = ''; sfx.select(); } }
  else if (k === 'q') commit(0);
  else if (k === 'w') commit(1);
  else if (k === 'e') commit(2);
  else if (k === ' ') { e.preventDefault(); bank(); }
  else if (k === 'arrowleft') ui.selected = Math.max(0, (ui.selected < 0 ? 0 : ui.selected - 1));
  else if (k === 'arrowright') ui.selected = Math.min(state.you.hand.length - 1, ui.selected + 1);
  else if (k === 'enter' && ui.selected >= 0) commit(1);
});

// ---- frame loop: letterboxed 1280x720 stage, reveal timer, particles ----
function frame(t) {
  const dpr = Math.min(2, devicePixelRatio || 1);
  const cw = innerWidth, ch = innerHeight;
  if (canvas.width !== cw * dpr || canvas.height !== ch * dpr) { canvas.width = cw * dpr; canvas.height = ch * dpr; }
  const scale = Math.min(cw / W, ch / H) * dpr;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#060d1c'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, (canvas.width - W * scale) / 2, (canvas.height - H * scale) / 2);
  if (!shot && screen === 'table' && state.phase === 'reveal' && t > revealAt) { nextRound(state); ui.selected = -1; }
  ui.particles = ui.particles.filter((p) => (p.life -= 0.016) > 0);
  for (const p of ui.particles) { p.x += p.vx; p.y += p.vy; p.vy += 0.12; }
  ui.floaters = ui.floaters.filter((f) => (f.life -= 0.008) > 0);
  for (const f of ui.floaters) f.y -= 0.5;
  if (screen === 'title') drawTitle(ctx, ui, t);
  else if (state.phase === 'over') drawEnd(ctx, state, ui, t);
  else { drawTable(ctx, state, ui, t); if (ui.help) drawHelp(ctx); }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
