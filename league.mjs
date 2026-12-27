import {
  levels,
  teams,
  fixtures,
  player,
  game,
  play,
  cpu,
  totals,
  finish,
  rank,
  offseason,
  pitch,
} from "./season.mjs";
const $ = (id) => document.getElementById(id),
  params = new URLSearchParams(location.search),
  slot = Number(localStorage.blSlot) || 1,
  key = "bl1-" + slot;
let p = JSON.parse(localStorage.getItem(key) || "null"),
  g = p?.game;
const safe = (x) => String(x).replace(/[<>&"']/g, "");
const btn = (id, title, prime = false) =>
  '<button id="' +
  id +
  '" class="' +
  (prime ? "on" : "") +
  '">' +
  title +
  "</button>";
function on(id, f) {
  if ($(id)) $(id).onclick = f;
}
function save() {
  localStorage.setItem(key, JSON.stringify(p));
}
function go(q = "") {
  location.search = "?" + q;
}
const home = () => go("career");
const score = () =>
  (g.half % 2 ? "▼" : "▲") +
  (1 + Math.floor(g.half / 2)) +
  " · " +
  g.runs.join(" – ") +
  " · " +
  g.outs +
  " out · " +
  [4, 2, 1].map((v) => (v & g.bases ? "◆" : "◇")).join("");
function record(r, who) {
  play(g, r, who);
  save();
}
function header(label, body) {
  document.title = "Baseball Life | " + label;
  document.body.innerHTML =
    '<div id="club"><header><button id="back">‹ Hub</button><strong>Baseball<span>Life</span></strong><small>1.0 TEST</small></header><h1>' +
    label +
    "</h1>" +
    body +
    "</div>";
  on("back", () => go());
}
function hub() {
  header(
    "Clubhouse",
    '<div class="park"><small>ROAD TO THE MAJORS</small><h2>' +
      (p ? safe(p.name) : "Opening day") +
      "</h2>" +
      (p ? levels[p.level] + " · Age " + p.age : "Start your story at age 10") +
      "</div>" +
      btn("career", p ? "Continue career →" : "Create player →", true) +
      '<h3>Practice hub</h3><div class="pair">' +
      btn("batting", "Batting") +
      btn("pitching", "Pitching") +
      btn("stadium", "Fielding · 3D") +
      btn("fielding", "Fielding · Dots") +
      '</div><h3>Save slots</h3><div class="pair">' +
      [1, 2, 3]
        .map((i) =>
          btn(
            "slot" + i,
            i +
              " · " +
              safe(
                JSON.parse(localStorage.getItem("bl1-" + i) || "null")?.name ||
                  "Empty",
              ),
            slot === i,
          ),
        )
        .join("") +
      "</div><p>Practice stats stay separate from your career. Saves are local to this browser.</p>" +
      (p ? btn("export", "Export save") : "") +
      '<label>Import save<input type="file" id="file" accept=".json"></label>',
  );
  for (const id of ["career", "batting", "pitching", "fielding", "stadium"])
    on(id, () => go(id));
  for (const i of [1, 2, 3])
    on("slot" + i, () => {
      localStorage.blSlot = i;
      location.reload();
    });
  on("export", () => {
    let a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(p)], { type: "application/json" }),
    );
    a.download = "baseball-" + slot + ".json";
    a.click();
  });
  $("file").onchange = async (e) => {
    try {
      const file = e.target.files[0];
      if (!file) return;
      const data = JSON.parse(await file.text());
      if (
        data.version !== 1 ||
        typeof data.name !== "string" ||
        !Array.isArray(data.logs) ||
        !Array.isArray(data.history) ||
        !Array.isArray(data.awards) ||
        !Array.isArray(data.wins) ||
        !Number.isInteger(data.level) ||
        !levels[data.level] ||
        JSON.stringify(data).match(/[<>&]/)
      )
        throw Error();
      if (!p || confirm("Replace this slot?")) {
        localStorage.setItem(key, JSON.stringify(data));
        location.reload();
      }
    } catch {
      alert("Cannot import this save.");
    }
  };
}
function create() {
  header(
    "Create player",
    '<form id="create"><label>Name<input name="name" required maxlength="22" placeholder="Your name"></label>' +
      [
        ["position", "SS", "P", "C", "1B", "2B", "3B", "LF", "CF", "RF"],
        ["throws", "Right", "Left"],
        ["bats", "Right", "Left", "Switch"],
        ["number", 7, 12, 24, 34, 45, 50],
        ["uniform", "Navy", "Crimson", "Teal"],
        ["complexion", "Tan", "Brown", "Light", "Deep"],
      ]
        .map(
          ([id, ...a]) =>
            "<label>" +
            id +
            '<select name="' +
            id +
            '">' +
            a.map((v) => "<option>" + v + "</option>").join("") +
            "</select></label>",
        )
        .join("") +
      btn("begin", "Start career", true) +
      "</form>",
  );
  $("create").onsubmit = (e) => {
    e.preventDefault();
    const profile = Object.fromEntries(new FormData(e.target));
    profile.name = safe(profile.name).trim();
    if (!profile.name) return;
    p = player(profile);
    save();
    home();
  };
}
function line(logs) {
  const t = totals(logs.flatMap((l) => l.events));
  return (
    t.h +
    "/" +
    t.ab +
    " H/AB · " +
    t.hr +
    " HR · " +
    t.rbi +
    " RBI · " +
    t.bb +
    " BB · " +
    t.k +
    " pitching K · " +
    t.po +
    " defensive outs"
  );
}
function auto() {
  const you = g.half % 2 && !g.order && !g.sub && !p.health;
  let r = cpu(you ? p.bat : 45);
  if (!(g.half % 2) && g.field) r = Math.random() < 0.7 ? "Out" : "Single";
  record(
    r,
    you
      ? "You"
      : g.half % 2
        ? "Foxes"
        : p.position === "P" && !p.health
          ? "Pitch"
          : "Visitors",
  );
}
function next() {
  const advance = (mode) => {
    save();
    if (location.search.startsWith("?match")) location.replace("?" + mode);
    else go(mode);
  };
  while (!g.over) {
    if (g.half % 2) {
      if (!g.order && !g.sub) {
        return advance("matchbat");
      }
    } else if (p.position === "P") {
      return advance("matchpitch");
    } else if (g.field || Math.random() < 0.25) {
      g.field = true;
      return advance("matchfield");
    }
    auto();
  }
  advance("career");
}
function continueGame(button) {
  button.textContent = g.over ? "Final score →" : "Next play →";
  button.disabled = false;
  button.onclick = () => {
    button.disabled = true;
    next();
  };
}
function career() {
  if (!p) return create();
  const post = p.logs.length === 6 && rank(p).indexOf(0) < 2,
    opp = post ? rank(p).find((i) => i !== 0) : fixtures[p.logs.length],
    end = opp === undefined;
  let body =
    '<div class="park"><small>' +
    levels[p.level] +
    " · AGE " +
    p.age +
    "</small><h2>" +
    safe(p.name) +
    " #" +
    p.number +
    "</h2>" +
    p.position +
    " · Bats " +
    p.bats +
    " · Throws " +
    p.throws +
    "<p>" +
    p.notice +
    "</p></div>";
  if (g) {
    body +=
      "<section>" +
      score() +
      "</section><p>" +
      teams[g.opp] +
      " at Harbour Foxes</p>" +
      (g.over
        ? btn("final", "Finish game", true)
        : btn("next", "Play next appearance", true) +
          btn("sim", "Simulate rest of game") +
          (!g.sub ? btn("sub", "Bring in a pinch hitter for you") : "")) +
      "<h3>Game log</h3>" +
      line([g]) +
      g.events
        .slice()
        .reverse()
        .map(
          (e) =>
            "<p>" +
            (e.half % 2 ? "▼" : "▲") +
            (1 + (e.half >> 1)) +
            " · " +
            e.who +
            " · " +
            e.result +
            "</p>",
        )
        .join("");
  } else if (!p.retired) {
    body += end
      ? btn("year", "Advance to next season", true)
      : p.level >= 4 && !p.contract
        ? "<h3>Choose a one-season contract</h3>" +
          btn(
            "money",
            "Higher pay · $" + (p.level === 9 ? 40000 : 800) + "/game",
          ) +
          btn(
            "mentor",
            "Mentor · $" + (p.level === 9 ? 20000 : 400) + "/game and +5 skill",
          )
        : "<h3>" +
          (post ? "Championship" : "Game " + (1 + p.logs.length) + " of 6") +
          " · vs " +
          teams[opp] +
          "</h3>" +
          btn(
            "play",
            p.health ? "Rest and simulate" : "Play three innings",
            true,
          ) +
          btn("fast", "Simulate game");
    body +=
      "<h3>Training · " +
      p.xp +
      ' XP</h3><div class="pair">' +
      ["bat", "arm", "glove"]
        .map((k) => btn(k, k.toUpperCase() + " " + p[k] + " · +3"))
        .join("") +
      "</div><p>Each upgrade costs 10 XP. Ratings cap at 99.</p><h3>Off the field</h3><p>$" +
      p.cash +
      " · Family bond " +
      p.bond +
      "/100 · $" +
      p.contract +
      "/game</p>" +
      (p.coach
        ? btn("family", "Family day · +8 bond, +5 XP") +
          btn("train", "Extra drills · +12 XP, −4 bond") +
          (p.cash >= 300
            ? btn("trainer", "Private trainer · $300 for 25 XP")
            : "")
        : "Rest up for your next game.");
  } else body += "<h2>Retired</h2>";
  const all = [...p.history.flatMap((y) => y.logs), ...p.logs];
  body +=
    "<h3>Standings</h3>" +
    rank(p)
      .map(
        (i) =>
          '<div class="row">' +
          teams[i] +
          "<span>" +
          p.wins[i] +
          " W · " +
          (Math.min(6, p.logs.length) - p.wins[i]) +
          " L</span></div>",
      )
      .join("") +
    "<p>Top two play for the title. Ties use preseason seed order.</p><h3>Season</h3>" +
    line(p.logs) +
    "<h3>Career</h3>" +
    line(all) +
    "<p>Best game · " +
    Math.max(0, ...all.map((l) => totals(l.events).h)) +
    " hits</p>" +
    p.awards.map((a) => "<p>★ " + safe(a) + "</p>").join("") +
    [...p.history, { age: p.age, level: p.level, logs: p.logs }]
      .reverse()
      .map(
        (y) =>
          "<details><summary>Age " +
          y.age +
          " · " +
          levels[y.level] +
          "</summary>" +
          line(y.logs) +
          y.logs
            .map(
              (l) =>
                "<p>" +
                teams[l.opp] +
                " " +
                l.runs.join(" – ") +
                " Foxes<br>" +
                line([l]) +
                "</p>",
            )
            .join("") +
          "</details>",
      )
      .join("");
  header(g ? "Game day" : "My career", body);
  function refresh() {
    save();
    career();
  }
  function simulate() {
    while (!g.over) auto();
    finish(p);
    g = null;
    refresh();
  }
  on("play", () => {
    g = p.game = game(opp);
    if (p.health) simulate();
    else next();
  });
  on("fast", () => {
    g = p.game = game(opp);
    simulate();
  });
  on("next", next);
  on("sim", simulate);
  on("sub", () => {
    g.sub = true;
    refresh();
  });
  on("final", () => {
    finish(p);
    g = null;
    refresh();
  });
  on("year", () => {
    offseason(p);
    refresh();
  });
  for (const k of ["bat", "arm", "glove"])
    on(k, () => {
      if (p.xp >= 10 && p[k] < 99) {
        p.xp -= 10;
        p[k] = Math.min(99, p[k] + 3);
        refresh();
      } else alert("Earn 10 XP or select another skill.");
    });
  for (const id of ["train", "family", "trainer"])
    on(id, () => {
      p.coach = false;
      p.xp += id === "train" ? 12 : id === "family" ? 5 : 25;
      p.bond = Math.max(
        0,
        Math.min(100, p.bond + (id === "train" ? -4 : id === "family" ? 8 : 0)),
      );
      if (id === "trainer") p.cash -= 300;
      refresh();
    });
  for (const id of ["money", "mentor"])
    on(id, () => {
      p.contract = (id === "money" ? 800 : 400) * (p.level === 9 ? 50 : 1);
      if (id === "mentor") {
        let k = p.position === "P" ? "arm" : "bat";
        p[k] = Math.min(99, p[k] + 5);
      }
      refresh();
    });
}
function mound(match) {
  let view,
    progress = 0,
    delivery = null,
    contact = 0,
    v = 0;
  if (match) window.match = { g, p };
  const m = match ? g : { balls: 0, strikes: 0 };
  const names = ["Fastball", "Slider", "Curve", "Changeup"],
    speeds = [96, 85, 76, 81];
  let stats = JSON.parse(localStorage.pitch1 || '{"n":0,"str":0,"k":0,"bb":0}');
  header(
    match ? score() : "Pitching",
    '<section id="counter"></section><canvas id="zone" width="600" height="510"></canvas><div id="call">Drag to aim. Start, then release on green.</div><div class="pair">' +
      names.map((n, i) => btn("p" + i, n + " " + speeds[i], !i)).join("") +
      '</div><div id="bar"><i></i></div>' +
      btn("throw", "Start delivery", true) +
      (match ? btn("return", "Back to game") : ""),
  );
  on("return", home);
  if (match) {
    $("back").textContent = "‹ Game";
    on("back", home);
    $("counter").title = score();
  }
  const canvas = $("zone"),
    c = canvas.getContext("2d"),
    button = $("throw");
  let x = 0,
    y = 0,
    type = 0,
    mode = 0,
    t0 = 0,
    err = 0;
  function counts() {
    $("counter").textContent =
      (match ? score() + " · " : "") +
      m.balls +
      "-" +
      m.strikes +
      " · " +
      (match
        ? (g.pc || 0) + " pitches"
        : stats.n +
          " P · " +
          Math.round((100 * stats.str) / (stats.n || 1)) +
          "% S · " +
          stats.k +
          " K · " +
          stats.bb +
          " BB");
  }
  function draw(a, d, r) {
    if (view) {
      view.draw({
        active: mode === 2 || progress === 1,
        u: progress,
        aim: [x, y],
        end: delivery ? [delivery.a, delivery.d] : [x, y],
        hand: match && p.throws === "Left" ? -1 : 1,
        kind: type,
        swing:
          delivery &&
          ["Foul", "Contact", "Swinging strike"].includes(delivery.result)
            ? Math.min(1, Math.max(0, (progress - 0.86) * 3.7 + v * 7))
            : 0,
        distance: contact,
        travel: v,
        direction: x * 0.48,
      });
      return;
    }
    const sky = c.createLinearGradient(0, 0, 0, 510);
    sky.addColorStop(0, "#86b6d6");
    sky.addColorStop(0.21, "#edc28b");
    sky.addColorStop(0.22, "#243c51");
    sky.addColorStop(0.36, "#244c47");
    sky.addColorStop(0.37, "#397753");
    sky.addColorStop(1, "#104031");
    c.fillStyle = sky;
    c.fillRect(0, 0, 600, 510);
    for (let i = 0; i < 35; i++) {
      c.fillStyle = "#213b50";
      c.fillRect(i * 18, 50 + ((i * 61) % 59), 17, 68);
    }
    function disc(X, Y, R, color) {
      c.fillStyle = color;
      c.beginPath();
      c.arc(X, Y, R, 0, 7);
      c.fill();
    }
    c.fillStyle = "#ab6545";
    c.beginPath();
    c.ellipse(300, 490, 350, 98, 0, 0, 7);
    c.fill();
    c.fillStyle = "#fff";
    c.fillRect(190, 448, 220, 20);
    c.fillStyle = "#17284188";
    c.fillRect(190, 126, 220, 280);
    for (let i = 0; i <= 3; i++) {
      c.fillStyle = "#ffffffaa";
      c.fillRect(190 + (220 * i) / 3, 126, 3, 280);
      c.fillRect(190, 126 + (280 * i) / 3, 220, 3);
    }
    disc(300 + x * 110, 266 + y * 140, 20, "#ffd35b");
    disc(300 + x * 110, 266 + y * 140, 13, "#293546");
    if (r) {
      disc(a, d, r + 2, "#351a20");
      disc(a, d, r, "#fff8df");
      disc(a + r * 0.5, d, r * 0.2, "#d54a38");
    }
  }
  function aim(e) {
    if (mode) return;
    if (view) {
      const [a, b] = view.input(e);
      x = Math.max(-1.5, Math.min(1.5, a));
      y = Math.max(-1.5, Math.min(1.5, b));
      delivery = null;
      progress = v = contact = 0;
      draw();
      return;
    }
    const r = canvas.getBoundingClientRect();
    x = Math.max(
      -1.5,
      Math.min(1.5, (((e.clientX - r.left) * 600) / r.width - 300) / 110),
    );
    y = Math.max(
      -1.5,
      Math.min(1.5, (((e.clientY - r.top) * 510) / r.height - 266) / 140),
    );
    draw();
  }
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    aim(e);
  };
  canvas.onpointermove = (e) => {
    if (canvas.hasPointerCapture(e.pointerId)) aim(e);
  };
  names.forEach((n, i) =>
    on("p" + i, () => {
      if (mode) return;
      $("p" + type).className = "";
      type = i;
      progress = contact = v = 0;
      delivery = null;
      $("p" + i).className = "on";
      draw();
    }),
  );
  function meter(now) {
    if (mode !== 1) return;
    err = 1 - 2 * Math.abs((((now - t0) / 1050) % 2) - 1);
    $("bar").firstChild.style.left = (err + 1) * 49 + "%";
    if (view) {
      progress = (0.26 * (1 + err)) / 2;
      draw();
    }
    requestAnimationFrame(meter);
  }
  button.onclick = () => {
    if (mode === 0) {
      mode = 1;
      progress = v = contact = 0;
      delivery = null;
      t0 = performance.now();
      meter(t0);
      button.textContent = "Release";
      return;
    }
    if (mode !== 1) return;
    mode = 2;
    button.disabled = true;
    const q = pitch(x, y, err, type, match ? p.arm : 45),
      start = performance.now(),
      hand = match && p.throws === "Left" ? -1 : 1;
    delivery = q;
    let previous = start,
      elapsed = 0;
    function fly(now) {
      elapsed += Math.min(65, Math.max(0, now - previous));
      previous = now;
      const f = Math.min(1, (elapsed * speeds[type]) / 72000);
      progress = 0.15 + 0.85 * f;
      draw(
        300 -
          47 * hand * (1 - f) +
          110 * q.a * f +
          hand * [0, 240, -70, 50][type] * f * (1 - f),
        136 + (130 + 140 * q.d) * f - [35, 120, 390, 220][type] * f * (1 - f),
        7 + 19 * f,
      );
      if (f < 1) return requestAnimationFrame(fly);
      let result = q.result;
      if (match) g.pc = (g.pc || 0) + 1;
      else {
        stats.n++;
        if (result !== "Ball") stats.str++;
      }
      if (result === "Ball") m.balls++;
      else if (result !== "Contact" && (result !== "Foul" || m.strikes < 2))
        m.strikes++;
      if (m.balls === 4) {
        result = "Walk";
        stats.bb++;
      }
      if (m.strikes === 3) {
        result = "Strikeout";
        stats.k++;
      }
      if (result === "Contact")
        result = ["Out", "Out", "Out", "Single", "Double", "Home run"][
          Math.floor(Math.random() * 6)
        ];
      const done = [
        "Walk",
        "Strikeout",
        "Out",
        "Single",
        "Double",
        "Home run",
      ].includes(result);
      if (done) {
        m.balls = m.strikes = 0;
        if (match) record(result, "Pitch");
      }
      if (match) save();
      else localStorage.pitch1 = JSON.stringify(stats);
      $("call").textContent =
        result +
        " · " +
        (Math.abs(err) < 0.2 ? "Great release" : err < 0 ? "Early" : "Late") +
        " · " +
        speeds[type] +
        " mph";
      counts();
      if (view && q.result === "Contact") {
        contact = { "Home run": 420, Double: 320, Single: 230, Out: 135 }[
          result
        ];
        let post = 0;
        function chase(now) {
          post += Math.max(0, Math.min(65, now - previous));
          previous = now;
          v = Math.min(1, post / 1850);
          draw();
          if (v < 1) requestAnimationFrame(chase);
          else reset();
        }
        requestAnimationFrame(chase);
      } else reset();
      function reset() {
        mode = 0;
        if (v > 0) {
          v = contact = progress = 0;
          delivery = null;
          draw();
        }
        button.disabled = false;
        button.textContent = "Start delivery";
        if (done && match) {
          if (!g.over && g.half % 2 === 0) {
            button.textContent = "Next batter · Start delivery";
          } else {
            mode = 3;
            continueGame(button);
          }
        }
      }
    }
    requestAnimationFrame(fly);
  };
  counts();
  button.disabled = true;
  button.textContent = "Opening Maple Grove…";
  import("./plate.mjs")
    .then(({ mount }) => mount(canvas, true, draw))
    .then((v) => {
      view = v;
    })
    .catch(() => {
      $("call").textContent = "2D mode · Drag to aim";
    })
    .finally(() => {
      button.disabled = false;
      button.textContent = "Start delivery";
      draw();
    });
}
const route = location.search.slice(1);
if (route.startsWith("match") && (!g || g.over)) home();
else if (route === "career") career();
else if (route === "pitching" || route === "matchpitch")
  mound(route === "matchpitch");
else if (route === "matchbat" || route === "matchfield") {
  const bat = route === "matchbat";
  if (bat ? !(g.half % 2) || g.order || g.sub : !g.field) home();
  else {
    $("hub").textContent = score();
    $("hub").onclick = home;
    $("hub").title = "View game log";
    window.match = {
      p,
      g,
      save,
      finish(r) {
        record(r, bat ? "You" : "Field");
        $("hub").textContent = score();
        continueGame($("go"));
        window.onkeydown = null;
      },
    };
    if (bat) import("./batting.mjs");
    else import("./main.ts");
  }
} else hub();
