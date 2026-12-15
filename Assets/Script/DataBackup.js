(() => {
  "use strict";
  const globalScope = typeof window !== "undefined" ? window : globalThis;
  const hasDocument = typeof document !== "undefined";
  const keyPrefix = "cyberEpistemology.";
  const backupFormat = "cyberEpistemology.backup";
  const backupVersion = 1;
  const applicationName = "Cyber Epistemology";
  const cheatSheetKey = "cyberEpistemology.cheatSheet";
  const studyPlanKey = "cyberEpistemology.studyPlan";
  const themeKey = "cyberEpistemology.theme";
  const tableDensityKey = "cyberEpistemology.tableDensity";
  const readingHistoryKey = "cyberEpistemology.readingHistory";
  const flashMessageKey = "cyberEpistemology.dataBackupMessage";
  const maximumFileBytes = 5 * 1024 * 1024;
  const maximumValueLength = 2 * 1024 * 1024;
  const readingHistoryLimit = 20;
  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const safePagePathPattern = /^[A-Za-z0-9_\-./]+\.html$/;
  const settingPattern = /^[A-Za-z0-9_-]{1,40}$/;
  const actionLabels = { add: "Added", replace: "Replaced", merge: "Merged", keep: "Kept as is", same: "No change", remove: "Removed" };
  const pluralize = (count, singular, plural) => count + " " + (count === 1 ? singular : plural);
  const formatBytes = length => length < 1024 ? length + " B" : length < 1024 * 1024 ? (length / 1024).toFixed(1) + " KB" : (length / 1024 / 1024).toFixed(1) + " MB";
  const padNumber = value => String(value).padStart(2, "0");
  const formatDate = isoTime => {
    const date = new Date(isoTime);
    if (Number.isNaN(date.getTime())) return "an unknown date";
    return date.getDate() + " " + monthNames[date.getMonth()] + " " + date.getFullYear() + ", " + padNumber(date.getHours()) + ":" + padNumber(date.getMinutes());
  };
  const isSafePagePath = path => typeof path === "string" && path.length <= 200 && safePagePathPattern.test(path) && !path.includes("..") && !path.startsWith("/") && !path.includes("//");
  const parseJson = text => {
    try {
      return { isValid: true, value: JSON.parse(text) };
    } catch (error) {
      return { isValid: false, value: null };
    }
  };
  const isPlainObject = value => Boolean(value) && typeof value === "object" && !Array.isArray(value);
  const isCheatSheetEntry = entry => isPlainObject(entry) && typeof entry.id === "string" && isSafePagePath(entry.pagePath) && Array.isArray(entry.cells) && entry.cells.every(cell => isPlainObject(cell) && typeof cell.text === "string");
  const isReadingHistoryEntry = entry => isPlainObject(entry) && isSafePagePath(entry.url) && typeof entry.title === "string" && typeof entry.time === "string" && !Number.isNaN(Date.parse(entry.time));
  const cleanList = (rawValue, isValidItem, itemName) => {
    const parsed = parseJson(rawValue);
    if (!parsed.isValid || !Array.isArray(parsed.value)) return { value: null, warning: "is not a list" };
    const validItems = parsed.value.filter(isValidItem);
    const droppedCount = parsed.value.length - validItems.length;
    return { value: JSON.stringify(validItems), warning: droppedCount ? "skipped " + pluralize(droppedCount, "damaged " + itemName, "damaged " + itemName + "s") : "" };
  };
  const cleanStudyPlan = rawValue => {
    const parsed = parseJson(rawValue);
    if (!parsed.isValid || !isPlainObject(parsed.value)) return { value: null, warning: "is not a study plan" };
    const plan = { ...parsed.value };
    if ("doneWeeks" in plan) plan.doneWeeks = Array.isArray(plan.doneWeeks) ? [...new Set(plan.doneWeeks.filter(Number.isInteger))].sort((first, second) => first - second) : [];
    return { value: JSON.stringify(plan), warning: "" };
  };
  const cleanSetting = rawValue => settingPattern.test(rawValue) ? { value: rawValue, warning: "" } : { value: null, warning: "is not a valid setting" };
  const readList = rawValue => {
    const parsed = parseJson(rawValue || "[]");
    return parsed.isValid && Array.isArray(parsed.value) ? parsed.value : [];
  };
  const readObject = rawValue => {
    const parsed = parseJson(rawValue || "null");
    return parsed.isValid && isPlainObject(parsed.value) ? parsed.value : null;
  };
  const mergeCheatSheet = (currentValue, incomingValue) => {
    const merged = new Map(readList(currentValue).map(entry => [entry.id, entry]));
    readList(incomingValue).forEach(entry => merged.set(entry.id, entry));
    return JSON.stringify([...merged.values()]);
  };
  const mergeReadingHistory = (currentValue, incomingValue) => {
    const seenUrls = new Set();
    return JSON.stringify(readList(currentValue).concat(readList(incomingValue)).filter(isReadingHistoryEntry).sort((first, second) => Date.parse(second.time) - Date.parse(first.time)).filter(entry => {
      if (seenUrls.has(entry.url)) return false;
      seenUrls.add(entry.url);
      return true;
    }).slice(0, readingHistoryLimit));
  };
  const mergeStudyPlan = (currentValue, incomingValue) => {
    const currentPlan = readObject(currentValue);
    const incomingPlan = readObject(incomingValue);
    if (!currentPlan || !incomingPlan || currentPlan.fieldId !== incomingPlan.fieldId || currentPlan.levelId !== incomingPlan.levelId) return currentValue;
    const doneWeeks = [...new Set((currentPlan.doneWeeks || []).concat(incomingPlan.doneWeeks || []).filter(Number.isInteger))].sort((first, second) => first - second);
    if (doneWeeks.length === (currentPlan.doneWeeks || []).length) return currentValue;
    return JSON.stringify({ ...currentPlan, doneWeeks });
  };
  const summarizeStudyPlan = rawValue => {
    const plan = readObject(rawValue);
    if (!plan) return "Unreadable";
    const doneCount = Array.isArray(plan.doneWeeks) ? plan.doneWeeks.length : 0;
    return [plan.fieldId, plan.levelId].filter(part => typeof part === "string" && part).join(", ") + (plan.fieldId ? ": " : "") + pluralize(doneCount, "week done", "weeks done");
  };
  const knownKeys = [
    { key: cheatSheetKey, label: "My Cheat Sheet stars", clean: rawValue => cleanList(rawValue, isCheatSheetEntry, "star"), merge: mergeCheatSheet, summarize: rawValue => pluralize(readList(rawValue).length, "starred item", "starred items") },
    { key: studyPlanKey, label: "Study plan", clean: cleanStudyPlan, merge: mergeStudyPlan, summarize: summarizeStudyPlan },
    { key: readingHistoryKey, label: "Reading history", clean: rawValue => cleanList(rawValue, isReadingHistoryEntry, "page"), merge: mergeReadingHistory, summarize: rawValue => pluralize(readList(rawValue).length, "page", "pages") },
    { key: themeKey, label: "Theme", clean: cleanSetting, merge: currentValue => currentValue, summarize: rawValue => rawValue },
    { key: tableDensityKey, label: "Table density", clean: cleanSetting, merge: currentValue => currentValue, summarize: rawValue => rawValue }
  ];
  const describeUnknownKey = key => {
    const words = key.slice(keyPrefix.length).replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/[._-]+/g, " ").trim().toLowerCase();
    return words ? words.charAt(0).toUpperCase() + words.slice(1) : key;
  };
  const describeKey = key => knownKeys.find(known => known.key === key) || { key, label: describeUnknownKey(key), clean: rawValue => ({ value: rawValue, warning: "" }), merge: currentValue => currentValue, summarize: rawValue => formatBytes(rawValue.length) + " of saved data" };
  const isSiteKey = key => typeof key === "string" && key.startsWith(keyPrefix) && key.length > keyPrefix.length && key.length <= 120;
  const sortKeys = keys => {
    const order = knownKeys.map(known => known.key);
    const rank = key => order.includes(key) ? order.indexOf(key) : order.length;
    return [...keys].sort((first, second) => rank(first) - rank(second) || first.localeCompare(second));
  };
  const collectSiteData = storage => {
    const items = {};
    const keys = [];
    for (let index = 0; index < storage.length; index++) keys.push(storage.key(index));
    sortKeys(keys.filter(isSiteKey)).forEach(key => {
      const value = storage.getItem(key);
      if (typeof value === "string") items[key] = value;
    });
    return items;
  };
  const buildBackup = (storage, now = new Date()) => ({ format: backupFormat, version: backupVersion, application: applicationName, exportedAt: now.toISOString(), items: collectSiteData(storage) });
  const buildFileName = (now = new Date()) => "Cyber_Epistemology_Backup_" + now.getFullYear() + "-" + padNumber(now.getMonth() + 1) + "-" + padNumber(now.getDate()) + ".json";
  const parseBackup = text => {
    const failure = error => ({ isValid: false, error, items: {}, warnings: [], exportedAt: "", version: 0, isLegacyCheatSheet: false });
    if (typeof text !== "string" || !text.trim()) return failure("The file is empty.");
    if (text.length > maximumFileBytes) return failure("The file is larger than 5 MB, so it is not a backup from this site.");
    const parsed = parseJson(text);
    if (!parsed.isValid) return failure("The file is not valid JSON.");
    let rawItems = null;
    let exportedAt = "";
    let version = backupVersion;
    const isLegacyCheatSheet = Array.isArray(parsed.value);
    if (isLegacyCheatSheet) rawItems = { [cheatSheetKey]: JSON.stringify(parsed.value) };
    else {
      if (!isPlainObject(parsed.value) || parsed.value.format !== backupFormat) return failure("This is not a Cyber Epistemology backup file.");
      if (!Number.isInteger(parsed.value.version) || parsed.value.version < 1) return failure("The backup has no valid version number.");
      if (parsed.value.version > backupVersion) return failure("This backup was made by a newer version of the site. Update the site, then restore it.");
      if (!isPlainObject(parsed.value.items)) return failure("The backup has no saved data in it.");
      rawItems = parsed.value.items;
      version = parsed.value.version;
      exportedAt = typeof parsed.value.exportedAt === "string" && !Number.isNaN(Date.parse(parsed.value.exportedAt)) ? parsed.value.exportedAt : "";
    }
    const items = {};
    const warnings = [];
    sortKeys(Object.keys(rawItems)).forEach(key => {
      const rawValue = rawItems[key];
      if (!isSiteKey(key) || key === flashMessageKey) return warnings.push("Ignored \"" + String(key).slice(0, 60) + "\": it is not a key this site uses.");
      if (typeof rawValue !== "string" || rawValue.length > maximumValueLength) return warnings.push("Ignored " + describeKey(key).label + ": the saved value is damaged.");
      const cleaned = describeKey(key).clean(rawValue);
      if (cleaned.value === null) return warnings.push("Ignored " + describeKey(key).label + ": it " + cleaned.warning + ".");
      if (cleaned.warning) warnings.push(describeKey(key).label + ": " + cleaned.warning + ".");
      items[key] = cleaned.value;
      return null;
    });
    if (!Object.keys(items).length) return { ...failure("The backup has nothing in it that this site can restore."), warnings };
    return { isValid: true, error: "", items, warnings, exportedAt, version, isLegacyCheatSheet };
  };
  const planImport = (currentItems, incomingItems, mode) => {
    const isReplace = mode === "replace";
    const rows = sortKeys(new Set(Object.keys(currentItems).concat(Object.keys(incomingItems)))).map(key => {
      const description = describeKey(key);
      const hasCurrent = key in currentItems;
      const hasIncoming = key in incomingItems;
      const currentValue = hasCurrent ? currentItems[key] : null;
      const incomingValue = hasIncoming ? incomingItems[key] : null;
      let action = "keep";
      let resultValue = currentValue;
      if (!hasIncoming) {
        action = isReplace ? "remove" : "keep";
        resultValue = isReplace ? null : currentValue;
      } else if (!hasCurrent) {
        action = "add";
        resultValue = incomingValue;
      } else if (currentValue === incomingValue) action = "same";
      else if (isReplace) {
        action = "replace";
        resultValue = incomingValue;
      } else {
        resultValue = description.merge(currentValue, incomingValue);
        action = resultValue === currentValue ? "keep" : "merge";
      }
      const summarize = value => value === null ? "Nothing" : description.summarize(value);
      return { key, label: description.label, action, actionLabel: actionLabels[action], currentSummary: summarize(currentValue), incomingSummary: hasIncoming ? summarize(incomingValue) : "Not in the backup", resultSummary: summarize(resultValue), resultValue };
    });
    return { mode: isReplace ? "replace" : "merge", rows, changeCount: rows.filter(row => ["add", "replace", "merge", "remove"].includes(row.action)).length };
  };
  const applyPlan = (storage, plan) => {
    const snapshot = collectSiteData(storage);
    try {
      plan.rows.forEach(row => {
        if (row.action === "remove") storage.removeItem(row.key);
        else if (["add", "replace", "merge"].includes(row.action)) storage.setItem(row.key, row.resultValue);
      });
      return true;
    } catch (error) {
      try {
        Object.keys(collectSiteData(storage)).forEach(key => storage.removeItem(key));
        Object.entries(snapshot).forEach(([key, value]) => storage.setItem(key, value));
      } catch (restoreError) {
        return false;
      }
      return false;
    }
  };
  const clearSiteData = storage => {
    const keys = Object.keys(collectSiteData(storage));
    keys.forEach(key => storage.removeItem(key));
    return keys.length;
  };
  const describeStoredData = storage => Object.entries(collectSiteData(storage)).map(([key, value]) => ({ key, label: describeKey(key).label, summary: describeKey(key).summarize(value), size: formatBytes(value.length) }));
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
  const createRow = (cells, className) => createElement("div", { className: "data-backup-row" + (className ? " " + className : ""), role: "row" }, cells.map(([text, cellClassName, role]) => createElement("span", { className: "data-backup-cell" + (cellClassName ? " " + cellClassName : ""), role: role || "cell", text })));
  const downloadFile = (fileName, text) => {
    const link = createElement("a", { href: URL.createObjectURL(new Blob([text], { type: "application/json" })), download: fileName });
    document.body.append(link);
    link.click();
    link.remove();
    globalScope.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };
  let renderCount = 0;
  const render = (container, options = {}) => {
    if (!container) return null;
    const storage = options.storage || globalScope.localStorage;
    const instanceNumber = ++renderCount;
    const finish = message => {
      if (typeof options.onChange === "function") {
        options.onChange(message);
        refresh();
        showMessage(message);
        return;
      }
      try {
        globalScope.sessionStorage.setItem(flashMessageKey, message);
      } catch (error) {
        showMessage(message);
      }
      globalScope.location.reload();
    };
    const summary = createElement("div", { className: "data-backup-grid data-backup-stored", role: "table", "aria-label": "Data saved in this browser" });
    const message = createElement("p", { className: "data-backup-message", role: "status", "aria-live": "polite", hidden: "" });
    const preview = createElement("div", { className: "data-backup-preview", hidden: "" });
    const fileInput = createElement("input", { className: "data-backup-file", type: "file", accept: "application/json,.json", hidden: "", "aria-label": "Choose a backup file" });
    const exportButton = createElement("button", { className: "data-backup-button", type: "button", text: "Download backup" });
    const importButton = createElement("button", { className: "data-backup-button", type: "button", text: "Restore from a file" });
    const clearButton = createElement("button", { className: "data-backup-button is-danger", type: "button", text: "Clear all site data" });
    const showMessage = (text, isError) => {
      message.textContent = text;
      message.hidden = !text;
      message.classList.toggle("is-error", Boolean(isError));
    };
    const refresh = () => {
      const stored = describeStoredData(storage);
      summary.replaceChildren(createRow([["What", "", "columnheader"], ["Saved in this browser", "", "columnheader"], ["Size", "", "columnheader"]], "is-header"));
      if (!stored.length) summary.append(createElement("div", { className: "data-backup-empty", text: "Nothing is saved yet. Star a row, build a study plan or change the theme and it shows up here." }));
      stored.forEach(item => summary.append(createRow([[item.label, "is-label"], [item.summary], [item.size, "is-number"]])));
      exportButton.disabled = !stored.length;
      clearButton.disabled = !stored.length;
    };
    const closePreview = () => {
      preview.hidden = true;
      preview.replaceChildren();
    };
    const openPreview = (fileName, backup) => {
      let mode = "merge";
      const modeName = "data-backup-mode-" + instanceNumber;
      const table = createElement("div", { className: "data-backup-grid data-backup-plan", role: "table", "aria-label": "What restoring will change" });
      const applyButton = createElement("button", { className: "data-backup-button is-primary", type: "button", text: "Restore now" });
      const cancelButton = createElement("button", { className: "data-backup-button", type: "button", text: "Cancel" });
      const changeNote = createElement("p", { className: "data-backup-note" });
      const renderPlan = () => {
        const plan = planImport(collectSiteData(storage), backup.items, mode);
        table.replaceChildren(createRow([["What", "", "columnheader"], ["In this browser", "", "columnheader"], ["In the backup", "", "columnheader"], ["After restoring", "", "columnheader"]], "is-header"));
        plan.rows.forEach(row => {
          const rowElement = createRow([[row.label, "is-label"], [row.currentSummary], [row.incomingSummary], [row.resultSummary]], "is-" + row.action);
          rowElement.lastChild.append(createElement("span", { className: "data-backup-action is-" + row.action, text: row.actionLabel }));
          table.append(rowElement);
        });
        changeNote.textContent = plan.changeCount ? pluralize(plan.changeCount, "saved item", "saved items") + " will change. Nothing is written until you press Restore now." : "This backup matches what is already saved here, so there is nothing to restore.";
        applyButton.disabled = !plan.changeCount;
        return plan;
      };
      const createModeOption = (value, title, description) => {
        const input = createElement("input", { type: "radio", name: modeName, value });
        input.checked = value === mode;
        input.addEventListener("change", () => {
          mode = value;
          renderPlan();
        });
        return createElement("label", { className: "data-backup-mode" }, [input, createElement("span", { className: "data-backup-mode-text" }, [createElement("strong", { text: title }), createElement("span", { text: description })])]);
      };
      applyButton.addEventListener("click", () => {
        const plan = renderPlan();
        if (!plan.changeCount) return;
        if (plan.mode === "replace" && !globalScope.confirm("Replace the data saved in this browser with the backup? Anything not in the backup is removed. This cannot be undone.")) return;
        if (!applyPlan(storage, plan)) return showMessage("The backup could not be restored because the browser storage is full or blocked. Nothing was changed.", true);
        closePreview();
        return finish("Restored " + pluralize(plan.changeCount, "saved item", "saved items") + " from " + fileName + ".");
      });
      cancelButton.addEventListener("click", () => {
        closePreview();
        showMessage("Restore cancelled. Nothing was changed.");
      });
      const source = backup.isLegacyCheatSheet ? "An older My Cheat Sheet backup (stars only)." : "Backup made on " + formatDate(backup.exportedAt) + ", format version " + backup.version + ".";
      preview.replaceChildren(
        createElement("h3", { className: "data-backup-heading", text: "Preview of " + fileName }),
        createElement("p", { className: "data-backup-note", text: source }),
        createElement("fieldset", { className: "data-backup-modes" }, [createElement("legend", { className: "data-backup-legend", text: "How to restore" }), createModeOption("merge", "Merge", "Keep what is here and add what is missing. Stars and reading history are combined, settings and a different study plan stay as they are."), createModeOption("replace", "Replace", "Make this browser match the backup. Saved data that is not in the backup is removed.")]),
        table,
        backup.warnings.length ? createElement("div", { className: "data-backup-warnings", role: "list" }, backup.warnings.map(text => createElement("p", { className: "data-backup-warning", role: "listitem", text }))) : null,
        changeNote,
        createElement("div", { className: "data-backup-actions" }, [applyButton, cancelButton])
      );
      preview.hidden = false;
      renderPlan();
      if (typeof preview.scrollIntoView === "function") preview.scrollIntoView({ block: "nearest" });
    };
    exportButton.addEventListener("click", () => {
      const backup = buildBackup(storage);
      downloadFile(buildFileName(), JSON.stringify(backup, null, 2));
      showMessage("Backup downloaded with " + pluralize(Object.keys(backup.items).length, "saved item", "saved items") + ". It stays on your device.");
    });
    importButton.addEventListener("click", () => fileInput.click());
    fileInput.addEventListener("change", () => {
      const file = fileInput.files[0];
      fileInput.value = "";
      if (!file) return;
      closePreview();
      if (file.size > maximumFileBytes) return showMessage("That file is larger than 5 MB, so it is not a backup from this site.", true);
      const reader = new FileReader();
      reader.addEventListener("load", () => {
        const backup = parseBackup(String(reader.result));
        if (!backup.isValid) return showMessage(backup.error, true);
        showMessage("");
        return openPreview(file.name, backup);
      });
      reader.addEventListener("error", () => showMessage("The file could not be read.", true));
      reader.readAsText(file);
    });
    clearButton.addEventListener("click", () => {
      const stored = describeStoredData(storage);
      if (!stored.length) return;
      if (!globalScope.confirm("Remove everything this site saved in this browser?\n\n" + stored.map(item => item.label + ": " + item.summary).join("\n") + "\n\nThis cannot be undone. Download a backup first if you want to keep it.")) return;
      const removedCount = clearSiteData(storage);
      closePreview();
      finish("Removed " + pluralize(removedCount, "saved item", "saved items") + " from this browser.");
    });
    container.replaceChildren(createElement("div", { className: "data-backup" }, [
      createElement("p", { className: "data-backup-note", text: "Your stars, study plan, reading history and display settings live only in this browser. A backup is one JSON file that you keep. Nothing is sent anywhere." }),
      summary,
      createElement("div", { className: "data-backup-actions" }, [exportButton, importButton, clearButton, fileInput]),
      message,
      preview
    ]));
    refresh();
    try {
      const flashMessage = globalScope.sessionStorage.getItem(flashMessageKey);
      if (flashMessage) {
        globalScope.sessionStorage.removeItem(flashMessageKey);
        showMessage(flashMessage);
      }
    } catch (error) {
      showMessage("");
    }
    return { refresh, showMessage };
  };
  const api = { keyPrefix, backupFormat, backupVersion, knownKeys: knownKeys.map(known => ({ key: known.key, label: known.label })), render, collectSiteData, buildBackup, buildFileName, parseBackup, planImport, applyPlan, clearSiteData, describeStoredData };
  globalScope.CyberEpistemologyDataBackup = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (!hasDocument) return;
  const initialize = () => document.querySelectorAll("[data-backup-panel]").forEach(container => render(container));
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initialize);
  else initialize();
})();
