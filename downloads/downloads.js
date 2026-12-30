const table = document.querySelector("table");
const statusLine = document.querySelector("#status");
const releases = "https://github.com/ladyalcina/lotus/releases";
const packageTypes = [
  ["Windows", /-windows-(amd64|arm64)-setup\.exe$/, "Installer", "EXE"],
  ["Windows", /-windows-(amd64|arm64)\.zip$/, "ZIP archive", "ZIP"],
  ["Linux", /_(amd64|arm64)\.deb$/, "Debian / Ubuntu", "DEB"],
  ["Linux", /\.(x86_64|aarch64)\.rpm$/, "Fedora / RHEL", "RPM"],
  ["Linux", /-linux-(amd64|arm64)\.tar\.gz$/, "Linux archive", "TAR.GZ"],
];

function unavailable() {
  statusLine.hidden = false;
  statusLine.querySelector("span").textContent = table.hidden
    ? "Couldn’t load the download list."
    : "Couldn’t refresh this list. Check GitHub for newer files.";
}

function renderPackages({ version, release }) {
  // Only link uploaded assets from the exact published tag in the Lotus repository.
  if (!Array.isArray(release.assets)) return unavailable();
  const prefix = releases + "/download/" + release.tag_name + "/";
  const files = release.assets.filter(
    (file) =>
      file.state === "uploaded" &&
      file.size > 0 &&
      file.browser_download_url === prefix + encodeURIComponent(file.name),
  );
  const groups = new Map();
  for (const [platform, pattern, label, extension] of packageTypes) {
    for (const file of files) {
      const match = pattern.exec(file.name);
      if (!match) continue;
      const arch = ["amd64", "x86_64"].includes(match[1]) ? "x64" : "ARM64";
      if (!groups.has(platform)) groups.set(platform, []);
      groups.get(platform).push({ file, arch, label, extension });
    }
  }
  if (!groups.size) return unavailable();
  const versionLink = document.querySelector("#version");
  versionLink.textContent = "v" + version + " · Stable";
  versionLink.href = document.querySelector("#notes").href =
    releases + "/tag/" + release.tag_name;
  const published = document.querySelector("#published");
  published.dateTime = release.published_at;
  published.textContent = new Date(release.published_at).toLocaleDateString(
    "en-US",
    { month: "short", day: "numeric", year: "numeric" },
  );
  // Keep keyboard focus in place on ordinary five-minute refreshes.
  const revision = JSON.stringify(
    files.map((file) => [file.id, file.name, file.size]),
  );
  if (
    table.dataset.revision !== revision ||
    table.dataset.tag !== release.tag_name
  ) {
    const bodies = [];
    for (const [platform, packages] of groups) {
      const body = document.createElement("tbody");
      for (const [index, item] of packages.entries()) {
        const row = document
          .querySelector("#package")
          .content.firstElementChild.cloneNode(true);
        if (!index) {
          const heading = document.createElement("th");
          heading.scope = "rowgroup";
          heading.rowSpan = packages.length;
          heading.innerHTML =
            '<div><svg aria-hidden="true"><use href="#' +
            platform.toLowerCase() +
            '"/></svg>' +
            platform +
            "</div>";
          row.prepend(heading);
        }
        row.querySelector(".arch").textContent = item.arch;
        row.querySelector(".package strong").textContent = item.label;
        row.querySelector(".package span").textContent = item.extension;
        row.querySelector(".size").textContent =
          (item.file.size / 1e6).toFixed(1) + " MB";
        const link = row.querySelector("a");
        link.href = item.file.browser_download_url;
        link.title = item.file.name;
        link.setAttribute(
          "aria-label",
          ["Download", platform, item.arch, item.label, item.extension].join(
            " ",
          ),
        );
        body.append(row);
      }
      bodies.push(body);
    }
    table.replaceChildren(table.tHead, ...bodies);
    table.dataset.revision = revision;
    table.dataset.tag = release.tag_name;
    for (const [id, name] of [
      ["checksums", "SHA256SUMS"],
      ["key", "lotus-release-signing-key.asc"],
    ]) {
      const link = document.getElementById(id);
      const file = files.find((item) => item.name === name);
      link.hidden = !file;
      if (file) link.href = file.browser_download_url;
      else link.removeAttribute("href");
    }
    document.querySelector("#integrity").hidden =
      !document.querySelector("#integrity a[href]");
  }
  statusLine.hidden = true;
  table.hidden = false;
}
watchRelease(renderPackages, unavailable);
