import { Fielding } from "./fielding";
import { draw, tap } from "./render";
import { labels, drill, bases, dist } from "./physics";
const el = (id: string) => document.getElementById(id)!;
const select = (id: string) => el(id) as HTMLSelectElement;
const menu = el("menu") as HTMLDialogElement,
  report = el("report") as HTMLDialogElement;
const match = (window as any).match;
let pos = match ? labels.indexOf(match.p.position) : 5,
  mode = match ? "Grounder" : "Mixed",
  speed = match ? 0.86 : 1,
  difficulty = match ? 36 / match.p.glove : 1,
  timed = false,
  guide = true,
  paused = false;
let g = new Fielding(pos, drill(pos, mode, difficulty), timed);
g.state = "ready";
type RecordLine = { title: string; credit: string; outs: number };
let records: RecordLine[] = [];
try {
  records = JSON.parse(localStorage.getItem("practice032") || "[]");
} catch {}
function save() {
  try {
    localStorage.setItem("practice032", JSON.stringify(records));
  } catch {}
}
let count = (credit: string) =>
  records.filter((r) => r.credit === credit).length;
function sync() {
  const ready = g.state === "ready",
    done = g.state === "end",
    hold = g.state === "hold",
    meter = g.state === "meter";
  el("score").innerHTML = [
    ["Position", labels[pos]],
    ["Plays", records.length],
    ["Team outs", records.reduce((n, r) => n + r.outs, 0)],
    ["Assists", count("Assist")],
  ]
    .map(([k, v]) => "<div><small>" + k + "</small>" + v + "</div>")
    .join("");
  el("msg").textContent = paused
    ? "Paused"
    : ready
      ? "Move with the stick or tap the field"
      : g.message;
  el("go").textContent = paused
    ? "Resume"
    : ready
      ? "Start practice ▶"
      : done
        ? "Next play →"
        : meter
          ? "Release throw"
          : "Pause";
  el("type").textContent = mode + (g.play.double ? " • Runner on first" : "");
  el("meter").hidden = !meter;
  el("dive").toggleAttribute("disabled", g.state !== "field" || paused);
  el("retry").toggleAttribute("disabled", ready);
  document
    .querySelectorAll("#bags button")
    .forEach((b, i) =>
      b.classList.toggle("on", hold && (i === 0 || (i === 1 && g.play.double))),
    );
  draw(g, guide);
}
function start(repeat = false) {
  g = new Fielding(pos, repeat ? g.play : drill(pos, mode, difficulty), timed);
  paused = false;
  sync();
}
function action() {
  if (paused) paused = false;
  else if (["ready", "end"].includes(g.state)) return start();
  else if (g.state === "meter")
    g.launch(g.base, g.meter < 0.55 || g.meter > 0.95);
  else paused = true;
  sync();
}
el("go").onclick = action;
el("retry").onclick = () => start(true);
el("settings").onclick = () => {
  menu.returnValue = "";
  menu.showModal();
};
menu.onclose = () => {
  if (menu.returnValue === "apply") {
    pos = select("pos").selectedIndex;
    mode = select("mode").value;
    speed = +select("pace").value;
    difficulty = +select("difficulty").value;
    guide = (el("guide") as HTMLInputElement).checked;
    timed = (el("timed") as HTMLInputElement).checked;
    start();
    g.state = "ready";
    sync();
  }
};
el("stats").onclick = () => {
  el("details").innerText =
    count("Catch") +
    " catches · " +
    count("Assist") +
    " assists · " +
    count("Error") +
    " errors\n\n" +
    records
      .slice(-6)
      .reverse()
      .map((r) => r.title)
      .join("\n") +
    "\n\n";
  report.showModal();
};
el("clear").onclick = () => {
  records = [];
  save();
  sync();
};
const blocked = () =>
  paused ||
  report.open ||
  menu.open ||
  !!document.querySelector("#modes[open]");
const choose = (i: number) => {
  if (!blocked()) {
    g.choose(i);
    sync();
  }
};
document
  .querySelectorAll<HTMLButtonElement>("#bags button")
  .forEach((b, i) => (b.onclick = () => choose(i)));
el("dive").onpointerdown = () => {
  if (!blocked()) g.dive();
};
document.querySelector("canvas")!.onpointerdown = (e) => {
  if (blocked()) return;
  const p = tap(e);
  if (g.state === "field") g.target = p;
  else if (g.state === "hold") {
    let i = bases.findIndex((b) => dist(p, b) < 50);
    if (i >= 0) choose(i);
  }
};
const joy = el("joy"),
  stick = joy.querySelector("i")!;
function steer(e: PointerEvent) {
  if (!joy.hasPointerCapture(e.pointerId) || blocked()) return;
  const r = joy.getBoundingClientRect(),
    x = e.clientX - r.left - r.width / 2,
    y = e.clientY - r.top - r.height / 2,
    m = r.width * 0.28,
    d = Math.max(m, Math.hypot(x, y));
  g.axis = [x / d, y / d];
  g.target = undefined;
  stick.style.transform =
    "translate(" + (x * m) / d + "px," + (y * m) / d + "px)";
}
joy.onpointerdown = (e) => {
  joy.setPointerCapture(e.pointerId);
  steer(e);
};
joy.onpointermove = steer;
joy.onlostpointercapture = () => {
  g.axis = [0, 0];
  stick.style.transform = "";
};
const keys = new Set<string>();
function axis() {
  const key = (a: string, b: string) => Number(keys.has(a) || keys.has(b));
  g.axis = [
    key("d", "arrowright") - key("a", "arrowleft"),
    key("s", "arrowdown") - key("w", "arrowup"),
  ];
}
window.onkeydown = (e) => {
  if (document.querySelector("dialog[open]") || e.repeat) return;
  const k = e.key.toLowerCase();
  if (k === " ") {
    e.preventDefault();
    action();
    return;
  }
  if (blocked()) return;
  if (k === "shift") g.dive();
  if (!match && k === "r" && g.state !== "ready") start(true);
  if (/^[1-4]$/.test(k)) choose(+k - 1);
  keys.add(k);
  axis();
};
window.onkeyup = (e) => {
  keys.delete(e.key.toLowerCase());
  if (!keys.size || !blocked()) axis();
};
document.onvisibilitychange = () => {
  if (document.hidden && !["ready", "end"].includes(g.state)) {
    paused = true;
    keys.clear();
    axis();
    sync();
  }
};
if (match) {
  for (const id of ["stats", "settings", "retry"])
    el(id).style.visibility = "hidden";
}
let last = 0;
function frame(now: number) {
  let dt = Math.min(0.05, (now - last) / 1000) * speed;
  last = now;
  if (!blocked() && !["ready", "end"].includes(g.state)) {
    const before = g.state;
    while (dt > 0) {
      g.tick(Math.min(0.008, dt));
      dt -= 0.008;
    }
    if (g.state === "end") {
      if (!match)
        records.push({ title: g.message, credit: g.credit, outs: g.outs });
      save();
    }
    if (before !== g.state) sync();
    if (match && g.state === "end") match.finish(g.outs ? "Out" : "Single");
    if (g.state === "meter") el("needle").style.left = g.meter * 99 + "%";
    draw(g, guide);
  }
  document.querySelector("time")!.textContent =
    Math.max(0, g.time).toFixed(2) + "s";
  requestAnimationFrame(frame);
}
sync();
requestAnimationFrame(frame);
