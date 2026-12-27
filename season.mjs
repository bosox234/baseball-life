export const levels = [
  "Little League",
  "Travel ball",
  "High school",
  "College",
  "Rookie ball",
  "Single-A",
  "High-A",
  "Double-A",
  "Triple-A",
  "Majors",
];
export const teams = [
  "Harbour Foxes",
  "Pine City Owls",
  "Mesa Suns",
  "Bay Breakers",
];
export const fixtures = [1, 2, 3, 1, 2, 3];
export function player(profile) {
  return {
    ...profile,
    version: 1,
    age: 10,
    level: 0,
    xp: 0,
    bat: 45,
    arm: 45,
    glove: 45,
    cash: 0,
    bond: 50,
    health: 0,
    contract: 0,
    history: [],
    awards: [],
    logs: [],
    wins: [0, 0, 0, 0],
    game: null,
    notice: "Opening day",
    coach: true,
  };
}
export function game(opp = 1) {
  return {
    opp,
    half: 0,
    outs: 0,
    bases: 0,
    runs: [0, 0],
    order: 0,
    sub: false,
    events: [],
    over: false,
    balls: 0,
    strikes: 0,
    field: false,
  };
}
export function play(g, result, who = "CPU") {
  if (g.over) throw Error("Final");
  const home = g.half % 2,
    n = ["Out", "Single", "Double", "Triple", "Home run"].indexOf(result),
    before = g.runs[home];
  if (result === "Walk") {
    if (g.bases === 7) g.runs[home]++;
    g.bases = (g.bases | (g.bases + 1)) & 7;
  } else if (n > 0) {
    const moved = (g.bases << n) | (1 << (n - 1));
    g.runs[home] += (moved >> 3).toString(2).split("1").length - 1;
    g.bases = moved & 7;
  } else g.outs++;
  g.events.push({ half: g.half, result, who, rbi: g.runs[home] - before });
  if (home) g.order = (g.order + 1) % 9;
  g.balls = g.strikes = 0;
  g.field = false;
  if (g.half >= 5 && home && g.runs[1] > g.runs[0]) g.over = true;
  if (g.outs === 3) {
    if (g.half >= 4 && (home ? g.runs[0] !== g.runs[1] : g.runs[1] > g.runs[0]))
      g.over = true;
    if (!g.over) {
      g.outs = 0;
      g.bases = 0;
      g.half++;
    }
  }
}
export function cpu(skill = 45) {
  const u = Math.random() + (skill - 45) * 0.002;
  return u < 0.49
    ? "Out"
    : u < 0.68
      ? "Strikeout"
      : u < 0.76
        ? "Walk"
        : u < 0.91
          ? "Single"
          : u < 0.975
            ? "Double"
            : "Home run";
}
export function totals(events) {
  let ab = 0,
    h = 0,
    hr = 0,
    k = 0,
    bb = 0,
    rbi = 0,
    po = 0;
  for (const e of events) {
    if (e.who === "Pitch" && e.result === "Strikeout") k++;
    if (e.who === "Field" && e.result === "Out") po++;
    if (e.who !== "You") continue;
    if (e.result === "Walk") bb++;
    else ab++;
    if (["Single", "Double", "Triple", "Home run"].includes(e.result)) h++;
    if (e.result === "Home run") hr++;
    rbi += e.rbi;
  }
  return { ab, h, hr, k, bb, rbi, po };
}
export function rank(p) {
  return [0, 1, 2, 3].sort((a, b) => p.wins[b] - p.wins[a] || a - b);
}
export function finish(p) {
  const g = p.game;
  if (!g?.over) throw Error("Unfinished");
  const win = g.runs[1] > g.runs[0],
    post = p.logs.length === 6;
  if (!post) {
    p.wins[win ? 0 : g.opp]++;
    let rest = [1, 2, 3].filter((i) => i !== g.opp);
    p.wins[rest[Math.floor(Math.random() * 2)]]++;
  } else if (win)
    p.awards.push("Age " + p.age + " · " + levels[p.level] + " champions");
  p.logs.push(g);
  p.game = null;
  const t = totals(g.events);
  p.xp += 10 + 4 * (t.h + t.k + t.po) + (win ? 5 : 0);
  p.cash += p.contract;
  p.health = p.health ? 0 : Math.random() < 0.08 ? 1 : 0;
  p.coach = true;
  p.notice =
    (win ? "Win" : "Loss") +
    " · " +
    g.runs[1] +
    " to " +
    g.runs[0] +
    (p.health ? " · Sprain, rest next game" : "");
}
export function offseason(p) {
  const t = totals(p.logs.flatMap((g) => g.events));
  p.history.push({ age: p.age, level: p.level, logs: p.logs, wins: p.wins });
  if (t.hr >= 2 || t.k >= 10 || t.po >= 5)
    p.awards.push("Age " + p.age + " · All-Star");
  p.age++;
  if (p.age === 12) p.level = 1;
  if (p.age === 14) p.level = 2;
  if (p.age === 18) p.level = 3;
  const rating =
    Math.max(p.arm, p.bat, p.glove) + t.h + t.k + t.po + p.bond / 10;
  if (p.level === 3 && p.age >= 21 && rating >= 58) {
    p.level = 4;
    p.awards.push("Drafted at " + p.age);
  } else if (p.level >= 4 && p.level < 9 && rating >= 54 + p.level * 2)
    p.level++;
  p.retired = p.age >= 38 || (p.level === 3 && p.age >= 24);
  p.contract = 0;
  p.wins = [0, 0, 0, 0];
  p.logs = [];
  p.coach = true;
  p.notice = "New season · " + levels[p.level];
}
export function pitch(x, y, error, type, arm = 45) {
  const spread = (0.08 + Math.abs(error) * 1.6) * (1 - (arm - 45) / 110);
  const a = x + (Math.random() * 2 - 1) * spread,
    d = y + (Math.random() * 2 - 1) * spread;
  const zone = Math.max(Math.abs(a), Math.abs(d));
  const swing = Math.random() < (zone <= 1 ? 0.68 : 0.23);
  const miss = Math.random() < 0.14 + zone * 0.14 + type * 0.025;
  return {
    a,
    d,
    result: !swing
      ? zone <= 1
        ? "Called strike"
        : "Ball"
      : miss
        ? "Swinging strike"
        : Math.random() < 0.22
          ? "Foul"
          : "Contact",
  };
}
