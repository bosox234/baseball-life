import {
  type Pt,
  spots,
  bases,
  home,
  step,
  dist,
  mix,
  clamp,
  drill,
  labels,
} from "./physics.ts";
export class Fielding {
  players = spots.slice();
  ball = home;
  time = -0.85;
  state = "pitch";
  height = 0;
  target?: Pt;
  axis: Pt = [0, 0];
  diveUntil = -1;
  diveTarget = home;
  outs = 0;
  owner = -1;
  ai: number;
  next = 0;
  base = 0;
  meter = 0;
  from = home;
  error = false;
  message = "Pitch incoming";
  credit = "";
  pos: number;
  play: ReturnType<typeof drill>;
  timed: boolean;
  constructor(pos: number, play: ReturnType<typeof drill>, timed: boolean) {
    this.pos = pos;
    this.play = play;
    this.timed = timed;
    this.ai = spots
      .map((_, i) => i)
      .filter((i) => i !== pos)
      .sort((a, b) => dist(spots[a], play.end) - dist(spots[b], play.end))[0];
  }
  dive() {
    if (this.state !== "field" || this.time < this.diveUntil + 0.45) return;
    const p = this.players[this.pos],
      [x, y] = this.axis;
    this.diveTarget =
      x || y ? [p[0] + x * 110, p[1] + y * 110] : this.target || this.ball;
    this.diveUntil = this.time + 0.23;
  }
  finish(msg: string) {
    this.message = msg;
    this.state = "end";
  }
  choose(b: number) {
    if (this.state !== "hold") return;
    this.base = b;
    if (this.timed) {
      this.state = "meter";
      this.next = this.time;
      this.message = "Release in green";
    } else this.launch(b);
  }
  launch(b: number, error = false) {
    this.error = error;
    this.base = b;
    this.state = "throw";
    this.from = this.players[this.owner];
    this.next =
      this.time + 0.14 + Math.max(0, this.diveUntil + 0.4 - this.time);
    this.message = "Throw to " + ["first", "second", "third", "home"][b];
  }
  tick(dt: number) {
    if (this.state === "end") return;
    const p = this.play;
    this.time += dt;
    const t = this.time;
    if (t < 0) {
      this.ball = mix(spots[0], home, clamp(1 + t / 0.62));
      return;
    }
    if (this.state === "pitch") {
      this.state = "field";
      this.message = p.kind + " · Move to intercept";
    }
    const defenders = [
      this.pos === 2 || this.ai === 2 ? 0 : 2,
      this.pos === 3 || this.ai === 3 ? 5 : 3,
      4,
      1,
    ];
    this.players.forEach((v, i) => {
      if (i === this.pos || i === this.owner || t < 0.2) return;
      const chase = i === this.ai && this.state === "field";
      if (chase && !p.team && t < 1.12) return;
      const dest = chase
        ? p.end
        : (bases[defenders.indexOf(i)] ?? mix(spots[i], p.end, 0.28));
      this.players[i] = step(v, dest, dt * 114);
    });
    if (this.state === "field") {
      let v = this.players[this.pos],
        [x, y] = this.axis;
      const goal =
        t < this.diveUntil
          ? this.diveTarget
          : x || y
            ? ([v[0] + x * 100, v[1] + y * 100] as Pt)
            : this.target || v;
      const speed =
        t < this.diveUntil ? 274 : t < this.diveUntil + 0.4 ? 0 : 155;
      v = step(v, goal, speed * dt);
      this.players[this.pos] = [clamp(v[0], 10, 630), clamp(v[1], 10, 500)];
      const f = clamp(t / p.duration),
        ground = p.kind === "Grounder";
      this.ball = mix(home, p.end, ground ? 1 - (1 - f) ** 1.65 : f);
      this.height = ground
        ? Math.abs(Math.sin(f * 16)) * 7 * (1 - f)
        : Math.sin(Math.PI * f) * (p.kind === "Line drive" ? 18 : 58);
      if (t > 0.13 && this.height < 15) {
        const me =
          dist(v, this.ball) < (t < this.diveUntil ? 30 : 19) &&
          (t < this.diveUntil || t > this.diveUntil + 0.4);
        if (
          me ||
          ((p.team || t > 1.12) && dist(this.players[this.ai], this.ball) < 15)
        ) {
          this.owner = me ? this.pos : this.ai;
          this.height = 0;
          this.ball = this.players[this.owner];
          if (!ground && f < 1) {
            this.outs = 1;
            if (me) this.credit = "Catch";
            return this.finish(me ? "Caught!" : labels[this.ai] + " caught it");
          }
          this.state = me ? "hold" : "relay";
          this.next = t + 0.24;
          this.message = me
            ? "Throw to " + (p.double ? "second" : "first") + "!"
            : "Teammate fields it";
        }
      }
    }
    if (this.state === "meter")
      this.meter = 1 - Math.abs((((t - this.next) * 1.55) % 2) - 1);
    if (this.state === "relay" && t >= this.next)
      this.launch(p.double && !this.outs ? 1 : 0);
    if (this.state === "throw") {
      const bag = bases[this.base],
        f = clamp(((t - this.next) * 430) / Math.max(1, dist(this.from, bag)));
      this.ball = mix(
        this.from,
        this.error ? [bag[0] + 35, bag[1] + 18] : bag,
        f,
      );
      this.height = Math.sin(Math.PI * f) * 12;
      if (f === 1) {
        if (this.error) {
          this.credit = "Error";
          return this.finish("Throwing error");
        }
        if (this.base > 1 || (this.base === 1 && !p.double))
          return this.finish("No force at this base");
        if (t >= p.run * (this.base === 1 ? 0.94 : 1))
          return this.finish(this.outs ? "One out · Safe at first" : "Safe!");
        const receiver = defenders[this.base];
        if (dist(this.players[receiver], bag) > 18 && dist(this.from, bag) > 18)
          return this.finish("Base uncovered");
        if (this.owner === this.pos) this.credit = "Assist";
        this.outs++;
        if (this.base === 0)
          return this.finish(
            this.outs === 2 ? "Double play!" : "Out at first!",
          );
        this.owner = receiver;
        this.state = "relay";
        this.next = t + 0.22;
        this.message = "Out at second · Relay";
      }
    }
    if (t >= p.run)
      this.finish(this.outs ? "One out · Safe at first" : "Safe at first");
  }
}
