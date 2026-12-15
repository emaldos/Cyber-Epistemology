(() => {
  "use strict";
  const globalScope = typeof window !== "undefined" ? window : globalThis;
  const hasDocument = typeof document !== "undefined";
  const partsFolder = "Assets/Script/SearchIndex/";
  const manifestFile = "Manifest.js";
  const legacyIndexPath = "Assets/Script/SearchIndex.js";
  const allSectionKey = "All";
  const defaultSections = [
    { key: "Commands", label: "Commands", file: "Commands.js" },
    { key: "OperatingSystems", label: "OS paths", file: "OperatingSystems.js" },
    { key: "Tools", label: "Tools", file: "Tools.js" },
    { key: "Guides", label: "Guides", file: "Guides.js" },
    { key: "Learn", label: "Learn", file: "Learn.js" },
    { key: "Glossary", label: "Glossary", file: "Glossary.js" }
  ];
  const legacyPathRules = [
    [/^Data\/Commands(\/|\.html)/, "Commands"],
    [/^Data\/(OS\/|System_Files_Info\.html)/, "OperatingSystems"],
    [/^Data\/(Kali_Tools|Cyber_Websites|Utilities|My_Cheat_Sheet)\.html/, "Tools"],
    [/^Data\/(Guides\/|Attack_Index\.html)/, "Guides"],
    [/^Data\/Glossary\.html/, "Glossary"]
  ];
  const titleBit = 1;
  const contextBit = 2;
  const textBit = 4;
  const weightByMask = [0, 10, 3, 11, 1, 10.5, 3.5, 11.5];
  const defaultLimit = 24;
  const queryCacheLimit = 40;
  const nonAsciiPattern = /[^\u0000-\u007f]/;
  const normalizeText = text => {
    const lowered = (text || "").toLowerCase();
    return nonAsciiPattern.test(lowered) ? lowered.normalize("NFKD").replace(/[\u0300-\u036f]/g, "") : lowered;
  };
  const tokenize = normalizedText => normalizedText.split(/[^a-z0-9]+/).filter(Boolean);
  const editDistance = (first, second, maximumDistance) => {
    const firstLength = first.length;
    const secondLength = second.length;
    if (Math.abs(firstLength - secondLength) > maximumDistance) return maximumDistance + 1;
    let beforePreviousRow = new Array(secondLength + 1).fill(0);
    let previousRow = Array.from({ length: secondLength + 1 }, (unused, index) => index);
    let currentRow = new Array(secondLength + 1).fill(0);
    for (let firstIndex = 1; firstIndex <= firstLength; firstIndex++) {
      currentRow[0] = firstIndex;
      let rowMinimum = firstIndex;
      const firstCharacter = first.charCodeAt(firstIndex - 1);
      for (let secondIndex = 1; secondIndex <= secondLength; secondIndex++) {
        const secondCharacter = second.charCodeAt(secondIndex - 1);
        const cost = firstCharacter === secondCharacter ? 0 : 1;
        let value = Math.min(previousRow[secondIndex] + 1, currentRow[secondIndex - 1] + 1, previousRow[secondIndex - 1] + cost);
        if (firstIndex > 1 && secondIndex > 1 && firstCharacter === second.charCodeAt(secondIndex - 2) && first.charCodeAt(firstIndex - 2) === secondCharacter) value = Math.min(value, beforePreviousRow[secondIndex - 2] + 1);
        currentRow[secondIndex] = value;
        if (value < rowMinimum) rowMinimum = value;
      }
      if (rowMinimum > maximumDistance) return maximumDistance + 1;
      const recycledRow = beforePreviousRow;
      beforePreviousRow = previousRow;
      previousRow = currentRow;
      currentRow = recycledRow;
    }
    return previousRow[secondLength];
  };
  const classifyLegacyPath = path => {
    const rule = legacyPathRules.find(([pattern]) => pattern.test(path));
    return rule ? rule[1] : "Learn";
  };
  const createEngine = () => {
    let sections = defaultSections.map(section => ({ ...section }));
    const entries = [];
    const entrySections = [];
    const normalizedTitles = [];
    const normalizedRests = [];
    const vocabulary = new Map();
    let vocabularyList = [];
    const loadedSections = new Set();
    let generation = 0;
    const tokenCache = new Map();
    const queryCache = new Map();
    const setSections = manifestSections => {
      if (!Array.isArray(manifestSections) || !manifestSections.length) return;
      sections = manifestSections.filter(section => section && typeof section.key === "string").map(section => ({ key: section.key, label: section.label || section.key, file: section.file || section.key + ".js", count: section.count || 0 }));
    };
    const addPosting = (word, entryIndex, mask) => {
      let posting = vocabulary.get(word);
      if (!posting) {
        posting = { word, entryIndexes: [], masks: [] };
        vocabulary.set(word, posting);
      }
      posting.entryIndexes.push(entryIndex);
      posting.masks.push(mask);
    };
    const addPart = (sectionKey, partEntries) => {
      if (loadedSections.has(sectionKey) || !Array.isArray(partEntries)) return false;
      loadedSections.add(sectionKey);
      if (!sections.some(section => section.key === sectionKey)) sections.push({ key: sectionKey, label: sectionKey, file: sectionKey + ".js" });
      partEntries.forEach(entry => {
        if (!Array.isArray(entry) || typeof entry[0] !== "string" || typeof entry[2] !== "string") return;
        const entryIndex = entries.length;
        const normalizedTitle = normalizeText(entry[0]);
        const normalizedContext = normalizeText(entry[1]);
        const normalizedBody = normalizeText(entry[3]);
        entries.push(entry);
        entrySections.push(sectionKey);
        normalizedTitles.push(normalizedTitle);
        normalizedRests.push(normalizedContext + " " + normalizedBody);
        const wordMasks = new Map();
        tokenize(normalizedTitle).forEach(word => wordMasks.set(word, (wordMasks.get(word) || 0) | titleBit));
        tokenize(normalizedContext).forEach(word => wordMasks.set(word, (wordMasks.get(word) || 0) | contextBit));
        tokenize(normalizedBody).forEach(word => wordMasks.set(word, (wordMasks.get(word) || 0) | textBit));
        wordMasks.forEach((mask, word) => addPosting(word, entryIndex, mask));
      });
      vocabularyList = [...vocabulary.values()];
      generation++;
      tokenCache.clear();
      queryCache.clear();
      return true;
    };
    const addLegacyIndex = legacyEntries => {
      if (!Array.isArray(legacyEntries)) return false;
      const groupedEntries = new Map();
      legacyEntries.forEach(entry => {
        if (!Array.isArray(entry) || typeof entry[2] !== "string") return;
        const sectionKey = classifyLegacyPath(entry[2]);
        if (!groupedEntries.has(sectionKey)) groupedEntries.set(sectionKey, []);
        groupedEntries.get(sectionKey).push(entry);
      });
      let isAdded = false;
      sections.forEach(section => {
        if (addPart(section.key, groupedEntries.get(section.key) || [])) isAdded = true;
      });
      return isAdded;
    };
    const matchToken = token => {
      if (tokenCache.has(token)) return tokenCache.get(token);
      const matches = [];
      const tokenLength = token.length;
      let hasStrongMatch = false;
      const substringWords = new Set();
      for (let index = 0; index < vocabularyList.length; index++) {
        const posting = vocabularyList[index];
        const word = posting.word;
        if (word.length < tokenLength) continue;
        if (word === token) {
          matches.push({ posting, quality: 1, kind: "exact" });
          hasStrongMatch = true;
        } else if (word.startsWith(token)) {
          matches.push({ posting, quality: 0.72 + 0.22 * tokenLength / word.length, kind: "prefix" });
          hasStrongMatch = true;
        } else if (tokenLength >= 3 && word.includes(token)) {
          matches.push({ posting, quality: 0.38 + 0.12 * tokenLength / word.length, kind: "inside" });
          substringWords.add(word);
        }
      }
      if (!hasStrongMatch && tokenLength >= 4) {
        const maximumDistance = tokenLength >= 8 ? 2 : 1;
        for (let index = 0; index < vocabularyList.length; index++) {
          const posting = vocabularyList[index];
          const word = posting.word;
          if (substringWords.has(word)) continue;
          const lengthDifference = word.length - tokenLength;
          if (Math.abs(lengthDifference) <= maximumDistance) {
            const distance = editDistance(token, word, maximumDistance);
            if (distance <= maximumDistance) {
              matches.push({ posting, quality: 0.55 - 0.15 * distance, kind: "fuzzy" });
              continue;
            }
          }
          if (tokenLength >= 5 && lengthDifference > 0 && editDistance(token, word.slice(0, tokenLength), 1) <= 1) matches.push({ posting, quality: 0.22 + 0.1 * tokenLength / word.length, kind: "fuzzy" });
        }
      }
      tokenCache.set(token, matches);
      return matches;
    };
    const collectCandidates = (phrase, tokens) => {
      const entryCount = entries.length;
      const totals = new Float32Array(entryCount);
      const matchedCounts = new Uint8Array(entryCount);
      const highlightTerms = new Set(tokens);
      tokens.forEach(token => {
        const tokenScores = new Float32Array(entryCount);
        const tokenMatches = matchToken(token);
        tokenMatches.filter(match => match.kind === "fuzzy").sort((first, second) => second.quality - first.quality).slice(0, 6).forEach(match => highlightTerms.add(match.posting.word));
        tokenMatches.forEach(({ posting, quality }) => {
          const entryIndexes = posting.entryIndexes;
          const masks = posting.masks;
          for (let index = 0; index < entryIndexes.length; index++) {
            const value = quality * weightByMask[masks[index]];
            if (value > tokenScores[entryIndexes[index]]) tokenScores[entryIndexes[index]] = value;
          }
        });
        for (let entryIndex = 0; entryIndex < entryCount; entryIndex++) {
          if (tokenScores[entryIndex] > 0) {
            totals[entryIndex] += tokenScores[entryIndex];
            matchedCounts[entryIndex]++;
          }
        }
      });
      let bestMatchedCount = 0;
      for (let entryIndex = 0; entryIndex < entryCount; entryIndex++) if (matchedCounts[entryIndex] > bestMatchedCount) bestMatchedCount = matchedCounts[entryIndex];
      const candidates = [];
      const usePhrase = phrase.length >= 2;
      if (!tokens.length) {
        for (let entryIndex = 0; entryIndex < entryCount && usePhrase; entryIndex++) {
          if (normalizedTitles[entryIndex].includes(phrase)) candidates.push({ entryIndex, score: 20 });
          else if (normalizedRests[entryIndex].includes(phrase)) candidates.push({ entryIndex, score: 5 });
        }
      } else if (bestMatchedCount > 0) {
        for (let entryIndex = 0; entryIndex < entryCount; entryIndex++) {
          if (matchedCounts[entryIndex] !== bestMatchedCount) continue;
          let score = totals[entryIndex];
          const normalizedTitle = normalizedTitles[entryIndex];
          if (usePhrase) {
            if (normalizedTitle === phrase) score += 60;
            else if (normalizedTitle.startsWith(phrase)) score += 30;
            else if (normalizedTitle.includes(phrase)) score += 18;
            else if (normalizedRests[entryIndex].includes(phrase)) score += 6;
          }
          const path = entries[entryIndex][2];
          if (!path.includes("#") && !path.includes("?")) score += 4;
          score -= Math.min(normalizedTitle.length, 120) / 60;
          candidates.push({ entryIndex, score });
        }
      }
      candidates.sort((first, second) => second.score - first.score || normalizedTitles[first.entryIndex].length - normalizedTitles[second.entryIndex].length || first.entryIndex - second.entryIndex);
      return { candidates, highlightTerms: [...highlightTerms].sort((first, second) => second.length - first.length), isPartialMatch: tokens.length > 0 && bestMatchedCount > 0 && bestMatchedCount < tokens.length };
    };
    const emptyCounts = () => {
      const counts = { [allSectionKey]: 0 };
      sections.forEach(section => { counts[section.key] = 0; });
      return counts;
    };
    const search = (rawQuery, options = {}) => {
      const startTime = typeof performance !== "undefined" ? performance.now() : Date.now();
      const phrase = normalizeText(rawQuery).trim().replace(/\s+/g, " ");
      const tokens = [...new Set(tokenize(phrase))];
      const requestedSection = options.section && options.section !== allSectionKey ? options.section : allSectionKey;
      const limit = Number.isInteger(options.limit) && options.limit > 0 ? options.limit : defaultLimit;
      const offset = Number.isInteger(options.offset) && options.offset > 0 ? options.offset : 0;
      const counts = emptyCounts();
      const result = { query: rawQuery, phrase, tokens, highlightTerms: tokens, section: requestedSection, counts, total: 0, results: [], isPartialMatch: false, isComplete: sections.every(section => loadedSections.has(section.key)), loadedSections: [...loadedSections], elapsedMilliseconds: 0 };
      if (!phrase) return result;
      let cached = queryCache.get(phrase);
      if (!cached) {
        cached = collectCandidates(phrase, tokens);
        if (queryCache.size >= queryCacheLimit) queryCache.delete(queryCache.keys().next().value);
        queryCache.set(phrase, cached);
      }
      const visible = [];
      cached.candidates.forEach(candidate => {
        const sectionKey = entrySections[candidate.entryIndex];
        counts[allSectionKey]++;
        counts[sectionKey] = (counts[sectionKey] || 0) + 1;
        if (requestedSection !== allSectionKey && sectionKey !== requestedSection) return;
        result.total++;
        if (result.total > offset && visible.length < limit) visible.push(candidate);
      });
      result.results = visible.map(candidate => {
        const entry = entries[candidate.entryIndex];
        return { title: entry[0], context: entry[1] || "", path: entry[2], text: entry[3] || "", section: entrySections[candidate.entryIndex], score: Math.round(candidate.score * 100) / 100 };
      });
      result.highlightTerms = cached.highlightTerms;
      result.isPartialMatch = cached.isPartialMatch;
      result.elapsedMilliseconds = (typeof performance !== "undefined" ? performance.now() : Date.now()) - startTime;
      return result;
    };
    return { addPart, addLegacyIndex, setSections, search, getSections: () => [{ key: allSectionKey, label: "All" }].concat(sections.map(section => ({ key: section.key, label: section.label }))), getPartSections: () => sections.map(section => ({ ...section })), isLoaded: sectionKey => loadedSections.has(sectionKey), getEntryCount: () => entries.length, getGeneration: () => generation };
  };
  const engine = createEngine();
  const listeners = new Set();
  const scriptPromises = new Map();
  let readyPromise = null;
  let manifestPromise = null;
  const rootPath = () => (hasDocument && document.body && document.body.dataset.root) || "";
  const notifyListeners = () => listeners.forEach(listener => {
    try {
      listener(api);
    } catch (error) {
      return;
    }
  });
  const loadScript = relativePath => {
    if (!hasDocument) return Promise.resolve(false);
    if (!scriptPromises.has(relativePath)) {
      scriptPromises.set(relativePath, new Promise(resolve => {
        const script = document.createElement("script");
        script.src = rootPath() + relativePath;
        script.async = true;
        script.addEventListener("load", () => resolve(true));
        script.addEventListener("error", () => {
          scriptPromises.delete(relativePath);
          script.remove();
          resolve(false);
        });
        document.head.append(script);
      }));
    }
    return scriptPromises.get(relativePath);
  };
  const collectLoadedParts = () => {
    const parts = globalScope.siteSearchIndexParts || {};
    let isAdded = false;
    Object.keys(parts).forEach(sectionKey => {
      if (engine.addPart(sectionKey, parts[sectionKey])) isAdded = true;
    });
    if (isAdded) notifyListeners();
    return isAdded;
  };
  const loadManifest = () => {
    if (!manifestPromise) {
      manifestPromise = (globalScope.siteSearchManifest ? Promise.resolve(true) : loadScript(partsFolder + manifestFile)).then(() => {
        const manifest = globalScope.siteSearchManifest;
        if (manifest) engine.setSections(manifest.sections);
        return manifest || null;
      });
    }
    return manifestPromise;
  };
  const loadSection = sectionKey => loadManifest().then(() => {
    if (engine.isLoaded(sectionKey)) return true;
    const section = engine.getPartSections().find(candidate => candidate.key === sectionKey);
    if (!section) return false;
    return loadScript(partsFolder + section.file).then(() => {
      collectLoadedParts();
      return engine.isLoaded(sectionKey);
    });
  });
  const loadLegacyIndex = () => (globalScope.siteSearchIndex ? Promise.resolve(true) : loadScript(legacyIndexPath)).then(() => {
    const isAdded = engine.addLegacyIndex(globalScope.siteSearchIndex);
    if (isAdded) notifyListeners();
    return isAdded;
  });
  const ready = () => {
    if (!readyPromise) {
      readyPromise = loadManifest().then(() => Promise.all(engine.getPartSections().map(section => loadSection(section.key)))).then(outcomes => {
        if (outcomes.some(Boolean)) return true;
        return loadLegacyIndex();
      }).then(isLoaded => {
        if (!isLoaded) {
          readyPromise = null;
          manifestPromise = null;
        }
        return api;
      });
    }
    return readyPromise;
  };
  const search = (query, options = {}) => {
    if (options.load !== false && hasDocument) ready();
    return engine.search(query, options);
  };
  const searchWhenReady = (query, options = {}) => ready().then(() => engine.search(query, options));
  const subscribe = listener => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  };
  const escapeRegularExpression = text => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const highlight = (element, text, terms) => {
    element.replaceChildren();
    const usableTerms = (terms || []).filter(Boolean);
    if (!usableTerms.length) {
      element.textContent = text;
      return element;
    }
    const pattern = new RegExp("(" + usableTerms.map(escapeRegularExpression).join("|") + ")", "ig");
    text.split(pattern).forEach((part, index) => {
      if (!part) return;
      if (index % 2 === 1) {
        const mark = document.createElement("mark");
        mark.textContent = part;
        element.append(mark);
      } else element.append(document.createTextNode(part));
    });
    return element;
  };
  const renderFilters = (container, result, onSelect) => {
    container.replaceChildren();
    container.classList.add("search-filters");
    container.setAttribute("role", "group");
    container.setAttribute("aria-label", "Filter results by section");
    engine.getSections().forEach(section => {
      const count = result.counts[section.key] || 0;
      const isActive = result.section === section.key;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "search-filter" + (isActive ? " is-active" : "");
      button.dataset.searchSection = section.key;
      button.setAttribute("aria-pressed", String(isActive));
      button.disabled = count === 0 && !isActive && section.key !== allSectionKey;
      const countElement = document.createElement("span");
      countElement.className = "search-filter-count";
      countElement.textContent = String(count);
      button.append(document.createTextNode(section.label), countElement);
      button.addEventListener("mousedown", event => event.preventDefault());
      button.addEventListener("click", () => onSelect(section.key));
      container.append(button);
    });
    return container;
  };
  const api = {
    search,
    searchWhenReady,
    ready,
    loadSection,
    subscribe,
    highlight,
    renderFilters,
    normalizeText,
    createEngine,
    editDistance,
    addPart: (sectionKey, partEntries) => engine.addPart(sectionKey, partEntries),
    get sections() { return engine.getSections(); },
    get isReady() { return engine.getPartSections().every(section => engine.isLoaded(section.key)); },
    get entryCount() { return engine.getEntryCount(); }
  };
  globalScope.CyberEpistemologySearch = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
