import test from "node:test";
import assert from "node:assert/strict";
import { resolve } from "./batting.mjs";
test("walk and called strikeout reset counts", () => {
  assert.equal(resolve(3, 2, 160, 0, "").result, "Walk");
  assert.equal(resolve(3, 2, 0, 0, "").result, "Strikeout");
});
test("two strike foul and bunt", () => {
  assert.equal(resolve(0, 2, 0, 0, "Contact", 150, 0).s, 2);
  assert.equal(resolve(0, 2, 0, 0, "Bunt", 195, 0).result, "Strikeout");
});
test("timing, reach and power", () => {
  assert.equal(resolve(0, 0, 0, 0, "Power", 0, 0).result, "Home run");
  assert.equal(resolve(0, 0, 0, 0, "Power", 130, 0).result, "Miss");
  assert.equal(resolve(0, 0, 0, 0, "Contact", 0, 120).result, "Miss");
});
