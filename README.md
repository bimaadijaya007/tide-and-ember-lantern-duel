# Tide & Ember — Lantern Duel

![make.fun bounty](https://make.fun/badge/best-card-game-20261218-0000.svg)
![rank](https://make.fun/badge/best-card-game-20261218-0000/bimaadijaya007/tide-and-ember-lantern-duel/rank.svg)
![reward](https://make.fun/badge/best-card-game-20261218-0000/bimaadijaya007/tide-and-ember-lantern-duel/reward.svg)

Entered in the make.fun bounty [Make the best card game](https://make.fun/bounty/best-card-game-20261218-0000).

A complete original card duel against Mira, Keeper of Lanterns, on a
lantern-lit harbour table. Four invented suits — Ember, Tide, Thorn and
Star — a rotating trump, a suit cycle, three blessing lanes, lantern
energy, shields, face-card gifts and a reading AI opponent.

## Play

```sh
node serve.ts        # then open http://localhost:8080
```

- Pick a card from your hand of 5 (click or keys `1`–`5`), pay its lantern
  cost (blue gem), then commit it to a lane (click or `Q`/`W`/`E`). Mira
  answers face-down; both cards flip and the higher power wins the trick.
- **Power** = card value, **+3** if its suit is this round's trump, **+2**
  if its suit beats Mira's in the cycle Ember→Thorn→Star→Tide→Ember,
  **+2** for a Crown (K). The winner deals damage (1 + half the margin,
  max 8); shield absorbs it, except a Crown pierces shield.
- **Lane blessings:** Hearth heals the winner 1, Harbour draws a card,
  Grove grants +1 lantern. Lanterns refill +2 per round (max 6).
- **Face gifts:** Jack (Spark) draws, Queen (Ward) +3 shield, King
  (Crown) +2 power and pierce, Ace (Lantern) heals 3.
- **Bank a lantern** (`Space`) to discard, redraw and gain energy instead
  of playing — but Mira still strikes unopposed.
- Reduce Mira's 24 life to 0 to win; fall to 0 and the harbour goes dark.
  Three difficulties (Story / Duel / Master), a card-power forecast, duel
  log, streaks and score. `H` help, `M` mute, `R` restart.
- Everything is procedural canvas art and synthesised WebAudio — no image,
  font or sound files, no network requests, fully offline static files.

## Layout

- `game/` — the playable static game (`index.html` + ES modules in `src/`)
  - `src/cards.js` suits, deck, costs, face gifts, power breakdown, lanes
  - `src/state.js` pure duel rules + AI (headless-verifiable, deterministic)
  - `src/render.js` harbour table, ornate cards, HUD, title/win/loss screens
  - `src/main.js` input, turn flow, particles, screenshot presets
  - `src/audio.js` synthesised sounds, `src/rng.js` seeded RNG
- `main.ts` — hands the game in and writes the dossier (make.fun kit)
- `screenshots/` — title, mid-duel reveal, win screen, loss screen

MIT licensed.
