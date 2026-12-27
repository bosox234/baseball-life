import { Fielding } from "./fielding";
import { draw, tap } from "./render";
import { labels, drill, bases, dist } from "./physics";
const el = (id: string) => document.getElementById(id)!;
const select = (id: string) => el(id) as HTMLSelectElement;
const menu = el("menu") as HTMLDialogElement,
  report = el("report") as HTMLDialogElement;
const match = (window as any).match;
const grove = document.body.classList.contains("grove");
if (grove) {
  document.title = "Maple Grove | Baseball Life";
  document.body.dataset.camera =
    localStorage.groveCamera === "high" ? "high" : "player";
  const viewButton = document.createElement("button");
  viewButton.id = "viewpoint";
  viewButton.setAttribute("aria-label", "Switch fielding camera");
  const switchView = () => {
    viewButton.textContent =
      document.body.dataset.camera === "high" ? "View · High" : "View · Player";
  };
  switchView();
  viewButton.onclick = () => {
    document.body.dataset.camera =
      document.body.dataset.camera === "high" ? "player" : "high";
    localStorage.groveCamera = document.body.dataset.camera;
    switchView();
    g.axis = [0, 0];
    draw(g, guide);
  };
  const locate = document.createElement("button");
  locate.id = "locate";
  locate.hidden = true;
  locate.onclick = () => {
    if (!blocked() && g.state === "field") g.target = g.play.end;
  };
  document.querySelector("main")!.append(viewButton, locate);
  menu
    .querySelector("p")!
    .insertAdjacentHTML(
      "afterend",
      '<label><input type="checkbox" id="sounds" checked> Bat and glove sounds</label>',
    );
  menu.querySelector("h2")!.textContent = "Maple Grove";
  el("settings").setAttribute("aria-label", "Practice settings");
  if (!match) el("hub").textContent = "Maple Grove ▾";
  document
    .querySelector("main")!
    .insertBefore(el("msg"), document.querySelector("footer"));
  el("msg").after(el("meter"));
  el("msg").setAttribute("aria-live", "polite");
}
let pos = match ? labels.indexOf(match.p.position) : 5,
  mode = match ? "Grounder" : "Mixed",
  speed = match ? 0.86 : grove ? 0.75 : 1,
  difficulty = match ? 36 / match.p.glove : grove ? 0.78 : 1,
  timed = false,
  guide = true,
  paused = false;
if (grove && !match) {
  select("pace").value = "0.75";
  select("difficulty").value = ".78";
}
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
  if (grove) document.body.dataset.state = g.state;
  el("score").innerHTML = [
    [grove ? "Pos" : "Position", labels[pos]],
    ["Plays", records.length],
    [grove ? "Outs" : "Team outs", records.reduce((n, r) => n + r.outs, 0)],
    ["Assists", count("Assist")],
  ]
    .map(([k, v]) => "<div><small>" + k + "</small>" + v + "</div>")
    .join("");
  el("msg").textContent = paused
    ? "Paused"
    : ready
      ? grove
        ? "Swipe the trackpad or tap the grass"
        : "Swipe the trackpad or tap the field"
      : grove && guide && g.state === "field"
        ? "Run to the white ring"
        : grove && guide && hold
          ? g.play.double
            ? "Tap 2B for the force"
            : "Tap 1B to throw"
          : g.message;
  el("go").textContent = paused
    ? "Resume"
    : ready
      ? grove
        ? "Start practice  ›"
        : "Start practice ▶"
      : done
        ? "Next play →"
        : meter
          ? "Release throw"
          : "Pause";
  el("type").textContent = mode + (g.play.double ? " • Runner on first" : "");
  el("meter").hidden = !meter;
  el("dive").toggleAttribute("disabled", g.state !== "field" || paused);
  el("retry").toggleAttribute("disabled", ready);
  if (grove)
    document
      .querySelectorAll<HTMLButtonElement>("#bags button")
      .forEach((b, i) => {
        b.disabled =
          paused || !hold || (i !== 0 && !(i === 1 && g.play.double));
      });
  document
    .querySelectorAll("#bags button")
    .forEach((b, i) =>
      b.classList.toggle("on", hold && (i === 0 || (i === 1 && g.play.double))),
    );
  draw(g, guide);
}
let opening = grove && !match;
function start(repeat = false) {
  const play = repeat ? g.play : drill(pos, mode, difficulty);
  // Give new shortstops a predictable ground ball before mixing in fly balls.
  if (opening && pos === 5 && mode === "Mixed" && !repeat && !records.length) {
    play.kind = "Grounder";
    play.end = [239, 211];
    play.duration = 2.65;
    play.run = 6;
  }
  opening = false;
  g = new Fielding(pos, play, timed);
  paused = false;
  sync();
}
function action() {
  if (grove) enableAudio();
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
    opening = false;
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
  if (!Number.isFinite(p[0])) return;
  if (g.state === "field" || (grove && g.state === "pitch")) {
    g.target = grove && guide && dist(p, g.play.end) < 42 ? g.play.end : p;
  } else if (g.state === "hold") {
    let i = bases.findIndex((b) => dist(p, b) < 50);
    if (i >= 0) choose(i);
  }
};
const joy = el("joy"),
  stick = joy.querySelector("i")!;
function direction(x: number, y: number): [number, number] {
  if (
    !grove ||
    document.body.dataset.camera !== "player" ||
    document.body.classList.contains("flat")
  )
    return [x, y];
  const a = Number(document.body.dataset.heading || 0);
  return [
    -x * Math.cos(a) - y * Math.sin(a),
    x * Math.sin(a) - y * Math.cos(a),
  ];
}
let touch: { id: number; x: number; y: number } | undefined;
joy.setAttribute("aria-label", "Swipe to move your fielder");
joy.onpointerdown = (e) => {
  if (touch || blocked()) return;
  joy.setPointerCapture(e.pointerId);
  touch = { id: e.pointerId, x: e.clientX, y: e.clientY };
  joy.classList.add("tracking");
  steer(e);
};
function steer(e: PointerEvent) {
  if (!touch || touch.id !== e.pointerId || blocked()) return;
  const r = joy.getBoundingClientRect();
  const dx = e.clientX - touch.x, dy = e.clientY - touch.y;
  touch.x = e.clientX;
  touch.y = e.clientY;
  stick.style.left = Math.max(10, Math.min(r.width - 10, e.clientX - r.left)) + "px";
  stick.style.top = Math.max(10, Math.min(r.height - 10, e.clientY - r.top)) + "px";
  if ((!dx && !dy) || g.state !== "field") return;
  const [x, y] = direction(dx, dy);
  const [px, py] = g.target || g.players[g.pos];
  const gain = 210 / r.width;
  g.target = [
    Math.max(10, Math.min(630, px + x * gain)),
    Math.max(10, Math.min(500, py + y * gain)),
  ];
}
joy.onpointermove = steer;
joy.onlostpointercapture = (e) => {
  if (touch?.id !== e.pointerId) return;
  touch = undefined;
  joy.classList.remove("tracking");
};
const keys = new Set<string>();
function axis() {
  const key = (a: string, b: string) => Number(keys.has(a) || keys.has(b));
  g.axis = direction(
    key("d", "arrowright") - key("a", "arrowleft"),
    key("s", "arrowdown") - key("w", "arrowup"),
  );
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
let audio: AudioContext | undefined;
function enableAudio() {
  if (!(el("sounds") as HTMLInputElement)?.checked) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === "suspended") void audio.resume();
  } catch {}
}
function impact(bat: boolean) {
  if (!audio || !(el("sounds") as HTMLInputElement)?.checked) return;
  const n = audio.createBuffer(
    1,
    Math.floor(audio.sampleRate * 0.12),
    audio.sampleRate,
  );
  const data = n.getChannelData(0);
  for (let i = 0; i < data.length; i++)
    data[i] =
      (Math.random() - 0.5) * Math.exp((-i / data.length) * (bat ? 11 : 6));
  const source = audio.createBufferSource(),
    filter = audio.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = bat ? 3900 : 660;
  source.buffer = n;
  source.connect(filter).connect(audio.destination);
  source.start();
}
let last = 0, finishUntil = 0;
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
      finishUntil = now + 650;
      if (!match)
        records.push({ title: g.message, credit: g.credit, outs: g.outs });
      save();
    }
    if (grove && before !== g.state) {
      if (before === "pitch") impact(true);
      if ((before === "field" && g.owner !== -1) || before === "throw")
        impact(false);
    }
    if (before !== g.state) sync();
    else draw(g, guide);
    if (match && g.state === "end") match.finish(g.outs ? "Out" : "Single");
    if (g.state === "meter") el("needle").style.left = g.meter * 99 + "%";
  }
  if (grove && g.state === "end" && now < finishUntil) draw(g, guide);
  if (!grove)
    document.querySelector("time")!.textContent =
      Math.max(0, g.time).toFixed(2) + "s";
  requestAnimationFrame(frame);
}
sync();
requestAnimationFrame(frame);
