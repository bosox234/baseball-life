export type Pt = [number, number];
export const home: Pt = [320, 462],
  bases: Pt[] = [[464, 318], [320, 174], [176, 318], home];
export const spots: Pt[] = [
  [320, 339],
  [320, 489],
  [437, 286],
  [375, 223],
  [203, 286],
  [265, 223],
  [135, 160],
  [320, 82],
  [505, 160],
];
export const labels = "P C 1B 2B 3B SS LF CF RF".split(" ");
export const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const clamp = (v: number, l = 0, h = 1) => Math.max(l, Math.min(h, v));
export const mix = (a: Pt, b: Pt, t: number): Pt => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
];
export const step = (a: Pt, b: Pt, d: number) =>
  mix(a, b, clamp(d / (dist(a, b) || 1)));
export function drill(pos: number, mode: string, difficulty: number) {
  const r = Math.random(),
    kind =
      mode === "Mixed" || mode === "Full field"
        ? r < 0.48
          ? "Grounder"
          : r < 0.8
            ? "Fly ball"
            : "Line drive"
        : mode === "Double play"
          ? "Grounder"
          : mode;
  const [x, y] = spots[pos];
  const a =
    mode === "Full field"
      ? Math.random() * 1.4 - 0.7
      : clamp(
          Math.atan2(x - 320 + Math.random() * 154 - 77, Math.max(67, 462 - y)),
          -0.74,
          0.74,
        );
  const len =
    kind === "Deep fly"
      ? 417
      : mode === "Full field"
        ? 140 + Math.random() * 264
        : clamp(
            dist(home, spots[pos]) +
              Math.random() * 95 -
              42 +
              (kind === "Grounder" ? 32 : 0),
            78,
            411,
          );
  const end: Pt = [320 + len * Math.sin(a), 462 - len * Math.cos(a)];
  const duration =
    (kind === "Grounder"
      ? Math.max(1.15, len / 155)
      : kind === "Line drive"
        ? Math.max(0.85, len / 204)
        : kind === "Deep fly"
          ? 3.65
          : 2.8) / difficulty;
  return {
    end,
    kind,
    duration,
    run: (4.55 + Math.random() * 0.3) / difficulty,
    double: mode === "Double play",
    team: mode === "Full field",
  };
}
