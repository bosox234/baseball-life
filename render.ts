import { park, ground } from "./park";
const three = ["?stadium", "?matchfield"].includes(location.search);
import { type Pt, bases, home, spots, mix, clamp, labels } from "./physics";
import type { Fielding } from "./fielding";
const canvas = document.querySelector("canvas")!,
  c = canvas.getContext("2d")!;
c.scale(1.5, 1.5);
export function tap(e: PointerEvent): Pt {
  const r = canvas.getBoundingClientRect(),
    s = Math.min(r.width / 640, r.height / 510);
  const pt: Pt = [
    (e.clientX - r.left - r.width / 2) / s + 320,
    (e.clientY - r.top - r.height / 2) / s + 255,
  ];
  return three ? ground(...pt) : pt;
}
function dot(p: Pt, r: number, color: string, ring = false) {
  c.beginPath();
  c.arc(...p, r, 0, Math.PI * 2);
  if (ring) {
    c.strokeStyle = color;
    c.lineWidth = 3;
    c.stroke();
  } else {
    c.fillStyle = color;
    c.fill();
  }
}
export function draw(g: Fielding, guide: boolean) {
  if (three) return park(c, g, guide);
  c.clearRect(0, 0, 640, 510);
  for (const [r, color] of [
    [441, "#a28c68"],
    [427, "#246047"],
    [246, "#aa815c"],
  ] as const) {
    c.beginPath();
    c.moveTo(...home);
    c.arc(...home, r, -Math.PI * 0.75, -Math.PI * 0.25);
    c.closePath();
    c.fillStyle = color;
    c.fill();
    c.strokeStyle = "#fff9";
    c.lineWidth = 2;
    c.stroke();
  }
  c.save();
  c.translate(320, 318);
  c.rotate(Math.PI / 4);
  c.fillStyle = "#306f50";
  c.fillRect(-86, -86, 172, 172);
  c.fillStyle = "white";
  for (const x of [-102, 102])
    for (const y of [-102, 102]) c.fillRect(x - 7, y - 7, 14, 14);
  c.restore();
  dot(spots[0], 20, "#aa815c");
  if (guide && g.state === "field") {
    c.setLineDash([6, 5]);
    dot(g.play.end, 23, "#eaff9e", true);
    c.setLineDash([]);
  }
  if (g.target && g.state === "field") dot(g.target, 7, "#fff", true);
  c.textAlign = "center";
  c.font = "bold 16px system-ui";
  g.players.forEach((p, i) => {
    dot([p[0] + 3, p[1] + 4], 11, "#0004");
    dot(p, 11, "#489cff");
    if (i === g.pos) {
      dot(p, 18, "#ffe080", true);
      c.fillStyle = "#ffe080";
      c.fillText("YOU", p[0], p[1] - 24);
    } else if (g.state === "ready") {
      c.fillStyle = "#b9d8f6";
      c.fillText(labels[i], p[0], p[1] - 16);
    }
  });
  dot(
    g.time < 0 ? [290, 459] : mix(home, bases[0], clamp(g.time / g.play.run)),
    11,
    "#ff6370",
  );
  if (g.play.double && !g.outs)
    dot(
      mix(bases[0], bases[1], clamp(g.time / g.play.run / 0.94)),
      11,
      "#ff6370",
    );
  dot(g.ball, 8, "#0006");
  dot([g.ball[0], g.ball[1] - g.height], 7 + g.height * 0.04, "white");
}
