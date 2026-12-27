import test from "node:test";
import assert from "node:assert/strict";
import { Fielding } from "./fielding.ts";
function scenario() {
  const g = new Fielding(
    5,
    {
      kind: "Grounder",
      end: [265, 223],
      duration: 1.65,
      run: 4.6,
      double: true,
      team: false,
    },
    false,
  );
  for (let i = 0; i < 500 && g.state !== "hold"; i++) g.tick(0.008);
  assert.equal(g.state, "hold");
  return g;
}
test("shortstop turns two with second baseman", () => {
  const g = scenario();
  g.choose(1);
  for (let i = 0; i < 600; i++) g.tick(0.008);
  assert.equal(g.outs, 2);
  assert.equal(g.credit, "Assist");
});
test("no putout without receiver", () => {
  const g = scenario();
  g.choose(0);
  g.players[2] = [0, 0];
  for (let i = 0; i < 600; i++) g.tick(0.008);
  assert.equal(g.outs, 0);
  assert.equal(g.message, "Base uncovered");
});
