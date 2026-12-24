// checks that the simulated exchange behaves like one. run: node tools/test_market.mjs
import assert from 'node:assert/strict';
import { createMarket, STEPS, RATE } from '../src/market.js';
const a = createMarket(3), b = createMarket(3); for (let i = 0; i < 2000; i++) { a.step(); b.step(); } assert.equal(a.last, b.last, 'same seed, same market');
let out = [];
for (let seed = 1; seed <= 12; seed++) {
  const t0 = performance.now(), m = createMarket(seed), warm = performance.now() - t0; let first = 0, spread = 0, ent = 0; const mins = 8, N = mins * 60 * RATE, t1 = performance.now();
  for (let i = 0; i < N; i++) {
    const was = m.bot.trades; m.step(); if (m.bot.trades > was) { ent++; first ||= i / RATE; }
    assert(m.book.bid < m.book.ask, `book crossed ${m.book.bid} ${m.book.ask}`); spread += m.book.ask - m.book.bid;
    for (const q of m.bids.values()) assert(Number.isInteger(q) && q > 0); for (const q of m.asks.values()) assert(Number.isInteger(q) && q > 0);
    assert.equal(m.book.bid, Math.max(...m.bids.keys())); assert.equal(m.book.ask, Math.min(...m.asks.keys()));
  }
  const ms = (performance.now() - t1) / N;
  const e0 = m.equity(m.you), ask = m.book.ask, r = m.trade(1); assert.equal(r.price, ask); assert.equal(m.you.pos, 1); const bid = m.book.bid; m.close(); assert.equal(m.you.pos, 0); assert.equal(m.equity(m.you) - e0, bid - ask - 1, 'round trip costs the spread plus fees');
  for (let i = 0; i < 9; i++) m.trade(1); assert.equal(m.you.pos, 5, 'position limit');
  const rg = m.bars.map((x) => x.h - x.l);
  out.push({ seed, warm: +warm.toFixed(0), 'ms/step': +ms.toFixed(3), spread: +(spread / N).toFixed(2), last: m.last, barRange: +(rg.reduce((x, y) => x + y) / rg.length).toFixed(1), botFills: ent, firstFill: +first.toFixed(0), botPnL: m.equity(m.bot) });
}
console.table(out); console.log('ok, bar =', STEPS / RATE, 's');
