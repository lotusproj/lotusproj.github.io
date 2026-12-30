// The last view of the lake sits below the gallery. The shoreline is drawn
// once per resize, with a transparent second canvas for stars and lanterns.
const sky = document.querySelector("#nightSky"),
  lights = document.querySelector("#lights");
const area = document.querySelector("#workspace");
const pi = Math.PI;
let ctx,
  w,
  h,
  scale,
  shore,
  moon,
  seed,
  stars,
  visible = false,
  frame = 0,
  last = 0,
  t = 0;
function random() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}
function rect(x, y, width, height, fill) {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, width, height);
}
function band(y, to, stops) {
  const grad = ctx.createLinearGradient(0, y, 0, to);
  for (const [at, color] of stops) grad.addColorStop(at, color);
  rect(0, y, w, to - y, grad);
}
function glow(x, y, rx, ry, c) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(rx, ry);
  const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  grad.addColorStop(0, c);
  grad.addColorStop(1, c.slice(0, 7) + "00");
  rect(-1, -1, 2, 2, grad);
  ctx.restore();
}
function polygon(points, color) {
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x, y);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}
function tree(x, y, height, color) {
  const r = height * 0.18;
  rect(x - r * 0.08, y - height, r * 0.16, height, color);
  for (let i = 0; i < 6; i++) {
    const a = y - height + i * height * 0.115,
      spread = (0.31 + i * 0.14) * r;
    polygon(
      [
        [x, a],
        [x + spread, a + height * 0.31],
        [x, a + height * 0.268],
        [x - spread, a + height * 0.31],
      ],
      color,
    );
  }
}
function ridge(nodes, color, base, trees = 0) {
  const edge = [];
  for (let i = 1; i < nodes.length; i++) {
    const [a, b] = nodes[i - 1],
      [u, v] = nodes[i];
    for (let x = a; x < u; x += 1.35) {
      const y =
        b +
        ((v - b) * (x - a)) / (u - a) +
        scale *
          (2 * Math.sin(x * 0.059) + 1.2 * Math.sin(x * 0.19) + random() * 1.7);
      edge.push([x, y]);
      if (trees && random() < 0.63)
        tree(
          x,
          y + 3,
          scale * trees * (0.16 + random() ** 3) * Math.min(1, (base - y) / 14),
          color,
        );
    }
  }
  polygon([...edge, [nodes.at(-1)[0], base], [nodes[0][0], base]], color);
}
function pagoda(x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  const ink = "#0a2142";
  rect(-1, -139, 2, 39, ink);
  for (let i = 0; i < 5; i++)
    rect(-2 - i * 0.54, -132 + 4 * i, 4 + i * 1.08, 1.7, ink);
  for (let i = 0; i < 4; i++) {
    const radius = 45 - i * 5.2,
      top = -20 - 24 * i;
    rect(-radius * 0.57, top, radius * 1.14, 25, ink);
    for (let j = -2; j <= 2; j++) {
      const u = j * radius * 0.2;
      rect(u - 2.6, top + 7, 5.2, 9, i % 2 || j % 2 ? "#ffcd93" : "#ee906a");
      rect(u - 0.48, top + 7, 1, 9, ink);
    }
    ctx.beginPath();
    ctx.moveTo(-radius, top - 5);
    ctx.quadraticCurveTo(-radius * 0.56, top + 4, 0, top - (i === 3 ? 22 : 14));
    ctx.quadraticCurveTo(radius * 0.55, top + 4, radius, top - 5);
    ctx.lineTo(radius * 0.81, top + 3);
    ctx.lineTo(0, top + 5);
    ctx.lineTo(-radius * 0.81, top + 3);
    ctx.closePath();
    ctx.fillStyle = ink;
    ctx.fill();
    rect(-radius * 0.72, top + 4, radius * 1.44, 1, "#e99c72");
  }
  ctx.restore();
}
function paint() {
  w = area.clientWidth;
  h = area.clientHeight;
  if (!w || !h) return;
  const small = matchMedia("(max-width: 759px)").matches;
  const dpr = Math.min(devicePixelRatio, 2, Math.sqrt(4e6 / (w * h)));
  for (const layer of [sky, lights]) {
    layer.width = Math.round(w * dpr);
    layer.height = Math.round(h * dpr);
    layer.getContext("2d").setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  ctx = sky.getContext("2d");
  const compact = matchMedia("(max-height: 780px)").matches;
  scale = small
    ? Math.min(compact ? 0.73 : 0.94, w / 570 + 0.12)
    : Math.min(1.38, Math.max(0.84, w / 1450));
  seed = 5927;
  const s = scale;
  shore = h - 95 * s;
  moon = w * (small ? 0.53 : 0.43);
  const y = shore - 85 * s;
  band(0, shore, [
    [0, "#081d42"],
    [0.56, "#173e7a"],
    [0.78, "#3764a8"],
    [0.92, "#a18bbb"],
    [1, "#ffbead"],
  ]);
  glow(moon, y + 82 * s, 420 * s, 167 * s, "#ffcfa4dd");
  stars = Array.from({ length: Math.min(290, w / 5) }, () => [
    random() * w,
    random() * (shore - 110 * s),
    0.4 + random() ** 3 * 1.2,
    random() * pi * 2,
  ]);
  glow(moon, y, 105 * s, 105 * s, "#fff8cd85");
  glow(moon, y, 60 * s, 60 * s, "#ffe9b192");
  ctx.beginPath();
  ctx.arc(moon, y, 32 * s, 0, pi * 2);
  ctx.fillStyle = "#fffbe0";
  ctx.fill();
  for (let i = 0; i < 21; i++) {
    const a = moon + (random() - 0.5) * 750 * s,
      b = shore - (42 + random() * 70) * s;
    glow(a, b, (25 + random() * 137) * s, (1 + random() * 4) * s, "#fff3dc70");
  }
  const mountains = (points, color, base = 0, trees = 0) =>
    ridge(
      points.map(([x, v]) => [x * w, shore - v * s]),
      color,
      shore + base * s,
      trees,
    );
  mountains(
    [
      [0, 95],
      [0.18, 68],
      [0.26, 101],
      [0.31, 73],
      [0.345, 85],
      [0.44, 34],
      [0.51, 47],
      [0.57, 24],
      [0.69, 98],
      [0.75, 79],
      [0.87, 138],
      [1, 88],
    ],
    "#6574ab",
  );
  mountains(
    [
      [0, 113],
      [0.13, 78],
      [0.19, 42],
      [0.25, 69],
      [0.38, 31],
      [0.46, 15],
      [0.56, 27],
      [0.61, 18],
      [0.75, 78],
      [0.84, 59],
      [1, 138],
    ],
    "#374f89",
    0,
    6,
  );
  mountains(
    [
      [0, 82],
      [0.14, 34],
      [0.22, 29],
      [0.34, 18],
      [0.42, 5],
      [0.55, 0],
      [0.65, 13],
      [0.73, 38],
      [0.78, 31],
      [0.94, 97],
      [1, 133],
    ],
    "#253c72",
    0,
    10,
  );
  band(shore, h, [
    [0, "#e3a8a4"],
    [0.13, "#687bb3"],
    [0.43, "#335b92"],
    [1, "#0a234c"],
  ]);
  glow(moon, shore, 129 * s, 99 * s, "#ffe3bd95");
  for (let i = 0; i < 850; i++) {
    const depth = random();
    rect(
      random() * w,
      shore + depth * (h - shore),
      s * (4 + random() * 38),
      s * (0.3 + random()),
      random() > 0.5 ? "#ffd1c331" : "#071d523a",
    );
  }
  for (let i = 0; i < 110; i++) {
    const z = random();
    rect(
      moon + (random() - 0.5) * (39 + z * 85) * s,
      shore + z * 92 * s,
      (2 + random() * 22) * s,
      s * (1 + random()),
      "#fff1c78a",
    );
  }
  const island = small ? 0.174 : 0.153;
  pagoda(w * island, shore - 28 * s, s * (small ? 0.86 : 1));
  mountains(
    [
      [0, 75],
      [0.08, 45],
      [island, 31],
      [0.206, 27],
      [0.252, 8],
      [0.31, 4],
      [0.386, -9],
    ],
    "#0c2850",
    11,
    15,
  );
  mountains(
    [
      [0.63, -13],
      [0.73, 8],
      [0.81, 10],
      [0.88, 36],
      [1, 86],
    ],
    "#102d5c",
    15,
    22,
  );
  mountains(
    [
      [0, 46],
      [0.075, 21],
      [0.13, 4],
      [0.237, -33],
    ],
    "#071d3c",
    34,
    27,
  );
  mountains(
    [
      [0.756, -37],
      [0.85, -19],
      [0.93, 17],
      [1, 33],
    ],
    "#081e40",
    38,
    30,
  );
  for (let i = 0; i < 52; i++) {
    const a = random() * 0.1;
    tree(
      (i % 2 ? a : 1 - a) * w,
      shore + 18 * s,
      s * (0.12 - a) * (390 + random() * 910),
      "#071c39",
    );
  }
  mountains(
    [
      [0, -25],
      [0.09, -63],
      [0.18, -99],
    ],
    "#081c38",
    104,
    9,
  );
  mountains(
    [
      [0.77, -101],
      [0.89, -67],
      [1, -28],
    ],
    "#081c38",
    104,
    14,
  );
  ctx = lights.getContext("2d");
  draw();
}
function lantern(x, y, size, phase) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  const shimmer = Math.sin(t * 2.7 + phase);
  for (let j = 0; j < 7; j++) {
    const length = 13 - j * 1.6;
    rect(
      -length / 2 + 2 * Math.sin(t * 2 + j),
      3 + j * 2.9,
      length,
      1.55,
      j % 2 ? "#ffbf8888" : "#ffe6bfc2",
    );
  }
  glow(0, -6, 32, 31, "#ff9637a6");
  rect(-11, -1, 22, 2.4, "#251e48");
  rect(-7, -15, 14, 14, "#ff9360");
  rect(-5, -14, 10, 12, "#ffd28c");
  rect(-3, -10 + shimmer, 6, 8, "#fff6b4");
  rect(-8, -16, 16, 1.7, "#da694a");
  glow(0, -6, 14, 14, "#ffef9bae");
  ctx.restore();
}
function draw() {
  if (!ctx) return;
  ctx.clearRect(0, 0, w, h);
  for (const [x, y, r, p] of stars) {
    ctx.globalAlpha = 0.56 + 0.32 * Math.sin(t * 1.63 + p);
    rect(x, y, r, r, "#fff6e3");
    if (r > 1.46) {
      rect(x - 2, y, r + 4, 0.8, "#b2dcff");
      rect(x, y - 2, 0.8, r + 4, "#b2dcff");
    }
  }
  ctx.globalAlpha = 1;
  for (let i = 0; i < 36; i++) {
    const f = i * 5.82,
      z = (i * 17) % 90;
    ctx.globalAlpha = 0.5 + 0.46 * Math.sin(t * 2 + f);
    rect(
      moon + scale * (Math.cos(f) * (16 + z * 0.37) + Math.sin(t + f) * 9),
      shore + z * scale,
      scale * (3 + 11 * Math.sin(f) ** 2),
      scale * 1.5,
      "#fff8cc",
    );
  }
  ctx.globalAlpha = 1;
  for (const [x, z, r] of [
    [0.35, 21, 0.48],
    [0.59, 29, 0.61],
    [0.255, 56, 0.82],
    [0.705, 60, 1.03],
    [0.385, 77, 1.02],
    [0.64, 78, 0.63],
  ]) {
    const phase = 43 * x;
    lantern(
      w * x + scale * 6 * Math.sin(t * 0.38 + phase),
      shore + scale * (z + 1.25 * Math.sin(t * 1.4 + phase)),
      scale * r,
      phase,
    );
  }
}
function animate(now) {
  frame = 0;
  if (!visible || document.hidden || window.paused) return;
  if (now - last > 40) {
    t += Math.min(0.08, (now - last) / 1000);
    last = now;
    draw();
  }
  play();
}
function play() {
  if (!frame && visible && !document.hidden && !window.paused)
    frame = requestAnimationFrame(animate);
}
new ResizeObserver(paint).observe(area);
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  play();
}).observe(area);
for (const layer of [sky, lights])
  layer.addEventListener("contextrestored", paint);
window.addEventListener("motionchange", play);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) {
    paint();
    play();
  }
});
