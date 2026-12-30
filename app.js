const $ = (q) => document.querySelector(q),
  $$ = (q) => [...document.querySelectorAll(q)];
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
let suspended = false;
let fa = false,
  step = 0,
  selected = 0,
  mode = "separate",
  tour = false,
  index = 0,
  drag = null;
const enabled = [true, true, false],
  targets = [1, 3, 0];
const names = ["Personal", "Work", "Gaming", "Device internet"];
// Use the same hues for the SVG routes, chart legend and canvas series.
const connections = ["personal", "work", "gaming", "device"];
const colors = connections.map((name) => "var(--route-" + name + ")");
const isDark = () => document.documentElement.dataset.theme === "dark";
const labels = [
  "Amsterdam · Xray",
  "Tokyo · OpenVPN",
  "Amsterdam · WireGuard",
  "No VPN",
];
const rules = [
  ["Company sites", "example.org"],
  ["Private networks", "10.0.0.0/8"],
  ["Everything else", "Default route"],
];
const icon = (id) => '<svg aria-hidden="true"><use href="#' + id + '"/></svg>';
const lang = (en, ir) => (fa ? ir : en);
window.paused = reduce.matches;
function motion(pause) {
  if (pause && tour) stop(false);
  window.paused = pause;
  if (pause && step === 2) plot();
  document.body.classList.toggle("paused", pause);
  $("#pauseBtn").innerHTML = icon(pause ? "play" : "pause");
  $("#pauseBtn").ariaLabel = pause
    ? lang("Resume motion", "ادامهٔ حرکت")
    : lang("Pause motion", "توقف حرکت");
  window.dispatchEvent(new Event("motionchange"));
  autoLabel();
}
function aim(selector) {
  const area = $(".stage").getBoundingClientRect(),
    el = $(selector)?.getBoundingClientRect();
  if (!el) return;
  $("#pointer").style.transform =
    "translate(" +
    (el.right - area.left - 18) +
    "px," +
    (el.top - area.top + el.height * 0.56) +
    "px)";
}
function cue() {
  if (!tour) return;
  const cues = [
    [
      '.switch[aria-label="Gaming"] b',
      "Start Gaming without disconnecting Work.",
      "اتصال بازی رو بدون قطع اتصال کاری روشن کن.",
    ],
    [
      '.switch[aria-label="Gaming"] b',
      "All three connections are running.",
      "حالا هر سه اتصال فعالن.",
    ],
    [
      ".link",
      "Follow the line from Company sites to Work.",
      "مسیر سایت‌های شرکت رو تا اتصال کاری دنبال کن.",
    ],
    [
      ".target:nth-child(3)",
      "The same rule now points to Gaming.",
      "حالا همون قانون از مسیر بازی می‌گذره.",
    ],
    [
      ".target:nth-child(2)",
      "Switch the rule back to Work.",
      "مسیر سایت‌های شرکت به اتصال کاری برگشت.",
    ],
    [
      ".graph select",
      "Each line shows one connection.",
      "هر خط، سرعت یک اتصال رو نشون می‌ده.",
    ],
    [
      ".graph select",
      "Total combines the download rates.",
      "این نمودار مجموع سرعت دانلود رو نشون می‌ده.",
    ],
  ];
  const [target, en, ir] = cues[index];
  $("#guide").textContent = lang(en, ir);
  aim(target);
}
function progress() {
  const fraction = (index + elapsed / 5) / (story.length - 1);
  $(".progress div").style.transform = "scaleX(" + Math.min(fraction, 1) + ")";
}
function autoLabel() {
  progress();
  document.body.classList.toggle("playing", tour);
  if (!tour) $("#guide").textContent = "";
  else cue();
  $("#auto").innerHTML =
    icon(tour ? "pause" : "play") +
    (tour
      ? lang("Pause demo", "توقف دمو")
      : suspended
        ? lang("Resume demo", "ادامهٔ دمو")
        : lang("Play demo", "پخش دمو"));
}
function stop(reset = true) {
  autoPending = false;
  suspended = !reset && tour;
  if (reset) {
    index = 0;
    elapsed = 0;
  }
  tour = false;
  autoLabel();
}
function setup() {
  let texts = [
    [
      "links",
      lang("Connections", "اتصال‌ها"),
      lang(
        "Switch a VPN on or off. The other connections stay running.",
        "هر اتصال رو جدا روشن یا خاموش کن. اتصال‌های دیگه فعال می‌مونن.",
      ),
    ],
    [
      "route",
      lang("Routing map", "نقشهٔ مسیر"),
      lang(
        "Select a rule and a destination, or drag between them. Test a domain to see which rule wins.",
        "قانون رو روی مقصد بکش یا هر دو رو انتخاب کن. یک دامنه رو امتحان کن تا مسیرش رو ببینی.",
      ),
    ],
    [
      "chart",
      lang("Traffic", "ترافیک"),
      lang(
        "Select a connection to follow its speed, or move across the chart to compare rates.",
        "یک اتصال رو انتخاب کن یا روی نمودار حرکت کن تا سرعت‌ها رو مقایسه کنی.",
      ),
    ],
  ];
  $(".steps").innerHTML = texts
    .map(
      ([img, title, desc], i) =>
        '<button class="step" data-step="' +
        i +
        '">' +
        icon(img) +
        "<span><strong>" +
        title +
        "</strong><small>" +
        desc +
        "</small></span></button>",
    )
    .join("");
  $$(".step").forEach(
    (el, i) =>
      (el.onclick = () => {
        stop();
        show(i);
      }),
  );
  show(step);
  motion(window.paused);
}
function show(n) {
  inspected = highlighted = null;
  step = n;
  $$(".step").forEach((el, i) =>
    el.setAttribute("aria-pressed", String(i === n)),
  );
  $("#viewName").textContent = ["Home", "Routing · Map", "Traffic"][n];
  if (!n) home();
  else if (n === 1) mapView();
  else graph();
  playTraffic();
}
function home() {
  $("#screen").innerHTML =
    '<div><div class="running"><img src="mark.svg" alt=""><div><span id="count" aria-live="polite"></span><small dir="ltr">3 connections · System TUN</small></div></div><div class="panel">' +
    enabled
      .map(
        (_, i) =>
          '<div class="item"><div class="flag ' +
          (i === 1 ? "jp" : "") +
          '"></div><div dir="ltr"><strong>' +
          names[i] +
          "</strong><small>" +
          labels[i] +
          '</small></div><canvas class="trace" aria-hidden="true"></canvas><button role="switch" class="switch" aria-label="' +
          names[i] +
          '"><span></span><b></b></button></div>',
      )
      .join("") +
    "</div></div>";
  $$(".stage .switch").forEach(
    (el, i) =>
      (el.onclick = () => {
        stop();
        enabled[i] = !enabled[i];
        refresh();
      }),
  );
  refresh();
}
// The dashboard and detail view share a rolling 30-second sample window.
// Every half-second has a stable value, even while the chart scrolls.
function chartPalette() {
  const style = getComputedStyle($(".stage"));
  const value = (name) => style.getPropertyValue("--" + name).trim();
  return {
    ink: connections.map((name) => value("series-" + name)),
    axis: value("axis"),
    grid: value("grid"),
    outline: value("outline"),
    idle: value("idle"),
    idleDot: value("idle-dot"),
    cursor: value("cursor-line"),
    average: value("average"),
    badge: value("badge"),
  };
}
let palette = chartPalette();
window.addEventListener("themechange", () => {
  palette = chartPalette();
  if (step === 0) traces();
  if (step === 2) plot(false);
});
let trafficTime = 0,
  trafficFrame = 0,
  previousTime = null;
let inspected = null,
  highlighted = null;
const samples = names.map(() => new Map());
function sample(k, n) {
  const cache = samples[k];
  if (!cache.has(n)) {
    const t = n + 17 * k;
    const wave = (period, phase) => 0.5 + 0.5 * Math.sin(t * period + phase);
    const crest = Math.pow(wave(0.212 + k * 0.025, 0.81), 6);
    const ridge = Math.pow(wave(0.39 - k * 0.023, k * 3 + 1), 5);
    const shape =
      0.15 +
      0.038 * wave(1.71, 0) +
      0.056 * wave(0.69, 1) +
      0.33 * ridge * wave(0.19, 1) +
      0.68 * crest * (0.65 + 0.35 * wave(0.08, 1.3)) +
      0.13 * wave(0.87, 2) * wave(0.149, 0) +
      0.055 * wave(2.87, 1) * crest;
    cache.set(n, shape);
    if (cache.size > 86) cache.delete(cache.keys().next().value);
  }
  return cache.get(n);
}
function series(k) {
  if (enabled[k] === false) return null;
  const load = targets.filter((j) => j === k).length;
  const amplitude = [305, 231, 173, 85][k] + load * (k === 3 ? 22 : 45);
  return Array.from({ length: 64 }, (_, i) => {
    const rate = sample(k, Math.floor(trafficTime) + i - 1) * amplitude;
    return rate < 315 ? rate : 315 + 65 * Math.tanh((rate - 315) / 65);
  });
}
function readRate(values, offset = 60) {
  if (!values) return 0;
  const n = 1 + offset + (trafficTime % 1);
  // Evaluate the same quadratic through the adjacent midpoints as the line.
  const i = Math.round(n),
    t = n - i + 0.5;
  return Math.round(
    values[i] +
      0.5 *
        ((1 - t) ** 2 * (values[i - 1] - values[i]) +
          t * t * (values[i + 1] - values[i])),
  );
}
function surface(canvas) {
  const w = canvas.clientWidth,
    h = canvas.clientHeight,
    px = Math.min(devicePixelRatio, 2);
  if (!w || !h) return;
  if (
    canvas.width !== Math.round(w * px) ||
    canvas.height !== Math.round(h * px)
  ) {
    canvas.width = Math.round(w * px);
    canvas.height = Math.round(h * px);
  }
  const ctx = canvas.getContext("2d");
  ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
  ctx.clearRect(0, 0, w, h);
  ctx.direction = "ltr";
  return { ctx, w, h };
}
function dot(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}
// Each segment joins the next at its midpoint, so peaks stay within bounds.
function river(ctx, values, color, x, y, offset, mini = false, dim = false) {
  const left = x(0),
    right = x(60),
    bottom = y(0),
    fraction = trafficTime % 1;
  const path = new Path2D();
  let prevX = x(-1 - fraction),
    prevY = y(values[0]);
  path.moveTo(prevX, prevY);
  for (let i = 1; i < values.length; i++) {
    const u = x(i - 1 - fraction),
      v = y(values[i]);
    path.quadraticCurveTo(prevX, prevY, (prevX + u) / 2, (prevY + v) / 2);
    prevX = u;
    prevY = v;
  }
  ctx.save();
  ctx.globalAlpha = dim ? 0.12 : 1;
  ctx.beginPath();
  ctx.rect(left, 0, right - left, bottom + 1);
  ctx.clip();
  const fill = new Path2D(path);
  fill.lineTo(prevX, bottom);
  fill.lineTo(left - 20, bottom);
  fill.closePath();
  const shade = ctx.createLinearGradient(0, y(Math.max(...values)), 0, bottom);
  shade.addColorStop(0, color + "80");
  shade.addColorStop(0.64, color + "2e");
  shade.addColorStop(1, color + "06");
  ctx.fillStyle = shade;
  ctx.fill(fill);
  ctx.strokeStyle = palette.outline;
  ctx.lineWidth = mini ? 2.8 : 4.6;
  ctx.stroke(path);
  ctx.strokeStyle = color;
  ctx.lineWidth = mini ? 1.65 : 2.5;
  ctx.stroke(path);
  ctx.restore();
  if (dim) return;
  const cx = x(offset),
    cy = y(readRate(values, offset));
  const pulse = inspected === null ? Math.sin(trafficTime * 1.9) : 0;
  dot(ctx, cx, cy, mini ? 4.8 : 8 + pulse * 1.4, color + "26");
  dot(ctx, cx, cy, mini ? 3 : 5.25, "#fff");
  dot(ctx, cx, cy, mini ? 2 : 3.55, color);
}
function traces() {
  $$(".trace").forEach((canvas, k) => {
    const layer = surface(canvas);
    if (!layer) return;
    const { ctx, w, h } = layer,
      values = series(k);
    if (!values) {
      ctx.fillStyle = palette.idle;
      ctx.fillRect(1, h / 2, w - 7, 1.5);
      dot(ctx, w - 5, h / 2, 2.4, palette.idleDot);
      return;
    }
    river(
      ctx,
      values,
      palette.ink[k],
      (n) => (n * (w - 6)) / 60,
      (v) => h - 1 - (v * (h - 5)) / 390,
      60,
      true,
    );
  });
}
function trafficVisible() {
  return (
    seen &&
    step !== 1 &&
    !document.hidden &&
    !window.paused &&
    inspected === null
  );
}
function playTraffic() {
  if (!trafficFrame && trafficVisible())
    trafficFrame = requestAnimationFrame(animateTraffic);
}
function animateTraffic(now) {
  trafficFrame = 0;
  if (!trafficVisible()) {
    previousTime = null;
    return;
  }
  const delta = previousTime === null ? 0 : now - previousTime;
  if (previousTime === null || delta >= 32) {
    // Keep the curves smooth and the numeric readouts slow enough to read.
    const lastReading = Math.floor(trafficTime * 2);
    trafficTime += Math.min(delta, 100) / 500;
    previousTime = now;
    if (step === 2) plot(lastReading !== Math.floor(trafficTime * 2));
    else traces();
  }
  playTraffic();
}
window.addEventListener("motionchange", playTraffic);
document.addEventListener("visibilitychange", playTraffic);
function refresh() {
  traces();
  $("#count").textContent =
    enabled.filter(Boolean).length + lang(" running", " اتصال فعال");
  $$(".stage .switch").forEach((el, i) => {
    el.setAttribute("aria-checked", enabled[i]);
    el.querySelector("span").textContent = enabled[i]
      ? lang("Running", "فعال")
      : lang("Offline", "خاموش");
  });
}
// This local policy preview matches the three sample rules. No network request.
let probe = "",
  tested = false;
function testDestination() {
  const input = $("#destination");
  const value = input.value.trim();
  let host = "";
  try {
    const url = new URL(
      /^https?:\/\//i.test(value) ? value : "https://" + value,
    );
    host = url.hostname.toLowerCase().replace(/\.$/, "");
    if (
      !host ||
      (!host.includes(".") && host !== "localhost") ||
      url.username ||
      url.password ||
      !/^[a-z0-9.-]+$/.test(host) ||
      host
        .split(".")
        .some(
          (part) =>
            !part ||
            part.startsWith("-") ||
            part.endsWith("-") ||
            part.length > 63,
        )
    )
      throw Error();
  } catch {
    tested = false;
    $(".hint").textContent = lang(
      "Enter a domain or IPv4 address.",
      "یک دامنه یا آدرس IPv4 وارد کن.",
    );
    input.setAttribute("aria-invalid", "true");
    return;
  }
  input.removeAttribute("aria-invalid");
  selected =
    host === "example.org" || host.endsWith(".example.org")
      ? 0
      : /^10(\.\d{1,3}){3}$/.test(host)
        ? 1
        : 2;
  probe = value;
  tested = true;
  wire();
}
function mapView() {
  $("#screen").innerHTML =
    '<div><form class="probe"><input type="text" autocomplete="off" dir="ltr" maxlength="255" spellcheck="false" id="destination" placeholder="docs.example.org" aria-label="' +
    lang("Domain or IPv4 address", "دامنه یا آدرس IPv4") +
    '"><button type="submit">' +
    lang("Test route", "تست مسیر") +
    '</button></form><div class="hint" aria-live="polite"></div><div class="map"><div class="stack">' +
    rules
      .map(
        ([name, detail]) =>
          '<button class="link" draggable="true">' +
          name +
          "<small>" +
          detail +
          "</small></button>",
      )
      .join("") +
    '</div><svg class="paths" viewBox="0 0 100 300" preserveAspectRatio="none" aria-hidden="true"></svg><div class="stack">' +
    names
      .map(
        (name, i) =>
          '<button class="target"><span><i style="background:' +
          colors[i] +
          '"></i>' +
          name +
          "</span><small>" +
          (i === 3 ? "No VPN" : enabled[i] ? "Running" : "Offline") +
          "</small></button>",
      )
      .join("") +
    "</div></div></div>";
  $("#destination").value = probe;
  $("#destination").onfocus = () => {
    if (tour) stop();
  };
  $("#destination").oninput = () => {
    stop();
    tested = false;
    probe = $("#destination").value;
    $("#destination").removeAttribute("aria-invalid");
    wire();
  };
  $(".probe").onsubmit = (e) => {
    e.preventDefault();
    stop();
    if (!$("#destination").value.trim())
      $("#destination").value = "docs.example.org";
    testDestination();
  };
  $$(".link").forEach((el, i) => {
    el.onclick = () => {
      stop();
      $("#destination").removeAttribute("aria-invalid");
      tested = false;
      selected = i;
      wire();
    };
    el.ondragstart = (e) => {
      stop();
      $("#destination").removeAttribute("aria-invalid");
      tested = false;
      drag = selected = i;
      e.dataTransfer.setData("text/plain", rules[i][0]);
      wire();
    };
    el.ondragend = () => {
      drag = null;
    };
  });
  $$(".target").forEach((el, i) => {
    el.onclick = () => {
      stop();
      targets[selected] = i;
      wire();
    };
    el.ondragover = (e) => {
      if (drag !== null) e.preventDefault();
    };
    el.ondrop = (e) => {
      e.preventDefault();
      if (drag !== null) el.click();
    };
  });
  wire();
}
function wire() {
  let dst = targets[selected];
  if (!$("#destination").hasAttribute("aria-invalid"))
    $(".hint").textContent =
      (tested ? lang("Matched ", "قانون منطبق ") : "") +
      rules[selected][0] +
      " → " +
      names[dst] +
      (enabled[dst] === false ? lang(" (offline)", " (خاموش)") : "");
  $(".hint").dir = "ltr";
  $$(".link").forEach((el, i) => {
    el.setAttribute("aria-pressed", i === selected);
    el.ariaLabel = rules[i][0] + " → " + names[targets[i]];
  });
  $$(".target").forEach((el, i) => {
    el.style.borderColor = i === dst ? colors[i] : "";
    el.setAttribute("aria-pressed", String(i === dst));
  });
  let box = $(".paths").getBoundingClientRect();
  const y = (el) => {
    let r = el.getBoundingClientRect();
    return ((r.y + r.height / 2 - box.y) * 300) / box.height;
  };
  $(".paths").innerHTML = targets
    .map((id, i) => {
      let a = y($$(".link")[i]),
        b = y($$(".target")[id]);
      let path =
        'd="M0 ' +
        a +
        " C46 " +
        a +
        " 54 " +
        b +
        " 100 " +
        b +
        '" stroke="' +
        colors[id] +
        '"';
      return (
        "<path " +
        path +
        ' opacity="' +
        (selected === i ? 0.8 : 0.4) +
        '" />' +
        (enabled[id] === false
          ? ""
          : "<path " + path + ' class="pulse" pathLength="100"/>')
      );
    })
    .join("");
}
new ResizeObserver(() => {
  if (!step) traces();
  if (step === 1) wire();
  if (step === 2) plot();
  cue();
}).observe($("#screen"));
function graph() {
  $("#screen").innerHTML = `
    <div class="panel graph">
      <div class="graph-head">
        <div class="metric">
          <div class="metric-label"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 3v13m-5-5 5 5 5-5"/></svg><span></span></div>
          <div dir="ltr"><strong id="rate"></strong> <span>KB/s</span></div>
        </div>
        <select aria-label="${lang("Chart view", "نمای نمودار")}">
          <option value="separate">${lang("Per connection", "هر اتصال")}</option>
          <option value="total">${lang("Total", "مجموع")}</option>
        </select>
      </div>
      <canvas id="plot" role="slider" dir="ltr" tabindex="0" aria-label="${lang("Download history, last 30 seconds", "تاریخچهٔ دانلود در ۳۰ ثانیهٔ گذشته")}" aria-valuemin="0" aria-valuemax="60"></canvas>
      <div id="rows"></div>
    </div>`;
  const select = $(".graph select"),
    canvas = $("#plot");
  select.value = mode;
  select.onfocus = () => {
    if (tour) stop();
  };
  select.onchange = () => {
    stop();
    mode = select.value;
    updateLegend();
  };
  let release;
  function inspect(offset) {
    clearTimeout(release);
    if (!canvas.isConnected || offset === inspected) return;
    inspected = offset;
    plot();
    if (offset === null) playTraffic();
  }
  function position(e) {
    const bounds = canvas.getBoundingClientRect();
    const { left, right } = plotBounds(bounds.width);
    return Math.max(
      0,
      Math.min(
        60,
        Math.round(((e.clientX - bounds.left - left) * 60) / (right - left)),
      ),
    );
  }
  canvas.onpointermove = (e) => {
    if (
      !tour &&
      (e.pointerType === "mouse" || canvas.hasPointerCapture(e.pointerId))
    )
      inspect(position(e));
  };
  canvas.onpointerdown = (e) => {
    if (tour) stop();
    canvas.setPointerCapture(e.pointerId);
    inspect(position(e));
  };
  canvas.onpointerleave = (e) => {
    if (e.pointerType === "mouse") inspect(null);
  };
  canvas.onpointercancel = canvas.onblur = () => inspect(null);
  canvas.onpointerup = (e) => {
    if (e.pointerType !== "mouse")
      release = setTimeout(() => inspect(null), 2600);
  };
  canvas.onkeydown = (e) => {
    const i = inspected ?? 60;
    const offsets = {
      ArrowLeft: i - 1,
      ArrowRight: i + 1,
      ArrowDown: i - 1,
      ArrowUp: i + 1,
      Home: 0,
      End: 60,
      Escape: null,
    };
    if (!(e.key in offsets)) return;
    e.preventDefault();
    if (tour) stop();
    const next = offsets[e.key];
    inspect(next === null || next >= 60 ? null : Math.max(0, next));
  };
  updateLegend();
}
function updateLegend() {
  inspected = highlighted = null;
  const rows = $("#rows");
  rows.classList.toggle("combined", mode === "total");
  if (mode === "total") {
    rows.innerHTML = `<div class="chart-row"><span><svg aria-hidden="true" viewBox="0 0 20 20"><path stroke-dasharray="3 3" d="M1 10h18"/><path d="M1 15Q5 16 8 8T19 5"/></svg>${lang("Average", "میانگین")}</span><b dir="ltr"></b></div>
      <div class="peak"><span><svg aria-hidden="true" viewBox="0 0 20 20"><path d="m1 16 7-11 5 8 3-4 3 7"/><circle cx="8" cy="5" r="2" fill="white"/></svg>${lang("Peak", "بیشترین")}</span><b dir="ltr"></b></div>`;
  } else {
    rows.innerHTML = names
      .map(
        (
          name,
          k,
        ) => `<button class="chart-row" aria-pressed="false" style="--series:var(--series-${connections[k]})" ${enabled[k] === false ? "disabled" : ""}>
      <span dir="ltr"><i></i>${name}</span><b dir="ltr"></b></button>`,
      )
      .join("");
    $$("#rows button").forEach(
      (button, k) =>
        (button.onclick = () => {
          if (tour) stop();
          highlighted = highlighted === k ? null : k;
          $$("#rows button").forEach((el, i) =>
            el.setAttribute("aria-pressed", i === highlighted),
          );
          plot();
        }),
    );
  }
  plot();
  playTraffic();
  if (!window.paused && !reduce.matches)
    $("#plot").animate(
      [
        { opacity: 0.3, transform: "translateY(4px)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 320, easing: "ease-out" },
    );
}
function plotBounds(w) {
  return { left: w < 360 ? 27 : 34, right: w - 10 };
}
function plot(updateNumbers = true) {
  const canvas = $("#plot"),
    layer = surface(canvas);
  if (!layer) return;
  const { ctx, w, h } = layer;
  const sets = names.map((_, k) => series(k));
  const sum = sets[3].map((_, i) =>
    sets.reduce((n, set) => n + (set?.[i] ?? 0), 0),
  );
  const total = mode === "total",
    offset = inspected ?? 60;
  const values = highlighted === null ? sum : sets[highlighted];
  const rate =
    highlighted === null
      ? sets.reduce((n, set) => n + readRate(set, offset), 0)
      : readRate(values, offset);
  const label =
    highlighted === null ? lang("Download", "دانلود") : names[highlighted];
  const history = total
    ? Array.from({ length: 61 }, (_, i) =>
        sets.reduce((n, set) => n + readRate(set, i), 0),
      )
    : null;
  const readings = total
    ? [
        Math.round(history.reduce((a, b) => a + b) / history.length),
        Math.max(...history),
      ]
    : sets.map((v) => (v ? readRate(v, offset) : null));
  const ago = (60 - offset) / 2;
  const seconds = (n) => lang(n + "s", n + " ث");
  const now = lang("Now", "اکنون");
  const stamp = ago ? lang(seconds(ago) + " ago", ago + " ثانیه قبل") : now;
  if (updateNumbers) {
    function write(el, value) {
      if (el.textContent !== value) el.textContent = value;
    }
    write($(".metric-label span"), label);
    write($("#rate"), String(rate));
    $$("#rows b").forEach((el, i) =>
      write(
        el,
        readings[i] === null ? lang("Offline", "خاموش") : readings[i] + " KB/s",
      ),
    );
    canvas.setAttribute("aria-valuenow", offset);
    canvas.setAttribute(
      "aria-valuetext",
      stamp + ", " + label + " " + rate + " KB/s",
    );
  }
  const { left, right } = plotBounds(w),
    bottom = h - 25,
    top = 13;
  const max = total
    ? Math.max(800, Math.ceil(Math.max(...sum) / 200) * 200)
    : 400;
  const x = (i) => left + (i * (right - left)) / 60,
    y = (v) => bottom - (v * (bottom - top)) / max;
  ctx.font = "600 " + (w < 360 ? 10 : 11) + "px Manrope,Vazir,sans-serif";
  ctx.textBaseline = "middle";
  ctx.fillStyle = palette.axis;
  ctx.textAlign = "right";
  for (let i = 0; i <= 4; i++) {
    const value = (i * max) / 4,
      at = y(value);
    ctx.setLineDash(i ? [3, 4] : []);
    ctx.strokeStyle = palette.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(left, at);
    ctx.lineTo(right, at);
    ctx.stroke();
    if (h > 145 || i % 2 === 0) ctx.fillText(String(value), left - 7, at);
  }
  ctx.setLineDash([]);
  const divisions = w < 370 ? 3 : 6;
  for (let i = 0; i <= divisions; i++) {
    ctx.textAlign = i === divisions ? "right" : i ? "center" : "left";
    ctx.fillText(
      i === divisions ? now : seconds(30 - (i * 30) / divisions),
      i === divisions ? w - 1 : x((60 * i) / divisions),
      h - 9,
    );
  }
  if (inspected !== null) {
    ctx.fillStyle = palette.cursor;
    ctx.fillRect(x(offset) - 0.6, top, 1.2, bottom - top);
  }
  if (total) {
    river(ctx, sum, palette.ink[0], x, y, offset);
    ctx.strokeStyle = palette.average;
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(left, y(readings[0]));
    ctx.lineTo(right, y(readings[0]));
    ctx.stroke();
    ctx.setLineDash([]);
    if (inspected === null) {
      const peak = history.indexOf(readings[1]);
      if (peak < 59) {
        dot(ctx, x(peak), y(readings[1]), 5.5, "white");
        dot(ctx, x(peak), y(readings[1]), 4, palette.ink[1]);
      }
    }
  } else {
    sets.forEach((v, k) => {
      if (v && k !== highlighted)
        river(
          ctx,
          v,
          palette.ink[k],
          x,
          y,
          offset,
          false,
          highlighted !== null,
        );
    });
    if (highlighted !== null)
      river(ctx, values, palette.ink[highlighted], x, y, offset);
  }
  if (inspected !== null) {
    const width = ctx.measureText(stamp).width + 18,
      u = Math.max(0, Math.min(w - width, x(offset) - width / 2));
    ctx.fillStyle = palette.badge;
    ctx.beginPath();
    const badgeY =
      sets.some((set) => set && y(readRate(set, offset)) < 31) ||
      (total && y(rate) < 31)
        ? bottom - 25
        : 0;
    ctx.roundRect(u, badgeY, width, 23, 8);
    ctx.fill();
    ctx.fillStyle = "white";
    ctx.textAlign = "center";
    ctx.fillText(stamp, u + width / 2, badgeY + 12);
  }
}
// Let the visitor reach the tour before its first step starts. A manual
// choice takes priority, including when made before scrolling into view.
let seen = false,
  autoPending = !reduce.matches;
function maybePlay() {
  if (
    seen &&
    autoPending &&
    !window.paused &&
    !document.hidden &&
    !$("#gallery").open
  )
    start();
}
new IntersectionObserver(
  ([entry]) => {
    const available = Math.min(
      entry.boundingClientRect.height,
      entry.rootBounds?.height || innerHeight,
    );
    seen =
      entry.isIntersecting && entry.intersectionRect.height >= available * 0.45;
    maybePlay();
    playTraffic();
  },
  { threshold: Array.from({ length: 21 }, (_, i) => i / 20) },
).observe($(".stage"));
document.addEventListener("visibilitychange", maybePlay);
const story = [
  () => {
    enabled.splice(0, 3, true, true, false);
    targets.splice(0, 3, 1, 3, 0);
    selected = 0;
    probe = "";
    tested = false;
    mode = "separate";
    show(0);
  },
  () => {
    enabled[2] = true;
    refresh();
  },
  () => show(1),
  () => {
    targets[0] = 2;
    wire();
  },
  () => {
    targets[0] = 1;
    wire();
  },
  () => show(2),
  () => {
    mode = "total";
    $(".graph select").value = mode;
    updateLegend();
  },
  () => {
    mode = "separate";
    $(".graph select").value = mode;
    updateLegend();
    stop();
  },
];
let elapsed = 0;
function start() {
  autoPending = false;
  if (window.paused) motion(false);
  tour = true;
  suspended = false;
  index = 0;
  elapsed = 0;
  story[0]();
  autoLabel();
}
setInterval(() => {
  if (document.hidden || window.paused) return;
  if (!seen) return;
  if (tour) {
    ++elapsed;
    progress();
    if (elapsed === 3 && index === 2) aim(".target:nth-child(3)");
    if (elapsed === 3 && index === 3) aim(".target:nth-child(2)");
    if (elapsed >= 5) {
      elapsed = 0;
      story[++index]();
      cue();
    }
  }
}, 500);
$("#tour").onclick = start;
$("#reset").onclick = () => {
  stop();
  story[0]();
  autoLabel();
};
$("#try").onclick = () => {
  stop();
  show(0);
};
$("#auto").onclick = () => {
  if (tour) stop(false);
  else if (suspended) {
    if (window.paused) motion(false);
    suspended = false;
    tour = true;
    autoLabel();
  } else start();
};
$("#pauseBtn").onclick = () => {
  motion(!window.paused);
  maybePlay();
};
reduce.onchange = () => motion(reduce.matches);
const strings = $$("[data-fa]").map((el) => [el, el.textContent]);
const themeButton = $("#theme");
function themeLabel() {
  themeButton.ariaLabel = isDark()
    ? lang("Switch to light mode", "تغییر به حالت روشن")
    : lang("Switch to dark mode", "تغییر به حالت تاریک");
  const period = localPeriod();
  const next = new Date(period.until).toLocaleTimeString(
    fa ? "fa-IR" : "en-GB",
    {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    },
  );
  themeButton.title =
    themeButton.ariaLabel +
    " · " +
    (overrideUntil === period.until
      ? lang("Resume automatic theme", "بازگشت به حالت خودکار")
      : lang("Until " + next, "تا ساعت " + next));
}
function syncTheme() {
  const { theme } = localPeriod();
  if (document.documentElement.dataset.theme !== theme) {
    document.documentElement.dataset.theme = theme;
    shots.forEach((img) => img.removeAttribute("src"));
    if (gallery.open) view(current);
    window.dispatchEvent(new Event("themechange"));
  }
  themeLabel();
}
function switchTheme() {
  const { until } = localPeriod();
  overrideUntil = overrideUntil === until ? 0 : until;
  try {
    if (overrideUntil) localStorage.setItem(themeKey, String(until));
    else localStorage.removeItem(themeKey);
  } catch {}
  syncTheme();
}
themeButton.onclick = () => {
  if (document.startViewTransition && !window.paused && !reduce.matches)
    document.startViewTransition(switchTheme);
  else switchTheme();
};

// Recheck the local clock at minute boundaries and immediately after sleep,
// timezone changes while away, or a switch in another Lotus tab.
let themeTimer;
function followClock() {
  clearTimeout(themeTimer);
  if (document.hidden) return;
  syncTheme();
  themeTimer = setTimeout(followClock, 60000 - (Date.now() % 60000));
}
window.addEventListener("storage", (event) => {
  if (event.key !== themeKey && event.key !== null) return;
  overrideUntil = Number(event.newValue);
  followClock();
});
window.addEventListener("pageshow", followClock);
window.addEventListener("focus", followClock);
document.addEventListener("visibilitychange", followClock);
function language(farsi) {
  fa = farsi;
  document.documentElement.lang = fa ? "fa" : "en";
  $(".gallery").ariaLabel = lang("App preview", "نمای برنامه");
  document.documentElement.dir = fa ? "rtl" : "ltr";
  strings.forEach(([el, en]) => (el.textContent = fa ? el.dataset.fa : en));
  $("#lang span").textContent = fa ? "English" : "فارسی";
  $("#reset").title = $("#reset").ariaLabel = lang(
    "Reset demo",
    "بازنشانی دمو",
  );
  $("#close").ariaLabel = lang("Close", "بستن");
  $("#prev").ariaLabel = lang("Previous", "قبلی");
  $("#next").ariaLabel = lang("Next", "بعدی");
  setup();
  themeLabel();
}
$("#lang").onclick = () => {
  language(!fa);
  try {
    localStorage.setItem("lotus-lang", fa ? "fa" : "en");
  } catch {}
};
try {
  fa = !$("#lang").hidden && localStorage.getItem("lotus-lang") === "fa";
} catch {}
const gallery = $("#gallery"),
  shots = $$(".shots img");
language(fa);
let current = 0;
followClock();
function zoomGallery(zoomed) {
  const box = $(".shots"),
    button = $("#zoom");
  box.classList.toggle("zoomed", zoomed);
  button.setAttribute("aria-pressed", String(zoomed));
  button.title = button.ariaLabel = zoomed
    ? lang("Fit to window", "نمای کامل")
    : lang("Zoom in", "بزرگ‌نمایی");
  box.scrollTop = 0;
  box.scrollLeft = 0;
}
$("#zoom").onclick = () =>
  zoomGallery(!$(".shots").classList.contains("zoomed"));
function view(n) {
  zoomGallery(false);
  current = (n + shots.length) % shots.length;
  const shot = shots[current];
  const src = isDark() ? shot.dataset.dark : shot.dataset.light;
  if (shot.getAttribute("src") !== src) shot.src = src;
  shots.forEach((img, i) => (img.hidden = i !== current));
  $("#galleryTitle").textContent = isDark()
    ? lang("Lotus · Dark preview", "لوتوس · پیش‌نمایش تیره")
    : lang("Lotus · App preview", "لوتوس · نمای برنامه");
  const titles = lang(
    ["Home", "Routing map", "Flow", "Traffic"],
    ["خانه", "نقشهٔ مسیر", "جریان", "ترافیک"],
  );
  const tabs = $$(".gallery-tabs button");
  tabs.forEach((tab, i) => {
    tab.textContent = titles[i];
    tab.setAttribute("aria-pressed", String(i === current));
  });
  $("#number").textContent = current + 1 + " / " + shots.length;
}
shots.forEach((_, i) => {
  const tab = document.createElement("button");
  tab.onclick = () => view(i);
  $(".gallery-tabs").append(tab);
});
function openGallery(n) {
  if (tour) stop(false);
  gallery.showModal();
  view(n);
}
$(".gallery").onclick = () => openGallery(0);
gallery.onclose = maybePlay;
function swipe(box, advance) {
  let start = null;
  box.addEventListener(
    "touchstart",
    (e) => {
      start = e.touches.length === 1 ? e.touches[0] : null;
    },
    { passive: true },
  );
  box.addEventListener(
    "touchend",
    (e) => {
      if (
        !start ||
        box.classList.contains("zoomed") ||
        window.visualViewport?.scale !== 1
      )
        return;
      const dx = e.changedTouches[0].clientX - start.clientX,
        dy = e.changedTouches[0].clientY - start.clientY;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
        if (e.cancelable) e.preventDefault();
        advance(dx < 0 ? 1 : -1);
      }
      start = null;
    },
    { passive: false },
  );
}
swipe($(".shots"), (d) => view(current + d));
$("#close").onclick = () => gallery.close();
$("#prev").onclick = () => view(current - 1);
$("#next").onclick = () => view(current + 1);
gallery.onkeydown = (e) => {
  if (e.key === "ArrowRight") view(current + 1);
  if (e.key === "ArrowLeft") view(current - 1);
};
gallery.onclick = (e) => {
  if (e.target === gallery) gallery.close();
};

// Open a direct link to the traffic demo without starting the guided tour.
function openTraffic() {
  if (location.hash !== "#traffic") return;
  stop();
  show(2);
  $("#features").scrollIntoView({ behavior: "instant" });
}
window.addEventListener("hashchange", openTraffic);
openTraffic();

// Use the same public stable release feed as the Lotus desktop updater.
const releaseFeed =
  "https://api.github.com/repos/ladyalcina/lotus/releases/latest";
const releaseInterval = 5 * 60 * 1000;
let lastCheck = 0;
async function refreshRelease() {
  if (document.hidden || Date.now() - lastCheck < releaseInterval) return;
  lastCheck = Date.now();
  try {
    const response = await fetch(releaseFeed, {
      credentials: "omit",
      referrerPolicy: "no-referrer",
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) return;
    const release = await response.json();
    if (release.draft || release.prerelease) return;
    const match = /^v?(\d+\.\d+\.\d+)$/.exec(release.tag_name);
    if (match) $("#releaseName").textContent = "Lotus " + match[1];
  } catch {
    // Keep the last confirmed label if GitHub is unreachable.
  }
}
refreshRelease();
setInterval(refreshRelease, releaseInterval);
document.addEventListener("visibilitychange", refreshRelease);
window.addEventListener("pageshow", refreshRelease);
