(() => {
  "use strict";
  const globalScope = typeof window !== "undefined" ? window : globalThis;
  const hasDocument = typeof document !== "undefined";
  const defaultIntervalMonths = 12;
  const skipValue = "skip";
  const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const reviewedPattern = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/;
  const parseReviewed = value => {
    const match = reviewedPattern.exec(String(value || "").trim());
    if (!match) return null;
    const year = Number(match[1]);
    const month = Number(match[2]);
    if (year < 2000 || year > 2100 || month < 1 || month > 12) return null;
    return { year, month, value: match[1] + "-" + match[2] };
  };
  const formatReviewed = (reviewed, useShortMonth) => (useShortMonth ? monthNames[reviewed.month - 1].slice(0, 3) : monthNames[reviewed.month - 1]) + " " + reviewed.year;
  const monthsSince = (reviewed, now = new Date()) => (now.getFullYear() - reviewed.year) * 12 + (now.getMonth() + 1 - reviewed.month);
  const parseInterval = value => {
    const interval = Number.parseInt(value, 10);
    return Number.isInteger(interval) && interval > 0 && interval <= 120 ? interval : defaultIntervalMonths;
  };
  const describeReview = (value, intervalMonths = defaultIntervalMonths, now = new Date()) => {
    const reviewed = parseReviewed(value);
    if (!reviewed) return null;
    const age = monthsSince(reviewed, now);
    const isStale = age > intervalMonths;
    return { value: reviewed.value, text: "Reviewed " + formatReviewed(reviewed, false) + (isStale ? ", review due" : ""), title: isStale ? "Last reviewed " + age + " months ago. Check it against a current source before you rely on it." : "This section was last checked in " + formatReviewed(reviewed, false) + ".", isStale, ageMonths: age };
  };
  const pickNewest = values => values.map(parseReviewed).filter(Boolean).sort((first, second) => second.year - first.year || second.month - first.month)[0] || null;
  const findAttribute = (element, name) => {
    const carrier = element.closest("[" + name + "]");
    return carrier ? carrier.getAttribute(name) : "";
  };
  const renderPanel = (panel, now) => {
    const existingBadge = [...panel.children].find(child => child.classList.contains("reviewed-badge"));
    if (existingBadge) existingBadge.remove();
    const rawValue = findAttribute(panel, "data-reviewed");
    if (!rawValue || rawValue === skipValue) return null;
    const review = describeReview(rawValue, parseInterval(findAttribute(panel, "data-review-interval")), now);
    if (!review) return null;
    const time = document.createElement("time");
    time.dateTime = review.value;
    time.textContent = review.text;
    const badge = document.createElement("p");
    badge.className = "reviewed-badge" + (review.isStale ? " is-stale" : "");
    badge.title = review.title;
    badge.append(time);
    const title = [...panel.children].find(child => child.classList.contains("panel-title") || /^H[2-4]$/.test(child.tagName));
    if (title) title.after(badge);
    else panel.prepend(badge);
    return review;
  };
  const render = (root, now = new Date()) => {
    const scope = root || document;
    const reviews = [...scope.querySelectorAll(".panel")].map(panel => renderPanel(panel, now)).filter(Boolean);
    const newest = pickNewest(reviews.map(review => review.value));
    scope.querySelectorAll("[data-reviewed-summary]").forEach(element => {
      element.hidden = !newest;
      if (newest) element.textContent = "Reviewed " + formatReviewed(newest, false);
    });
    return reviews.length;
  };
  const api = { defaultIntervalMonths, parseReviewed, formatReviewed, monthsSince, describeReview, pickNewest, render };
  globalScope.CyberEpistemologyReviewedDates = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (!hasDocument) return;
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => render());
  else render();
})();
