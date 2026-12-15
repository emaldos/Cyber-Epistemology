(() => {
  "use strict";
  const themeStorageKey = "cyberEpistemology.theme";
  const densityStorageKey = "cyberEpistemology.tableDensity";
  const themes = ["dark", "light", "contrast"];
  const themeLabels = { dark: "Dark", light: "Light", contrast: "High contrast" };
  const themeColors = { dark: "#0a0e17", light: "#f4f6fb", contrast: "#000000" };
  const densities = ["comfortable", "compact"];
  const lightScheme = window.matchMedia("(prefers-color-scheme: light)");
  const moreContrast = window.matchMedia("(prefers-contrast: more)");
  const readSaved = (storageKey, allowedValues) => {
    try {
      const savedValue = window.localStorage.getItem(storageKey);
      return allowedValues.includes(savedValue) ? savedValue : null;
    } catch (error) {
      return null;
    }
  };
  const save = (storageKey, value) => {
    try {
      window.localStorage.setItem(storageKey, value);
      return true;
    } catch (error) {
      return false;
    }
  };
  const systemTheme = () => moreContrast.matches ? "contrast" : lightScheme.matches ? "light" : "dark";
  const applyTheme = theme => {
    document.documentElement.dataset.theme = theme;
    const themeColor = document.querySelector("meta[name='theme-color']");
    if (themeColor) themeColor.setAttribute("content", themeColors[theme]);
    document.dispatchEvent(new CustomEvent("themechange", { detail: { theme } }));
  };
  const applyDensity = density => {
    document.documentElement.dataset.density = density;
    document.dispatchEvent(new CustomEvent("densitychange", { detail: { density } }));
  };
  const currentTheme = () => document.documentElement.dataset.theme || "dark";
  const currentDensity = () => document.documentElement.dataset.density || "comfortable";
  const nextTheme = () => themes[(themes.indexOf(currentTheme()) + 1) % themes.length];
  const setTheme = theme => {
    if (!themes.includes(theme)) return;
    save(themeStorageKey, theme);
    applyTheme(theme);
  };
  const setDensity = density => {
    if (!densities.includes(density)) return;
    save(densityStorageKey, density);
    applyDensity(density);
  };
  const followSystemTheme = () => {
    if (!readSaved(themeStorageKey, themes)) applyTheme(systemTheme());
  };
  applyTheme(readSaved(themeStorageKey, themes) || systemTheme());
  applyDensity(readSaved(densityStorageKey, densities) || "comfortable");
  lightScheme.addEventListener("change", followSystemTheme);
  moreContrast.addEventListener("change", followSystemTheme);
  window.addEventListener("storage", event => {
    if (event.key === themeStorageKey) applyTheme(readSaved(themeStorageKey, themes) || systemTheme());
    if (event.key === densityStorageKey) applyDensity(readSaved(densityStorageKey, densities) || "comfortable");
  });
  window.siteTheme = Object.freeze({ themeLabels, currentTheme, nextTheme, setTheme, currentDensity, setDensity });
})();
