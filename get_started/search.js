(() => {
  const dialog = document.createElement("dialog");
  dialog.id = "docs-finder";
  dialog.setAttribute("aria-label", "Search Lotus documentation");
  dialog.innerHTML =
    '<form method="dialog"><input type="search" aria-label="Search docs" placeholder="Search Lotus docs…" autocomplete="off" autofocus><button aria-label="Close search">Esc</button></form><div role="status"></div><div class="matches"></div>';
  document.body.append(dialog);
  const input = dialog.querySelector("input"),
    results = dialog.querySelector(".matches"),
    status = dialog.querySelector("[role=status]");
  let index;
  function render() {
    const words = input.value.toLowerCase().trim().split(/\s+/);
    const matches = index
      .filter(([, , , , text]) => words.every((word) => text.includes(word)))
      .sort((a, b) => score(b) - score(a));
    function score(row) {
      return words.filter((w) => row[1].toLowerCase().includes(w)).length;
    }
    results.replaceChildren();
    status.textContent = matches.length
      ? matches.length + " topics"
      : "No matches. Try a different keyword.";
    for (const [group, title, url, text] of matches) {
      const link = document.createElement("a");
      link.href = url;
      const heading = document.createElement("strong"),
        summary = document.createElement("span");
      heading.textContent = title + " · " + group;
      const start = Math.max(0, text.toLowerCase().indexOf(words[0]) - 34);
      summary.textContent =
        (start ? "…" : "") +
        text.slice(start, start + 135) +
        (text.length > start + 135 ? "…" : "");
      link.append(heading, summary);
      results.append(link);
    }
    results.scrollTop = 0;
  }
  async function open() {
    if (document.querySelector("dialog[open]")) return;
    dialog.showModal();
    input.value = "";
    input.focus();
    if (!index) {
      status.textContent = "Loading topics…";
      try {
        const response = await fetch("/get_started/topics.json?v=6.7.0");
        if (!response.ok) throw Error();
        const rows = await response.json();
        index = rows.map((row) => [
          ...row,
          [row[0], row[1], row[3]].join(" ").toLowerCase(),
        ]);
      } catch {
        status.textContent = "Search is unavailable. Browse the guide instead.";
        const link = document.createElement("a");
        link.href = "/get_started/";
        link.textContent = "Browse guides";
        results.replaceChildren(link);
        return;
      }
    }
    render();
  }
  for (const button of document.querySelectorAll("[data-doc-search]")) {
    button.hidden = false;
    button.onclick = open;
  }
  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      open();
    }
  });
  dialog.addEventListener("keydown", (e) => {
    if (e.target === input && e.key === "Enter") {
      e.preventDefault();
      results.firstElementChild?.click();
    }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const links = [input, ...results.children],
        i = links.indexOf(e.target);
      links[
        (i + links.length + (e.key === "ArrowDown" ? 1 : -1)) % links.length
      ].focus();
    }
  });
  input.oninput = () => {
    if (index) render();
  };
  dialog.onclick = (e) => {
    if (e.target === dialog) dialog.close();
  };
})();
