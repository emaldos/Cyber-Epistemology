(() => {
  "use strict";
  const globalScope = typeof window !== "undefined" ? window : globalThis;
  const hasDocument = typeof document !== "undefined";
  const storageKey = "cyberEpistemology.readingHistory";
  const historyLimit = 20;
  const headingOffset = 140;
  const saveDelay = 500;
  const textLimit = 90;
  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const sectionLabels = { "home": "Home", "system-files": "Operating Systems", "commands": "Commands", "guides": "Guides", "kali-tools": "Kali Tools", "websites": "Cyber Websites", "utilities": "Utilities", "cheat-sheet": "My Cheat Sheet", "start-here": "Start Here", "study-planner": "Study Planner", "roadmap": "Certification Roadmap", "glossary": "Glossary", "awareness": "Personal Security", "about": "About", "attack-index": "ATT&CK Index", "ai-security": "AI Security" };
  const safePagePathPattern = /^[A-Za-z0-9_\-./]+\.html$/;
  const safeHeadingPattern = /^[A-Za-z0-9_\-.:]*$/;
  const cleanText = (text, limit = textLimit) => {
    const cleaned = String(text || "").replace(/\s+/g, " ").trim();
    return cleaned.length <= limit ? cleaned : cleaned.slice(0, limit - 3).trimEnd() + "...";
  };
  const isSafePagePath = path => typeof path === "string" && path.length <= 200 && safePagePathPattern.test(path) && !path.includes("..") && !path.startsWith("/") && !path.includes("//");
  const describeSection = section => sectionLabels[section] || cleanText(String(section || "").replace(/-/g, " ").replace(/\b[a-z]/g, letter => letter.toUpperCase()), 40);
  const relativePagePath = (pathname, rootPath) => {
    const depth = (String(rootPath || "").match(/\.\.\//g) || []).length;
    let decodedPath = String(pathname || "");
    try {
      decodedPath = decodeURIComponent(decodedPath);
    } catch (error) {
      decodedPath = String(pathname || "");
    }
    const segments = decodedPath.replace(/\\/g, "/").split("/").filter(Boolean);
    if (!segments.length || !/\.html?$/i.test(segments[segments.length - 1])) segments.push("index.html");
    return segments.slice(-(depth + 1)).join("/");
  };
  const isValidEntry = entry => Boolean(entry) && typeof entry === "object" && isSafePagePath(entry.url) && typeof entry.title === "string" && typeof entry.time === "string" && !Number.isNaN(Date.parse(entry.time));
  const sanitizeEntry = entry => {
    const headingId = typeof entry.headingId === "string" && entry.headingId.length <= 120 && safeHeadingPattern.test(entry.headingId) ? entry.headingId : "";
    const progress = Number.isFinite(entry.progress) ? Math.max(0, Math.min(100, Math.round(entry.progress))) : 0;
    return { url: entry.url, title: cleanText(entry.title, 120), section: cleanText(entry.section, 40), sectionLabel: cleanText(entry.sectionLabel, 60), headingId, headingText: headingId ? cleanText(entry.headingText) : "", progress, time: new Date(Date.parse(entry.time)).toISOString() };
  };
  const sanitizeHistory = value => {
    if (!Array.isArray(value)) return [];
    const seenUrls = new Set();
    return value.filter(isValidEntry).map(sanitizeEntry).sort((first, second) => Date.parse(second.time) - Date.parse(first.time)).filter(entry => {
      if (seenUrls.has(entry.url)) return false;
      seenUrls.add(entry.url);
      return true;
    }).slice(0, historyLimit);
  };
  const recordVisit = (history, entry, limit = historyLimit) => {
    if (!isValidEntry(entry)) return sanitizeHistory(history).slice(0, limit);
    const sanitizedEntry = sanitizeEntry(entry);
    return [sanitizedEntry].concat(sanitizeHistory(history).filter(existing => existing.url !== sanitizedEntry.url)).slice(0, limit);
  };
  const mergeHistories = (first, second, limit = historyLimit) => sanitizeHistory(sanitizeHistory(first).concat(sanitizeHistory(second)).sort((older, newer) => Date.parse(newer.time) - Date.parse(older.time))).slice(0, limit);
  const pickContinueEntry = (history, currentUrl) => sanitizeHistory(history).find(entry => entry.url !== currentUrl && entry.section !== "home") || null;
  const formatRelativeTime = (isoTime, now = new Date()) => {
    const then = new Date(isoTime);
    const elapsedSeconds = Math.max(0, Math.round((now.getTime() - then.getTime()) / 1000));
    if (elapsedSeconds < 60) return "just now";
    const elapsedMinutes = Math.floor(elapsedSeconds / 60);
    if (elapsedMinutes < 60) return elapsedMinutes + (elapsedMinutes === 1 ? " minute ago" : " minutes ago");
    const elapsedHours = Math.floor(elapsedMinutes / 60);
    if (elapsedHours < 24) return elapsedHours + (elapsedHours === 1 ? " hour ago" : " hours ago");
    const elapsedDays = Math.floor(elapsedHours / 24);
    if (elapsedDays === 1) return "yesterday";
    if (elapsedDays < 7) return elapsedDays + " days ago";
    return then.getDate() + " " + monthNames[then.getMonth()] + " " + then.getFullYear();
  };
  const buildEntryHref = (entry, rootPath) => (rootPath || "") + entry.url + (entry.headingId ? "#" + entry.headingId : "");
  const readHistory = () => {
    try {
      return sanitizeHistory(JSON.parse(globalScope.localStorage.getItem(storageKey) || "[]"));
    } catch (error) {
      return [];
    }
  };
  const writeHistory = history => {
    try {
      globalScope.localStorage.setItem(storageKey, JSON.stringify(history));
      return true;
    } catch (error) {
      return false;
    }
  };
  const clearHistory = () => {
    try {
      globalScope.localStorage.removeItem(storageKey);
      return true;
    } catch (error) {
      return false;
    }
  };
  const rootPath = () => (hasDocument && document.body && document.body.dataset.root) || "";
  const currentPagePath = () => relativePagePath(globalScope.location.pathname, rootPath());
  const createElement = (tagName, properties = {}, children = []) => {
    const element = document.createElement(tagName);
    Object.entries(properties).forEach(([name, value]) => {
      if (name === "className") element.className = value;
      else if (name === "text") element.textContent = value;
      else element.setAttribute(name, value);
    });
    children.filter(Boolean).forEach(child => element.append(child));
    return element;
  };
  const describePage = () => {
    const section = document.body.dataset.section || "";
    const titleElement = document.querySelector("main h1") || document.querySelector("h1");
    const eyebrow = document.querySelector(".hero-eyebrow");
    const title = cleanText(titleElement ? titleElement.textContent : document.title.split("|")[0], 120);
    return { url: currentPagePath(), title: title || currentPagePath(), section, sectionLabel: sectionLabels[section] || cleanText(eyebrow ? eyebrow.textContent : "", 60) || describeSection(section) };
  };
  const headingCandidates = () => [...document.querySelectorAll("main section.panel[id], main h2[id], main h3[id]")];
  const describeHeading = element => {
    if (!element) return { headingId: "", headingText: "" };
    const titleElement = element.matches("section") ? element.querySelector(".panel-title, h2, h3") : element;
    return { headingId: element.id, headingText: cleanText(titleElement ? titleElement.textContent : element.id) };
  };
  const findHeadingInView = () => {
    let headingInView = null;
    headingCandidates().forEach(element => {
      if (element.getBoundingClientRect().top <= headingOffset) headingInView = element;
    });
    return headingInView;
  };
  const readProgress = () => {
    const scrollable = document.documentElement.scrollHeight - globalScope.innerHeight;
    return scrollable > 0 ? Math.max(0, Math.min(100, Math.round(globalScope.scrollY / scrollable * 100))) : 0;
  };
  const saveCurrentPage = position => {
    const page = describePage();
    if (!isSafePagePath(page.url)) return false;
    const history = readHistory();
    const previous = history.find(entry => entry.url === page.url);
    const kept = position || (previous ? { headingId: previous.headingId, headingText: previous.headingText, progress: previous.progress } : { headingId: "", headingText: "", progress: 0 });
    return writeHistory(recordVisit(history, { ...page, ...kept, time: new Date().toISOString() }));
  };
  const shouldRecord = () => hasDocument && document.body && document.body.dataset.readingHistory !== "off" && (document.body.dataset.section || "") !== "home";
  let isTracking = false;
  const trackCurrentPage = () => {
    if (isTracking || !shouldRecord()) return false;
    isTracking = true;
    saveCurrentPage(null);
    let hasScrolled = false;
    let isFramePending = false;
    let saveTimer = 0;
    const savePosition = () => {
      globalScope.clearTimeout(saveTimer);
      saveTimer = 0;
      if (hasScrolled) saveCurrentPage({ ...describeHeading(findHeadingInView()), progress: readProgress() });
    };
    globalScope.addEventListener("scroll", () => {
      if (isFramePending) return;
      isFramePending = true;
      globalScope.requestAnimationFrame(() => {
        isFramePending = false;
        hasScrolled = true;
        globalScope.clearTimeout(saveTimer);
        saveTimer = globalScope.setTimeout(savePosition, saveDelay);
      });
    }, { passive: true });
    globalScope.addEventListener("pagehide", savePosition);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") savePosition();
    });
    return true;
  };
  const describeEntry = entry => [entry.sectionLabel || describeSection(entry.section), entry.headingText].filter(Boolean);
  const renderContinueCard = (container, options = {}) => {
    if (!container) return false;
    const entry = pickContinueEntry(readHistory(), options.currentUrl === undefined ? currentPagePath() : options.currentUrl);
    container.replaceChildren();
    container.hidden = !entry;
    if (!entry) return false;
    const details = describeEntry(entry).map(text => createElement("span", { className: "reading-detail", text }));
    details.push(createElement("time", { className: "reading-detail", datetime: entry.time, text: formatRelativeTime(entry.time) }));
    const progressBar = entry.progress > 0 ? createElement("span", { className: "reading-continue-progress", role: "img", "aria-label": entry.progress + " percent read" }, [createElement("progress", { className: "reading-continue-meter", max: "100", value: String(entry.progress) })]) : null;
    container.append(createElement("a", { className: "reading-continue", href: buildEntryHref(entry, options.rootPath === undefined ? rootPath() : options.rootPath) }, [
      createElement("span", { className: "reading-continue-label", text: options.label || "Continue where you left off" }),
      createElement("span", { className: "reading-continue-title", text: entry.title }),
      createElement("span", { className: "reading-details" }, details),
      progressBar,
      createElement("span", { className: "reading-continue-action", text: entry.headingText ? "Resume at " + entry.headingText : "Open page" })
    ]));
    return true;
  };
  const renderRecentList = (container, options = {}) => {
    if (!container) return 0;
    const limit = Number.isInteger(options.limit) && options.limit > 0 ? options.limit : 6;
    const currentUrl = options.currentUrl === undefined ? currentPagePath() : options.currentUrl;
    const usedRootPath = options.rootPath === undefined ? rootPath() : options.rootPath;
    const entries = readHistory().filter(entry => options.includeCurrent || entry.url !== currentUrl).slice(0, limit);
    container.replaceChildren();
    container.hidden = !entries.length;
    if (!entries.length) return 0;
    const headingTag = /^h[2-6]$/.test(options.headingTag || "") ? options.headingTag : "h2";
    const header = createElement("div", { className: "reading-recent-header" }, [createElement(headingTag, { className: "reading-recent-title", text: options.title || "Recently viewed" })]);
    if (options.showClear !== false) {
      const clearButton = createElement("button", { className: "reading-recent-clear", type: "button", text: "Clear history" });
      clearButton.addEventListener("click", () => {
        if (!globalScope.confirm("Clear your reading history? Your stars and study plan are not affected.")) return;
        clearHistory();
        renderRecentList(container, options);
        document.querySelectorAll("[data-reading-continue]").forEach(card => renderContinueCard(card));
      });
      header.append(clearButton);
    }
    const items = entries.map(entry => createElement("div", { className: "reading-recent-item", role: "listitem" }, [createElement("a", { className: "reading-recent-link", href: buildEntryHref(entry, usedRootPath) }, [
      createElement("span", { className: "reading-recent-name", text: entry.title }),
      createElement("span", { className: "reading-details" }, describeEntry(entry).map(text => createElement("span", { className: "reading-detail", text })).concat([createElement("time", { className: "reading-detail", datetime: entry.time, text: formatRelativeTime(entry.time) })]))
    ])]));
    container.append(createElement("div", { className: "reading-recent" }, [header, createElement("div", { className: "reading-recent-list", role: "list" }, items)]));
    return entries.length;
  };
  const renderAll = () => {
    document.querySelectorAll("[data-reading-continue]").forEach(container => renderContinueCard(container));
    document.querySelectorAll("[data-reading-recent]").forEach(container => renderRecentList(container, { limit: Number.parseInt(container.dataset.readingRecent, 10) || 6 }));
  };
  const initialize = () => {
    renderAll();
    trackCurrentPage();
    globalScope.addEventListener("storage", event => {
      if (event.key === storageKey || event.key === null) renderAll();
    });
  };
  const api = { storageKey, historyLimit, sectionLabels, read: readHistory, clear: clearHistory, trackCurrentPage, renderContinueCard, renderRecentList, renderAll, relativePagePath, isSafePagePath, isValidEntry, sanitizeHistory, recordVisit, mergeHistories, pickContinueEntry, formatRelativeTime, buildEntryHref, describeSection };
  globalScope.CyberEpistemologyReadingHistory = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (!hasDocument) return;
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initialize);
  else initialize();
})();
