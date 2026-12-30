import { paintNight, drawNight, nightX } from "./evening.js?v=6.5.0";
let night = document.documentElement.dataset.theme === "dark";
let bloomProgress = night ? 0 : 1;
// The landscape is painted once per resize. The moving layer also carries the flowers and their reflections.
const canvas = document.querySelector("#scene"),
  fx = document.querySelector("#motion");
// Use the same breakpoint as the hero text, even with a visible scrollbar.
const compact = matchMedia("(max-width: 759px)");
const layers = [canvas, fx];
let W,
  H,
  g,
  mobile,
  pixelRatio,
  scale,
  water,
  boat,
  sun,
  frame = 0,
  last = 0,
  clock = 0,
  visible = true;
let seed = 932,
  rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const pi = Math.PI,
  sin = Math.sin,
  cos = Math.cos;
function gradient(a, b, ...stops) {
  const grad = g.createLinearGradient(0, a, 0, b);
  stops.forEach(([p, c]) => grad.addColorStop(p, c));
  return grad;
}
function poly(pts, c) {
  g.fillStyle = c;
  g.beginPath();
  for (let [x, y] of pts) g.lineTo(x, y);
  g.closePath();
  g.fill();
}
function line(x, y, w, h, c) {
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
}
function disc(x, y, r, c) {
  g.fillStyle = c;
  g.beginPath();
  g.arc(x, y, r, 0, pi * 2);
  g.fill();
}
function haze(x, y, w, h, c) {
  g.save();
  g.translate(x, y);
  g.scale(w, h);
  const a = g.createRadialGradient(0, 0, 0, 0, 0, 1);
  a.addColorStop(0, c);
  a.addColorStop(1, c.slice(0, 7) + "00");
  disc(0, 0, 1, a);
  g.restore();
}
function pine(x, y, h, c) {
  const w = h * (0.09 + rnd() * 0.095);
  line(x - h * 0.012, y - h, h * 0.024, h, c);
  let p = [[x, y - h]];
  for (let k = 1; k <= 2; k++) {
    const side = k === 1 ? -1 : 1,
      pts = [];
    for (let i = 1; i <= 13; i++) {
      const r = i / 14,
        d = w * r * (0.6 + rnd() * 0.55);
      pts.push(
        [x + side * d, y - h + h * r],
        [x + side * d * 0.44, y - h + h * (r - 0.04)],
      );
    }
    p.push(...(side < 0 ? pts : pts.reverse()));
  }
  poly(p, c);
}
function ridge(nodes, base, col, rough = 1, trees = 0) {
  const edge = [];
  for (let i = 1; i < nodes.length; i++) {
    let [a, b] = nodes[i - 1],
      [x, y] = nodes[i];
    for (let u = a; u < x; u += 1.2) {
      let t = (u - a) / (x - a),
        v =
          b +
          (y - b) * t +
          rough *
            (sin(u * 0.084) +
              sin(u * 0.19) * 0.58 +
              sin(u * 0.58) * 0.28 +
              rnd() * 0.65);
      edge.push([u, v]);
    }
  }
  poly([...edge, [nodes.at(-1)[0], base], [nodes[0][0], base]], col);
  if (trees)
    for (const [x, y] of edge) {
      let h =
        trees *
        (0.1 + 0.9 * rnd() ** 2) *
        Math.min(1, Math.max(0, (base - y) / 50));
      pine(x, y + 3, h + 2, col);
    }
}
function peak(x, y, w, h, body, shadow, snow) {
  g.save();
  g.translate(x, y);
  g.scale(w / 400, h / 250);
  const contour = [
    [-226, 219],
    [-169, 161],
    [-139, 150],
    [-116, 122],
    [-87, 108],
    [-62, 69],
    [-47, 65],
    [-16, 22],
    [0, 0],
    [32, 33],
    [50, 41],
    [74, 78],
    [90, 81],
    [122, 126],
    [151, 141],
    [205, 205],
    [237, 250],
  ];
  ridge(contour, 260, body, 2.1);
  poly(
    [
      [0, 0],
      [32, 33],
      [50, 41],
      [74, 78],
      [90, 81],
      [122, 126],
      [151, 141],
      [205, 205],
      [237, 250],
      [115, 201],
      [39, 97],
      [59, 114],
      [8, 43],
      [-12, 52],
    ],
    shadow,
  );
  poly(
    [
      [0, 0],
      [-16, 22],
      [-47, 65],
      [-62, 69],
      [-87, 108],
      [-112, 122],
      [-71, 97],
      [-49, 78],
      [-62, 104],
      [-31, 66],
      [-39, 88],
      [-14, 43],
      [-1, 27],
      [20, 55],
      [13, 35],
      [39, 55],
      [36, 46],
      [75, 82],
      [49, 40],
      [32, 32],
    ],
    snow,
  );
  poly(
    [
      [-13, 22],
      [-15, 45],
      [-53, 85],
      [-29, 50],
    ],
    "#bdd6f0",
  );
  poly(
    [
      [0, 0],
      [49, 41],
      [71, 74],
      [35, 43],
      [45, 61],
      [8, 24],
    ],
    "#d6e8fa",
  );
  poly(
    [
      [-52, 96],
      [-92, 164],
      [-130, 195],
      [-104, 158],
    ],
    shadow + "6a",
  );
  poly(
    [
      [-17, 76],
      [-32, 131],
      [-77, 191],
      [-50, 134],
    ],
    shadow + "75",
  );
  g.restore();
}
function cloud(x, y, w) {
  g.save();
  g.translate(x, y);
  g.scale(w, w);
  g.fillStyle = "#ffffff82";
  g.beginPath();
  g.moveTo(-145, 0);
  g.quadraticCurveTo(-120, -4, -74, -6);
  g.quadraticCurveTo(-49, -22, -29, -14);
  g.bezierCurveTo(-13, -40, 24, -42, 43, -17);
  g.quadraticCurveTo(63, -21, 78, -7);
  g.lineTo(142, 0);
  g.fill();
  g.restore();
}
function paint() {
  seed = 1709;
  const rect = canvas.getBoundingClientRect(),
    px = Math.min(devicePixelRatio, 2);
  if (!rect.width || !rect.height) return;
  pixelRatio = px;
  W = rect.width;
  H = rect.height;
  const width = Math.round(W * px),
    height = Math.round(H * px);
  for (const layer of layers) {
    if (layer.width !== width) layer.width = width;
    if (layer.height !== height) layer.height = height;
    layer.getContext("2d").setTransform(px, 0, 0, px, 0, 0);
  }
  g = canvas.getContext("2d");
  if (mobile !== compact.matches) taps = [];
  mobile = compact.matches;
  const room =
    rect.bottom -
    document.querySelector(".hero .actions").getBoundingClientRect().bottom;
  scale = mobile
    ? Math.max(W / 1000, Math.min(W / 760, (room - W * 0.255 - 10) / 305))
    : Math.min(W / 1190, H / 560, Math.max(W / 1450, H / 910));
  water = H - (mobile ? W * 0.255 : Math.min(H * 0.295, scale * 228));
  sun = mobile ? W * 0.62 : W * 0.733;
  boat = mobile ? W * 0.5 : W * 0.684;
  branchScale = mobile ? W / 1050 : Math.min(W / 1390, H / 705);
  branchY = mobile
    ? H - room + 12
    : Math.max(113, (water - 273 * scale) * 0.43);
  if (night) water = paintNight(g, W, H, mobile, room);
  else paintDay();
  setupBranch();
  g = fx.getContext("2d");
  draw();
}
function paintDay() {
  line(
    0,
    0,
    W,
    H,
    gradient(0, water, [0, "#bfdefd"], [0.56, "#deefff"], [1, "#ffefd6"]),
  );
  g.save();
  g.translate(sun, water);
  g.scale(scale, scale);
  let L = -sun / scale - 5,
    R = (W - sun) / scale + 5;
  haze(0, -153, 370, 332, "#fff2c2");
  haze(0, -164, 205, 192, "#ffedb9");
  disc(0, -170, 63, "#fffdf3");
  cloud(-463, -197, 1.04);
  cloud(236, -248, 1.05);
  cloud(-124, -129, 0.65);
  cloud(338, -310, 0.53);
  cloud(-336, -315, 0.55);
  ridge(
    [
      [L, -116],
      [-483, -180],
      [-361, -117],
      [-264, -152],
      [-119, -75],
      [-67, -92],
      [6, -43],
      [131, -123],
      [243, -110],
      [R, -185],
    ],
    10,
    "#b3cde5",
    3,
  );
  peak(132, -210, 459, 255, "#94bbdf", "#7da6d2", "#fffbec");
  peak(-218, -260, 510, 290, "#a4c5e5", "#80aadd", "#fffdf6");
  peak(-400, -183, 369, 226, "#afcde9", "#8cb2d8", "#f5fbff");
  peak(309, -273, 450, 295, "#7aa7d3", "#6590bf", "#f5fbff");
  line(
    L,
    -200,
    R - L,
    210,
    gradient(-200, 0, [0, "#fff4df00"], [1, "#fff1dcb8"]),
  );
  ridge(
    [
      [L, -245],
      [-590, -144],
      [-470, -175],
      [-418, -139],
      [-349, -148],
      [-259, -94],
      [-183, -119],
      [-99, -53],
      [-56, -70],
      [0, -27],
      [130, -96],
      [178, -90],
      [260, -132],
      [R, -172],
    ],
    2,
    "#83afd6",
    3,
  );
  haze(0, -15, 400, 104, "#fff4dfc4");
  ridge(
    [
      [L, -202],
      [-470, -82],
      [-383, -106],
      [-296, -77],
      [-265, -79],
      [-151, -37],
      [-95, -30],
      [-13, -5],
      [39, -19],
      [97, -49],
      [138, -46],
      [223, -114],
      [R, -165],
    ],
    4,
    "#6497c4",
    1.8,
    9,
  );
  line(L, -80, R - L, 90, gradient(-80, 0, [0, "#d7eaff00"], [1, "#cee5f990"]));
  line(
    L,
    0,
    R - L,
    H,
    gradient(
      0,
      (H - water) / scale,
      [0, "#bcdeef"],
      [0.19, "#8dc6ef"],
      [0.7, "#4e9adb"],
      [1, "#367ccc"],
    ),
  );
  haze(0, 35, 202, 189, "#fff2cbc0");
  for (let i = 0; i < 1550; i++) {
    const d = (rnd() * (H - water)) / scale;
    line(
      L + rnd() * (R - L),
      d,
      rnd() * (16 + d * 0.28),
      rnd() * 1.7,
      rnd() > 0.45 ? "#ffffff49" : "#1c5fa52a",
    );
  }
  for (let i = 0; i < 152; i++) {
    const y = rnd() ** 1.8 * 196;
    line(
      (rnd() + rnd() - 1) * (52 + y * 0.5) - 10,
      y,
      3 + rnd() * (12 + y * 0.16),
      0.5 + rnd() * 2,
      "#fffad3bd",
    );
  }
  ridge(
    [
      [L, -232],
      [-594, -154],
      [-513, -130],
      [-438, -133],
      [-339, -84],
      [-266, -60],
      [-195, -23],
      [-152, -13],
      [-115, 10],
    ],
    12,
    "#437cad",
    1.6,
    22,
  );
  ridge(
    [
      [31, 16],
      [82, -4],
      [138, -49],
      [185, -57],
      [288, -113],
      [R, -146],
    ],
    17,
    "#326799",
    1.5,
    31,
  );
  poly(
    [
      [44, 17],
      [R, 17],
      [R, 84],
      [212, 60],
      [264, 54],
      [141, 41],
      [195, 36],
    ],
    "#2a659447",
  );
  ridge(
    [
      [95, 61],
      [174, 39],
      [236, 11],
      [269, -18],
      [347, -57],
      [R, -83],
    ],
    62,
    "#1c4879",
    1.8,
    56,
  );
  poly(
    [
      [110, 62],
      [R, 62],
      [R, 144],
      [195, 97],
      [306, 90],
    ],
    "#1b477a62",
  );
  const q = (H - water) / scale;
  ridge(
    [
      [R - 196, q + 5],
      [R - 118, q * 0.69],
      [R - 62, q * 0.5],
      [R + 2, q * 0.36],
    ],
    q + 8,
    "#103560",
    1.5,
    98,
  );
  for (let i = 0; i < 18; i++) {
    let x = rnd() * 103;
    pine(
      R - x,
      q * 0.52 + x * 0.7,
      (1 - x / 154) * (70 + rnd() * 139),
      "#103560",
    );
  }
  g.restore();
  if (!mobile) {
    const fog = g.createLinearGradient(0, 0, W * 0.65, 0);
    fog.addColorStop(0, "#edf6ff");
    fog.addColorStop(0.53, "#eaf5fffa");
    fog.addColorStop(0.72, "#eaf5ffe4");
    fog.addColorStop(1, "#eaf5ff00");
    line(0, 0, W, H, fog);
  } else
    line(
      0,
      0,
      W,
      water,
      gradient(
        0,
        water,
        [0, "#e7f4ff"],
        [0.57, "#e7f4ff"],
        [0.91, "#e7f4ff00"],
      ),
    );
}
// Paint the sprig once. Its origin is the edge of the frame, just below the header.
let branchY, branchScale;
const blossomPetal = new Path2D(
  "M0 1C-5 -2 -7 -12 -1.6 -11.8L0 -10L1.5 -12C7 -12 5 -2 0 1Z",
);
function sakura(x, y, size, angle) {
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  g.scale(size, size * (0.54 + rnd() * 0.46));
  const color = gradient(
    -12,
    0,
    [0, rnd() > 0.45 ? "#fff9f9" : "#ffd6e2"],
    [0.58, "#ffbfd2"],
    [1, "#e56890"],
  );
  g.strokeStyle = "#ea8da75c";
  g.lineWidth = 0.55;
  for (let i = 0; i < 5; i++) {
    g.rotate(pi * 0.4);
    g.fillStyle = color;
    g.fill(blossomPetal);
    g.stroke(blossomPetal);
  }
  disc(0, 0, 2.1, "#d95d82");
  for (let n = 0; n < 8; n++) {
    g.rotate(pi / 4);
    disc(0, -2.4 - rnd() * 1.7, 0.64, "#ffe7a7");
  }
  g.restore();
}
const sprays = [
  [3, 20, 1.28],
  [21, 47, 1.18],
  [30, 89, 1.07],
  [45, 31, 1.1],
  [69, 15, 0.93],
  [84, 0, 0.7],
  [112, 15, 0.78],
  [95, 52, 1.12],
  [74, 79, 0.92],
  [96, 110, 0.78],
  [128, 93, 0.7],
  [145, 80, 0.92],
  [158, 99, 0.63],
  [170, 51, 1.04],
  [197, 35, 0.66],
  [212, 68, 0.97],
  [227, 94, 0.6],
  [245, 65, 0.66],
  [274, 65, 0.46],
  [8, 89, 0.85],
];
function springBranch() {
  g.save();

  seed = 154;
  g.fillStyle = "#394369";
  g.fill(
    new Path2D(
      "M-12 -13 Q25 4 52 29 L109 49 Q138 50 172 64 L224 67 L256 67 L217 71 L174 70 Q144 60 108 57 L62 45 L82 77 L104 92 L79 81 L52 44 L24 36 L-12 17Z",
    ),
  );
  g.fillStyle = "#6e5972";
  g.fill(new Path2D("M-6 -5 L54 32 L113 53 L52 37Z"));
  const twigs = [
    [14, 22, 47, 54, 31, 104, 3],
    [30, 30, 89, 8, 121, 15, 3],
    [89, 51, 134, 59, 158, 99, 3],
    [145, 62, 165, 48, 193, 35, 2.5],
    [165, 65, 191, 85, 228, 93, 2],
    [211, 68, 256, 57, 286, 67, 1.6],
    [70, 62, 70, 94, 96, 116, 2],
    [52, 24, 80, 23, 84, -1, 1.5],
    [24, 66, 21, 76, 6, 84, 2],
    [118, 61, 138, 84, 128, 105, 1.4],
  ];
  for (const [x, y, a, b, u, v, thickness] of twigs) {
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(a, b, u, v);
    g.lineWidth = thickness;
    g.strokeStyle = "#554463";
    g.stroke();
  }
  for (const [x, y, s] of sprays) {
    for (let i = 0; i < 3; i++) {
      g.save();
      g.translate(x, y);
      g.rotate(rnd() * pi * 2);
      g.scale(s, s);
      g.fillStyle = rnd() > 0.5 ? "#8b7b89" : "#60788c";
      g.fill(new Path2D("M2 0Q15 -7 25 3Q13 7 2 0"));
      ellipse(22, 3, 4, 2.5, "#dc7a99");
      g.restore();
    }
    for (let i = 0; i < (mobile ? 4 : 7); i++) {
      const a = i * 2.4;
      sakura(
        x + 19 * s * cos(a),
        y + 14 * s * sin(a),
        s * (0.38 + rnd() * 0.47),
        a,
      );
    }
    sakura(x, y, s * (mobile ? 1.46 : 1.2), rnd() * pi);
    sakura(x + 12 * s, y + 7 * s, 0.76 * s, -0.4);
  }
  g.restore();
}
const clamp = (v) => Math.max(0, Math.min(1, v));
// The same local coordinates drive the branch, its grab area and the
// flowers that release petals. The trunk stays rooted at the frame edge.
const branch = document.querySelector("#branch");
const bough = branch.querySelector("canvas");
const originX = 40,
  originY = 36;
let hold = null,
  bend = 0,
  reach = 0,
  bendSpeed = 0,
  reachSpeed = 0;
const shower = [];
const limit = (v, m) => Math.max(-m, Math.min(m, v));
function branchAxes() {
  const a = cos(bend) * (1 + reach),
    b = sin(bend) * (1 + reach),
    c = -sin(bend) + reach,
    d = cos(bend);
  return { a, b, c, d };
}
function poseBranch() {
  const { a, b, c, d } = branchAxes();
  const direction = document.dir === "rtl" ? 1 : -1;
  const edge = direction === 1 ? 0 : W;
  const sx = branchScale * direction,
    sy = branchScale;
  branch.style.transform = `matrix(${a * sx},${b * sy},${c * sx},${d * sy},${edge - (originX * a + originY * c) * sx},${branchY - (originX * b + originY * d) * sy})`;
}
function setupBranch() {
  bend = reach = bendSpeed = reachSpeed = 0;
  shower.length = 0;
  syncBranch();
  const px = Math.max(1, 1.65 * pixelRatio * branchScale);
  bough.width = Math.ceil(348 * px);
  bough.height = Math.ceil(192 * px);
  g = bough.getContext("2d");
  g.setTransform(bough.width / 348, 0, 0, bough.height / 192, 0, 0);
  g.translate(originX, originY);
  springBranch();
}
function syncBranch() {
  if (hold && branch.hasPointerCapture(hold.id))
    branch.releasePointerCapture(hold.id);
  hold = null;
  branch.disabled = window.paused;
  branch.ariaLabel = branch.title =
    document.dir === "rtl"
      ? "شاخه رو بگیر و تکون بده"
      : "Drag or tap to shake the blossoms";
  if (branchScale) poseBranch();
}
function shed(count, vx, vy) {
  const { a, b, c, d } = branchAxes();
  const n = Math.min(count, (mobile ? 64 : 92) - shower.length);
  for (let i = 0; i < n; i++) {
    const [x, y, size] =
      sprays[1 + Math.floor(Math.random() * (sprays.length - 2))];
    const u = x + (Math.random() - 0.5) * size * 25,
      v = y + (Math.random() - 0.5) * size * 18;
    const startX = W - branchScale * (a * u + c * v);
    const startY = branchY + branchScale * (b * u + d * v);
    const endX =
      W * (mobile ? 0.14 + Math.random() * 0.56 : 0.49 + Math.random() * 0.335);
    const depth =
      Math.abs(endX - boat) < 70 * scale
        ? 0.68 + Math.random() * 0.22
        : 0.23 + Math.random() * 0.63;
    shower.push({
      startX,
      startY,
      endX,
      endY: water + (H - water) * depth,
      birth: clock,
      duration: 2.4 + Math.random() * 2.9,
      vx: branchScale * (limit(vx * 0.16, 165) + (Math.random() - 0.55) * 215),
      vy: branchScale * (limit(vy * 0.15, 115) - Math.random() * 140),
      phase: Math.random() * 2 * pi,
      size: branchScale * (0.72 + Math.random() * 0.7),
    });
  }
}
function shakenPetals(t) {
  for (let i = shower.length - 1; i >= 0; i--) {
    const p = shower[i],
      age = t - p.birth,
      landed = age - p.duration;
    if (landed > 1.65) {
      shower.splice(i, 1);
      continue;
    }
    const u = clamp(age / p.duration);
    const gust = age * Math.exp(-age * 2.9) * (1 - u);
    const wave = sin(pi * u);
    const x =
      p.startX +
      (p.endX - p.startX) * u +
      p.vx * gust +
      wave *
        branchScale *
        (28 * sin(age * 3 + p.phase) + 9 * sin(age * 5 + p.phase));
    const y =
      p.startY +
      (p.endY - p.startY) * u * (0.42 + 0.58 * u) +
      p.vy * gust +
      wave * branchScale * 7 * sin(age * 4 + p.phase);
    drawPetal(
      x,
      y,
      p.size,
      p.phase,
      age,
      landed > 0,
      clamp(1.65 - landed),
      landed / 1.5,
    );
  }
}
branch.addEventListener("pointerdown", (e) => {
  if (hold || window.paused || e.button !== 0 || !e.isPrimary) return;
  branch.setPointerCapture(e.pointerId);
  hold = {
    id: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    at: e.timeStamp,
    bend: 0.35 * Math.atanh(limit(bend / 0.35, 0.99)),
    reach: 0.14 * Math.atanh(limit(reach / 0.14, 0.99)),
    travel: 0,
    budget: 0,
  };
  bendSpeed = reachSpeed = 0;
});
branch.addEventListener("pointermove", (e) => {
  if (hold?.id !== e.pointerId) return;
  const dx = (e.clientX - hold.x) / branchScale,
    dy = (e.clientY - hold.y) / branchScale;
  const dt = Math.max(0.008, (e.timeStamp - hold.at) / 1000);
  const distance = Math.hypot(dx, dy);
  const inward = document.dir === "rtl" ? dx : -dx;
  const lastBend = bend,
    lastReach = reach;
  // Limit travel progressively so a long pull can't lift the twig over the toolbar.
  hold.bend = limit(hold.bend + (dy - inward * 0.24) / 174, 0.52);
  hold.reach = limit(hold.reach + inward / 245, 0.2);
  bend = 0.35 * Math.tanh(hold.bend / 0.35);
  reach = 0.14 * Math.tanh(hold.reach / 0.14);
  bendSpeed = limit((bend - lastBend) / dt, 2.4);
  reachSpeed = limit((reach - lastReach) / dt, 1);
  poseBranch();
  hold.x = e.clientX;
  hold.y = e.clientY;
  hold.at = e.timeStamp;
  hold.travel += distance;
  hold.budget += distance * (0.026 + 0.11 * clamp(distance / dt / 900));
  const count = Math.floor(hold.budget);
  if (count) shed(count, -inward / dt, dy / dt);
  hold.budget -= count;
});
function letGo(e) {
  if (e.pointerId !== hold?.id) return;
  if (e.timeStamp - hold.at > 70) bendSpeed = reachSpeed = 0;
  if (e.type === "pointerup") {
    if (hold.travel < 7) nudge();
    else shed(Math.ceil(12 * Math.abs(bend) + 18 * Math.abs(reach)), 0, 0);
  }
  hold = null;
}
for (const type of ["pointerup", "pointercancel", "lostpointercapture"])
  branch.addEventListener(type, letGo);
function nudge() {
  bendSpeed = 1.65;
  shed(6, 0, 0);
}
branch.addEventListener("click", (e) => {
  if (e.detail === 0 && !window.paused) nudge();
});
function settleBranch(dt) {
  if (hold || !(bend || reach || bendSpeed || reachSpeed)) return;
  // Unit-mass damped spring, integrated in small steps even on slow displays.
  while (dt > 0) {
    const h = Math.min(dt, 1 / 120);
    bendSpeed -= (100 * bend + 10 * bendSpeed) * h;
    reachSpeed -= (100 * reach + 10 * reachSpeed) * h;
    bend += bendSpeed * h;
    reach += reachSpeed * h;
    dt -= h;
  }
  if (
    Math.abs(bend) +
      Math.abs(reach) +
      Math.abs(bendSpeed) +
      Math.abs(reachSpeed) <
    0.002
  )
    bend = reach = bendSpeed = reachSpeed = 0;
  poseBranch();
}
bough.addEventListener("contextrestored", restoreScene);
window.addEventListener("motionchange", () => {
  syncBranch();
  if (g) draw();
});

function ripple(x, y, size, progress) {
  if (progress <= 0 || progress >= 1) return;
  g.save();
  g.translate(x, y);
  g.globalAlpha *= Math.sin(pi * Math.sqrt(progress));
  const r = size * (0.1 + 0.9 * progress);
  for (const d of [0, 1.5]) {
    g.beginPath();
    g.ellipse(0, d, r, r * 0.18, 0, 0, 2 * pi);
    g.lineWidth = d ? 1 : 1.35;
    g.strokeStyle = d ? "#205c943d" : "#fffce4e0";
    g.stroke();
  }
  g.restore();
}
// The wind drops each petal onto the same spot where its ripple begins.
function fallingPetals(t) {
  for (let i = 0; i < 10; i++) {
    const phase = i * 2.39996,
      u = (i * 0.382 + t / (11 + 3 * sin(phase))) % 1;
    const fall = Math.min(u / 0.76, 1);
    const startX = W - (52 + phase * 8) * branchScale;
    const startY = branchY + (58 + 24 * sin(phase)) * branchScale;
    const endX =
      W * (mobile ? 0.39 + 0.31 * cos(phase) : 0.664 + 0.146 * cos(phase));
    const nearBoat = Math.abs(endX - boat) < 86 * scale;
    const endY =
      water +
      (H - water) *
        (nearBoat ? 0.75 + 0.12 * sin(phase) : 0.58 + 0.27 * sin(phase));
    const x =
      startX +
      (endX - startX) * fall +
      sin(fall * pi) * sin(phase + t * 1.38) * scale * 50;
    const y = startY + (endY - startY) * fall;
    const size = scale * (0.93 + 0.37 * cos(phase));
    const afloat = u > 0.76;
    drawPetal(
      x,
      y,
      size,
      phase,
      t,
      afloat,
      0.89 * clamp(u * 10) * clamp((1 - u) * 7),
      (u - 0.76) / 0.19,
    );
  }
}
function drawPetal(x, y, size, phase, t, afloat, opacity, progress) {
  g.save();
  g.globalAlpha = opacity;
  if (afloat) ripple(x, y, Math.min(scale, size) * 43, progress);
  g.translate(x, y);
  if (afloat) {
    g.scale(size, size * 0.34);
    g.rotate(1.09 + 0.1 * sin(t));
  } else {
    g.rotate(0.8 + sin(t * 1.72 + phase) * 1.3);
    g.scale(size * (0.22 + 0.78 * Math.abs(cos(t * 1.98 + phase))), size);
  }
  g.fillStyle = gradient(
    -12,
    1,
    [0, "#fff4ef"],
    [0.58, "#ffb4c8"],
    [1, "#ed83a8"],
  );
  g.fill(blossomPetal);
  g.restore();
}

// Each group is anchored to the water. Depth controls scale and ripple speed.
// Horizontal position, depth, size, phase, petal tint, leaf direction.
const lakeGarden = [
  [0.57, 0.3, 0.44, 2.2, 0, -1],
  [0.799, 0.445, 0.54, 4.8, 1, 1],
  [0.488, 0.615, 0.72, 0.8, 1, -1],
  [0.827, 0.723, 0.6, 2.9, 0, 1],
  [0.768, 0.795, 0.97, 5.3, 1, -1],
  [0.557, 0.856, 1.07, 1.4, 0, 1],
];
const narrowGarden = [
  [0.23, 0.35, 0.56, 1, 0, -1],
  [0.674, 0.435, 0.56, 3.2, 1, 1],
  [0.116, 0.7, 0.73, 4.8, 1, 1],
  [0.675, 0.808, 0.89, 0.3, 0, -1],
  [0.329, 0.85, 1, 2.8, 1, -1],
];
function ellipse(x, y, rx, ry, color) {
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, 2 * pi);
  g.fillStyle = color;
  g.fill();
}
function pad(x, y, r, turn) {
  g.save();
  g.translate(x, y);
  g.scale(r, r * 0.205);
  g.rotate(turn);
  g.beginPath();
  g.moveTo(0.04, 0);
  g.arc(0, 0, 1, 0.21, 2 * pi - 0.21);
  g.closePath();
  g.fillStyle = gradient(
    -1,
    1,
    [0, "#85c9b9"],
    [0.58, "#428c90"],
    [1, "#286379"],
  );
  g.fill();
  g.lineWidth = 0.043;
  g.strokeStyle = "#c5e9d680";
  g.stroke();
  for (let i = 1; i < 8; i++) {
    const a = (i * pi) / 4;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(0.9 * cos(a), 0.9 * sin(a));
    g.strokeStyle = "#cbf1da50";
    g.stroke();
  }
  g.restore();
}
const petal = new Path2D("M0 0 C-15 -6 -9 -20 0 -33 C4 -24 19 -8 0 0Z");
const petalFold = new Path2D("M0 0 Q7 -11 0 -33 Q19 -9 0 0Z");
// The outer petals wrap around a pointed bud, hiding the golden center.
const bud = new Path2D("M0 0 C-17 -4 -12 -22 0 -36 C12 -22 17 -4 0 0Z");
const budFold = new Path2D("M0 0 C-15 -4 -13 -18 -6 -27 C-6 -15 12 -11 0 0Z");
const sepal = new Path2D(
  "M0 1 Q-10 -1 -11 -12 Q-6 -6 0 -4 Q6 -6 11 -12 Q10 -1 0 1Z",
);
function closedBud(pink) {
  g.fillStyle = gradient(
    -36,
    0,
    [0, "#fff8ff"],
    [0.42, pink ? "#ffb9d1" : "#d9e3ff"],
    [1, pink ? "#bd558d" : "#7f91dc"],
  );
  g.fill(bud);
  g.strokeStyle = pink ? "#ffe4f2" : "#fcfaff";
  g.lineWidth = 0.9;
  g.stroke(bud);
  for (const side of [-1, 1]) {
    g.save();
    g.scale(side, 1);
    g.fillStyle = side < 0 ? "#ffffff66" : "#ffffff38";
    g.fill(budFold);
    g.stroke(budFold);
    g.restore();
  }
  g.fillStyle = "#69afa4";
  g.fill(sepal);
}
function bloom(t, pink, open) {
  const wrap = clamp(1 - open * 3);
  if (wrap === 1) return closedBud(pink);
  g.save();
  g.globalAlpha *= 1 - wrap;
  const light = pink ? "#fff1f6" : "#fffef9",
    mid = pink ? "#ffbbd1" : "#ecedff",
    shade = pink ? "#e374a5" : "#a8b7ef";
  const wash = gradient(-33, 0, [0, light], [0.46, mid], [1, shade]);
  function petalAt(angle, length, width) {
    g.save();
    g.rotate(angle * (0.18 + 0.82 * open));
    g.scale(width, length);
    g.fillStyle = wash;
    g.fill(petal);
    g.fillStyle = "#ffffff8a";
    g.fill(petalFold);
    g.lineWidth = 0.65;
    g.strokeStyle = light;
    g.stroke(petal);
    g.restore();
  }
  const sway = 0.028 * sin(t);
  petalAt(sway, 1, 1);
  for (const side of [-1, 1]) {
    petalAt(side * (0.61 + sway), 0.97, 0.94);
    petalAt(side * (1.12 + sway), 1, 0.86);
    petalAt(side * (0.345 + sway), 0.78, 0.85);
  }
  if (open > 0.35) {
    g.save();
    g.globalAlpha *= clamp((open - 0.35) * 3);
    ellipse(0, -10, 7, 4, "#e89838");
    ellipse(0, -11, 6, 2.4, "#ffdf72");
    g.restore();
  }
  for (const side of [-1, 1]) {
    petalAt(side * (1.41 + sway), 0.91, 0.73);
    petalAt(side * (0.97 + sway), 0.57, 0.79);
  }
  petalAt(0.04, 0.31, 0.7);
  g.restore();
  if (wrap > 0) {
    g.save();
    g.globalAlpha *= wrap;
    closedBud(pink);
    g.restore();
  }
}
const eveningGarden = [
  [0.315, 0.46, 0.68, 0.8, 0, 1],
  [0.225, 0.86, 1.12, 3.2, 1, -1],
  [0.575, 0.72, 0.87, 4.8, 1, -1],
  [0.74, 0.91, 1.04, 2.8, 0, 1],
];
function garden() {
  if (night) return eveningGarden;
  return mobile ? narrowGarden : lakeGarden;
}
function lotuses(t) {
  const surface = H - water;
  const unit = Math.min(mobile ? W / 675 : W / 1400, surface / 180);
  for (const [x, depth, size, phase, tint, side] of garden()) {
    const wave = t * (1.12 + depth * 0.4) + phase;
    const k = unit * size;
    g.save();
    g.translate(
      W * (night ? nightX(x) : x) + k * 3.2 * sin(t * 0.56 + phase),
      water + depth * surface + k * 1.35 * sin(wave),
    );
    g.scale(k, k);
    // Broken bands of reflected color, bounded to the surface below each flower.
    for (let i = 0; i < 6; i++) {
      const sway = sin(wave * 1.9 + i * 1.6);
      ellipse(
        4 * sway,
        9 + i * 3.4,
        (21 - i * 3 + sway * 2) * (0.45 + 0.55 * bloomProgress),
        1.1,
        tint ? "#ffbdd96b" : "#fff9f588",
      );
    }
    const cycle = (t * 0.28 + phase) % 1;
    g.beginPath();
    g.ellipse(0, 2, 46 + cycle * 34, 8 + cycle * 8, 0, 0, pi * 2);
    g.strokeStyle = "rgba(239,251,255," + 0.78 * sin(pi * cycle) + ")";
    g.lineWidth = 1.35;
    g.stroke();
    ellipse(0, 4, 43, 6, "#17446a63");
    pad(side * 38, -2, 18, -0.6 + phase);
    pad(-side * 9, 2, 34, side === 1 ? 2.45 : 0.67);
    pad(side * 18, 5, 21, 0.92 + phase);
    g.rotate(0.034 * sin(wave));
    bloom(wave, tint, bloomProgress * (0.957 + 0.043 * sin(0.67 * wave)));
    g.restore();
  }
}

// Coordinates are fractions of the lake, so taps also follow the mirrored Persian layout.
let taps = [];
const hero = canvas.closest(".hero");
hero.addEventListener("click", (event) => {
  if (window.paused || event.target.closest("button,a")) return;
  const rect = canvas.getBoundingClientRect();
  const x =
    (document.dir === "rtl"
      ? rect.right - event.clientX
      : event.clientX - rect.left) / rect.width;
  const depth = (event.clientY - rect.top - water) / (H - water);
  const start = night
    ? nightX(depth < 0.35 ? 0.36 : 0.19)
    : mobile
      ? 0.035
      : 0.422;
  const shore = night
    ? nightX(depth < 0.4 ? 0.64 : 0.78)
    : mobile
      ? 0.83 - depth * 0.12
      : 0.91 - depth * 0.065;
  if (depth < 0.12 || depth > 0.97 || x < start || x > shore) return;

  const blocked =
    garden().some(
      ([a, b]) =>
        Math.abs((night ? nightX(a) : a) - x) * W < 48 * scale &&
        Math.abs(b - depth) * (H - water) < 30 * scale,
    ) ||
    (!night && Math.abs(x * W - boat) < 68 * scale && depth < 0.6);
  taps = taps
    .filter(
      (tap) =>
        Math.abs(tap.x - x) * W > 40 * scale ||
        Math.abs(tap.depth - depth) * (H - water) > 20 * scale,
    )
    .slice(-4);
  taps.push({ x, depth, birth: clock, flower: !blocked });
});
function touchWater(t) {
  taps = taps.filter((tap) => t - tap.birth < 7);
  for (const { x, depth, birth, flower } of taps) {
    const age = t - birth;
    const k = scale * (0.55 + depth * 0.52);
    g.save();
    g.translate(x * W, water + depth * (H - water));
    ripple(0, 0, 115 * k, age / 2);
    ripple(0, 0, 94 * k, (age - 0.21) / 1.9);
    if (flower && age > 0.08) {
      const growth = 1 - Math.pow(1 - clamp((age - 0.08) / 1.24), 3);
      g.globalAlpha = clamp(7 - age) * clamp(growth * 4);
      g.scale(k * growth, k * growth);
      ellipse(0, 4, 39, 7, "#22577955");
      pad(-9, 2, 30, 2.71);
      pad(20, 5, 21, 0.78);
      g.rotate(0.036 * sin(t * 1.6));
      bloom(age, true, growth * bloomProgress);
    }
    g.restore();
  }
}

function draw() {
  if (window.paused || !visible) bloomProgress = night ? 0 : 1;
  let t = clock;
  g.clearRect(0, 0, W, H);
  if (night) drawNight(g, t);
  fallingPetals(t);
  shakenPetals(t);
  if (!night) dayMotion(t);
  touchWater(t);
  lotuses(t);
}
function dayMotion(t) {
  g.save();
  g.translate(sun, water);
  g.scale(scale, scale);
  for (let i = 1; i < 72; i++) {
    let j = i * 7.83,
      y = 4 + ((i * 29) % 148);
    g.globalAlpha = 0.48 + 0.45 * sin(t * 1.9 + j);
    line(
      sin(j * 5) * (y / 2 + 49) + 8 * sin(t + j),
      y,
      3 + 14 * sin(j) ** 2,
      1.8,
      "#fffde8",
    );
  }
  // Small points of sunlight come and go along the reflection.
  for (let i = 0; i < 14; i++) {
    const v = i * 13.9;
    const light = Math.max(0, sin(v + t * (1.15 + 0.33 * cos(i)))) ** 7;
    if (light < 0.045) continue;
    g.globalAlpha = light;
    const x = sin(v) * 67 + sin(t + i) * 4,
      y = 28 + ((i * 53) % 126);
    haze(x, y, 16, 11, "#fff6bbcc");
    ellipse(x, y, 7, 1, "#fffef1");
    ellipse(x, y, 0.9, 4, "#fffef9");
  }
  g.globalAlpha = 1;
  for (let [x, y, size] of [
    [-90, -300, 1],
    [-56, -327, 0.6],
    [-113, -325, 0.48],
    [76, -215, 0.52],
    [102, -235, 0.36],
  ]) {
    g.save();
    g.translate(
      x + sin(t * 0.19 + x) * 15,
      y + sin(t * 0.49 + x) * 5 + (mobile ? 37 : 0),
    );
    g.scale(size, size);
    let b = -6 + sin(t * 2.7 + x) * 4;
    g.beginPath();
    g.moveTo(-13, b);
    g.quadraticCurveTo(-6, -6, 0, 1);
    g.quadraticCurveTo(6, -6, 13, b);
    g.strokeStyle = "#325984";
    g.lineCap = "round";
    g.lineWidth = 2.15;
    g.stroke();
    g.restore();
  }
  g.translate(
    (boat - sun) / scale + sin(t * 0.24) * 21,
    78 + sin(t * 1.4) * 1.6,
  );
  for (let i = 0; i < 18; i++)
    line(
      -23 + sin(t * 2 + i) * 6 + i,
      9 + i * 3,
      48 - i * 2,
      1.9,
      i % 2 ? "#ffffff89" : "#164b8555",
    );
  for (let i = 0; i < 2; i++) {
    const u = (t * 0.46 + i * 0.5) % 1;
    g.save();
    g.globalAlpha = 0.68 * sin(pi * u);
    g.strokeStyle = "#f5fbff";
    g.lineWidth = 1.35;
    g.beginPath();
    g.ellipse(0, 4, 36 + u * 41, 3 + u * 7, 0, -0.32, pi + 0.32);
    g.stroke();
    g.restore();
  }
  g.rotate(0.028 * sin(t * 1.4));
  poly(
    [
      [-42, -6],
      [43, -6],
      [32, 5],
      [-31, 5],
    ],
    "#163863",
  );
  line(-1.5, -92, 2.5, 87, "#173c66");
  poly(
    [
      [-5, -86],
      [-6, -11],
      [-39, -11],
    ],
    "#fffffc",
  );
  poly(
    [
      [3, -77],
      [34, -12],
      [3, -12],
    ],
    "#fff0c8",
  );
  poly(
    [
      [1, -92],
      [9, -91 + sin(t * 3)],
      [19, -88 + 1.7 * sin(t * 3 - 1)],
      [9, -86 + sin(t * 3)],
      [1, -84],
    ],
    "#e2764d",
  );
  line(-42, -6, 85, 2, "#fff");
  g.restore();
}
function animate(now) {
  if (!g || !visible || document.hidden || window.paused) {
    frame = 0;
    return;
  }
  if (pixelRatio !== Math.min(devicePixelRatio, 2)) paint();
  if (
    now - last >
    (hold || bend || reach || bendSpeed || reachSpeed ? 12 : 32)
  ) {
    const dt = Math.min(0.06, (now - last) / 1000);
    settleBranch(dt);
    bloomProgress = clamp(bloomProgress + dt * (night ? -1.4 : 0.85));
    clock += dt;
    last = now;
    draw();
  }
  frame = requestAnimationFrame(animate);
}
function play() {
  if (!frame) frame = requestAnimationFrame(animate);
}
// Restoration clears both pixels and transforms without changing CSS size.
// Rebuild the static landscape and the current frame together, even on pause.
function restoreScene() {
  paint();
  play();
}
for (const layer of layers) {
  layer.addEventListener("contextrestored", restoreScene);
}
new ResizeObserver(restoreScene).observe(canvas);
compact.addEventListener("change", restoreScene);
// Moving between displays can change pixel density without a layout resize.
function watchDensity() {
  const density = matchMedia(`(resolution: ${devicePixelRatio}dppx)`);
  density.addEventListener(
    "change",
    () => {
      watchDensity();
      restoreScene();
    },
    { once: true },
  );
}
watchDensity();
window.addEventListener("pageshow", (event) => {
  if (event.persisted) restoreScene();
});
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  play();
}).observe(canvas);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) restoreScene();
});
window.addEventListener("motionchange", play);
window.addEventListener("themechange", () => {
  night = document.documentElement.dataset.theme === "dark";
  taps = [];
  restoreScene();
});
