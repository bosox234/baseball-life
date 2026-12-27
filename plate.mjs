// Project the strike zone from the same camera that draws the pitch.
export async function mount(hud, pitching, redraw) {
  const field = document.createElement("canvas");
  field.className = "diamond";
  const { build } = await import("./grove.mjs");
  const scene = build(field, true);
  const host = document.createElement("div");
  host.className = "plateView";
  hud.before(host);
  host.append(field, hud);
  let bounds;
  document.body.classList.add(pitching ? "onMound" : "atBat");
  const ctx = hud.getContext("2d");
  function input(e) {
    const r = hud.getBoundingClientRect();
    if (!bounds) return [0, 0];
    const { center, rx, ry } = bounds;
    return [
      (e.clientX - r.left - center[0]) / rx,
      (e.clientY - r.top - center[1]) / ry,
    ];
  }
  function draw(state) {
    const w = hud.clientWidth,
      h = hud.clientHeight;
    if (!w || !h) return;
    const scale = Math.min(devicePixelRatio, 2);
    if (
      hud.width !== Math.round(w * scale) ||
      hud.height !== Math.round(h * scale)
    ) {
      hud.width = Math.round(w * scale);
      hud.height = Math.round(h * scale);
    }
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, w, h);
    bounds = scene.plate({ ...state, pitching });
    if (!bounds || state.travel > 0) return;
    const {
      center: [x, y],
      rx,
      ry,
    } = bounds;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = "#14293820";
    ctx.fillRect(-rx, -ry, rx * 2, ry * 2);
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = "#fffce4cf";
    ctx.strokeRect(-rx, -ry, rx * 2, ry * 2);
    ctx.lineWidth = 1;
    ctx.strokeStyle = "#fff9";
    for (let i of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo((rx * i) / 3, -ry);
      ctx.lineTo((rx * i) / 3, ry);
      ctx.moveTo(-rx, (ry * i) / 3);
      ctx.lineTo(rx, (ry * i) / 3);
      ctx.stroke();
    }
    function spot([a, b], w, h, col, fill = false) {
      ctx.beginPath();
      ctx.ellipse(rx * a, ry * b, w, h, 0, 0, 2 * Math.PI);
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = col;
      ctx.fillStyle = col;
      fill ? ctx.fill() : ctx.stroke();
    }
    if (state.help) {
      spot(state.end, 12, 12, "#55eeff88", true);
      spot(state.end, 5, 5, "#9dfaff", true);
    }
    ctx.shadowColor = "#38210b";
    ctx.shadowBlur = 3;
    spot(state.aim, pitching ? 12 : 22, 12, "#ffdc51");
    spot(state.aim, 2, 2, "#ffea8a", true);
    ctx.restore();
    if (!pitching && state.active) {
      ctx.fillStyle = "#09283299";
      ctx.fillRect(w * 0.15, h - 10, w * 0.7, 6);
      ctx.fillStyle = state.u > 0.87 ? "#b6f986" : "#ffcf50";
      ctx.fillRect(w * 0.15, h - 10, w * 0.7 * state.u, 6);
    }
  }
  const observer = new ResizeObserver(redraw);
  observer.observe(host);
  field.addEventListener(
    "webglcontextlost",
    () => {
      observer.disconnect();
      location.reload();
    },
    { once: true },
  );
  return { input, draw };
}
