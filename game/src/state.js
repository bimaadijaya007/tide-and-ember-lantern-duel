// Pure duel state machine for Tide & Ember: Lantern Duel. No DOM, no timers —
// the renderer drives phases, this module decides every rule, so a whole match
// can be simulated headlessly and deterministically in tests.
import { buildDeck, effectivePower, suitById, SUITS, LANES, cardName } from './cards.js';
import { makeRng, shuffle } from './rng.js';

export const START_LIFE = 24;
export const MAX_ENERGY = 6;
export const HAND_SIZE = 5;

const freshSide = () => ({ life: START_LIFE, shield: 0, energy: 3, hand: [], streak: 0, damageDealt: 0, tricks: 0 });

export function newMatch(seed = 1, difficulty = 'duel') {
  const rng = makeRng(seed);
  const deck = shuffle(buildDeck(), rng);
  const trumpOrder = shuffle(SUITS.map((s) => s.id), rng);
  const state = {
    seed, difficulty, rngState: rng, deck, discard: [],
    you: freshSide(), foe: freshSide(),
    round: 1, trumpOrder, phase: 'choose', // choose | reveal | over
    committed: { you: null, foe: null }, lane: null, lastResult: null,
    log: ['The lanterns are lit. Choose a card, then a lane.'],
    winner: null, score: 0,
  };
  for (let i = 0; i < HAND_SIZE; i++) { draw(state, 'you'); draw(state, 'foe'); }
  return state;
}
export const trumpOf = (state) => state.trumpOrder[(state.round - 1) % 4];
export const nextTrumpOf = (state) => state.trumpOrder[state.round % 4];

function draw(state, who) {
  if (!state.deck.length && state.discard.length) {
    state.deck = shuffle(state.discard, state.rngState); state.discard = [];
    state.log.push('The discard pile is reshuffled into the deck.');
  }
  const card = state.deck.pop();
  if (card && state[who].hand.length < 7) state[who].hand.push(card);
  return card;
}
export function playable(state, who) {
  return state[who].hand.filter((c) => c.cost <= state[who].energy);
}

// AI: scores every affordable card against the trump, the suit cycle, its own
// life total and lethal lines. Difficulty adds noise (story) or perfect reads (master).
export function aiChoose(state) {
  const foe = state.foe, trump = trumpOf(state);
  const options = playable(state, 'foe');
  if (!options.length) return null;
  const noise = state.difficulty === 'story' ? 5 : state.difficulty === 'master' ? 0 : 2;
  let best = null, bestScore = -Infinity;
  for (const card of options) {
    let s = effectivePower(card, null, trump).total - card.cost * 1.4;
    if (card.value === 14 && foe.life <= 10) s += 4;          // heal when hurt
    if (card.value === 12 && foe.shield === 0) s += 2;       // ward early
    if (state.you.life <= 6 && card.value >= 11) s += 3;     // push for lethal
    if (foe.energy >= 5) s += card.cost * 0.5;               // spend a full lantern row
    s += (state.rngState() - 0.5) * 2 * noise;
    if (s > bestScore) { bestScore = s; best = card; }
  }
  const lane = Math.floor(state.rngState() * LANES.length);
  return { card: best, lane };
}

function applyGift(state, who, card, events) {
  const side = state[who];
  if (card.value === 11) { const d = draw(state, who); if (d) events.push(`${who === 'you' ? 'You draw' : 'Mira draws'} a card (Spark).`); }
  if (card.value === 12) { side.shield = Math.min(9, side.shield + 3); events.push(`${who === 'you' ? 'Your' : "Mira's"} Ward adds +3 shield.`); }
  if (card.value === 14) { side.life = Math.min(START_LIFE, side.life + 3); events.push(`${who === 'you' ? 'You heal' : 'Mira heals'} 3 life (Lantern).`); }
}

// Commit the player's card + lane, let the AI answer, resolve the exchange.
// Returns a result object the renderer animates; state.phase becomes reveal/over.
export function playExchange(state, handIndex, laneIndex) {
  if (state.phase !== 'choose') return null;
  const card = state.you.hand[handIndex];
  if (!card || card.cost > state.you.energy) return null;
  state.you.hand.splice(handIndex, 1); state.you.energy -= card.cost;
  const ai = aiChoose(state);
  let foeCard = null;
  if (ai) {
    state.foe.hand.splice(state.foe.hand.indexOf(ai.card), 1);
    state.foe.energy -= ai.card.cost; foeCard = ai.card;
  }
  state.committed = { you: card, foe: foeCard };
  state.lane = laneIndex;
  const trump = trumpOf(state);
  const events = [];
  applyGift(state, 'you', card, events);
  if (foeCard) applyGift(state, 'foe', foeCard, events);

  const myPow = effectivePower(card, foeCard, trump);
  const foePow = foeCard ? effectivePower(foeCard, card, trump) : { total: 0, parts: [] };
  let winner = 'tie';
  if (myPow.total > foePow.total) winner = 'you';
  else if (foePow.total > myPow.total) winner = 'foe';

  let damage = 0;
  if (winner !== 'tie') {
    const margin = Math.abs(myPow.total - foePow.total);
    damage = Math.min(8, 1 + Math.ceil(margin / 2));
    const atk = state[winner], def = state[winner === 'you' ? 'foe' : 'you'];
    const pierce = (winner === 'you' ? card : foeCard).value === 13;
    let dealt = damage;
    if (!pierce && def.shield > 0) { const blocked = Math.min(def.shield, dealt); def.shield -= blocked; dealt -= blocked; events.push(`Shield absorbs ${blocked}.`); }
    def.life -= dealt; atk.damageDealt += dealt; atk.tricks++;
    atk.streak = atk.streak + 1; state[winner === 'you' ? 'foe' : 'you'].streak = 0;
    if (winner === 'you') state.score += dealt * 10 + atk.streak * 5;
    damage = dealt;
    // Lane blessing for the trick winner.
    const lane = LANES[laneIndex];
    if (lane.id === 'hearth') { atk.life = Math.min(START_LIFE, atk.life + 1); events.push(`${lane.name}: winner heals 1.`); }
    if (lane.id === 'harbour') { draw(state, winner); events.push(`${lane.name}: winner draws a card.`); }
    if (lane.id === 'grove') { atk.energy = Math.min(MAX_ENERGY, atk.energy + 1); events.push(`${lane.name}: winner gains +1 lantern.`); }
  } else { state.you.streak = 0; state.foe.streak = 0; events.push('A perfect tie — both lanterns gutter, nobody bleeds.'); }

  const headline = winner === 'tie'
    ? `${cardName(card)} ties ${foeCard ? cardName(foeCard) : 'an empty hand'} ${myPow.total}–${foePow.total}`
    : `${cardName(winner === 'you' ? card : foeCard)} wins ${Math.max(myPow.total, foePow.total)}–${Math.min(myPow.total, foePow.total)} for ${damage} damage`;
  state.log.push(`Round ${state.round}: ${headline}.`, ...events);
  state.lastResult = { winner, damage, myPow, foePow, headline, events, lane: laneIndex };
  state.phase = 'reveal';
  checkEnd(state);
  return state.lastResult;
}

// Pass: discard the selected card, draw a replacement, gain a lantern. The AI
// still plays — passing is a tempo choice, not a free turn.
export function passTurn(state, handIndex) {
  if (state.phase !== 'choose') return null;
  const card = state.you.hand[handIndex];
  if (card) { state.you.hand.splice(handIndex, 1); state.discard.push(card); }
  draw(state, 'you');
  state.you.energy = Math.min(MAX_ENERGY, state.you.energy + 1);
  state.log.push('You bank a lantern and redraw.');
  const ai = aiChoose(state);
  if (ai) {
    state.foe.hand.splice(state.foe.hand.indexOf(ai.card), 1);
    state.foe.energy -= ai.card.cost;
    state.committed = { you: null, foe: ai.card }; state.lane = ai.lane;
    const events = []; applyGift(state, 'foe', ai.card, events);
    const pow = effectivePower(ai.card, null, trumpOf(state));
    const dealt = Math.max(0, Math.min(4, Math.ceil(pow.total / 4)) - 0);
    let through = dealt;
    if (state.you.shield > 0) { const b = Math.min(state.you.shield, through); state.you.shield -= b; through -= b; }
    state.you.life -= through; state.foe.damageDealt += through; state.foe.tricks++;
    state.lastResult = { winner: 'foe', damage: through, myPow: { total: 0, parts: [] }, foePow: pow, headline: `Mira strikes unopposed with ${cardName(ai.card)} for ${through} damage`, events, lane: ai.lane, passed: true };
    state.log.push(state.lastResult.headline + '.', ...events);
  } else {
    state.committed = { you: null, foe: null }; state.lane = 1;
    state.lastResult = { winner: 'tie', damage: 0, myPow: { total: 0, parts: [] }, foePow: { total: 0, parts: [] }, headline: 'Both duelists catch their breath', events: [], lane: 1, passed: true };
  }
  state.phase = 'reveal';
  checkEnd(state);
  return state.lastResult;
}

function checkEnd(state) {
  if (state.you.life <= 0 || state.foe.life <= 0) {
    state.winner = state.foe.life <= 0 && state.you.life > 0 ? 'you' : state.you.life <= 0 && state.foe.life > 0 ? 'foe' : (state.you.life >= state.foe.life ? 'you' : 'foe');
    state.phase = 'over';
    if (state.winner === 'you') state.score += 250 + Math.max(0, state.you.life) * 10;
  }
}

// Advance after the reveal animation: sweep committed cards, refill hands and
// lanterns, rotate trump. Returns false when the match is over.
export function nextRound(state) {
  if (state.phase === 'over') return false;
  for (const who of ['you', 'foe']) if (state.committed[who]) state.discard.push(state.committed[who]);
  state.committed = { you: null, foe: null }; state.lane = null; state.lastResult = null;
  state.round++;
  for (const who of ['you', 'foe']) {
    state[who].energy = Math.min(MAX_ENERGY, state[who].energy + 2);
    while (state[who].hand.length < HAND_SIZE) { if (!draw(state, who)) break; }
  }
  state.phase = 'choose';
  state.log.push(`Round ${state.round} — ${suitById(trumpOf(state)).name} is trump (+3).`);
  return true;
}
