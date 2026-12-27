import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { labels, spots, bases, clamp, mix, home, dist } from "./physics.ts";
const PI = Math.PI;
const playerScale = 0.85;
export function build(canvas, plateMode = false) {
  const context = canvas.getContext("webgl2", {
    alpha: false,
    antialias: true,
    powerPreference: "high-performance",
  });
  if (!context) throw Error("No WebGL2");
  const debug = context.getExtension("WEBGL_debug_renderer_info");
  const software =
    debug &&
    /swiftshader|llvmpipe/i.test(
      context.getParameter(debug.UNMASKED_RENDERER_WEBGL),
    );
  const renderer = new T.WebGLRenderer({ canvas, context });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.8));
  renderer.shadowMap.enabled = !software;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(38, 1, 5, 3500);
  scene.background = new T.Color("#9fceb8");
  scene.fog = new T.FogExp2(0xffefca, 0.00015);
  const sky = document.createElement("canvas");
  sky.width = 8;
  sky.height = 512;
  const paint = sky.getContext("2d"),
    gradient = paint.createLinearGradient(0, 0, 0, 512);
  gradient.addColorStop(0, "#379fd6");
  gradient.addColorStop(0.19, "#ffedb3");
  gradient.addColorStop(1, "#92bb62");
  paint.fillStyle = gradient;
  paint.fillRect(0, 0, 8, 512);
  const skyTex = new T.CanvasTexture(sky);
  skyTex.colorSpace = T.SRGBColorSpace;
  scene.background = skyTex;
  const sun = new T.DirectionalLight(0xffebc2, 2.08);
  sun.position.set(0, 500, 60);
  sun.target.position.set(320, 0, 220);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -440,
    right: 440,
    top: 460,
    bottom: -460,
    near: 10,
    far: 1300,
  });
  sun.shadow.mapSize.set(1536, 1536);
  sun.shadow.bias = -0.00035;
  sun.shadow.normalBias = 0.48;
  scene.add(sun, sun.target, new T.HemisphereLight(0xfffaff, 0xd5d1fd, 1.66));
  let seed = 719;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pick = (a) => a[Math.floor(rand() * a.length)];
  const materials = new Map(),
    block = new T.BoxGeometry(),
    fruit = new T.DodecahedronGeometry(1),
    globe = new T.SphereGeometry(1, 9, 6);
  function group(parent, x = 0, y = 0, z = 0) {
    const m = new T.Group();
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  }
  function mesh(parent, geo, color, x, y, z, w, h, d) {
    if (!materials.has(color))
      materials.set(
        color,
        new T.MeshLambertMaterial({ color, flatShading: true }),
      );
    const m = new T.Mesh(geo, materials.get(color));
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  }
  const box = (p, color, ...a) => mesh(p, block, color, ...a);
  const orb = (p, color, ...a) => mesh(p, globe, color, ...a);
  const cone = new T.ConeGeometry(1, 1, 8);
  const wood = "#91522e",
    white = "#fff5d7",
    ink = "#162e42",
    red = "#f34433",
    gold = "#ffbc30",
    teal = "#117365";
  const town = group(scene);
  for (let i = 0; i < 5; i++) {
    const x = i * 320 - 400;
    for (let j = -2; j <= 2; j++)
      mesh(
        town,
        fruit,
        "#fff8df",
        x + j * 30,
        160 + Math.cos(j) * 14,
        -470,
        43,
        27,
        43,
      );
  }
  function label(p, x, y, z, w, h, text, back, fg = white) {
    const el = document.createElement("canvas");
    el.width = 768;
    el.height = (768 * h) / w;
    const c = el.getContext("2d");
    c.fillStyle = back;
    c.fillRect(0, 0, 768, el.height);
    c.strokeStyle = fg;
    c.lineWidth = 6;
    c.strokeRect(9, 9, 750, el.height - 18);
    c.fillStyle = fg;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = "900 " + Math.round(el.height * 0.63) + "px Arial";
    c.fillText(text, 384, el.height * 0.54, 688);
    const map = new T.CanvasTexture(el);
    map.colorSpace = T.SRGBColorSpace;
    const m = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ map }),
    );
    m.position.set(x, y, z);
    p.add(m);
    return m;
  }
  function lawn() {
    const el = document.createElement("canvas");
    el.width = el.height = 2048;
    const c = el.getContext("2d");
    c.scale(1.6, 1.6);
    c.translate(320, 410);
    function path(color, points, width) {
      c.beginPath();
      points.forEach(([x, z], i) => (i ? c.lineTo(x, z) : c.moveTo(x, z)));
      if (width) {
        c.lineWidth = width;
        c.strokeStyle = color;
        c.stroke();
      } else {
        c.fillStyle = color;
        c.fill();
      }
    }
    function circle(color, x, z, r) {
      c.fillStyle = color;
      c.beginPath();
      c.arc(x, z, r, 0, PI * 2);
      c.fill();
    }
    function sector(r, col) {
      c.beginPath();
      c.moveTo(320, 462);
      c.arc(320, 462, r, -PI * 0.75, -PI * 0.25);
      c.fillStyle = col;
      c.fill();
    }
    c.fillStyle = "#8eb653";
    c.fillRect(-320, -410, 1280, 1280);
    c.strokeStyle = "#e8bc81";
    c.lineWidth = 41;
    c.beginPath();
    c.arc(320, 462, 500, -PI, 0);
    c.stroke();
    path(
      "#eabb79",
      [
        [-40, 75],
        [110, 330],
        [320, 585],
        [590, 280],
        [700, 50],
      ],
      44,
    );
    circle("#599c49", 320, 462, 437);
    sector(442, "#d3955e");
    sector(425, "#5eaa50");
    c.save();
    c.clip();
    for (let i = -14; i < 28; i++) {
      path(
        "#ffffff12",
        [
          [i * 57, -50],
          [i * 57 + 590, 540],
        ],
        28,
      );
      path(
        "#144e3912",
        [
          [i * 57, -50],
          [i * 57 - 590, 540],
        ],
        28,
      );
    }
    c.restore();
    const dirt = "#df995e";
    // Carry the dirt and base paths all the way around second.
    sector(dist(home, bases[1]) + 26, dirt);
    path("#e89e63", [home, ...bases], 39);
    bases.forEach(([x, z]) => circle(dirt, x, z, 26));
    path("#68aa4b", [
      [320, 197],
      [441, 318],
      [320, 439],
      [199, 318],
    ]);
    c.save();
    c.clip();
    for (let x = 64; x < 480; x += 40) {
      path("#fffabc15", [[x, 160], [x + 300, 460]], 20);
      path("#104c3614", [[x + 160, 160], [x - 140, 460]], 20);
    }
    c.restore();
    circle(dirt, 320, 339, 23);
    for (let i = 0; i < 44000; i++) {
      let x = rand() * 1100 - 200,
        z = rand() * 1060 - 250;
      c.fillStyle = i % 2 ? "#fff4be23" : "#46241918";
      c.fillRect(x, z, rand() * 2.2 + 0.5, rand() + 0.55);
    }
    for (const s of [-1, 1]) {
      path(
        "#fff6d9",
        [
          [320, 462],
          [320 + s * 314, 148],
        ],
        2.5,
      );
      c.strokeStyle = white;
      c.lineWidth = 1.6;
      c.strokeRect(320 + s * 8, 449, s * 12, 24);
    }
    c.fillStyle = white;
    c.fillRect(312, 336, 16, 4);
    const map = new T.CanvasTexture(el);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    const plane = new T.Mesh(
      new T.PlaneGeometry(1280, 1280),
      new T.MeshLambertMaterial({ map }),
    );
    plane.rotation.x = -PI / 2;
    plane.position.set(320, 0, 230);
    plane.receiveShadow = true;
    scene.add(plane);
  }
  lawn();
  for (const [x, z] of bases)
    box(town, white, x, 1, z, 12, 2, 12).rotation.y = PI / 4;
  function tree(x, z, h) {
    const t = group(town, x, 0, z);
    box(t, wood, 0, h * 0.28, 0, h * 0.12, h * 0.56, h * 0.12);
    const colors = pick([
      ["#327045", "#509538", "#8bbf39"],
      ["#1a6452", "#277e50", "#5cac52"],
      ["#73892f", "#a6b639", "#c4cd41"],
      ["#ba5d27", "#ee8e28", "#ffb63c"],
    ]);
    const pine = rand() < 0.34;
    for (let j = 0; j < 3; j++) {
      let r = h * (pine ? 0.34 - j * 0.046 : 0.33 - j * 0.037);
      const m = mesh(
        t,
        pine ? cone : fruit,
        colors[j],
        pine ? 0 : (j - 1) * h * 0.083,
        h * (0.45 + j * 0.18),
        0,
        r,
        pine ? h * 0.57 : r,
        r,
      );
      m.rotation.y = rand() * 6;
    }
  }
  for (let i = 0; i < 105; i++)
    tree(rand() * 1100 - 200, -180 - rand() * 175, 53 + rand() * 110);
  for (let i = 0; i < 27; i++) {
    const x = i * 37 - 150,
      z = -82 - rand() * 48;
    if (i % 4 === 2) {
      const h = group(town, x, 0, z);
      h.rotation.y = rand() - 0.5;
      box(h, pick(["#ffe6aa", "#e2b695", "#e5f0de"]), 0, 19, 0, 63, 38, 49);
      for (const s of [-1, 1]) {
        box(h, "#88433a", s * 17, 44, 0, 41, 6, 58).rotation.z = -s * 0.48;
        box(h, ink, s * 18, 20, 25, 12, 15, 1);
      }
      box(h, wood, 0, 12, 25, 12, 24, 1);
      box(h, "#975139", 19, 52, 0, 7, 23, 7);
    } else tree(x, z, 50 + rand() * 64);
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 28; i++)
      tree(320 + s * (320 + rand() * 110), i * 28 - 110, 40 + rand() * 75);
    for (let i = 0; i < 12; i++)
      tree(320 + s * (95 + rand() * 120), 530 + rand() * 150, 32 + rand() * 49);
    for (let i = 0; i < 6; i++)
      tree(320 + s * (228 + i * 15), 205 + i * 32, 37 + rand() * 42);
  }
  for (let i = -21; i <= 21; i++) {
    const a = (i * PI) / 86,
      x = 320 + 440 * Math.sin(a),
      z = 462 - 440 * Math.cos(a);
    const post = group(town, x, 0, z);
    post.rotation.y = -a;
    box(post, i % 2 ? "#1b6b5a" : "#226e57", 0, 10, 0, 16.2, 20, 3);
    box(post, gold, 0, 21, 0, 16.3, 2, 4);
    if (i % 3 === 0) box(post, ink, -7, 10, 2, 1.5, 20, 2);
    if (Math.abs(i) === 21) box(post, gold, 0, 41, 0, 3, 82, 3);
  }
  for (const s of [-1, 1]) {
    const rail = group(town, 320 + s * 153, 0, 383);
    rail.rotation.y = (s * PI) / 4;
    for (let i = -6; i <= 6; i++)
      box(rail, "#345251", i * 21, 9, 0, 2.1, 18, 2.1);
    for (let y of [6, 15]) box(rail, "#256956", 0, y, 0, 255, 3, 2);
  }
  // Backstop and the tree line behind the bleachers.
  for (let i = 0; i < 24; i++)
    tree(60 + i * 23, 640 + rand() * 75, 60 + rand() * 85);
  const stop = group(town, 320, 0, 555);
  for (let i = -4; i <= 4; i++) {
    box(stop, ink, i * 28, 22, 0, 1.8, 44, 1.8);
    box(stop, teal, i * 28, 8, 0, 28, 16, 2);
  }
  for (let i = 0; i < 6; i++)
    box(stop, "#70827a", 0, 18 + i * 5, 0, 224, 0.44, 0.44);
  box(stop, gold, 0, 16, 0, 252, 1, 2.4);
  for (let i = -2; i <= 2; i++)
    label(
      stop,
      48 * i,
      8,
      -1.2,
      45,
      12,
      ["GO TEAM", "FOXES", "MAPLE GROVE", "LITTLE LEAGUE", "FOXES"][i + 2],
      i % 2 ? ink : "#b64532",
    ).rotation.y = PI;
  const sign = group(town, 320, 0, -10);
  for (const s of [-1, 1]) box(sign, wood, s * 48, 37, 0, 5, 74, 6);
  box(sign, ink, 0, 55, 0, 137, 51, 8);
  label(sign, 0, 67, 4.2, 132, 22, "MAPLE GROVE", "#174c42");
  label(
    sign,
    0,
    44,
    4.2,
    130,
    21,
    "HOME   " +
      (window.match?.g.runs[1] ?? 0) +
      "     " +
      (window.match?.g.runs[0] ?? 0) +
      "   AWAY",
    "#102c35",
    "#ffd781",
  );
  box(sign, white, 0, 82, 0, 145, 4, 13);
  for (const s of [-1, 1]) {
    box(sign, white, s * 75, 49, 0, 1.8, 98, 1.8);
    box(sign, s === 1 ? red : "#2278b2", s * 75 + 13, 87, 0, 25, 15, 1);
  }
  function van() {
    const p = group(town, 166, 0, 5);
    p.rotation.y = 0.22;
    box(p, "#fd8073", 0, 15, 0, 88, 24, 35);
    box(p, white, -8, 34, 0, 69, 24, 35);
    box(p, "#a0e6ee", 32, 29, 0, 18, 16, 33);
    box(p, white, 0, 44, 0, 91, 5, 38);
    box(p, ink, -8, 31, 18, 45, 17, 1);
    for (let i = 0; i < 9; i++)
      box(p, i % 2 ? red : white, i * 6 - 32, 39, 24, 6, 3, 16).rotation.x =
        0.27;
    for (let s of [-1, 1]) {
      orb(p, ink, s * 28, 8, 17, 9, 9, 4);
      orb(p, white, s * 28, 8, 21, 4, 4, 1);
    }
    mesh(p, cone, "#ec9b44", 0, 56, 0, 9, 21, 9).rotation.z = PI;
    orb(p, "#ff94aa", 0, 68, 0, 11, 11, 11);
    orb(p, red, 1, 79, 0, 3, 3, 3);
  }
  van();
  for (let i = 0; i < 6; i++) {
    const s = i < 3 ? -1 : 1,
      j = i % 3;
    const p = group(town, 320 + s * (141 + j * 21), 0, 461 - j * 21);
    p.rotation.y = -s * 2.35;
    const col = [
      "#d64336",
      "#2271a6",
      "#ffb51a",
      "#00a69c",
      "#f38d4b",
      "#5357ac",
    ][i];
    box(p, col, 0, 13, -4, 19, 21, 3);
    for (const k of [-1, 1]) {
      box(p, ink, 7 * k, 7, 0, 1, 20, 1).rotation.x = 0.62;
      box(p, ink, 7 * k, 7, 0, 1, 20, 1).rotation.x = -0.62;
      box(p, "#25456a", 4 * k, 6, 9, 5, 12, 6);
    }
    box(p, col, 0, 16, 2, 14, 15, 9);
    orb(p, "#c88356", 0, 28, 2, 7, 8, 7);
    orb(p, i % 2 ? wood : ink, 0, 32, 2, 8, 5, 8);
  }
  for (const s of [-1, 1]) {
    const p = group(town, 320 + s * 137, 0, 492);
    p.rotation.y = s * 0.5;
    box(p, "#e54b39", 0, 7, 0, 25, 14, 16);
    box(p, white, 0, 15, 0, 26, 3, 17);
    box(p, white, 22, 30, 0, 2, 60, 2);
    for (let i = 0; i < 8; i++) {
      const u = new T.CylinderGeometry(
        0.1,
        31,
        14,
        1,
        1,
        false,
        (i * PI) / 4,
        PI / 4,
      );
      mesh(
        p,
        u,
        i % 2 ? white : s === 1 ? "#1096a3" : "#f85142",
        22,
        60,
        0,
        1,
        1,
        1,
      );
    }
  }
  // Batch permanent scenery by material to keep draw calls down on phones.
  town.updateMatrixWorld(true);
  const batches = new Map();
  town.traverse((m) => {
    if (!m.isMesh) return;
    const a = batches.get(m.material) || [];
    a.push(
      (m.geometry.index
        ? m.geometry.toNonIndexed()
        : m.geometry.clone()
      ).applyMatrix4(m.matrixWorld),
    );
    batches.set(m.material, a);
  });
  for (const [material, geos] of batches) {
    const merged = mergeGeometries(geos);
    const m = new T.Mesh(merged, material);
    m.castShadow = m.receiveShadow = true;
    scene.add(m);
    geos.forEach((g) => g.dispose());
  }
  scene.remove(town);
  const profile = window.match?.p;
  function kid(i) {
    const runner = i > 8,
      root = group(scene),
      body = group(root, 0, 12),
      head = group(body, 0, 17);
    const cap =
      i === 11
        ? ink
        : runner
          ? "#d33229"
          : { Crimson: "#bc2743", Teal: "#087e7e", Navy: "#204da6" }[
              profile?.uniform
            ] || "#1158b7";
    const skin =
      { Brown: "#ad6340", Light: "#ffce9c", Deep: "#75402d", Tan: "#ce855a" }[
        profile?.complexion
      ] || ["#ffbe84", "#ad6744", "#e7a374", "#97543b"][i % 4];
    orb(body, cap, 0, 6, 0, 7.4, 9, 5.6);
    orb(body, ink, 0, 0, 0, 7.1, 2.6, 5.6);
    orb(head, skin, 0, 3, 0, 9.3, 8.8, 8.9);
    orb(head, "#472b2c", 0, 3, -2, 9.5, 8, 7.4);
    orb(head, cap, 0, 9, 0, 10.4, 7.2, 10.4);
    orb(head, cap, 0, 16, 0, 1.45, 0.9, 1.45);
    orb(head, cap, 0, 6, 7, 10, 1.4, 8);
    orb(head, white, 0, 10, 10, 2.2, 2.3, 0.6);
    if (plateMode && (i === 1 || i === 11)) {
      const mask = i === 1 ? "#153977" : "#192333";
      orb(body, mask, 0, 6, 4, 7.7, 8, 3.5);
      for (const y of [-2, 1, 5]) box(head, mask, 0, y, 9.7, 17, 0.7, 1);
      for (const x of [-7, 7]) box(head, mask, x, 1, 9.5, 1, 9, 1);
    }
    if (plateMode && i === 9) {
      for (const x of [-9, 9]) orb(head, cap, x, 3, -0.5, 2.4, 5, 5);
      orb(head, cap, 0, 8, 0, 10.8, 8, 10.9);
      for (const y of [1, 3]) orb(body, white, 0, y, 0, 7.3, 0.5, 5.5);
    }
    if (i !== 11) {
      const swatch = document.createElement("canvas");
      swatch.width = 128;
      swatch.height = 96;
      const pen = swatch.getContext("2d");
      pen.fillStyle = "#fffbdf";
      pen.textAlign = "center";
      pen.font = "900 87px Arial";
      pen.fillText(
        String(
          (plateMode
            ? i === (location.search === "?matchpitch" ? 0 : 9)
            : i === labels.indexOf(profile?.position)) && profile
            ? profile.number
            : [18, 2, 33, 14, 23, 7, 8, 12, 17, 9, 10][i],
        ),
        64,
        80,
        118,
      );
      const map = new T.CanvasTexture(swatch);
      map.colorSpace = T.SRGBColorSpace;
      const number = new T.Mesh(
        new T.PlaneGeometry(10, 7.5),
        new T.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.3 }),
      );
      number.position.set(0, 6, -5.7);
      number.rotation.y = PI;
      body.add(number);
    }
    const legs = [],
      arms = [];
    for (const s of [-1, 1]) {
      orb(head, skin, s * 9, 2, 0, 1.7, 2.6, 2);
      orb(head, "#241e2c", s * 3.9, 2, 8, 1.15, 1.85, 1);
      const leg = group(root, 3.6 * s, 12);
      orb(leg, white, 0, -5, 0, 3.4, 6, 3.6);
      orb(leg, ink, 0, -10, 1.3, 3.7, 2.5, 5);
      legs.push(leg);
      const arm = group(body, s * 6, 9, 0);
      orb(arm, cap, 0, -2, 0, 3.5, 4.6, 3.5);
      orb(arm, white, 0, -4, 0, 3.27, 0.55, 3.27);
      orb(arm, skin, 0, -7, 0, 2.7, 4.5, 2.7);
      if (s === -1 && !runner) {
        orb(arm, "#763616", 0, -11, 2, 5.4, 6, 4);
        orb(arm, "#b66328", 0, -12, 4, 4.8, 5, 3);
      }
      arms.push(arm);
    }
    const bat = i === 9 ? group(body, -8, 6, 5) : null;
    if (bat) {
      mesh(
        bat,
        new T.CylinderGeometry(1.7, 0.65, 27, 10),
        "#ffcf84",
        0,
        13,
        0,
        1,
        1,
        1,
      );
      box(bat, ink, 0, 3, 0, 2, 9, 2);
    }
    return {
      root,
      body,
      legs,
      arms,
      head,
      bat,
      x: 0,
      z: 0,
      phase: 0,
      angle: runner ? 2.35 : 0,
    };
  }
  const kids = Array.from({ length: plateMode ? 12 : 11 }, (_, i) => kid(i));
  for (const kid of kids) {
    kid.root.scale.setScalar(playerScale);
    kid.root.traverse((m) => (m.castShadow = false));
    const blob = new T.Mesh(
      new T.CircleGeometry(1, 18),
      new T.MeshBasicMaterial({
        color: 0x1b2925,
        transparent: true,
        opacity: 0.33,
      }),
    );
    blob.rotation.x = -PI / 2;
    blob.scale.set(12 * playerScale, 8 * playerScale, 1);
    scene.add(blob);
    kid.blob = blob;
  }
  function ring(r, t, color) {
    const m = new T.Mesh(
      new T.RingGeometry(r - t, r, 56),
      new T.MeshBasicMaterial({ color, side: T.DoubleSide }),
    );
    m.rotation.x = -PI / 2;
    scene.add(m);
    return m;
  }
  // A shared draw call for each geometry/material pair keeps articulated players inexpensive.
  const instances = new Map();
  for (const kid of kids) {
    kid.root.traverse((m) => {
      if (!m.isMesh) return;
      const key = m.geometry.uuid + m.material.uuid;
      if (!instances.has(key)) instances.set(key, { parts: [] });
      instances.get(key).parts.push({ mesh: m, kid });
    });
    scene.remove(kid.root);
  }
  for (const batch of instances.values()) {
    const first = batch.parts[0].mesh;
    batch.view = new T.InstancedMesh(
      first.geometry,
      first.material,
      batch.parts.length,
    );
    batch.view.instanceMatrix.setUsage(T.DynamicDrawUsage);
    batch.view.frustumCulled = false;
    scene.add(batch.view);
  }
  function uniforms() {
    for (const k of kids) k.root.updateMatrixWorld(true);
    for (const { parts, view } of instances.values()) {
      let count = 0;
      for (const { mesh, kid } of parts) {
        if (!kid.root.visible || (mesh.parent === kid.bat && !kid.bat.visible))
          continue;
        view.setMatrixAt(count++, mesh.matrixWorld);
      }
      view.count = count;
      view.instanceMatrix.needsUpdate = true;
    }
  }
  const you = ring(21, 3.5, "#ffea49"),
    landing = ring(19, 3, "#f9ffef"),
    tapMark = ring(10, 2, "#ffe44e");
  const coach = ring(17, 3, "#ffe470");
  const arrow = mesh(scene, cone, gold, 0, 0, 0, 7, 10, 7);
  arrow.rotation.z = PI;
  const ball = orb(scene, white, 0, 0, 0, 6, 6, 6);
  ball.material = new T.MeshBasicMaterial({ color: 0xfffdf2 });
  const outline = new T.Mesh(
    globe,
    new T.MeshBasicMaterial({ color: 0x1c314a, side: T.BackSide }),
  );
  outline.scale.setScalar(1.25);
  ball.add(outline);
  const dust = Array.from({ length: 9 }, () =>
    orb(scene, "#ffdc94", 0, 0, 0, 2, 2, 2),
  );
  const shadow = new T.Mesh(
    new T.CircleGeometry(6, 24),
    new T.MeshBasicMaterial({
      color: 0x1c2427,
      transparent: true,
      opacity: 0.47,
    }),
  );
  shadow.rotation.x = -PI / 2;
  scene.add(shadow);
  const ray = new T.Raycaster(),
    grass = new T.Plane(new T.Vector3(0, 1, 0), 0);
  function tap(e) {
    const b = canvas.getBoundingClientRect(),
      target = new T.Vector3();
    ray.setFromCamera(
      new T.Vector2(
        (2 * (e.clientX - b.left)) / b.width - 1,
        1 - (2 * (e.clientY - b.top)) / b.height,
      ),
      cam,
    );
    if (!ray.ray.intersectPlane(grass, target)) return [NaN, NaN];
    return [clamp(target.x, 0, 640), clamp(target.z, 0, 510)];
  }
  let last = 0,
    prior = null,
    focus = new T.Vector3(320, 0, 276),
    yaw = 0,
    zoom = 1,
    oldWidth = 0,
    oldHeight = 0;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let heading = 0,
    lastCamera = "";
  const radar = document.createElement("canvas");
  radar.width = 320;
  radar.height = 240;
  radar.id = "fieldMap";
  radar.setAttribute("aria-label", "Field map. You are gold, runners red and ball white.");
  if (!plateMode) document.querySelector("main").append(radar);
  const ctx = radar.getContext("2d");
  function fieldMap(g, players, guide) {
    const c = ctx;
    c.setTransform(.45, 0, 0, .45, 16, 8);
    c.clearRect(-35, -17, 710, 533);
    c.beginPath();
    c.moveTo(...home);
    c.arc(...home, 425, -Math.PI*.75, -Math.PI*.25);
    c.closePath();
    c.fillStyle = "#337561";
    c.fill();
    c.lineWidth = 4;
    c.strokeStyle = "#a4c9ac";
    c.stroke();
    c.beginPath();
    c.moveTo(...home);
    for (const base of bases) c.lineTo(...base);
    c.strokeStyle = "#eab078";
    c.lineWidth = 17;
    c.stroke();
    for (const [x,y] of bases) {
      c.fillStyle = "#fff7db";
      c.fillRect(x-11,y-11,22,22);
    }
    function dot([x,y],radius,color) {
      c.beginPath();
      c.arc(x,y,radius,0,2*PI);
      c.fillStyle = color;
      c.fill();
      c.strokeStyle = "#0b2832";
      c.lineWidth = 5;
      c.stroke();
    }
    players.forEach((p,i)=>{
      if (i === g.pos || (i === 10 && (!g.play.double || g.outs))) return;
      dot(p, i < 9 ? 13 : 18, i < 9 ? "#80cdff" : "#ff695a");
    });
    if (guide && g.state === "field" && g.time >= 0) {
      c.beginPath();
      c.arc(...g.play.end,26,0,2*PI);
      c.strokeStyle = "#ffea77";
      c.lineWidth = 7;
      c.stroke();
    }
    dot(players[g.pos],22,"#ffd442");
    if (g.state !== "ready" && g.time >= 0) dot(g.ball,15,"white");
  }
  const smooth = v => clamp(v)**2 * (3-2*clamp(v));
  let endedAt = null, lastDive = -1;
  const spray = plateMode ? [] : Array.from({length: 12}, (_, j) =>
    orb(scene, j%2 ? "#d39c62" : "#ffe4ac",0,0,0,1,1,1));
  function draw(g, guide) {
    const now = performance.now(),
      dt = Math.min(0.08, (now - last) / 1000);
    last = now;
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    if (w !== oldWidth || h !== oldHeight) {
      renderer.setSize(w, h, false);
      oldWidth = w;
      oldHeight = h;
      cam.aspect = w / h;
      cam.updateProjectionMatrix();
    }
    const idle = g.state === "ready",
      t = g.time,
      r = clamp(t / g.play.run),
      me = g.players[g.pos];
    if (prior !== g || g.state !== "end") endedAt = null;
    if (g.state === "end") endedAt ??= now;
    const endAge = endedAt === null ? 0 : (now-endedAt)/1000;
    if (prior !== g) lastDive = -1;
    if (lastDive !== g.diveUntil) {
      lastDive = g.diveUntil;
      kids[g.pos].diveAngle = Math.atan2(g.diveTarget[0]-me[0],g.diveTarget[1]-me[1]);
    }
    if (g.owner >= 0 && (prior !== g || kids[g.owner].possession !== g))
      Object.assign(kids[g.owner], {picked:t, possession:g});
    const chase = idle || reduce ? 0 : clamp((t + 0.45) * 1.3);
    const target =
      g.state === "throw"
        ? bases[g.base]
        : g.state === "hold"
          ? bases[g.play.double ? 1 : 0]
          : g.ball;
    const center = mix(
      me,
      target,
      g.state === "throw" || g.state === "hold" ? 0.49 : 0.22,
    );
    const alpha = idle || reduce ? 1 : 1 - Math.exp(-dt * 5);
    focus.lerp(
      new T.Vector3(
        320 + (center[0] - 320) * 0.85 * chase,
        0,
        276 + (center[1] - 188) * 0.82 * chase,
      ),
      alpha,
    );
    yaw += ((me[0] - 320) * 0.00086 * chase - yaw) * alpha;
    zoom += (1 + chase * (g.state === "field" ? 0.26 : 0.08) - zoom) * alpha;
    const length = Math.max(650, 495 / cam.aspect) / (0.688 * zoom),
      tilt = 0.8;
    if (cam.aspect > 1.35) focus.z -= 25 * alpha;
    cam.position
      .copy(focus)
      .add(
        new T.Vector3(
          Math.sin(yaw) * Math.cos(tilt),
          Math.sin(tilt),
          Math.cos(yaw) * Math.cos(tilt),
        ).multiplyScalar(length),
      );
    cam.lookAt(focus);
    const shoulder = document.body.dataset.camera === "player";
    const locate = document.getElementById("locate");
    if (locate) locate.hidden = true;
    if (shoulder) {
      const start = spots[g.pos];
      const baseAngle = Math.atan2(320 - start[0], 462 - start[1]);
      const throwing = ["hold", "meter", "throw", "relay", "end"].includes(
        g.state,
      );
      const tracking = throwing
        ? g.outs || g.state === "throw" || g.state === "meter"
          ? bases[g.base]
          : bases[g.play.double ? 1 : 0]
        : g.play.end;
      const reset = idle || prior !== g || lastCamera !== "player";
      const desired = throwing
        ? Math.atan2(tracking[0] - me[0], tracking[1] - me[1])
        : baseAngle;
      const diff = desired - heading;
      heading =
        reset || reduce
          ? desired
          : heading +
            Math.atan2(Math.sin(diff), Math.cos(diff)) *
              (1 - Math.exp(-dt * 6));
      document.body.dataset.heading = String(heading);
      const sx = Math.sin(heading),
        sz = Math.cos(heading);
      const setback = cam.aspect > 1 ? 145 : 118;
      const rise =
        g.state === "field" && g.play.kind !== "Grounder"
          ? Math.min(22, g.height * 0.38)
          : 0;
      cam.position.set(
        me[0] - sx * setback - sz * 13,
        68,
        me[1] - sz * setback + sx * 13,
      );
      const ahead = idle ? 52 : Math.min(36, Math.max(15, h * 0.04));
      cam.lookAt(me[0] + sx * ahead, 4 + rise * 0.35, me[1] + sz * ahead);
      cam.fov = cam.aspect > 1 ? 54 : 62;
      cam.near = 53;
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld();
      if (guide && g.state === "field" && locate) {
        const q = new T.Vector3(g.play.end[0], 1, g.play.end[1]).project(cam);
        const edgeY = clamp(
          1 - (2 * (document.querySelector("footer").offsetHeight + 163)) / h,
          0.08,
          0.46,
        );
        if (
          dist(me, g.play.end) > 18 &&
          (Math.abs(q.x) > 0.84 ||
            q.y < -edgeY ||
            q.y > 0.69 ||
            q.z > 1 ||
            (Math.abs(q.x) < 0.34 && q.y < 0.18))
        ) {
          const a =
            (g.play.end[0] - me[0]) * -sz + (g.play.end[1] - me[1]) * sx;
          const b = (g.play.end[0] - me[0]) * sx + (g.play.end[1] - me[1]) * sz;
          locate.textContent = "Run";
          locate.style.setProperty("--bearing", Math.atan2(a, b) + "rad");
          locate.hidden = false;
          locate.style.left = 50 + Math.sign(a) * 31 + "%";
          locate.style.top = (b > 0 ? 40 : 56) + "%";
        }
      }
    } else {
      cam.fov = 38;
      cam.near = 5;
      cam.updateProjectionMatrix();
    }
    lastCamera = document.body.dataset.camera;
    const players = [
      ...g.players,
      t < 0 ? [290, 457] : mix(home, bases[0], r),
      mix(bases[0], bases[1], clamp(r / 0.94)),
    ];
    if (shoulder) fieldMap(g, players, guide);
    kids.forEach((k, i) => {
      const { root, arms, legs, body, head, bat } = k,
        [x, z] = players[i];
      root.visible = i !== 10 || (g.play.double && !g.outs);
      if (shoulder && i !== g.pos) {
        const forward =
          (x - me[0]) * Math.sin(heading) + (z - me[1]) * Math.cos(heading);
        const across =
          (x - me[0]) * Math.cos(heading) - (z - me[1]) * Math.sin(heading);
        if (forward < -10 && Math.abs(across) < 80) root.visible = false;
      }
      const moving =
        !idle && prior === g && Math.hypot(x - k.x, z - k.z) > 0.025;
      if (
        shoulder &&
        i === g.pos &&
        (idle ||
          g.state === "hold" ||
          g.state === "meter" ||
          g.state === "throw" ||
          g.state === "end")
      )
        k.angle = heading;
      else if (moving) k.angle = Math.atan2(x - k.x, z - k.z);
      else if (i < 9) k.angle = Math.atan2(target[0] - x, target[1] - z);
      else if (t < 0) k.angle = 1.85;
      if (shoulder && i === g.pos && !moving && g.state === "field")
        k.angle = heading;
      k.x = x;
      k.z = z;
      root.position.set(x, 0, z);
      root.rotation.y = k.angle;
      k.blob.position.set(x + 5, 0.45, z + 3);
      k.blob.visible = root.visible;
      const run = moving && g.state !== "end";
      if (run) k.phase += dt * 17;
      const stride = run ? Math.sin(k.phase) : 0;
      // Local Y rotation keeps the dive aligned with the direction of travel.
      root.rotation.order = "YXZ";
      root.rotation.x = 0;
      root.position.y = 0;
      body.position.y = 12 + Math.abs(stride) * 2 +
        (reduce ? 0 : Math.sin(now * 0.003 + i) * 0.55);
      body.rotation.set(0.12 + Math.abs(stride) * 0.18, 0, 0);
      head.rotation.x = -0.13;
      for (let j = 0; j < 2; j++) {
        const sign = j ? 1 : -1;
        legs[j].rotation.set(sign * stride * 0.86, 0, 0);
        arms[j].rotation.set(-sign * stride * 0.95 - 0.3, 0, sign * 0.26);
      }
      if (i > 8) {
        const slide = clamp((r - 0.9) * 10);
        root.rotation.x = slide * 1.39;
        root.position.y = slide * 4;
        for (const arm of arms) arm.rotation.x -= slide * 2.6;
      } else {
        const mine = g.owner === i;
        const throwing = mine && g.state === "throw";
        const caught = mine && g.state === "end" &&
          g.outs === 1 && g.from === home && g.time < g.play.duration;
        const near = g.state === "field" ? 1 - smooth((dist(players[i], g.ball)-15)/48) : 0;
        const air = g.play.kind !== "Grounder" && t < g.play.duration;
        const high = caught ? 1 : air ? near * smooth(g.height/12) : 0;
        const scoop = near * (1-high);
        const gather = mine && ["hold","relay","meter"].includes(g.state);
        const reach = gather ? 1 - smooth((t - k.picked)/0.26) : 0;
        const low = Math.max(scoop, reach);
        const ready = !run && !mine && !idle && t < 0.4 ? 1 : 0;
        const split = reduce ? 0 : Math.sin(PI*clamp((t+0.17)/0.25))*ready;
        const leap = !reduce && air && !caught && g.play.kind !== "Line drive"
          ? high * 8 * smooth((g.height-10)/12) : 0;
        const finish = caught ? smooth(endAge/0.35) : 0;
        const chest = gather ? 1-reach : 0;
        const weight = Math.max(low,high,ready,chest);
        // Offset the glove past the cap so the reach reads from the chase camera.
        arms[0].scale.y = 1 + 0.45*high;
        arms[0].position.y = 9 + 4*high;
        arms[0].position.x = -6 - 3*high;
        body.position.y -= 4*low + 1.6*ready;
        body.rotation.x += 0.60*low + 0.23*ready - 0.24*high;
        body.rotation.z = 0.14*high - 0.09*low;
        head.rotation.x -= 0.43*low + 0.22*ready + 0.29*high;
        root.position.y = split*2.5 + leap;
        for (let j=0;j<2;j++) {
          const sign = j ? 1 : -1;
          legs[j].rotation.z = sign*(0.4*low + 0.23*ready + split*0.13);
          arms[j].rotation.x *= 1-weight;
          arms[j].rotation.x -= 0.84*ready + (j ? 1.19 : 0.92)*low +
            (j ? 1.12 : 2.95)*high + 1.6*chest;
          arms[j].rotation.z += sign*(0.28*ready - 0.69*chest);
        }
        arms[0].rotation.z += 0.52*high;
        if (caught) {
          // Show the glove to the infield after securing a fly ball.
          body.rotation.y = -finish*0.55;
          arms[0].rotation.z = 0.26 + 0.22*finish;
          arms[1].rotation.x += finish*0.84;
        }
        if (throwing || (mine && g.state === "meter")) {
          const age = throwing ? t-g.next : -0.12;
          const load = smooth((age+0.18)/0.1);
          const fire = smooth((age+0.08)/0.17);
          const settle = smooth((age-0.09)/0.28);
          const power = load*(1-settle);
          const aim = Math.atan2(target[0]-x,target[1]-z);
          root.rotation.y = aim;
          body.rotation.y = power*(0.95-1.82*fire);
          body.rotation.x += power*(0.78*fire-0.22);
          head.rotation.y = -body.rotation.y*0.8;
          arms[1].rotation.x = -1.35 - power*(2.74-3.25*fire);
          arms[1].rotation.z = 0.45 - 1.18*fire*power;
          arms[0].rotation.x = -1.52 + fire*power;
          legs[0].rotation.x = -power*0.56;
          legs[1].rotation.x = power*(0.32+fire*0.86);
        } else head.rotation.y = 0;
        if (i === g.pos && g.diveUntil > 0) {
          const age = t + endAge - g.diveUntil;
          const dive = smooth((age+0.23)/0.2)*(1-smooth((age-0.075)/0.32));
          const arc = Math.sin(PI*clamp((age+0.23)/0.25));
          const recover = Math.sin(PI*clamp((age-0.07)/0.33));
          if (dive > 0) {
            const delta = k.diveAngle-root.rotation.y;
            root.rotation.y += Math.atan2(Math.sin(delta), Math.cos(delta))*dive;
            arms[0].scale.y = 1 + 0.54*dive;
            arms[0].position.x = -6 - 4*dive;
            arms[0].rotation.z = 0.31*dive;
            root.rotation.x = dive*1.49;
            root.position.y = dive*7 + (reduce ? 0 : arc*9);
            body.rotation.x *= 1-dive;
            head.rotation.x = -0.55*dive;
            for (let j=0;j<2;j++) {
              arms[j].rotation.x += ((j ? -2.54 : -3.10)-arms[j].rotation.x)*dive;
              legs[j].rotation.x = (j ? 0.6 : 0.21)*arc - (j ? 0 : 1.1)*recover;
            }
          }
        }
      }
      if (i === 0 && g.state === "pitch") {
        const step = clamp((t + 0.85) / 0.32);
        legs[0].rotation.x = -1.35 * (1 - step);
        arms[1].rotation.x = 2.95 - 4.4 * step;
        body.rotation.x = step * 0.5;
      }
      if (bat) {
        bat.visible = t < 0.06;
        bat.rotation.z = 0.66 + clamp((t + 0.17) * 6) * 1.4;
      }
    });
    prior = g;
    you.position.set(me[0], 0.85, me[1]);
    arrow.visible = !shoulder;
    arrow.position.set(
      me[0],
      55 + (reduce ? 0 : 2 * Math.sin(now * 0.005)),
      me[1],
    );
    landing.visible = guide && g.state === "field";
    landing.position.set(g.play.end[0], 1, g.play.end[1]);
    landing.scale.setScalar(1 + Math.sin(t * 12) * 0.12);
    coach.visible = g.state === "hold" && guide;
    const bag = bases[g.play.double ? 1 : 0];
    coach.position.set(bag[0], 3, bag[1]);
    coach.scale.setScalar(1 + Math.sin(t * 14) * 0.16);
    tapMark.visible = !!g.target && g.state === "field";
    if (g.target) tapMark.position.set(g.target[0], 1, g.target[1]);
    ball.scale.setScalar(shoulder ? 3.7 : 6);
    shadow.scale.setScalar(shoulder ? 0.7 : 1);
    ball.visible = shadow.visible = !idle && g.state !== "hold" && g.state !== "meter";
    const pitchProgress = clamp((t + 0.62) / 0.62);
    const lift = t < 0 ? 18 + Math.sin(PI * pitchProgress) * 13 : g.height + 9;
    ball.position.set(g.ball[0], lift, g.ball[1]);
    shadow.position.set(g.ball[0], 0.8, g.ball[1]);
    // Ease the final few feet into the approaching glove without changing catch logic.
    if (g.state === "field" && t > 0.13 && g.height < 34 && (t < g.diveUntil || t > g.diveUntil + 0.4)) {
      const range = g.diveUntil > t ? 30 : 19;
      const blend = smooth((range + 16 - dist(me,g.ball))/16) *
        (1-smooth((g.height-15)/19));
      if (blend > 0) {
        const pocket = kids[g.pos].arms[0].localToWorld(new T.Vector3(0,-11,3));
        ball.position.lerp(pocket,blend);
        shadow.position.set(ball.position.x,0.8,ball.position.z);
      }
    }
    if (g.state === "relay" || (g.state === "end" && g.owner >= 0 && g.from === home))
      ball.visible = shadow.visible = false;
    if (g.state === "throw") {
      const age = t-g.next;
      ball.visible = shadow.visible = age >= 0;
      if (age >= 0 && age < 0.13) {
        const hand = kids[g.owner].arms[1].localToWorld(new T.Vector3(0,-11,0));
        ball.position.lerp(hand, 1-smooth(age/0.13));
      }
    }
    spray.forEach((m,j) => {
      const f = (t + endAge - g.diveUntil + 0.045 - j*0.004)/0.38;
      m.visible = !reduce && g.diveUntil > 0 && f>0 && f<1;
      if (!m.visible) return;
      const a = kids[g.pos].diveAngle + PI + Math.sin(j*7)*1.36;
      const d = 8 + f*(14+j*1.8);
      m.position.set(me[0]+Math.sin(a)*d, 1+Math.sin(f*PI)*(4+j%5), me[1]+Math.cos(a)*d);
      m.scale.setScalar((1-f)*(2+j%3));
    });
    dust.forEach((m, i) => {
      const f = (t / g.play.run - 0.89) * 9;
      m.visible = f > 0 && f < 1;
      if (m.visible) {
        m.position.set(
          players[9][0] - i * 1.4,
          1 + Math.sin(f * PI) * ((i % 3) + 1) * 3,
          players[9][1] + i * 2,
        );
        m.scale.setScalar(3 * (1 - f));
      }
    });
    uniforms();
    renderer.render(scene, cam);
  }
  function plate({
    pitching = false,
    u = 0,
    active = false,
    aim = [0, 0],
    end = [0, 0],
    kind = 0,
    swing = 0,
    travel = 0,
    distance = 0,
    direction = 0,
    bunt = false,
    hand = 1,
  }) {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    if (w !== oldWidth || h !== oldHeight) {
      renderer.setSize(w, h, false);
      oldWidth = w;
      oldHeight = h;
    }
    cam.aspect = w / h;
    const side = profile?.bats === "Left" ? -1 : 1;
    const origin = new T.Vector3(
      320 + end[0] * 10,
      19 * playerScale - end[1] * 12,
      462,
    );
    const v = clamp(travel),
      drive = distance > 0 && v > 0;
    const theta = clamp(direction, -0.68, 0.68),
      len = distance > 389 ? 475 : distance * 1.05;
    const dx = len * Math.sin(theta),
      dz = -len * Math.cos(theta);
    const cx = 320 + dx,
      cz = 462 + dz;
    const eye = new T.Vector3(),
      look = new T.Vector3();
    if (pitching) {
      eye.set(258, 60, 95);
      look.set(310, 18, 462);
    } else {
      eye.set(323, 36, 545);
      look.set(314, 23, 462);
    }
    const width = pitching ? 121 : 86;
    let fov =
      (2 *
        Math.atan(
          Math.max(width / cam.aspect, pitching ? 87 : 69) /
            (2 * eye.distanceTo(look)),
        ) *
        180) /
      PI;
    const progress = clamp((u - 0.32) / 0.68),
      lift = Math.sin(PI * clamp(u / 0.36));
    const follow = clamp(v * 3.8),
      ease = follow * follow * (3 - 2 * follow);
    const release = new T.Vector3(
      320 + hand * 7 * playerScale,
      32 * playerScale,
      344,
    );
    const point = release.clone().lerp(origin, progress);
    point.y += 4 * progress * (1 - progress) * [3, 5, 13, 8][kind];
    point.x += 4 * progress * (1 - progress) * [0, -9, 3, 5][kind] * hand;
    if (drive) {
      point.copy(origin).lerp(new T.Vector3(cx, 4, cz), v);
      point.y += 4 * v * (1 - v) * Math.min(126, distance * 0.29);
      if (pitching) {
        eye.set(323, 36, 545);
        look.set(314, 23, 462);
        fov = 48;
      }
      eye.lerp(
        new T.Vector3(point.x * 0.75 + 80, 150 + point.y * 0.6, point.z + 200),
        ease,
      );
      look.lerp(new T.Vector3(point.x, point.y * 0.62, point.z), ease);
      fov += (Math.max(49, 60 - cam.aspect * 10) - fov) * ease;
    }
    cam.position.copy(eye);
    cam.fov = fov;
    cam.updateProjectionMatrix();
    cam.lookAt(look);
    cam.updateMatrixWorld();
    const project = (a, b, z = 462) => {
      const q = new T.Vector3(a, b, z).project(cam);
      return [((q.x + 1) * w) / 2, ((1 - q.y) * h) / 2];
    };
    const center = project(320, 19 * playerScale),
      rx = project(330, 19 * playerScale)[0] - center[0],
      ry = project(320, 19 * playerScale - 12)[1] - center[1];
    for (const m of [you, arrow, tapMark, coach, landing, ...dust])
      m.visible = false;
    ball.visible = shadow.visible = active && (u >= 0.3 || drive);
    ball.position.copy(point);
    ball.scale.setScalar(drive ? 2.1 + ease * 2.4 : pitching ? 2.45 : 1.9);
    shadow.position.set(point.x, 0.55, point.z);
    shadow.scale.setScalar(0.45);
    let nearest = 0;
    for (let i = 2; i < 9; i++)
      if (dist(spots[i], [cx, cz]) < dist(spots[nearest], [cx, cz]))
        nearest = i;
    const running = clamp((v - 0.09) * 1.65);
    kids.forEach((k, i) => {
      const { root, arms, legs, head, body, bat } = k;
      const catcher = i === 1,
        ump = i === 11,
        hitter = i === 9;
      const visible =
        i !== 10 &&
        (!pitching || drive || i === 0 || i === 1 || i === 9 || i === 11) &&
        (!(catcher || ump) || pitching || v > 0.23);
      root.visible = k.blob.visible = visible;
      if (!visible) return;
      let [x, z] = hitter
        ? [320 - side * 22 * playerScale, 462]
        : ump
          ? [320, 502]
          : catcher
            ? [320, 482]
            : spots[i];
      let a = Math.atan2(320 - x, 462 - z),
        run = 0;
      if (drive && i < 9 && !catcher) {
        const amount = Math.min(
          1,
          ((i === nearest ? 175 : 53) * running) /
            (dist([x, z], [cx, cz]) || 1),
        );
        a = Math.atan2(cx - x, cz - z);
        x += (cx - x) * amount;
        z += (cz - z) * amount;
        run = amount < 1 ? Math.sin(running * 22) : 0;
      }
      root.position.set(x, 0, z);
      root.rotation.set(0, a, 0);
      root.scale.setScalar(playerScale);
      body.position.y = 12 + Math.abs(run) * 1.3;
      body.rotation.set(0.11, 0, 0);
      head.rotation.set(-0.11, 0, 0);
      legs.forEach((leg, j) => {
        let s = j ? 1 : -1;
        leg.rotation.set(s * run * 0.9, 0, s * 0.12);
        arms[j].rotation.set(-0.42 - s * run * 0.8, 0, s * 0.24);
      });
      if (i === 0 && !drive) {
        root.rotation.y = hand * 0.8 * lift;
        legs[0].rotation.x = -lift * 1.55;
        legs[1].rotation.x = progress * 0.72;
        body.rotation.x = 0.12 + 0.63 * Math.sin(progress * PI);
        arms[0].rotation.x = -1.25 - lift;
        arms[1].rotation.x = -1.7 - lift * 2.45 + progress * 1.5;
        head.rotation.y = -root.rotation.y;
      }
      if (catcher || ump) {
        root.rotation.y = PI;
        root.scale.setScalar(playerScale * (ump ? 1.1 : 0.9));
        body.position.y = ump ? 11 : 7;
        body.rotation.x = ump ? 0.45 : 0.25;
        legs[0].rotation.z = -0.82;
        legs[1].rotation.z = 0.82;
        arms[0].rotation.x = ump ? -0.6 : -1.35 + end[1] * progress * 0.75;
        if (catcher) arms[0].rotation.y = end[0] * progress * 0.7;
        if (ump && u >= 1 && Math.max(Math.abs(end[0]), Math.abs(end[1])) <= 1)
          arms[1].rotation.x = -2.45;
      }
      if (hitter) {
        root.rotation.y = (side * PI) / 2;
        body.rotation.y = side * (0.28 - 1.27 * swing);
        head.rotation.y = side * 0.92 - body.rotation.y;
        legs[0].rotation.z = -0.45;
        legs[1].rotation.z = 0.46;
        bat.visible = !drive || v < 0.14;
        const hit = clamp(swing * 2);
        const angle = bunt ? 0.2 : 1.9 * (1 - hit);
        const grip = new T.Vector3(
          side * (-7 + 8 * hit),
          10 - aim[1] * 6 * hit,
          7,
        );
        bat.position.copy(grip);
        const dir = new T.Vector3(
          side * (-Math.sin(angle) + Math.max(0, swing - 0.5) * 2.4),
          bunt ? 0.05 : 1.4 * (1 - hit) - aim[1] * hit * 0.32,
          Math.cos(angle),
        );
        bat.quaternion.setFromUnitVectors(
          new T.Vector3(0, 1, 0),
          dir.normalize(),
        );
        arms.forEach((arm) => {
          arm.quaternion.setFromUnitVectors(
            new T.Vector3(0, -1, 0),
            grip.clone().sub(arm.position).normalize(),
          );
          arm.scale.y = grip.distanceTo(arm.position) / 10;
        });
        if (v > 0.14) {
          root.position.lerp(new T.Vector3(464, 0, 318), running);
          root.rotation.y = 2.32;
          body.rotation.y = 0;
          head.rotation.y = 0;
          for (let j = 0; j < 2; j++) {
            const s = j ? 1 : -1;
            legs[j].rotation.set(s * Math.sin(v * 31), 0, 0);
            arms[j].scale.y = 1;
            arms[j].rotation.set(-s * Math.sin(v * 31), 0, 0);
          }
        }
      }
      k.blob.position.set(root.position.x + 2, 0.42, root.position.z + 2);
    });
    uniforms();
    renderer.render(scene, cam);
    return { center, rx, ry };
  }
  return { tap, draw, plate };
}
