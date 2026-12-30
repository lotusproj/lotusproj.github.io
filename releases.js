// Use the same public stable release feed as the Lotus desktop updater.
function watchRelease(onRelease, onUnavailable = () => {}) {
  const releaseFeed =
    "https://api.github.com/repos/ladyalcina/lotus/releases/latest";
  const releaseInterval = 5 * 60 * 1000;
  let lastCheck = 0;
  async function refreshRelease() {
    if (document.hidden || Date.now() - lastCheck < releaseInterval) return;
    lastCheck = Date.now();
    let release;
    try {
      const response = await fetch(releaseFeed, {
        credentials: "omit",
        referrerPolicy: "no-referrer",
        signal: AbortSignal.timeout(10000),
      });
      if (!response.ok) return onUnavailable();
      release = await response.json();
    } catch {
      return onUnavailable();
    }
    if (!release || release.draft || release.prerelease) return onUnavailable();
    const match = /^v?(\d+\.\d+\.\d+)$/.exec(release.tag_name);
    if (!match) return onUnavailable();
    onRelease({ version: match[1], release });
  }
  refreshRelease();
  setInterval(refreshRelease, releaseInterval);
  document.addEventListener("visibilitychange", refreshRelease);
  window.addEventListener("pageshow", refreshRelease);
}
