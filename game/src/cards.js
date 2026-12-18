// The Lantern Duel deck: four original suits, ranks 2..A, a lantern cost on every card,
// and a named gift on each face card. Pure data + rules helpers (no DOM).
export const SUITS = [
  { id: 'ember', name: 'Ember', glyph: '▲', color: '#ff7a45', deep: '#8f2d12', beats: 'thorn' },
  { id: 'tide', name: 'Tide', glyph: '●', color: '#39c2d7', deep: '#0d5a73', beats: 'ember' },
  { id: 'thorn', name: 'Thorn', glyph: '◆', color: '#7ed957', deep: '#2c6e2e', beats: 'star' },
  { id: 'star', name: 'Star', glyph: '★', color: '#ffd166', deep: '#8a5a00', beats: 'tide' },
];
export const suitById = (id) => SUITS.find((s) => s.id === id);
export const RANK_LABEL = { 11: 'J', 12: 'Q', 13: 'K', 14: 'A' };
export const rankLabel = (v) => RANK_LABEL[v] || String(v);
export const costOf = (v) => (v <= 5 ? 1 : v <= 9 ? 2 : v <= 13 ? 3 : 4);

export const FACE_GIFTS = {
  11: { name: 'Spark', text: 'Draw a card' },
  12: { name: 'Ward', text: '+3 shield' },
  13: { name: 'Crown', text: '+2 power, pierces shield' },
  14: { name: 'Lantern', text: 'Heal 3 life' },
};
export const cardName = (c) => `${rankLabel(c.value)} of ${suitById(c.suit).name}`;

export function buildDeck() {
  const deck = [];
  for (const suit of SUITS) for (let v = 2; v <= 14; v++) {
    deck.push({ id: `${suit.id}-${v}`, suit: suit.id, value: v, cost: costOf(v) });
  }
  return deck;
}

// Effective power of a committed card: face value, +3 when its suit is the round's
// trump, +2 when its suit beats the opposing suit in the Ember>Tide>Thorn>Star cycle,
// +2 for a Crown. Returns the breakdown so the UI can explain every point.
export function effectivePower(card, foeCard, trumpSuit) {
  const parts = [{ label: 'value', n: card.value }];
  if (card.suit === trumpSuit) parts.push({ label: 'trump', n: 3 });
  if (foeCard && suitById(card.suit).beats === foeCard.suit) parts.push({ label: 'suit edge', n: 2 });
  if (card.value === 13) parts.push({ label: 'Crown', n: 2 });
  return { total: parts.reduce((s, p) => s + p.n, 0), parts };
}

export const LANES = [
  { id: 'hearth', name: 'Hearth Lane', key: 'Q', bonus: 'Winner heals 1', suit: 'ember' },
  { id: 'harbour', name: 'Harbour Lane', key: 'W', bonus: 'Winner draws a card', suit: 'tide' },
  { id: 'grove', name: 'Grove Lane', key: 'E', bonus: 'Winner gains +1 lantern', suit: 'thorn' },
];
