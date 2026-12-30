const topics = document.querySelector("#topics");
const contentsButton = document.querySelector("#contents");
const input = document.querySelector("#search");
const compact = matchMedia("(max-width:860px)");
const entries = [...document.querySelectorAll("#links a")].map((link) => {
  const section = document.querySelector(link.hash);
  return {
    link,
    section,
    text: (link.textContent + " " + section.textContent)
      .toLowerCase()
      .replace(/\s+/g, " "),
  };
});

function setContents(open) {
  contentsButton.hidden = !compact.matches;
  contentsButton.setAttribute("aria-expanded", String(open));
  topics.hidden = compact.matches && !open;
}
setContents(false);
compact.addEventListener("change", () => setContents(false));
contentsButton.onclick = () => setContents(topics.hidden);

function filterTopics() {
  const words = input.value.trim().toLowerCase().split(/\s+/);
  const matched = entries.filter(({ link, text }) => {
    link.hidden = !words.every((word) => text.includes(word));
    return !link.hidden;
  });
  document.querySelectorAll(".group").forEach((group) => {
    group.hidden = !group.querySelector("a:not([hidden])");
  });
  document.querySelector("#empty").hidden = matched.length > 0;
  return matched;
}
input.closest("label").hidden = false;
input.addEventListener("input", filterTopics);
input.addEventListener("keydown", (event) => {
  if (event.key === "Enter") filterTopics()[0]?.link.click();
});
document.addEventListener("keydown", (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    setContents(true);
    input.focus();
    input.select();
  } else if (
    event.key === "Escape" &&
    topics.contains(document.activeElement)
  ) {
    if (input.value) {
      input.value = "";
      filterTopics();
      input.focus();
    } else if (compact.matches) {
      setContents(false);
      contentsButton.focus();
    } else input.blur();
  }
});
for (const { link, section } of entries) {
  link.addEventListener("click", () => {
    if (input.value.trim()) {
      const words = input.value.toLowerCase().trim().split(/\s+/);
      for (const answer of section.querySelectorAll("details")) {
        if (
          words.every((word) => answer.textContent.toLowerCase().includes(word))
        )
          answer.open = true;
      }
    }
    setContents(false);
    input.value = "";
    filterTopics();
    section.focus({ preventScroll: true });
  });
}
function highlightTopic() {
  const bottom =
    window.scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
  const active = bottom
    ? entries.at(-1)
    : entries
        .filter(({ section }) => section.getBoundingClientRect().top <= 100)
        .at(-1) || entries[0];
  for (const entry of entries) {
    if (entry === active) entry.link.setAttribute("aria-current", "location");
    else entry.link.removeAttribute("aria-current");
  }
}
window.addEventListener("scroll", highlightTopic, { passive: true });
window.addEventListener("resize", highlightTopic);
window.addEventListener("pageshow", highlightTopic);
function updateImages() {
  const dark = document.documentElement.dataset.theme === "dark";
  for (const image of document.querySelectorAll("figure img")) {
    const path = image
      .getAttribute("src")
      .replace(/(-dark)?\.webp$/, dark ? "-dark.webp" : ".webp");
    image.src = path;
    image.closest("a").href = path;
  }
}
window.addEventListener("themechange", updateImages);
updateImages();
watchRelease(({ version, release }) => {
  const link = document.querySelector("#version");
  link.textContent = "Lotus " + version + " · Stable";
  link.href =
    "https://github.com/ladyalcina/lotus/releases/tag/" + release.tag_name;
});
