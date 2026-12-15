(() => {
  "use strict";
  const levelLabels = { beginner: "Beginner", intermediate: "Intermediate", advanced: "Advanced" };
  const levelTagClasses = { beginner: "tag tag-low", intermediate: "tag tag-medium", advanced: "tag tag-high" };
  const shuffle = (items, random = Math.random) => {
    const shuffled = items.slice();
    for (let index = shuffled.length - 1; index > 0; index--) {
      const swapIndex = Math.floor(random() * (index + 1));
      [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
    }
    return shuffled;
  };
  const listQuestions = data => data.sets.flatMap(set => set.questions.map(question => ({ ...question, setId: set.id, setName: set.name })));
  const filterQuestions = (data, options = {}) => {
    const onlyIds = options.onlyIds ? new Set(options.onlyIds) : null;
    return listQuestions(data).filter(question => {
      if (onlyIds) return onlyIds.has(question.id);
      if (options.setId && options.setId !== data.mixedSetId && question.setId !== options.setId) return false;
      return !options.level || options.level === "any" || question.level === options.level;
    });
  };
  const pickQuestions = (data, options = {}, random = Math.random) => {
    const pool = filterQuestions(data, options);
    const limit = options.count > 0 ? Math.min(options.count, pool.length) : pool.length;
    const groups = new Map();
    pool.forEach(question => groups.set(question.setId, [...(groups.get(question.setId) || []), question]));
    const queues = shuffle([...groups.values()], random).map(group => shuffle(group, random));
    const picked = [];
    while (picked.length < limit) queues.forEach(queue => {
      if (picked.length < limit && queue.length) picked.push(queue.shift());
    });
    return shuffle(picked, random);
  };
  const prepareQuestion = (question, random = Math.random) => ({ ...question, isMultiple: question.correct.length > 1, options: shuffle(question.options.map((text, index) => ({ text, isCorrect: question.correct.includes(index) })), random) });
  const isAnswerCorrect = (preparedQuestion, selectedIndexes) => {
    const selected = new Set(selectedIndexes);
    return preparedQuestion.options.every((option, index) => option.isCorrect === selected.has(index));
  };
  const summarizeResults = results => {
    const correct = results.filter(result => result.isCorrect).length;
    return { total: results.length, correct, percent: results.length ? Math.round(correct / results.length * 100) : 0, wrong: results.filter(result => !result.isCorrect) };
  };
  const emptyProgress = () => ({ version: 1, sets: {}, settings: null });
  const emptyEntry = () => ({ attempts: 0, bestCorrect: 0, bestTotal: 0, bestPercent: 0, lastPercent: 0, lastPlayed: "", missed: [] });
  const toCount = value => Number.isInteger(value) && value >= 0 ? value : 0;
  const normalizeProgress = (candidate, data) => {
    const progress = emptyProgress();
    if (!candidate || typeof candidate !== "object" || !candidate.sets || typeof candidate.sets !== "object") return progress;
    const questionSets = new Map(listQuestions(data).map(question => [question.id, question.setId]));
    [...data.sets.map(set => set.id), data.mixedSetId].forEach(setId => {
      const stored = candidate.sets[setId];
      if (!stored || typeof stored !== "object") return;
      const bestTotal = toCount(stored.bestTotal);
      const bestCorrect = Math.min(toCount(stored.bestCorrect), bestTotal);
      progress.sets[setId] = { attempts: toCount(stored.attempts), bestCorrect, bestTotal, bestPercent: bestTotal ? Math.round(bestCorrect / bestTotal * 100) : 0, lastPercent: Math.min(toCount(stored.lastPercent), 100), lastPlayed: typeof stored.lastPlayed === "string" ? stored.lastPlayed : "", missed: Array.isArray(stored.missed) ? [...new Set(stored.missed.filter(questionId => questionSets.get(questionId) === setId))] : [] };
    });
    const settings = candidate.settings;
    if (settings && typeof settings === "object") progress.settings = { setId: String(settings.setId || ""), count: toCount(settings.count), level: String(settings.level || "") };
    return progress;
  };
  const recordResults = (progress, session, results, playedAt) => {
    const sets = Object.fromEntries(Object.entries(progress.sets).map(([setId, entry]) => [setId, { ...entry, missed: entry.missed.slice() }]));
    const entryFor = setId => sets[setId] || (sets[setId] = emptyEntry());
    results.forEach(result => {
      const entry = entryFor(result.question.setId);
      const missed = new Set(entry.missed);
      if (result.isCorrect) missed.delete(result.question.id);
      else missed.add(result.question.id);
      entry.missed = [...missed];
    });
    const summary = summarizeResults(results);
    if (session.countsAsAttempt && summary.total) {
      const entry = entryFor(session.setId);
      entry.attempts += 1;
      entry.lastPercent = summary.percent;
      entry.lastPlayed = playedAt;
      if (summary.percent > entry.bestPercent || (summary.percent === entry.bestPercent && summary.total > entry.bestTotal)) {
        entry.bestPercent = summary.percent;
        entry.bestCorrect = summary.correct;
        entry.bestTotal = summary.total;
      }
    }
    return { ...progress, sets };
  };
  window.quiz = Object.freeze({ shuffle, listQuestions, filterQuestions, pickQuestions, prepareQuestion, isAnswerCorrect, summarizeResults, emptyProgress, normalizeProgress, recordResults });
  const data = window.quizData;
  const form = document.querySelector("[data-quiz-form]");
  if (!data || !form) return;
  const rootPath = document.body.dataset.root || "";
  const storageKey = data.storageKey;
  const setSelect = form.querySelector("[data-quiz-set]");
  const countSelect = form.querySelector("[data-quiz-count]");
  const levelSelect = form.querySelector("[data-quiz-level]");
  const availableHint = document.querySelector("[data-quiz-available]");
  const stage = document.querySelector("[data-quiz-stage]");
  const sessionPanel = document.getElementById("quiz-session");
  const progressGrid = document.querySelector("[data-quiz-progress]");
  const statusMessage = document.querySelector("[data-quiz-status]");
  const totalBadge = document.querySelector("[data-quiz-total]");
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
  const createIcon = name => createElement("img", { src: rootPath + "Assets/Icon/" + name, alt: "", "aria-hidden": "true", width: "14", height: "14" });
  const createSourceLink = source => source.url ? createElement("a", { href: source.url, target: "_blank", rel: "noopener noreferrer", text: source.label }) : createElement("a", { href: rootPath + source.path, text: source.label });
  const findSet = setId => data.sets.find(set => set.id === setId);
  const setLabel = setId => setId === data.mixedSetId ? "Mixed" : (findSet(setId) || {}).name || setId;
  const readProgress = () => {
    try {
      return normalizeProgress(JSON.parse(window.localStorage.getItem(storageKey) || "null"), data);
    } catch (error) {
      return emptyProgress();
    }
  };
  const state = { progress: readProgress(), session: null };
  const saveProgress = () => {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify({ ...state.progress, savedAt: new Date().toISOString() }));
      return true;
    } catch (error) {
      return false;
    }
  };
  const announce = text => {
    if (!statusMessage) return;
    statusMessage.textContent = text;
    statusMessage.hidden = !text;
  };
  const fillSelect = (select, options) => select.replaceChildren(...options.map(option => createElement("option", { value: String(option.value), text: option.label })));
  const readSettings = () => ({ setId: setSelect.value, count: Number(countSelect.value), level: levelSelect.value });
  const updateAvailable = () => {
    const settings = readSettings();
    const available = filterQuestions(data, settings).length;
    const used = settings.count > 0 ? Math.min(settings.count, available) : available;
    availableHint.textContent = available ? available + (available === 1 ? " question matches" : " questions match") + ". This quiz will ask " + used + "." : "No questions match. Pick another difficulty.";
  };
  const populateForm = () => {
    fillSelect(setSelect, [{ value: data.mixedSetId, label: "Mixed: every set" }, ...data.sets.map(set => ({ value: set.id, label: set.name + " (" + set.questions.length + ")" }))]);
    fillSelect(countSelect, [...data.questionCounts.map(count => ({ value: count, label: count + " questions" })), { value: 0, label: "All matching questions" }]);
    fillSelect(levelSelect, data.levels.map(level => ({ value: level.id, label: level.label })));
    const saved = state.progress.settings || {};
    setSelect.value = saved.setId === data.mixedSetId || findSet(saved.setId) ? saved.setId : data.mixedSetId;
    countSelect.value = String([...data.questionCounts, 0].includes(saved.count) ? saved.count : data.defaultQuestionCount);
    levelSelect.value = data.levels.some(level => level.id === saved.level) ? saved.level : data.levels[0].id;
    updateAvailable();
  };
  const describeBest = entry => entry && entry.attempts ? "Best " + entry.bestPercent + " percent (" + entry.bestCorrect + " of " + entry.bestTotal + ")" : "Not tried yet";
  const createSetCard = (setId, name, summary, questionCount) => {
    const entry = state.progress.sets[setId];
    const missedCount = entry ? entry.missed.length : 0;
    const bar = createElement("progress", { className: "quiz-set-bar", max: "100", value: String(entry ? entry.bestPercent : 0), "aria-label": "Best score for " + name });
    const stats = [createElement("span", { className: "badge", text: questionCount + " questions" }), createElement("span", { className: "badge", text: describeBest(entry) }), createElement("span", { className: "badge", text: (entry ? entry.attempts : 0) + (entry && entry.attempts === 1 ? " attempt" : " attempts") })];
    if (missedCount) stats.push(createElement("span", { className: "badge quiz-set-missed", text: missedCount + " to review" }));
    const buttons = [createElement("button", { className: "link-button", type: "button", "data-quiz-start": setId, "aria-label": "Start " + name }, [createIcon("Check.svg"), "Start"])];
    if (missedCount) buttons.push(createElement("button", { className: "link-button", type: "button", "data-quiz-missed": setId, "aria-label": "Practice " + missedCount + " missed in " + name, text: "Practice missed (" + missedCount + ")" }));
    return createElement("article", { className: "quiz-set-card" + (entry && entry.attempts ? " is-played" : "") }, [createElement("h3", { className: "quiz-set-name", text: name }), createElement("p", { className: "quiz-set-summary", text: summary }), createElement("div", { className: "quiz-set-stats" }, stats), bar, createElement("div", { className: "button-row quiz-set-buttons" }, buttons)]);
  };
  const renderProgress = () => {
    const totalQuestions = listQuestions(data).length;
    if (totalBadge) totalBadge.textContent = totalQuestions + " questions in " + data.sets.length + " sets";
    progressGrid.replaceChildren(...data.sets.map(set => createSetCard(set.id, set.name, set.summary, set.questions.length)), createSetCard(data.mixedSetId, "Mixed", "Questions from every set, spread evenly.", totalQuestions));
  };
  const renderIdle = text => stage.replaceChildren(createElement("p", { className: "quiz-idle", text }));
  const currentQuestion = () => state.session.questions[state.session.index];
  const selectedIndexes = () => [...stage.querySelectorAll("[data-quiz-option]")].filter(input => input.checked).map(input => Number(input.value));
  const setFeedback = children => {
    const feedback = stage.querySelector("[data-quiz-feedback]");
    feedback.replaceChildren(...children);
    feedback.hidden = !children.length;
  };
  const renderQuestion = () => {
    const session = state.session;
    const question = currentQuestion();
    const inputType = question.isMultiple ? "checkbox" : "radio";
    const options = question.options.map((option, index) => createElement("label", { className: "quiz-option" }, [createElement("input", { type: inputType, name: "quiz-answer", value: String(index), "data-quiz-option": "" }), createElement("span", { className: "quiz-option-key", "aria-hidden": "true", text: String(index + 1) }), createElement("span", { className: "quiz-option-text", text: option.text })]));
    const meta = createElement("div", { className: "quiz-meta" }, [createElement("span", { className: "quiz-counter", text: "Question " + (session.index + 1) + " of " + session.questions.length }), createElement("span", { className: "tag tag-neutral", text: question.setName }), createElement("span", { className: levelTagClasses[question.level], text: levelLabels[question.level] })]);
    const bar = createElement("progress", { className: "quiz-run-bar", max: String(session.questions.length), value: String(session.index), "aria-label": "Quiz progress" });
    const fieldset = createElement("fieldset", { className: "quiz-fieldset", "aria-describedby": "quiz-instruction" }, [createElement("legend", { className: "quiz-legend", text: question.question }), createElement("p", { className: "quiz-instruction", id: "quiz-instruction", text: question.isMultiple ? "Choose every answer that applies." : "Choose one answer." }), createElement("div", { className: "quiz-options" }, options)]);
    const feedback = createElement("div", { className: "quiz-feedback", role: "status", "aria-live": "polite", "data-quiz-feedback": "", hidden: "" });
    const buttons = createElement("div", { className: "button-row" }, [createElement("button", { className: "link-button quiz-primary", type: "submit", "data-quiz-primary": "", text: "Check answer" }), createElement("button", { className: "link-button", type: "button", "data-quiz-stop": "", text: "Stop quiz" })]);
    const questionForm = createElement("form", { className: "quiz-question", "data-quiz-question": "", novalidate: "" }, [fieldset, feedback, buttons]);
    stage.replaceChildren(meta, bar, questionForm, createElement("p", { className: "quiz-keys", text: "Keyboard: number keys pick an answer, Enter checks it and moves on." }));
    stage.querySelector("[data-quiz-option]").focus({ preventScroll: true });
  };
  const checkAnswer = () => {
    const session = state.session;
    const question = currentQuestion();
    const selected = selectedIndexes();
    if (!selected.length) {
      setFeedback([createElement("p", { className: "quiz-feedback-title", text: "Pick an answer first." })]);
      return;
    }
    const isCorrect = isAnswerCorrect(question, selected);
    session.results.push({ question, selected, isCorrect });
    session.isAnswered = true;
    stage.querySelectorAll(".quiz-option").forEach((label, index) => {
      const input = label.querySelector("input");
      const option = question.options[index];
      input.disabled = true;
      if (option.isCorrect) label.classList.add("is-correct");
      else if (input.checked) label.classList.add("is-wrong");
      if (option.isCorrect || input.checked) label.append(createElement("span", { className: "quiz-option-mark", text: option.isCorrect ? (input.checked ? "Correct, your answer" : "Correct answer") : "Your answer" }));
    });
    const feedback = stage.querySelector("[data-quiz-feedback]");
    feedback.classList.add(isCorrect ? "is-correct" : "is-wrong");
    const correctText = question.options.filter(option => option.isCorrect).map(option => option.text).join("; ");
    const children = [createElement("p", { className: "quiz-feedback-title", text: isCorrect ? "Correct." : "Not quite." })];
    if (!isCorrect) children.push(createElement("p", {}, [createElement("strong", { text: question.isMultiple ? "Correct answers: " : "Correct answer: " }), correctText]));
    children.push(createElement("p", { text: question.explanation }), createElement("p", { className: "quiz-source" }, ["Read more: ", createSourceLink(question.source)]));
    setFeedback(children);
    const primary = stage.querySelector("[data-quiz-primary]");
    primary.textContent = session.index + 1 < session.questions.length ? "Next question" : "See results";
    primary.focus({ preventScroll: true });
  };
  const describeAnswer = result => result.selected.map(index => result.question.options[index].text).join("; ");
  const createReviewItem = result => createElement("li", { className: "quiz-review-item" }, [createElement("p", { className: "quiz-review-question", text: result.question.question }), createElement("p", {}, [createElement("strong", { text: "Your answer: " }), describeAnswer(result)]), createElement("p", {}, [createElement("strong", { text: "Correct: " }), result.question.options.filter(option => option.isCorrect).map(option => option.text).join("; ")]), createElement("p", { className: "quiz-review-explanation", text: result.question.explanation }), createElement("p", { className: "quiz-source" }, ["Read more: ", createSourceLink(result.question.source)])]);
  const finishSession = () => {
    const session = state.session;
    const summary = summarizeResults(session.results);
    const previous = state.progress.sets[session.setId];
    const previousBest = previous && previous.attempts ? previous.bestPercent : -1;
    state.progress = recordResults(state.progress, session, session.results, new Date().toISOString());
    const isSaved = saveProgress();
    session.isFinished = true;
    session.wrongIds = summary.wrong.map(result => result.question.id);
    const notes = [];
    if (!session.countsAsAttempt) notes.push("Practice rounds do not change your best score, but questions you now get right leave the review list.");
    else if (summary.percent > previousBest) notes.push(previousBest < 0 ? "First score saved for " + session.label + "." : "New best score for " + session.label + ". The old best was " + previousBest + " percent.");
    else notes.push("Your best score for " + session.label + " is still " + previousBest + " percent.");
    if (!isSaved) notes.push("This browser could not save your progress.");
    const heading = createElement("h3", { className: "quiz-results-title", tabindex: "-1", text: "Results: " + session.label });
    const score = createElement("p", { className: "quiz-score" }, [createElement("span", { className: "quiz-score-percent", text: summary.percent + "%" }), createElement("span", { className: "quiz-score-text", text: summary.correct + " of " + summary.total + " correct" })]);
    const buttons = [];
    if (summary.wrong.length) buttons.push(createElement("button", { className: "link-button quiz-primary", type: "button", "data-quiz-retry": "", text: "Retry the " + summary.wrong.length + " you missed" }));
    buttons.push(createElement("button", { className: "link-button", type: "button", "data-quiz-again": "", text: "New quiz, same settings" }), createElement("a", { className: "link-button", href: "#quiz-progress", text: "See progress" }));
    const children = [heading, score, createElement("p", { className: "quiz-results-note", text: notes.join(" ") }), createElement("div", { className: "button-row" }, buttons)];
    if (summary.wrong.length) children.push(createElement("h3", { text: "Review your wrong answers" }), createElement("ol", { className: "quiz-review" }, summary.wrong.map(createReviewItem)));
    else children.push(createElement("div", { className: "callout callout-tip" }, [createElement("p", { text: "Every answer was right. Try a harder difficulty or another set." })]));
    stage.replaceChildren(...children);
    renderProgress();
    announce("Quiz finished: " + summary.correct + " of " + summary.total + " correct.");
    heading.focus({ preventScroll: true });
  };
  const primaryAction = () => {
    const session = state.session;
    if (!session || session.isFinished) return;
    if (!session.isAnswered) {
      checkAnswer();
      return;
    }
    session.index += 1;
    session.isAnswered = false;
    if (session.index < session.questions.length) renderQuestion();
    else finishSession();
  };
  const startSession = options => {
    const questions = pickQuestions(data, options).map(question => prepareQuestion(question));
    if (!questions.length) {
      announce("No questions match those settings.");
      return;
    }
    state.session = { setId: options.setId, label: options.label, countsAsAttempt: options.countsAsAttempt, settings: options, questions, index: 0, results: [], isAnswered: false, isFinished: false, wrongIds: [] };
    announce("");
    renderQuestion();
    const collapseToggle = sessionPanel.classList.contains("is-collapsed") ? sessionPanel.querySelector(".panel-toggle") : null;
    if (collapseToggle) collapseToggle.click();
    sessionPanel.scrollIntoView({ block: "start" });
  };
  const startFromForm = () => {
    const settings = readSettings();
    state.progress.settings = settings;
    saveProgress();
    startSession({ ...settings, label: setLabel(settings.setId), countsAsAttempt: true });
  };
  form.addEventListener("submit", event => {
    event.preventDefault();
    startFromForm();
  });
  [setSelect, countSelect, levelSelect].forEach(select => select.addEventListener("change", updateAvailable));
  stage.addEventListener("submit", event => {
    event.preventDefault();
    primaryAction();
  });
  stage.addEventListener("click", event => {
    const session = state.session;
    if (!session) return;
    if (event.target.closest("[data-quiz-stop]")) {
      state.session = null;
      renderIdle("Quiz stopped. Nothing from this round was saved. Choose a quiz above to start again.");
      announce("Quiz stopped.");
    } else if (event.target.closest("[data-quiz-retry]")) startSession({ setId: session.setId, onlyIds: session.wrongIds, label: session.label + ", missed questions", countsAsAttempt: false });
    else if (event.target.closest("[data-quiz-again]")) startSession({ ...session.settings, onlyIds: null, label: setLabel(session.setId), countsAsAttempt: true });
  });
  progressGrid.addEventListener("click", event => {
    const startButton = event.target.closest("[data-quiz-start]");
    const missedButton = event.target.closest("[data-quiz-missed]");
    if (startButton) {
      setSelect.value = startButton.dataset.quizStart;
      updateAvailable();
      startFromForm();
    } else if (missedButton) {
      const setId = missedButton.dataset.quizMissed;
      startSession({ setId, onlyIds: state.progress.sets[setId].missed, label: setLabel(setId) + ", missed questions", countsAsAttempt: false });
    }
  });
  document.addEventListener("keydown", event => {
    const session = state.session;
    if (!session || session.isFinished || event.ctrlKey || event.metaKey || event.altKey || event.defaultPrevented) return;
    if (document.body.classList.contains("is-search-open") || document.body.classList.contains("is-menu-open")) return;
    const target = event.target;
    const isChoice = target.matches && target.matches("[data-quiz-option]");
    if (target.isContentEditable || (target.matches && target.matches("select, textarea, input") && !isChoice)) return;
    if (/^[1-9]$/.test(event.key)) {
      const input = stage.querySelectorAll("[data-quiz-option]")[Number(event.key) - 1];
      if (!input || input.disabled) return;
      event.preventDefault();
      input.checked = input.type === "radio" ? true : !input.checked;
      input.focus({ preventScroll: true });
    } else if (event.key === "Enter" && !(target.matches && target.matches("button, a, summary"))) {
      event.preventDefault();
      primaryAction();
    }
  });
  document.querySelectorAll("[data-quiz-action]").forEach(button => button.addEventListener("click", () => {
    if (button.dataset.quizAction !== "reset" || !window.confirm("Reset every best score, attempt count and review list? This cannot be undone.")) return;
    state.progress = { ...emptyProgress(), settings: state.progress.settings };
    const isSaved = saveProgress();
    renderProgress();
    announce(isSaved ? "Quiz progress was reset." : "Progress was reset, but this browser could not save the change.");
  }));
  populateForm();
  renderProgress();
  renderIdle("Choose a set, the number of questions and a difficulty above, then press Start quiz. You can also start a set from Your Progress below.");
})();
