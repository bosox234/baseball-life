import test from "node:test";
import assert from "node:assert/strict";
import { play, game, player, finish, offseason } from "./season.mjs";
test("loaded walk and grand slam", () => {
  let g = game();
  for (let i = 0; i < 4; i++) play(g, "Walk");
  assert.equal(g.runs[0], 1);
  play(g, "Home run");
  assert.equal(g.runs[0], 5);
  assert.equal(g.bases, 0);
});
test("extra innings and walkoff", () => {
  let g = game();
  for (let i = 0; i < 21; i++) play(g, "Out");
  assert.equal(g.half, 7);
  play(g, "Single");
  play(g, "Triple");
  assert.ok(g.over);
  assert.throws(() => play(g, "Out"));
});
test("skip bottom third and archive once", () => {
  let p = player({}),
    g = (p.game = game());
  for (let i = 0; i < 3; i++) play(g, "Out");
  play(g, "Home run", "You");
  for (let i = 0; i < 12; i++) play(g, "Out");
  finish(p);
  assert.throws(() => finish(p));
  assert.equal(p.wins[0], 1);
  offseason(p);
  assert.equal(p.history[0].logs.length, 1);
});
test("promotion through draft and retirement",()=>{
const p=player({});p.bat=95
for(let i=0;i<28;i++)offseason(p)
assert.equal(p.level,9);assert.ok(p.retired);assert.equal(p.history.length,28)
})
test("walk only advances forced runners",()=>{
const g=game();g.bases=6;play(g,'Walk')
assert.equal(g.runs[0],0);assert.equal(g.bases,7)
})
