export function resolve(b, s, x, y, swing, delta, off) {
  const bunt = swing === "Bunt",
    power = swing === "Power";
  const error = Math.hypot(
    delta / (power ? 125 : bunt ? 235 : 180),
    off / (power ? 87 : bunt ? 138 : 115),
  );
  let result = "",
    distance = 0;
  if (!swing && (Math.abs(x) > 120 || Math.abs(y) > 150)) {
    result = ++b === 4 ? "Walk" : "Ball";
  } else if (!swing || error > 1) {
    result = ++s === 3 ? "Strikeout" : swing ? "Miss" : "Called strike";
  } else if (error > 0.74) {
    if (s < 2 || bunt) s++;
    result = s === 3 ? "Strikeout" : "Foul";
  } else {
    distance = Math.round((bunt ? 45 : power ? 440 : 335) * (1 - error));
    result =
      distance >= 390
        ? "Home run"
        : distance >= 310
          ? "Double"
          : distance >= 205 || (bunt && error < 0.24)
            ? "Single"
            : "Out";
  }
  const done = !["Ball", "Miss", "Called strike", "Foul"].includes(result);
  return { result, distance, b: done ? 0 : b, s: done ? 0 : s, done };
}
if (typeof document !== "undefined") setup();
function setup() {
  document.title = "Baseball Life | Batting";
  const $ = (id) => document.getElementById(id),
    canvas = document.querySelector("canvas"),
    c = canvas.getContext("2d");
  $("settings").textContent = "Help";
  $("settings").ariaLabel = "Help";
  $("menu").innerHTML =
    '<form method="dialog"><h2>Batting practice</h2><p>Drag the pad or tap the zone to aim. Swing as the ball reaches the plate and the timing bar fills. Leave pitches outside the box.</p><p>Contact gives more reach. Power needs precise timing. A foul bunt with two strikes is an out.</p><p>Arrow keys aim. Space starts a pitch or swings for contact. P for power, B for bunt.</p><button>Return</button></form>';
  $("settings").onclick = () => $("menu").showModal();
  $("report").querySelector("h2").textContent = "Batting stats";
  document.querySelector("footer").innerHTML =
    '<div id="joy" style="height:min(100%,35vw);border-radius:22%;background:linear-gradient(90deg,transparent 49%,#547080 50%,transparent 51%),linear-gradient(transparent 49%,#547080 50%,transparent 51%),#192839"><i style="width:24%;height:24%"></i></div><div style="display:grid;grid-template-columns:1fr 1fr;gap:6px"><button class="on" style="grid-column:span 2">Contact</button><button>Power</button><button>Bunt</button></div>';
  let stats = { ab: 0, h: 0, hr: 0, k: 0, bb: 0, pitches: 0 };
  try {
    Object.assign(stats, JSON.parse(localStorage.bat04));
  } catch {}
  let b = 0,
    s = 0,
    X = 480,
    Y = 420,
    x = 0,
    y = 0,
    t = 0,
    duration = 900,
    phase = "ready",
    seen = false,
    swing = "",
    delta = 0,
    flight = 0,
    last = 0,
    kind = 0;
  const buttons = document.querySelectorAll("footer button");
  function sync() {
    $("score").innerHTML = [
      ["Count", b + "-" + s],
      ["H/AB", stats.h + "/" + stats.ab],
      [
        "AVG",
        stats.ab ? (stats.h / stats.ab).toFixed(3).replace(/^0/, "") : "---",
      ],
      ["HR", stats.hr],
    ]
      .map(([k, v]) => "<div><small>" + k + "</small>" + v + "</div>")
      .join("");
    buttons.forEach((btn) => (btn.disabled = phase !== "pitch" || !!swing));
    $("go").disabled = phase !== "ready";
    $("go").textContent =
      phase === "ready"
        ? "Next pitch ▶"
        : phase === "pitch"
          ? "Watch the ball"
          : "In play";
  }
  $("stats").onclick = () => {
    $("details").innerText =
      stats.pitches +
      " pitches · " +
      stats.bb +
      " walks · " +
      stats.k +
      " strikeouts\n" +
      stats.h +
      " hits · " +
      stats.hr +
      " home runs\n\n";
    $("report").showModal();
  };
  $("clear").onclick = () => {
    for (const k in stats) stats[k] = 0;
    save();
    sync();
  };
  function save() {
    try {
      localStorage.bat04 = JSON.stringify(stats);
    } catch {}
  }
  function aim(a, d) {
    if (swing && phase !== "ready") return;
    X = Math.max(285, Math.min(675, a));
    Y = Math.max(200, Math.min(640, d));
    $("joy").firstChild.style.transform =
      "translate(" + (X - 480) * 0.8 + "%," + (Y - 420) * 0.7 + "%)";
    paint();
  }
  for (const pad of [canvas, $("joy")]) {
    pad.onpointerdown = (e) => {
      pad.setPointerCapture(e.pointerId);
      pad.onpointermove(e);
    };
    pad.onpointermove = (e) => {
      if (!pad.hasPointerCapture(e.pointerId)) return;
      const r = pad.getBoundingClientRect(),
        z = Math.min(r.width / 960, r.height / 765);
      const dx = e.clientX - r.left - r.width / 2,
        dy = e.clientY - r.top - r.height / 2;
      if (pad === canvas) aim(480 + dx / z, 382.5 + dy / z);
      else aim(480 + (390 * dx) / r.width, 420 + (440 * dy) / r.height);
    };
  }
  function start() {
    if (phase !== "ready") return;
    kind = Math.floor(Math.random() * 3);
    duration = [880, 1040, 1160][kind];
    x = Math.round((Math.random() - 0.5) * 300);
    y = Math.round((Math.random() - 0.5) * 360);
    $("type").textContent = ["Fastball", "Slider", "Curveball"][kind];
    document.querySelector("time").textContent = [96, 85, 76][kind] + " mph";
    $("msg").textContent = "Aim and swing as the bar fills";
    seen = true;
    phase = "pitch";
    swing = "";
    t = 0;
    last = performance.now();
    sync();
    requestAnimationFrame(frame);
  }
  $("go").onclick = start;
  function hit(name) {
    if (phase !== "pitch" || swing) return;
    swing = name;
    delta = t - duration;
    sync();
  }
  buttons.forEach((btn) => {
    btn.onpointerdown = () => hit(btn.textContent);
    btn.onclick = (e) => {
      if (!e.detail) hit(btn.textContent);
    };
  });
  window.onkeydown = (e) => {
    if (document.querySelector("dialog[open]")) return;
    if (e.key.startsWith("Arrow"))
      aim(
        X + 30 * ((e.key === "ArrowRight") - (e.key === "ArrowLeft")),
        Y + 30 * ((e.key === "ArrowDown") - (e.key === "ArrowUp")),
      );
    if (e.code === "Space") {
      e.preventDefault();
      if (!e.repeat) phase === "ready" ? start() : hit("Contact");
    }
    if (e.code === "KeyP") hit("Power");
    if (e.code === "KeyB") hit("Bunt");
  };
  function frame(now) {
    if (!document.hidden && !document.querySelector("dialog[open]"))
      t += Math.min(60, now - last);
    last = now;
    if (phase === "pitch" && t >= duration + (swing ? 0 : 175)) {
      const r = resolve(
        b,
        s,
        x,
        y,
        swing,
        delta,
        Math.hypot(X - 480 - x, Y - 420 - y),
      );
      b = r.b;
      s = r.s;
      stats.pitches++;
      if (r.done) {
        if (r.result === "Walk") stats.bb++;
        else stats.ab++;
      }
      if (["Single", "Double", "Home run"].includes(r.result)) stats.h++;
      if (r.result === "Home run") stats.hr++;
      if (r.result === "Strikeout") stats.k++;
      save();
      $("msg").textContent =
        r.result +
        (swing
          ? " · " +
            (Math.abs(delta) < 40
              ? "On time"
              : Math.abs(Math.round(delta)) +
                "ms " +
                (delta < 0 ? "early" : "late"))
          : "") +
        (r.distance ? " · " + r.distance + " ft" : "");
      flight = r.distance;
      phase = flight ? "flight" : "ready";
      t = 0;
      sync();
    }
    paint();
    if (phase === "flight" && t >= 1250) {
      phase = "ready";
      sync();
    }
    if (phase !== "ready") requestAnimationFrame(frame);
  }
  function paint() {
    function rect(color, ...a) {
      c.fillStyle = color;
      c.fillRect(...a);
    }
    function dot(color, x, y, r) {
      c.fillStyle = color;
      c.beginPath();
      c.arc(x, y, r, 0, 7);
      c.fill();
    }
    rect("#19384a", 0, 0, 960, 765);
    for (let i = 0; i < 500; i++)
      dot(
        ["#577383", "#90a89f", "#b37966"][i % 3],
        (i * 137) % 960,
        30 + ((i * 31) % 86),
        4,
      );
    rect("#f3c879", 0, 126, 960, 7);
    for (let i = 0; i < 12; i++)
      rect(i % 2 ? "#27674e" : "#2e7457", 0, 133 + 46 * i, 960, 46);
    dot("#aa6646", 480, 1070, 520);
    rect("#fff4da", 360, 658, 240, 32);
    dot("#d99565", 480, 158, 22);
    rect("#18243d", 453, 132, 54, 15);
    rect("#eef3fc", 452, 180, 56, 65);
    rect("#18243d", 452, 218, 56, 7);
    rect("#10223666", 360, 270, 240, 300);
    for (let i = 0; i <= 3; i++) {
      rect("#ffffff99", 360 + 80 * i, 270, 3, 300);
      rect("#ffffff99", 360, 270 + 100 * i, 240, 3);
    }
    const u = phase === "pitch" ? Math.min(1, t / duration) : 1;
    rect("#102237", 270, 723, 420, 15);
    if (phase === "pitch") rect("#bcf591", 270, 723, 420 * u, 15);
    c.strokeStyle = "#ffdb68";
    c.lineWidth = 7;
    c.beginPath();
    c.ellipse(X, Y, 78, 50, 0, 0, 7);
    c.stroke();
    dot("#ffdb68", X, Y, 6);
    if (!seen) return;
    let a = 428 + (52 + x) * u - (kind === 1 ? 310 : 40) * u * (1 - u),
      d = 172 + (248 + y) * u - (kind === 2 ? 500 : 125) * u * (1 - u),
      r = 8 + 22 * u * u;
    if (phase === "flight" || (phase === "ready" && flight)) {
      const v = Math.min(1, t / 1250);
      a += (480 + delta * 2 - a) * v;
      d +=
        (630 - flight * 1.23 - d) * v -
        Math.min(200, flight * 0.64) * 4 * v * (1 - v);
      r -= 21 * v;
    }
    dot("#142238", a, d, r + 3);
    dot("#fffaf0", a, d, r);
    dot("#cc463e", a + r * 0.45, d, r * 0.2);
  }
  $("type").textContent = "Batting practice";
  document.querySelector("time").textContent = "0.4";
  $("msg").textContent = "Drag the pad to aim · Tap Help for controls";
  sync();
  paint();
}
