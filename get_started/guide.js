const one = (selector) => document.querySelector(selector);
const topics = one("#topics");
const browse = one("#contents");
const compact = matchMedia("(max-width:860px)");
const current = one('#links [aria-current="page"]');

function legacyLink() {
  if (location.pathname.replace(/index\.html$/, "") !== "/get_started/") return;
  const slug = location.hash.slice(1).replace(/^guide-faq$/, "faq");
  if (
    slug &&
    [...one("#links").querySelectorAll("a")].some(
      (a) => a.pathname === "/get_started/" + slug + "/",
    )
  )
    location.replace("/get_started/" + slug + "/");
}
legacyLink();
window.addEventListener("hashchange", legacyLink);
function showTopics(open) {
  browse.hidden = !compact.matches;
  browse.setAttribute("aria-expanded", String(open));
  topics.hidden = compact.matches && !open;
  const rail = one("aside");
  rail.scrollTop = 0;
  if (!topics.hidden && current.offsetTop > rail.clientHeight - 55)
    rail.scrollTop = current.offsetTop - rail.clientHeight / 2;
}
showTopics(false);
browse.onclick = () => showTopics(topics.hidden);
compact.addEventListener("change", () => showTopics(false));
document.addEventListener("keydown", (event) => {
  if (
    event.key === "Escape" &&
    compact.matches &&
    !topics.hidden &&
    !one("dialog[open]")
  ) {
    showTopics(false);
    browse.focus();
  }
});
const frames = [...document.querySelectorAll(".frame")];
const walk = one(".walk"),
  play = one(".play"),
  zoom = one("#zoomView");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let step = 0,
  playing = !reduced.matches,
  visible = false,
  timer;
function schedule() {
  clearTimeout(timer);
  play.setAttribute(
    "aria-label",
    playing ? "Pause walkthrough" : "Play walkthrough",
  );
  walk.classList.toggle("running", playing);
  if (playing && visible && !document.hidden && !one("dialog[open]"))
    timer = setTimeout(() => showStep(step + 1), 5200);
}
function showStep(next) {
  step = (next + frames.length) % frames.length;
  frames.forEach((frame, i) => (frame.hidden = i !== step));
  schedule();
}
function move(delta) {
  playing = false;
  showStep(step + delta);
}
one(".before").onclick = () => move(-1);
one(".after").onclick = () => move(1);
play.onclick = () => {
  playing = !playing;
  schedule();
};
walk.onkeydown = (e) => {
  if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
    e.preventDefault();
    move(e.key === "ArrowLeft" ? -1 : 1);
  }
};
one(".walk-buttons").hidden = false;
reduced.addEventListener("change", () => {
  playing = false;
  schedule();
});
new IntersectionObserver(
  ([entry]) => {
    visible = entry.isIntersecting && entry.intersectionRatio >= 0.2;
    schedule();
  },
  { threshold: 0.2 },
).observe(walk);
document.addEventListener("visibilitychange", schedule);
document.addEventListener("toggle", schedule, true);
for (const shot of document.querySelectorAll(".shot")) {
  shot.addEventListener("click", (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    playing = false;
    schedule();
    const image = one("#zoomView img");
    image.src = shot.href;
    image.alt = shot.querySelector("img").alt;
    image.classList.remove("magnified");
    zoom.showModal();
  });
}
one("#zoomView img").onclick = (event) =>
  event.target.classList.toggle("magnified");
one("#zoomView button").onclick = () => zoom.close();
zoom.onclick = (event) => {
  if (event.target === zoom) zoom.close();
};
function syncShots() {
  const suffix =
    document.documentElement.dataset.theme === "dark" ? "-dark" : "";
  for (const image of document.querySelectorAll('.shot img[src^="/views/"]')) {
    image.src = image
      .getAttribute("src")
      .replace(/(-dark)?\.webp$/, suffix + ".webp");
    image.closest("a").href = image.src;
  }
}
syncShots();
window.addEventListener("themechange", syncShots);
const copy = one("#copy");
if (copy) {
  copy.hidden = false;
  copy.onclick = async () => {
    const template = one("#template");
    try {
      await navigator.clipboard.writeText(template.innerText);
      one("#copy-status").textContent = "Template copied.";
    } catch {
      const range = document.createRange();
      range.selectNodeContents(template);
      const selection = getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      one("#copy-status").textContent =
        "Template selected. Use your device’s Copy command.";
    }
  };
}
watchRelease(({ version, release }) => {
  const link = one("#version");
  link.textContent = "Lotus " + version + " · Stable";
  link.href =
    "https://github.com/ladyalcina/lotus/releases/tag/" + release.tag_name;
});
