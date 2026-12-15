(() => {
  "use strict";
  if (typeof document === "undefined") return;
  const containers = [...document.querySelectorAll(".command-builder")];
  if (!containers.length || !globalThis.commandBuilderData) return;
  const data = globalThis.commandBuilderData;
  const rootPath = document.body.dataset.root || "";
  const storageKey = "cyberEpistemology.commandBuilder";
  const loadState = () => {
    try {
      const parsed = JSON.parse(window.localStorage.getItem(storageKey) || "{}");
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch (error) {
      return {};
    }
  };
  const state = loadState();
  if (state.shell !== "bash" && state.shell !== "powershell") state.shell = "bash";
  if (!state.values || typeof state.values !== "object") state.values = {};
  const saveState = () => {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(state));
    } catch (error) {
      return;
    }
  };
  const createElement = (tagName, attributes, children) => {
    const element = document.createElement(tagName);
    Object.entries(attributes || {}).forEach(([key, value]) => {
      if (key === "className") element.className = value;
      else if (key === "text") element.textContent = value;
      else element.setAttribute(key, value);
    });
    (children || []).forEach(child => element.append(child));
    return element;
  };
  const createIcon = name => createElement("img", { src: rootPath + "Assets/Icon/" + name, alt: "", width: "14", height: "14" });
  const writeToClipboard = async text => {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (error) {
      const helper = createElement("textarea", { readonly: "", class: "copy-helper" });
      helper.value = text;
      document.body.append(helper);
      helper.select();
      let isCopied = false;
      try {
        isCopied = document.execCommand("copy");
      } catch (fallbackError) {
        isCopied = false;
      }
      helper.remove();
      return isCopied;
    }
  };
  const createCopyButton = getText => {
    const button = createElement("button", { className: "copy-button", type: "button", "aria-label": "Copy command", title: "Copy" }, [createIcon("Copy.svg")]);
    let resetTimer = 0;
    button.addEventListener("click", async () => {
      const text = getText();
      if (!text) return;
      const isCopied = await writeToClipboard(text);
      button.title = isCopied ? "Copied" : "Copy failed, select the text and copy it manually";
      if (!isCopied) return;
      button.classList.add("is-copied");
      button.replaceChildren(createIcon("Check.svg"));
      clearTimeout(resetTimer);
      resetTimer = setTimeout(() => {
        button.classList.remove("is-copied");
        button.title = "Copy";
        button.replaceChildren(createIcon("Copy.svg"));
      }, 1400);
    });
    return button;
  };
  let infoTipCount = 0;
  const openInfoTips = new Set();
  const createInfoTip = (title, text) => {
    infoTipCount += 1;
    const cardIdentifier = "builder-info-" + infoTipCount;
    const button = createElement("button", { className: "info-button", type: "button", "aria-label": "About " + title, "aria-expanded": "false", "aria-controls": cardIdentifier, "aria-describedby": cardIdentifier }, [createIcon("Info.svg")]);
    const closeButton = createElement("button", { className: "info-card-close", type: "button", "aria-label": "Close" }, [createIcon("Close.svg")]);
    const card = createElement("div", { className: "info-card", id: cardIdentifier, role: "note" }, [createElement("div", { className: "info-card-header" }, [createElement("span", { className: "info-card-title", text: title }), closeButton]), createElement("p", { className: "info-card-text", text })]);
    const anchor = createElement("div", { className: "info-anchor" }, [card]);
    const tip = { button, anchor };
    const setPeek = isPeek => anchor.classList.toggle("is-peek", isPeek && !anchor.classList.contains("is-open"));
    const setOpen = isOpen => {
      anchor.classList.toggle("is-open", isOpen);
      anchor.classList.remove("is-peek");
      button.setAttribute("aria-expanded", String(isOpen));
      if (isOpen) openInfoTips.add(tip);
      else openInfoTips.delete(tip);
    };
    tip.close = () => setOpen(false);
    button.addEventListener("mouseenter", () => setPeek(true));
    button.addEventListener("mouseleave", () => setPeek(false));
    button.addEventListener("focus", () => setPeek(true));
    button.addEventListener("blur", () => setPeek(false));
    button.addEventListener("click", event => {
      event.preventDefault();
      setOpen(!anchor.classList.contains("is-open"));
    });
    closeButton.addEventListener("click", () => {
      setOpen(false);
      button.focus();
    });
    return tip;
  };
  document.addEventListener("keydown", event => {
    if (event.key !== "Escape" || !openInfoTips.size) return;
    [...openInfoTips].forEach(tip => tip.close());
  });
  document.addEventListener("click", event => {
    [...openInfoTips].forEach(tip => {
      if (!tip.anchor.contains(event.target) && !tip.button.contains(event.target)) tip.close();
    });
  });
  const decoratePanelTitle = container => {
    const panel = container.closest(".panel");
    if (!panel || panel.dataset.infoReady) return;
    panel.dataset.infoReady = "true";
    const title = panel.querySelector(":scope > .panel-title");
    const description = title ? [...panel.children].find(child => child.tagName === "P" && !child.classList.contains("reviewed-badge") && !child.classList.contains("panel-lead")) : null;
    if (!title || !description) return;
    const titleText = title.querySelector(".panel-title-text") || title;
    const tip = createInfoTip(titleText.textContent.trim(), description.textContent.trim());
    titleText.append(tip.button);
    description.replaceWith(tip.anchor);
  };
  const buildField = (tool, field) => {
    const identifier = "builder-" + tool.id + "-" + field.name;
    const wrapper = createElement("div", { className: "tool-field" });
    const saved = (state.values[tool.id] || {})[field.name];
    if (field.type === "checkbox") {
      const input = createElement("input", { type: "checkbox", id: identifier, "data-field": field.name });
      if (saved === true || saved === "true" || (saved === undefined && field.default === true)) input.checked = true;
      const check = createElement("label", { className: "tool-check", for: identifier }, [input, createElement("span", { text: field.label })]);
      wrapper.append(check);
      return { wrapper, input };
    }
    const labelRow = createElement("div", { className: "tool-label-row" }, [createElement("label", { className: "tool-label", for: identifier, text: field.label })]);
    wrapper.append(labelRow);
    if (field.help) {
      const tip = createInfoTip(field.label, field.help);
      labelRow.append(tip.button);
      wrapper.append(tip.anchor);
    }
    let input;
    if (field.type === "select") {
      input = createElement("select", { className: "tool-select", id: identifier, "data-field": field.name });
      (field.options || []).forEach(([value, label]) => {
        const option = createElement("option", { value, text: label });
        if (saved === undefined ? value === (field.default || "") : String(saved) === value) option.selected = true;
        input.append(option);
      });
    } else {
      input = createElement("input", { className: "tool-input", id: identifier, type: field.type === "number" ? "text" : "text", "data-field": field.name, spellcheck: "false", autocomplete: "off" });
      if (field.placeholder) input.setAttribute("placeholder", field.placeholder);
      if (field.type === "number") input.setAttribute("inputmode", "numeric");
      if (saved !== undefined && typeof saved === "string") input.value = saved;
      else if (saved === undefined && typeof field.default === "string") input.value = field.default;
    }
    wrapper.append(input);
    return { wrapper, input };
  };
  const readValues = (tool, inputs) => {
    const values = {};
    inputs.forEach(({ field, input }) => {
      values[field.name] = field.type === "checkbox" ? input.checked : input.value;
    });
    return values;
  };
  const renderResult = (resultArea, commandRef, tool, values) => {
    let built;
    try {
      built = data.build(tool.id, values, state.shell);
    } catch (error) {
      return;
    }
    commandRef.command.textContent = built.command;
    const partsList = createElement("dl", { className: "result-list command-parts", "aria-label": "What each part means" });
    built.parts.forEach(part => {
      partsList.append(createElement("div", { className: "result-row" }, [createElement("dt", { className: "result-term", text: part.code }), createElement("dd", { className: "result-value", text: part.note })]));
    });
    const warningsBox = createElement("div", { className: "command-warnings" });
    built.warnings.forEach(warning => {
      warningsBox.append(createElement("div", { className: "callout callout-warning" }, [createElement("p", { text: warning })]));
    });
    resultArea.replaceChildren(createElement("span", { className: "command-parts-label", text: "What each part means" }), partsList);
    if (built.warnings.length) resultArea.append(warningsBox);
  };
  const buildTool = container => {
    const tool = data.toolsById[container.dataset.tool];
    if (!tool) return null;
    const form = createElement("form", { className: "tool-form", novalidate: "" });
    form.addEventListener("submit", event => event.preventDefault());
    const grid = createElement("div", { className: "tool-grid builder-grid" });
    const options = createElement("div", { className: "builder-options" });
    const inputs = [];
    tool.fields.forEach(field => {
      const { wrapper, input } = buildField(tool, field);
      (field.type === "checkbox" ? options : grid).append(wrapper);
      inputs.push({ field, input });
    });
    form.append(grid);
    if (options.children.length) form.append(createElement("fieldset", { className: "builder-options-group" }, [createElement("legend", { className: "tool-label", text: "Options" }), options]));
    decoratePanelTitle(container);
    const command = createElement("code", { className: "command-line" });
    const codeBlock = createElement("div", { className: "code-block" }, [createElement("pre", {}, [command]), createCopyButton(() => command.textContent)]);
    const resultArea = createElement("div", {});
    const result = createElement("div", { className: "command-result" }, [codeBlock, resultArea]);
    container.append(form, result);
    const update = () => {
      const values = readValues(tool, inputs);
      state.values[tool.id] = values;
      saveState();
      renderResult(resultArea, { command }, tool, values);
    };
    form.addEventListener("input", update);
    form.addEventListener("change", update);
    return update;
  };
  const updaters = containers.map(buildTool).filter(Boolean);
  const shellBar = document.querySelector(".builder-shell-bar");
  if (shellBar) {
    shellBar.querySelectorAll("[data-shell]").forEach(button => {
      const isCurrent = button.dataset.shell === state.shell;
      button.setAttribute("aria-pressed", String(isCurrent));
      button.addEventListener("click", () => {
        state.shell = button.dataset.shell;
        saveState();
        shellBar.querySelectorAll("[data-shell]").forEach(other => other.setAttribute("aria-pressed", String(other.dataset.shell === state.shell)));
        updaters.forEach(update => update());
      });
    });
  }
  updaters.forEach(update => update());
})();
