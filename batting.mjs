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
    '<form method="dialog"><h2>Batting practice</h2><p>Swipe anywhere on the trackpad to move the ring. Lift and swipe again to keep moving. Tap the field for direct aim. Swing as the ball reaches the plate and the timing bar fills. Leave pitches outside the box.</p><p>Contact gives more reach. Power needs precise timing. A foul bunt with two strikes is an out.</p><p>Arrow keys aim. Space starts a pitch or swings for contact. P for power, B for bunt.</p><label><input id="assist" type="checkbox" checked> Rookie mode</label><p>Slower pitches, a blue target and more forgiving swings. Turn off between pitches for normal difficulty.</p><button>Return</button></form>';
  $("settings").onclick = () => $("menu").showModal();
  $("report").querySelector("h2").textContent = "Batting stats";
  document.querySelector("footer").innerHTML =
    '<div id="trackpad" aria-label="Batting trackpad" style="flex:1;height:95%;margin-right:10px;position:relative;border-radius:18px;border:1px solid #49657a;background:radial-gradient(#40586b 1px,transparent 1.5px) 0 0/14px 14px,#142434;display:grid;place-items:center"><small style="background:#142434;padding:4px">Swipe to aim</small><i style="position:absolute;left:50%;top:50%;width:16px;height:16px;transform:translate(-50%,-50%);border:3px solid #ffdb68;border-radius:50%;background:#142434"></i></div><div style="display:grid;grid-template-columns:1fr 1fr;gap:6px"><button class="on" style="grid-column:span 2">Contact</button><button>Power</button><button>Bunt</button></div>';
  let view = null,
    follow = 0;
  const match = window.match;
  let ended = false;
  let stats = { ab: 0, h: 0, hr: 0, k: 0, bb: 0, pitches: 0 };
  try {
    Object.assign(
      stats,
      JSON.parse(localStorage[match ? "blMatchStats" : "bat04"]),
    );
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
  if (match) {
    b = match.g.balls;
    s = match.g.strikes;
    $("stats").hidden = true;
  }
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
    if (ended) {
      $("go").disabled = phase !== "ready";
      return;
    }
    $("go").disabled = phase !== "ready";
    $("go").textContent =
      phase === "ready"
        ? "Next pitch  ›"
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
      localStorage[match ? "blMatchStats" : "bat04"] = JSON.stringify(stats);
    } catch {}
  }
  function aim(a, d) {
    if (swing && phase !== "ready") return;
    X = Math.max(285, Math.min(675, a));
    Y = Math.max(200, Math.min(640, d));
    const cursor = pad.querySelector("i");
    cursor.style.left = 50 + ((X - 480) * 38) / 195 + "%";
    cursor.style.top = 50 + ((Y - 420) * 38) / 220 + "%";
    paint();
  }
  const pad = $("trackpad");
  let finger = null,
    prevX = 0,
    prevY = 0,
    rookie = true;
  pad.onpointerdown = (e) => {
    if (finger !== null) return;
    finger = e.pointerId;
    pad.setPointerCapture(finger);
    prevX = e.clientX;
    prevY = e.clientY;
    pad.style.borderColor = "#bbf594";
  };
  pad.onpointermove = (e) => {
    if (e.pointerId !== finger) return;
    const gain =
      360 / Math.max(100, Math.min(pad.clientWidth, pad.clientHeight));
    aim(X + (e.clientX - prevX) * gain, Y + (e.clientY - prevY) * gain);
    prevX = e.clientX;
    prevY = e.clientY;
  };
  pad.onpointerup =
    pad.onpointercancel =
    pad.onlostpointercapture =
      (e) => {
        if (e.pointerId === finger) {
          finger = null;
          pad.style.borderColor = "#49657a";
        }
      };
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    canvas.onpointermove(e);
  };
  canvas.onpointermove = (e) => {
    if (!canvas.hasPointerCapture(e.pointerId)) return;
    if (view) {
      const [a, b] = view.input(e);
      aim(480 + 120 * a, 420 + 150 * b);
      return;
    }
    const r = canvas.getBoundingClientRect(),
      z = Math.min(r.width / 960, r.height / 765);
    aim(
      480 + (e.clientX - r.left - r.width / 2) / z,
      382.5 + (e.clientY - r.top - r.height / 2) / z,
    );
  };
  function start() {
    if (ended || phase !== "ready" || $("go").disabled) return;
    kind = Math.floor(Math.random() * 3);
    rookie = $("assist").checked;
    duration = (rookie ? [1400, 1600, 1750] : [880, 1040, 1160])[kind];
    x = Math.round((Math.random() - 0.5) * 300);
    y = Math.round((Math.random() - 0.5) * 360);
    $("type").textContent = ["Fastball", "Slider", "Curveball"][kind];
    document.querySelector("time").textContent = [96, 85, 76][kind] + " mph";
    $("msg").textContent = "Swing as the bar fills";
    seen = true;
    follow = 0;
    flight = 0;
    delta = 0;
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
    follow = t;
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
    if (
      phase === "pitch" &&
      (swing
        ? t >= Math.max(duration, follow + 110)
        : t >= duration + (rookie ? 275 : 175))
    ) {
      const r = resolve(
        b,
        s,
        x,
        y,
        swing,
        delta / (rookie ? 1.6 : 1),
        Math.hypot(X - 480 - x, Y - 420 - y) /
          (rookie ? 1.55 : 1) /
          (match ? match.p.bat / 45 : 1),
      );
      b = r.b;
      s = r.s;
      if (match) {
        match.g.balls = b;
        match.g.strikes = s;
        match.save();
      }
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
      if (match && r.done) {
        ended = true;
        match.finish(r.result);
      }
      flight = r.distance;
      phase = flight ? "flight" : view ? "finish" : "ready";
      t = 0;
      sync();
    }
    paint();
    if (
      (phase === "flight" && t >= (view ? 2000 : 1250)) ||
      (phase === "finish" && t >= 380)
    ) {
      phase = "ready";
      if (view) {
        flight = 0;
        seen = false;
        swing = "";
        paint();
      }
      sync();
    }
    if (phase !== "ready") requestAnimationFrame(frame);
  }
  function paint() {
    if (view) {
      const live = phase === "pitch",
        flying = phase === "flight";
      const u = live ? Math.min(1, t / duration) : seen ? 1 : 0;
      if (live && rookie && !swing && Math.abs(t - duration) < 145)
        $("msg").textContent = "Swing now!";
      const swingTime = live ? t - follow : Math.max(110, -delta) + t;
      view.draw({
        active: seen,
        u,
        aim: [(X - 480) / 120, (Y - 420) / 150],
        end: [x / 120, y / 150],
        kind,
        help: live && rookie,
        swing: swing ? Math.min(1, swingTime / 220) : 0,
        bunt: swing === "Bunt",
        travel: flying ? Math.min(1, t / 2000) : 0,
        distance: flight,
        direction: delta / 235 + x / 800,
      });
      return;
    }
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
    if (rookie && phase === "pitch") {
      dot("#77ddff66", 480 + x, 420 + y, 37);
      dot("#8ceaff", 480 + x, 420 + y, 12);
      if (Math.abs(t - duration) < 145 && !swing)
        $("msg").textContent = "Swing now!";
    }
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
  document.querySelector("time").textContent = "Maple Grove";
  $("msg").textContent = "Swipe to aim · Match the blue target";
  sync();
  $("go").disabled = true;
  $("go").textContent = "Opening Maple Grove…";
  import("./plate.mjs")
    .then(({ mount }) => mount(canvas, false, paint))
    .then((v) => {
      view = v;
      if (!match) $("hub").textContent = "Maple Grove ▾";
    })
    .catch(() => {
      $("msg").textContent = "2D mode · Swipe to aim";
    })
    .finally(() => {
      sync();
      paint();
    });
}
