// utils/theme.js — Theme management (Dark / Light / System)

const ThemeManager = {
  async init() {
    const { theme } = await StorageHelper.getSettings();
    this.apply(theme);
    this.watchSystem();
  },

  apply(theme) {
    const root = document.documentElement;
    root.removeAttribute("data-theme");

    if (theme === "dark") {
      root.setAttribute("data-theme", "dark");
    } else if (theme === "light") {
      root.setAttribute("data-theme", "light");
    } else {
      const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      root.setAttribute("data-theme", prefersDark ? "dark" : "light");
    }
  },

  watchSystem() {
    window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", async () => {
      const { theme } = await StorageHelper.getSettings();
      if (theme === "system") {
        this.apply("system");
      }
    });
  },

  async toggle() {
    const root = document.documentElement;
    const current = root.getAttribute("data-theme");
    const next = current === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    await StorageHelper.set({ theme: next });
    return next;
  }
};