import type { Fielding } from "./fielding";
import { type Pt, mix, home, bases, clamp, spots } from "./physics";
type V = [number, number, number];
let cx = 320,
  cy = 260;
export function ground(x: number, y: number): Pt {
  const dy = (y - 265) / (0.72 + 0.00072 * (y - 265));
  return [cx + (x - 320) * (1 - 0.00072 * dy), cy + dy];
}
export function park(c: CanvasRenderingContext2D, g: Fielding, guide: boolean) {
  const you = g.players[g.pos],
    profile = (window as any).match?.p;
  cx = 320 + (you[0] - 320) * 0.37;
  cy = 255 + (you[1] - 255) * 0.25;
  function project([x, y, z]: V): Pt {
    const d = 1 - 0.00072 * (y - cy) + 0.0006 * z;
    return [320 + (x - cx) / d, 265 + (0.72 * (y - cy) - z * 0.83) / d];
  }
  function path(color: string, v: V[], line = 0) {
    c.beginPath();
    v.forEach((p, i) =>
      i ? c.lineTo(...project(p)) : c.moveTo(...project(p)),
    );
    if (line) {
      c.strokeStyle = color;
      c.lineWidth = line;
      c.stroke();
    } else {
      c.fillStyle = color;
      c.fill();
    }
  }
  function slab(
    x: number,
    y: number,
    z: number,
    w: number,
    d: number,
    h: number,
    col: string,
  ) {
    const a: V = [x - w, y + d, z],
      b: V = [x + w, y + d, z],
      u: V = [x - w, y - d, z],
      v: V = [x + w, y - d, z];
    const up = ([i, j, k]: V): V => [i, j, k + h];
    path(col, [a, b, up(b), up(a)]);
    const side = [
      x < cx ? b : a,
      x < cx ? v : u,
      up(x < cx ? v : u),
      up(x < cx ? b : a),
    ];
    path(col, side);
    path("#0c17384f", side);
    const roof = [up(a), up(b), up(v), up(u)];
    path(col, roof);
    path("#ffffff22", roof);
  }
  function arc(x: number, y: number, r: number, z = 0, n = 32): V[] {
    return Array.from({ length: n + 1 }, (_, i) => [
      x + r * Math.cos((2 * Math.PI * i) / n),
      y + r * Math.sin((2 * Math.PI * i) / n),
      z,
    ]);
  }
  function fence(i: number, r: number, z = 0): V {
    const a = (i - 16) * 0.045;
    return [320 + r * Math.sin(a), 462 - r * Math.cos(a), z];
  }
  const sky = c.createLinearGradient(0, 0, 0, 180);
  sky.addColorStop(0, "#72bada");
  sky.addColorStop(1, "#ffe1ae");
  c.fillStyle = sky;
  c.fillRect(0, 0, 640, 510);
  for (let i = 0; i < 45; i++)
    slab(i * 32 - 360, -78, 0, 16, 18, 12 + ((i * 71) % 60), "#5d8095");
  path("#256548", [
    [-600, -60, 0],
    [1200, -60, 0],
    [1200, 800, 0],
    [-600, 800, 0],
  ]);
  for (let i = 0; i < 32; i++) {
    path(i % 2 ? "#449559" : "#4b9f61", [
      [320, 462, 0],
      fence(i, 440),
      fence(i + 1, 440),
    ]);
    for (let j = 4; j >= 0; j--) {
      const r = 447 + j * 12,
        z = 24 + 9 * j;
      path(j % 2 ? "#2e4261" : "#3c546f", [
        fence(i, r, z),
        fence(i + 1, r, z),
        fence(i + 1, r + 12, z + 9),
        fence(i, r + 12, z + 9),
      ]);
      for (let k = 0; k < 4; k++) {
        const a = project(fence(i + k * 0.25, r, z + 5));
        c.fillStyle = ["#e7ad7c", "#b9ccdf", "#ab4552", "#233652"][
          (i * 7 + j + k) % 4
        ];
        c.fillRect(a[0], a[1], 3, 4);
      }
    }
    path("#164940", [
      fence(i, 440),
      fence(i + 1, 440),
      fence(i + 1, 440, 26),
      fence(i, 440, 26),
    ]);
    path("#ffd56f", [fence(i, 440, 26), fence(i + 1, 440, 26)], 3);
  }
  for (const x of [92, 548]) {
    slab(x, 64, 0, 3, 3, 132, "#334654");
    slab(x, 64, 132, 31, 4, 19, "#253a53");
    for (let i = -2; i <= 2; i++)
      slab(x + i * 11, 69, 136, 4, 1, 11, "#fff4cc");
  }
  path("#c78656", [
    [320, 462, 0],
    ...Array.from({ length: 33 }, (_, i) => fence(i, 314)),
  ]);
  path("#489455", [
    [200, 318, 0],
    [320, 198, 0],
    [440, 318, 0],
    [320, 438, 0],
  ]);
  path("#ce8859", arc(...spots[0], 24));
  path("#ce8859", arc(...home, 26));
  path(
    "#fff7d8",
    [
      [0, 142, 0],
      [320, 462, 0],
      [640, 142, 0],
    ],
    2,
  );
  bases.forEach(([x, y]) => slab(x, y, 0, 7, 7, 2, "#fff3d6"));
  if (guide && g.state === "field") {
    c.setLineDash([5, 4]);
    path("#fff67a", arc(...g.play.end, 23), 3);
    c.setLineDash([]);
  }
  if (g.target) path("#fff", arc(...g.target, 7), 2);
  const runner = g.time < 0 ? [288,458] as Pt : mix(home, bases[0], clamp(g.time / g.play.run));
  const list = [...g.players, runner];
  if (g.play.double && !g.outs)
    list.push(mix(bases[0], bases[1], clamp(g.time / g.play.run / 0.94)));
  list
    .map(([x, y], i) => ({ x, y, i }))
    .sort((a, b) => a.y - b.y)
    .forEach(({ x, y, i }) => {
      const me = i === g.pos,
        run = i > 8;
      const color = run
        ? "#e04e42"
        : (
            { Crimson: "#ad2742", Teal: "#008b93", Navy: "#24477c" } as Record<
              string,
              string
            >
          )[profile?.uniform] || "#2e65c6";
      const skin =
        (
          { Deep: "#683e33", Brown: "#995b39", Light: "#ffcea0" } as Record<
            string,
            string
          >
        )[profile?.complexion] || "#de9564";
      path("#08292166", arc(x + 3, y, 10));
      if (me) path("#ffdf52", arc(x, y, 18), 3);
      const dive = me
        ? clamp((g.diveUntil + 0.4 - g.time) * 5) *
          clamp((g.time - g.diveUntil + 0.23) * 6)
        : run
          ? clamp((g.time / g.play.run - 0.91) * 11)
          : 0;
      const motion =
        g.state === "field" &&
        (run || i === g.ai || (me && (g.target || g.axis.some(Boolean))))
          ? Math.sin(g.time * 19) * 4
          : 0;
      const reach =
        g.owner === i && g.state === "throw"
          ? clamp(1 - Math.abs(g.next - g.time) * 4)
          : 0;
      for (const sign of [-1, 1]) {
        slab(x + sign * 4, y + sign * motion, 0, 3, 3, 4, "#142338");
        slab(
          x + sign * 4,
          y + sign * motion,
          4,
          3,
          3,
          10 - 8 * dive,
          "#ebeff7",
        );
      }
      const z = 13 - dive * 10;
      slab(x, y, z, 8, 5 + 5 * dive, 14 - 8 * dive, color);
      for (const sign of [-1, 1])
        slab(
          x + sign * (9 + 5 * dive),
          y - sign * motion,
          z + 3 + (sign > 0 ? reach * 12 : 0),
          3,
          3,
          8,
          sign < 0 ? "#743c23" : skin,
        );
      slab(x, y - 10 * dive, z + 14 - 9 * dive, 6, 6, 10, skin);
      slab(x, y - 10 * dive, z + 23 - 9 * dive, 7, 7, 5, color);
      slab(x, y + 7 - 10 * dive, z + 22 - 9 * dive, 7, 4, 2, color);
      if (me) {
        c.fillStyle = "#fff6a1";
        c.textAlign = "center";
        c.font = "bold 12px system-ui";
        c.fillText(
          profile ? "#" + profile.number : "YOU",
          ...project([x, y, 55]),
        );
      }
    });
  path("#13261975", arc(...g.ball, 6));
  const [a, b] = project([...g.ball, g.height + 7]);
  c.fillStyle = "white";
  c.beginPath();
  c.arc(a, b, 6, 0, 7);
  c.fill();
  c.strokeStyle = "#572c24";
  c.lineWidth = 1;
  c.stroke();
}
