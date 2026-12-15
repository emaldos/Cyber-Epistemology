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
    wrapper.append(createElement("label", { className: "tool-label", for: identifier, text: field.label }));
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
    if (field.help) wrapper.append(createElement("p", { className: "field-help", text: field.help }));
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
    const grid = createElement("div", { className: "tool-grid" });
    const inputs = [];
    tool.fields.forEach(field => {
      const { wrapper, input } = buildField(tool, field);
      grid.append(wrapper);
      inputs.push({ field, input });
    });
    form.append(grid);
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
