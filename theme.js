const LotusTheme = (() => {
  // Pick the first frame before the stylesheets load. A manual switch
  // reverses only this local day or night, including across reloads.
  const themeKey = "lotus-theme-until";
  let overrideUntil = 0;
  try {
    overrideUntil = Number(localStorage.getItem(themeKey));
  } catch {}
  function localPeriod() {
    const now = new Date();
    const hour = now.getHours();
    const day = hour >= 6 && hour < 18;
    const until = now.setHours(day ? 18 : hour < 6 ? 6 : 30, 0, 0, 0);
    const light = day !== (overrideUntil === until);
    return { until, theme: light ? "light" : "dark" };
  }
  document.documentElement.dataset.theme = localPeriod().theme;
  const lang = (en, ir) => (document.documentElement.lang === "fa" ? ir : en);
  function themeLabel() {
    const themeButton = document.getElementById("theme");
    if (!themeButton) return;
    themeButton.ariaLabel =
      document.documentElement.dataset.theme === "dark"
        ? lang("Switch to light mode", "تغییر به حالت روشن")
        : lang("Switch to dark mode", "تغییر به حالت تاریک");
    const period = localPeriod();
    const next = new Date(period.until).toLocaleTimeString(
      lang("en-GB", "fa-IR"),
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
  document.addEventListener("DOMContentLoaded", () => {
    followClock();
    document.getElementById("theme").onclick = () => {
      if (
        document.startViewTransition &&
        !window.paused &&
        !matchMedia("(prefers-reduced-motion: reduce)").matches
      )
        document.startViewTransition(switchTheme);
      else switchTheme();
    };
  });

  // Recheck the local clock at minute boundaries and immediately after sleep,
  // timezone changes while away, or a switch in another Lotus tab.
  let themeTimer;
  function followClock() {
    clearTimeout(themeTimer);
    if (document.hidden) return;
    syncTheme();
    themeTimer = setTimeout(followClock, 60000 - (Date.now() % 60000));
  }
  // A page restored from the back-forward cache may have missed a change
  // made on the other page in the same tab.
  function readPreference() {
    try {
      overrideUntil = Number(localStorage.getItem(themeKey));
    } catch {}
    followClock();
  }
  window.addEventListener("storage", (event) => {
    if (event.key === themeKey || event.key === null) readPreference();
  });
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) readPreference();
    else followClock();
  });
  window.addEventListener("focus", followClock);
  document.addEventListener("visibilitychange", followClock);
  return { label: themeLabel };
})();
