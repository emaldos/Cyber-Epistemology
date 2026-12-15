(() => {
  "use strict";
  const content = document.getElementById("attack-index-content");
  if (!content) return;
  const rootPath = document.body.dataset.root || "";
  const data = window.attackIndexData;
  const createElement = (tagName, properties = {}, children = []) => {
    const element = document.createElement(tagName);
    Object.entries(properties).forEach(([name, value]) => {
      if (name === "className") element.className = value;
      else if (name === "text") element.textContent = value;
      else element.setAttribute(name, value);
    });
    children.forEach(child => element.append(child));
    return element;
  };
  const countLabel = (count, singular, plural) => count + " " + (count === 1 ? singular : plural);
  if (!data || !Array.isArray(data.techniques) || !data.techniques.length) {
    content.append(createElement("div", { className: "callout callout-warning" }, [createElement("p", { text: "The index data is missing. Run python Tools/BuildAttackIndex.py to rebuild it." })]));
    return;
  }
  const techniqueAddress = identifier => "https://attack.mitre.org/techniques/" + identifier.replace(".", "/") + "/";
  const tacticAddress = identifier => "https://attack.mitre.org/tactics/" + identifier + "/";
  const tacticNames = new Map(data.tactics.map(tactic => [tactic.key, tactic.name]));
  const usedIdentifiers = new Set();
  const createPlace = place => {
    const page = data.pages[place.page];
    const link = createElement("a", { className: "attack-place-link", href: rootPath + page.path + (place.anchor ? "#" + place.anchor : ""), text: place.label || place.section || page.title });
    const context = createElement("span", { className: "attack-place-context", text: page.title + (place.section && place.section !== place.label ? " › " + place.section : "") });
    return createElement("li", { className: "attack-place" }, [link, context]);
  };
  const createTechnique = (technique, tacticKey) => {
    const summaryParts = [createElement("span", { className: "attack-technique-id", text: technique.id }), createElement("span", { className: "attack-technique-name", text: technique.name })];
    if (technique.matrix === "Mobile") summaryParts.push(createElement("span", { className: "tag tag-neutral", text: "Mobile" }));
    summaryParts.push(createElement("span", { className: "attack-technique-count", text: countLabel(technique.places.length, "place", "places") }));
    const facts = [createElement("a", { className: "attack-tag", href: techniqueAddress(technique.id), title: technique.name, text: technique.id + " on attack.mitre.org" })];
    technique.tactics.filter(key => key !== tacticKey).forEach(key => facts.push(createElement("a", { className: "tag", href: "#tactic-" + key, text: "Also in " + tacticNames.get(key) })));
    const body = createElement("div", { className: "disclosure-body" }, [createElement("p", { className: "attack-technique-facts" }, facts), createElement("ul", { className: "attack-place-list" }, technique.places.map(createPlace))]);
    const properties = { className: "disclosure attack-technique" };
    if (!usedIdentifiers.has(technique.id)) {
      usedIdentifiers.add(technique.id);
      properties.id = technique.id;
    }
    return createElement("details", properties, [createElement("summary", {}, summaryParts), body]);
  };
  const tacticCounters = new Map();
  const tacticNavigation = document.querySelector("[data-attack-tactics]");
  data.tactics.forEach(tactic => {
    const techniques = data.techniques.filter(technique => technique.tactics.includes(tactic.key));
    if (!techniques.length) return;
    const placeCount = techniques.reduce((total, technique) => total + technique.places.length, 0);
    const lead = createElement("p", { className: "panel-lead" }, [createElement("a", { href: tacticAddress(tactic.id), text: tactic.id }), " · " + countLabel(techniques.length, "technique", "techniques") + " covered in " + countLabel(placeCount, "place", "places") + " on this site."]);
    const list = createElement("div", { className: "attack-technique-list" }, techniques.map(technique => createTechnique(technique, tactic.key)));
    content.append(createElement("section", { className: "panel", id: "tactic-" + tactic.key }, [createElement("h2", { className: "panel-title", text: tactic.name }), lead, list]));
    if (!tacticNavigation) return;
    const counter = createElement("span", { className: "attack-tactic-count", text: String(techniques.length) });
    tacticCounters.set(tactic.key, { counter, list, total: techniques.length });
    tacticNavigation.append(createElement("a", { className: "sub-nav-link", href: "#tactic-" + tactic.key }, [createElement("span", { text: tactic.name }), counter]));
  });
  const placeTotal = data.techniques.reduce((total, technique) => total + technique.places.length, 0);
  const badgeTexts = { techniques: countLabel(data.techniques.length, "technique", "techniques"), places: countLabel(placeTotal, "place", "places"), pages: countLabel(data.pages.length, "page", "pages"), version: "ATT&CK v" + data.version };
  document.querySelectorAll("[data-attack-count]").forEach(badge => { badge.textContent = badgeTexts[badge.dataset.attackCount] || ""; });
  const allTechniques = () => [...content.querySelectorAll(".attack-technique")];
  document.querySelectorAll("[data-attack-action]").forEach(button => button.addEventListener("click", () => {
    const shouldOpen = button.dataset.attackAction === "expand";
    allTechniques().forEach(technique => { technique.open = shouldOpen; });
  }));
  const updateTacticCounts = () => tacticCounters.forEach(entry => {
    const visibleCount = [...entry.list.children].filter(technique => !technique.hidden).length;
    entry.counter.textContent = visibleCount === entry.total ? String(entry.total) : visibleCount + " of " + entry.total;
  });
  const filterInput = document.querySelector("[data-page-filter]");
  if (filterInput) ["input", "keydown"].forEach(eventName => filterInput.addEventListener(eventName, () => window.requestAnimationFrame(updateTacticCounts)));
  const openHashTarget = () => {
    let target = null;
    try {
      target = window.location.hash.length > 1 ? document.getElementById(decodeURIComponent(window.location.hash.slice(1))) : null;
    } catch (error) {
      target = null;
    }
    if (!target || !target.classList.contains("attack-technique")) return;
    target.open = true;
    window.requestAnimationFrame(() => target.scrollIntoView({ behavior: "instant", block: "start" }));
  };
  window.addEventListener("hashchange", openHashTarget);
  window.addEventListener("load", openHashTarget);
})();
