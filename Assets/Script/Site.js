(() => {
  "use strict";
  const siteName = "Cyber Epistemology";
  const siteVersion = "V3.2.2";
  const repositoryUrl = "https://github.com/emaldos/Cyber-Epistemology";
  const homeItem = { label: "Home", description: "Start page and site search", path: "index.html", icon: "Home.svg" };
  const navigationGroups = [
    { key: "system-files", label: "Operating Systems", sections: ["system-files"], items: [
      { label: "All systems", description: "Compare every platform side by side", path: "Data/System_Files_Info.html", icon: "Folder.svg", isOverview: true },
      { label: "Windows 11", path: "Data/OS/Windows_11.html", icon: "Windows11.svg" },
      { label: "Windows Server", path: "Data/OS/Windows_Server.html", icon: "WindowsServer.svg" },
      { label: "macOS", path: "Data/OS/macOS.html", icon: "MacOs.svg" },
      { label: "iOS", path: "Data/OS/IOS.html", icon: "Ios.svg" },
      { label: "Android", path: "Data/OS/Android.html", icon: "Android.svg" },
      { label: "Ubuntu Server", path: "Data/OS/Ubuntu_Server.html", icon: "UbuntuServer.svg" },
      { label: "Kali Linux", path: "Data/OS/Kali_Linux.html", icon: "KaliLinux.svg" }
    ] },
    { key: "commands", label: "Commands", sections: ["commands"], items: [
      { label: "All shells", description: "The same task in Bash, PowerShell and CMD", path: "Data/Commands.html", icon: "Terminal.svg", isOverview: true },
      { label: "Bash", description: "Linux and macOS shell", path: "Data/Commands/Bash.html", icon: "Bash.svg" },
      { label: "macOS Terminal", description: "zsh, launchctl, security and logs", path: "Data/Commands/macOS.html", icon: "MacOs.svg" },
      { label: "PowerShell", description: "Windows, servers and Active Directory", path: "Data/Commands/PS.html", icon: "PowerShell.svg" },
      { label: "CMD", description: "Classic Command Prompt and batch", path: "Data/Commands/CMD.html", icon: "CommandPrompt.svg" }
    ] },
    { key: "guides", label: "Guides", sections: ["guides"], items: [
      { label: "Cloud Security", description: "AWS, Azure and GCP CLI and IAM", path: "Data/Guides/Cloud_Security.html", icon: "Cloud.svg" },
      { label: "Ports and Protocols", description: "Common ports and what to check", path: "Data/Guides/Ports_And_Protocols.html", icon: "Ports.svg" },
      { label: "Wireshark Filters", description: "Display and capture filters by task", path: "Data/Guides/Wireshark_Filters.html", icon: "Wireshark.svg" }
    ] },
    { key: "ai-security", label: "AI Security", sections: ["ai-security"], items: [
      { label: "AI Security Overview", description: "LLM attack surface, OWASP LLM Top 10 and ATLAS", path: "Data/AI_Security/Overview.html", icon: "AiSecurity.svg", isOverview: true },
      { label: "Prompt Injection", description: "Direct and indirect injection, leaks and defenses", path: "Data/AI_Security/Prompt_Injection.html", icon: "PromptInjection.svg" },
      { label: "Agent and Tool Attacks", description: "Excessive agency, MCP, RAG and output handling", path: "Data/AI_Security/Agent_And_Tool_Attacks.html", icon: "AiAgent.svg" },
      { label: "AI Red Teaming", description: "Method, checklist, garak, PyRIT and promptfoo", path: "Data/AI_Security/AI_Red_Teaming.html", icon: "AiRedTeam.svg" },
      { label: "AI Labs", description: "Legal places to practice AI hacking", path: "Data/AI_Security/AI_Labs.html", icon: "AiLabs.svg" }
    ] },
    { key: "tools", label: "Tools", sections: ["kali-tools", "attack-index", "command-builder", "websites", "utilities", "cheat-sheet"], items: [
      { label: "Kali Tools", description: "Tools for each phase of an assessment", path: "Data/Kali_Tools.html", icon: "KaliLinux.svg" },
      { label: "Command Builder", description: "Build tool commands with every flag explained", path: "Data/Command_Builder.html", icon: "CommandBuilder.svg" },
      { label: "ATT&CK Index", description: "Every tagged technique, grouped by tactic", path: "Data/Attack_Index.html", icon: "Shield.svg" },
      { label: "Utilities", description: "Decoders, regex, CIDR, CVSS 4.0 and more", path: "Data/Utilities.html", icon: "Utilities.svg" },
      { label: "My Cheat Sheet", description: "Everything you starred, ready to print", path: "Data/My_Cheat_Sheet.html", icon: "Star.svg" },
      { label: "Cyber Websites", description: "Labs, CTFs, threat intel and OSINT", path: "Data/Cyber_Websites.html", icon: "Globe.svg" }
    ] },
    { key: "learn", label: "Learn", sections: ["start-here", "study-planner", "practice-quiz", "incident-response", "roadmap", "awareness", "glossary", "about", "changelog"], items: [
      { label: "Start Here", description: "Guided paths for your role", path: "Data/Start_Here.html", icon: "StartHere.svg" },
      { label: "Study Planner", description: "A weekly schedule you can export", path: "Data/Study_Planner.html", icon: "Calendar.svg" },
      { label: "Practice Quizzes", description: "263 questions on 11 topics with explanations", path: "Data/Practice_Quiz.html", icon: "Quiz.svg" },
      { label: "Incident Response", description: "Checklists for phishing, ransomware and more", path: "Data/Incident_Response.html", icon: "IncidentResponse.svg" },
      { label: "Certification Roadmap", description: "Certifications by career track and level", path: "Data/cyber_roadmap.html", icon: "Roadmap.svg" },
      { label: "Personal Security", description: "Passwords, passkeys, phishing and backups", path: "Data/Maximum_Security.html", icon: "Awareness.svg" },
      { label: "Glossary", description: "Security terms in plain language", path: "Data/Glossary.html", icon: "Glossary.svg" },
      { label: "About", description: "The project and how pages are reviewed", path: "Data/About.html", icon: "Shield.svg" },
      { label: "Changelog", description: "What changed in each version", path: "Data/Changelog.html", icon: "Calendar.svg" }
    ] }
  ];
  const rootPath = document.body.dataset.root || "";
  const currentSection = document.body.dataset.section || "";
  const iconPath = name => rootPath + "Assets/Icon/" + name;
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
  const createIcon = (name, className = "") => createElement("img", { src: iconPath(name), alt: "", "aria-hidden": "true", className, width: "20", height: "20", loading: "lazy", decoding: "async" });
  const normalizePagePath = pathname => pathname.replace(/index\.html$/, "");
  const isCurrentPage = path => normalizePagePath(new URL(rootPath + path, document.baseURI).pathname) === normalizePagePath(window.location.pathname);
  const createMenuLink = item => {
    const text = createElement("span", { className: "menu-link-text" }, [createElement("span", { className: "menu-link-label", text: item.label })]);
    if (item.description) text.append(createElement("span", { className: "menu-link-description", text: item.description }));
    const link = createElement("a", { href: rootPath + item.path, className: "menu-link" + (item.isOverview ? " is-overview" : "") }, [createIcon(item.icon, "menu-link-icon"), text]);
    if (isCurrentPage(item.path)) link.setAttribute("aria-current", "page");
    return link;
  };
  const createNavigationGroup = group => {
    const panelId = "site-menu-" + group.key;
    const isActive = group.sections.includes(currentSection);
    const trigger = createElement("button", { className: "main-nav-trigger" + (isActive ? " is-active" : ""), type: "button", "aria-expanded": "false", "aria-controls": panelId }, [createElement("span", { text: group.label }), createIcon("Chevron.svg", "main-nav-chevron")]);
    const panel = createElement("div", { className: "main-nav-panel" + (group.items.length > 5 ? " is-wide" : ""), id: panelId, hidden: "" }, group.items.map(createMenuLink));
    return createElement("div", { className: "main-nav-group" }, [trigger, panel]);
  };
  const setupNavigationGroups = navigation => {
    const groups = [...navigation.querySelectorAll(".main-nav-group")];
    const setGroupOpen = (group, isOpen) => {
      group.classList.toggle("is-open", isOpen);
      group.querySelector(".main-nav-trigger").setAttribute("aria-expanded", String(isOpen));
      group.querySelector(".main-nav-panel").hidden = !isOpen;
    };
    const closeOtherGroups = openGroup => groups.forEach(group => { if (group !== openGroup) setGroupOpen(group, false); });
    groups.forEach(group => {
      const trigger = group.querySelector(".main-nav-trigger");
      let closeTimer = null;
      let isOpenedByHover = false;
      trigger.addEventListener("click", () => {
        const willOpen = isOpenedByHover || !group.classList.contains("is-open");
        isOpenedByHover = false;
        closeOtherGroups(group);
        setGroupOpen(group, willOpen);
      });
      trigger.addEventListener("keydown", event => {
        if (event.key !== "ArrowDown") return;
        event.preventDefault();
        closeOtherGroups(group);
        setGroupOpen(group, true);
        group.querySelector(".menu-link").focus();
      });
      group.addEventListener("pointerenter", event => {
        if (event.pointerType !== "mouse") return;
        clearTimeout(closeTimer);
        if (!group.classList.contains("is-open")) isOpenedByHover = true;
        closeOtherGroups(group);
        setGroupOpen(group, true);
      });
      group.addEventListener("pointerleave", event => {
        if (event.pointerType !== "mouse") return;
        closeTimer = setTimeout(() => {
          isOpenedByHover = false;
          setGroupOpen(group, false);
        }, 200);
      });
      group.addEventListener("focusout", event => { if (!group.contains(event.relatedTarget)) setGroupOpen(group, false); });
      group.addEventListener("keydown", event => {
        if (!group.classList.contains("is-open")) return;
        const links = [...group.querySelectorAll(".menu-link")];
        const focusedIndex = links.indexOf(document.activeElement);
        if (event.key === "Escape") {
          setGroupOpen(group, false);
          trigger.focus();
        } else if (focusedIndex >= 0 && ["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
          event.preventDefault();
          const targetIndex = event.key === "Home" ? 0 : event.key === "End" ? links.length - 1 : (focusedIndex + (event.key === "ArrowDown" ? 1 : -1) + links.length) % links.length;
          links[targetIndex].focus();
        }
      });
    });
    document.addEventListener("click", event => { if (!navigation.contains(event.target)) closeOtherGroups(null); });
  };
  const createMobileMenu = () => {
    const sections = navigationGroups.map(group => createElement("div", { className: "mobile-menu-group" }, [createElement("p", { className: "mobile-menu-title", text: group.label }), createElement("div", { className: "mobile-menu-links" }, group.items.map(createMenuLink))]));
    return createElement("nav", { className: "mobile-menu", id: "site-mobile-menu", "aria-label": "Mobile" }, [createElement("div", { className: "mobile-menu-links" }, [createMenuLink(homeItem)]), ...sections]);
  };
  const createSearchBox = () => {
    const results = createElement("div", { className: "search-results", id: "site-search-results", role: "listbox", hidden: "" });
    const input = createElement("input", { className: "search-input", type: "search", placeholder: "Search the site", autocomplete: "off", spellcheck: "false", "aria-label": "Search the site", "aria-controls": "site-search-results", "aria-expanded": "false" });
    const field = createElement("label", { className: "search-field" }, [createIcon("Search.svg"), input, createElement("kbd", { className: "search-hint", text: "Ctrl K" })]);
    return createElement("div", { className: "search", "data-search": "" }, [field, results]);
  };
  const themeIcons = { dark: "Moon.svg", light: "Sun.svg", contrast: "Contrast.svg" };
  const createThemeButton = () => {
    const button = createElement("button", { className: "icon-button theme-button", type: "button" });
    const renderState = () => {
      const theme = window.siteTheme ? window.siteTheme.currentTheme() : "dark";
      const labels = window.siteTheme ? window.siteTheme.themeLabels : { dark: "Dark" };
      const label = window.siteTheme ? "Theme: " + labels[theme] + ". Switch to " + labels[window.siteTheme.nextTheme()].toLowerCase() : "Theme: Dark";
      button.setAttribute("aria-label", label);
      button.title = label;
      button.replaceChildren(createIcon(themeIcons[theme] || themeIcons.dark));
    };
    renderState();
    button.addEventListener("click", () => { if (window.siteTheme) window.siteTheme.setTheme(window.siteTheme.nextTheme()); });
    document.addEventListener("themechange", renderState);
    return button;
  };
  const addDensityControl = () => {
    const hero = document.querySelector(".hero");
    if (!hero || !window.siteTheme || !document.querySelector(".data-table")) return;
    const buttons = [["comfortable", "Comfortable"], ["compact", "Compact"]].map(([density, label]) => {
      const button = createElement("button", { className: "segmented-button", type: "button", "data-density-option": density, text: label });
      button.addEventListener("click", () => window.siteTheme.setDensity(density));
      return button;
    });
    const renderState = () => buttons.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.densityOption === window.siteTheme.currentDensity())));
    renderState();
    document.addEventListener("densitychange", renderState);
    hero.append(createElement("div", { className: "page-tools" }, [createElement("span", { className: "page-tools-label", id: "table-density-label", text: "Table rows" }), createElement("div", { className: "segmented", role: "group", "aria-labelledby": "table-density-label" }, buttons)]));
  };
  const renderTopbar = () => {
    const topbar = document.getElementById("site-topbar");
    if (!topbar) return null;
    topbar.className = "topbar";
    const brandLogo = createElement("img", { className: "brand-logo", src: rootPath + "Assets/Image/Logo.webp", alt: "", width: "38", height: "38" });
    const brand = createElement("a", { className: "brand", href: rootPath + "index.html", "aria-label": siteName + " home" }, [brandLogo, createElement("span", { className: "brand-name", text: siteName })]);
    const mainNavigation = createElement("nav", { className: "main-nav", "aria-label": "Main" }, navigationGroups.map(createNavigationGroup));
    const searchToggle = createElement("button", { className: "icon-button search-toggle", type: "button", "aria-label": "Open search" }, [createIcon("Search.svg")]);
    const menuButton = createElement("button", { className: "icon-button menu-button", type: "button", "aria-label": "Open menu", "aria-expanded": "false", "aria-controls": "site-mobile-menu" }, [createIcon("Menu.svg")]);
    const actions = createElement("div", { className: "topbar-actions" }, [createSearchBox(), searchToggle, createThemeButton(), menuButton]);
    topbar.append(createElement("div", { className: "topbar-inner" }, [brand, mainNavigation, actions]));
    setupNavigationGroups(mainNavigation);
    const mobileMenu = createMobileMenu();
    topbar.after(mobileMenu);
    const setMobileMenuOpen = isOpen => {
      topbar.classList.toggle("is-menu-open", isOpen);
      document.documentElement.classList.toggle("is-scroll-locked", isOpen);
      menuButton.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
      menuButton.setAttribute("aria-expanded", String(isOpen));
      menuButton.replaceChildren(createIcon(isOpen ? "Close.svg" : "Menu.svg"));
    };
    menuButton.addEventListener("click", () => {
      const isOpen = !topbar.classList.contains("is-menu-open");
      setSearchOpen(false);
      setMobileMenuOpen(isOpen);
      if (isOpen) mobileMenu.querySelector(".menu-link").focus();
    });
    document.addEventListener("keydown", event => {
      if (event.key !== "Escape" || !topbar.classList.contains("is-menu-open")) return;
      setMobileMenuOpen(false);
      menuButton.focus();
    });
    document.addEventListener("click", event => {
      if (topbar.classList.contains("is-menu-open") && !topbar.contains(event.target) && !mobileMenu.contains(event.target)) setMobileMenuOpen(false);
    });
    const setSearchOpen = isOpen => {
      topbar.classList.toggle("is-search-open", isOpen);
      searchToggle.setAttribute("aria-label", isOpen ? "Close search" : "Open search");
      searchToggle.replaceChildren(createIcon(isOpen ? "Close.svg" : "Search.svg"));
    };
    searchToggle.addEventListener("click", () => {
      const isOpen = !topbar.classList.contains("is-search-open");
      setMobileMenuOpen(false);
      setSearchOpen(isOpen);
      if (isOpen) topbar.querySelector(".search-input").focus();
    });
    topbar.addEventListener("searchopen", () => setSearchOpen(true));
    topbar.addEventListener("searchclose", () => setSearchOpen(false));
    window.matchMedia("(min-width: 1181px)").addEventListener("change", event => { if (event.matches) setMobileMenuOpen(false); });
    return topbar;
  };
  const renderFooter = () => {
    const footer = document.getElementById("site-footer");
    if (!footer) return;
    footer.className = "footer";
    const copyright = createElement("span", { text: "© " + new Date().getFullYear() + " " + siteName + " · " + siteVersion + " · Learn. Secure. Share." });
    const links = createElement("div", { className: "footer-links" }, [createElement("a", { href: rootPath + "index.html", text: "Home" }), createElement("a", { href: rootPath + "Data/About.html", text: "About" }), createElement("a", { href: repositoryUrl, text: "GitHub" })]);
    const offlineStatus = createElement("span", { className: "offline-status", "data-offline-status": "", hidden: "" }, [createIcon("Offline.svg"), createElement("span", { text: "Available offline" })]);
    footer.append(createElement("div", { className: "footer-inner" }, [copyright, offlineStatus, links]));
  };
  const watchScroll = topbar => {
    if (!topbar) return;
    const backToTop = createElement("button", { className: "icon-button back-to-top", type: "button", "aria-label": "Back to top", title: "Back to top" }, [createIcon("ArrowUp.svg")]);
    backToTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
    pageActions.append(backToTop);
    document.body.append(pageActions);
    const updateScrollState = () => {
      topbar.classList.toggle("is-scrolled", window.scrollY > 8);
      backToTop.classList.toggle("is-visible", window.scrollY > 700);
    };
    window.addEventListener("scroll", updateScrollState, { passive: true });
    updateScrollState();
  };
  const pageActions = createElement("div", { className: "page-actions" });
  const normalizeText = text => (text || "").toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "");
  const searchEngine = window.CyberEpistemologySearch;
  const initializeSearch = container => {
    const input = container.querySelector(".search-input");
    const results = container.querySelector(".search-results");
    if (!input || !results || !searchEngine) return;
    const filters = createElement("div", { className: "search-filters" });
    let selectedIndex = -1;
    let activeSection = "All";
    const closeResults = () => {
      results.hidden = true;
      input.setAttribute("aria-expanded", "false");
      selectedIndex = -1;
    };
    const updateSelection = () => {
      const links = [...results.querySelectorAll(".search-result")];
      links.forEach((link, index) => link.classList.toggle("is-selected", index === selectedIndex));
      if (links[selectedIndex]) links[selectedIndex].scrollIntoView({ block: "nearest" });
    };
    const selectSection = sectionKey => {
      activeSection = sectionKey;
      renderResults();
      input.focus();
    };
    const renderResults = () => {
      const query = input.value.trim();
      results.replaceChildren();
      selectedIndex = -1;
      if (!query) {
        closeResults();
        return;
      }
      let outcome = searchEngine.search(query, { section: activeSection, limit: 24 });
      if (outcome.section !== "All" && !outcome.total && outcome.counts.All) {
        activeSection = "All";
        outcome = searchEngine.search(query, { section: activeSection, limit: 24 });
      }
      results.append(searchEngine.renderFilters(filters, outcome, selectSection));
      if (!outcome.isComplete) results.append(createElement("div", { className: "search-loading", text: "Loading the search index" }));
      if (!outcome.results.length && outcome.isComplete) results.append(createElement("div", { className: "search-empty", text: "No results for \"" + query + "\"" }));
      if (outcome.results.length) results.append(createElement("div", { className: "search-summary" }, [createElement("span", { text: outcome.total + (outcome.total === 1 ? " result" : " results") + (outcome.total > outcome.results.length ? ", showing the top " + outcome.results.length : "") + (outcome.isPartialMatch ? ", closest matches" : "") }), createElement("span", { className: "search-keys" }, [createElement("kbd", { text: "\u2191" }), createElement("kbd", { text: "\u2193" }), "to move", createElement("kbd", { text: "Enter" }), "to open"])]));
      outcome.results.forEach(item => {
        const titleElement = searchEngine.highlight(createElement("span", { className: "search-result-title" }), item.title, outcome.highlightTerms);
        const link = createElement("a", { className: "search-result", href: rootPath + item.path, role: "option" }, [titleElement, createElement("span", { className: "search-result-context", text: item.context })]);
        if (item.text) link.append(searchEngine.highlight(createElement("span", { className: "search-result-text" }), item.text.slice(0, 160), outcome.highlightTerms));
        link.addEventListener("click", closeResults);
        results.append(link);
      });
      results.hidden = false;
      input.setAttribute("aria-expanded", "true");
    };
    searchEngine.subscribe(() => {
      if (document.activeElement === input && input.value.trim()) renderResults();
    });
    input.addEventListener("input", renderResults);
    input.addEventListener("focus", () => {
      searchEngine.ready();
      if (input.value.trim()) renderResults();
    });
    input.addEventListener("keydown", event => {
      const links = [...results.querySelectorAll(".search-result")];
      if (event.key === "ArrowDown" && links.length) {
        event.preventDefault();
        selectedIndex = (selectedIndex + 1) % links.length;
        updateSelection();
      } else if (event.key === "ArrowUp" && links.length) {
        event.preventDefault();
        selectedIndex = (selectedIndex - 1 + links.length) % links.length;
        updateSelection();
      } else if (event.key === "Enter") {
        const target = links[selectedIndex] || links[0];
        if (target) {
          event.preventDefault();
          closeResults();
          window.location.href = target.href;
        }
      } else if (event.key === "Escape") {
        closeResults();
        input.blur();
        const searchTopbar = input.closest(".topbar");
        if (searchTopbar) searchTopbar.dispatchEvent(new CustomEvent("searchclose"));
      }
    });
    document.addEventListener("click", event => {
      if (!container.contains(event.target) && !event.target.closest(".search-toggle")) closeResults();
    });
  };
  const watchShortcuts = topbar => {
    document.addEventListener("keydown", event => {
      const activeTag = document.activeElement ? document.activeElement.tagName : "";
      const isTyping = activeTag === "INPUT" || activeTag === "TEXTAREA" || (document.activeElement && document.activeElement.isContentEditable);
      const isShortcut = (event.key === "/" && !isTyping) || ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k");
      if (!isShortcut) return;
      event.preventDefault();
      const homeSearch = document.querySelector(".home-search .search-input");
      if (homeSearch) {
        homeSearch.focus();
        return;
      }
      if (!topbar) return;
      if (window.matchMedia("(max-width: 760px)").matches) topbar.dispatchEvent(new CustomEvent("searchopen"));
      topbar.querySelector(".search-input").focus();
    });
  };
  const copyText = async text => {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (error) {
      const helper = createElement("textarea", { readonly: "" });
      helper.value = text;
      helper.style.position = "fixed";
      helper.style.opacity = "0";
      document.body.append(helper);
      helper.select();
      const isCopied = document.execCommand("copy");
      helper.remove();
      return isCopied;
    }
  };
  const createCopyButton = getText => {
    const button = createElement("button", { className: "copy-button", type: "button", "aria-label": "Copy to clipboard", title: "Copy" }, [createIcon("Copy.svg")]);
    button.addEventListener("click", async () => {
      if (!(await copyText(getText()))) return;
      button.classList.add("is-copied");
      button.replaceChildren(createIcon("Check.svg"));
      setTimeout(() => {
        button.classList.remove("is-copied");
        button.replaceChildren(createIcon("Copy.svg"));
      }, 1400);
    });
    return button;
  };
  const cheatSheetStorageKey = "cyberEpistemology.cheatSheet";
  const readCheatSheet = () => {
    try {
      const entries = JSON.parse(window.localStorage.getItem(cheatSheetStorageKey) || "[]");
      return Array.isArray(entries) ? entries : [];
    } catch (error) {
      return [];
    }
  };
  const writeCheatSheet = entries => {
    try {
      window.localStorage.setItem(cheatSheetStorageKey, JSON.stringify(entries));
      return true;
    } catch (error) {
      return false;
    }
  };
  const currentPagePath = () => {
    const sitePath = new URL(rootPath || "./", document.baseURI).pathname;
    return decodeURIComponent(window.location.pathname.slice(sitePath.length)) || "index.html";
  };
  const readCellText = cell => {
    const cellCopy = cell.cloneNode(true);
    cellCopy.querySelectorAll(".star-button, .copy-button").forEach(element => element.remove());
    cellCopy.querySelectorAll(".tag, .attack-tag").forEach(element => element.after(" "));
    return cellCopy.textContent.replace(/\s+/g, " ").trim();
  };
  const readPanelTitle = panel => ((panel.querySelector(".panel-title-text") || panel.querySelector(".panel-title") || {}).textContent || "").trim();
  const createStarButton = (row, table, panel, starredIdentifiers) => {
    const pagePath = currentPagePath();
    const cells = [...row.children];
    const entryIdentifier = pagePath + "#" + panel.id + "|" + readCellText(cells[0]);
    const button = createElement("button", { className: "star-button", type: "button" });
    const renderState = isStarred => {
      const label = isStarred ? "Remove from My Cheat Sheet" : "Add to My Cheat Sheet";
      button.classList.toggle("is-starred", isStarred);
      button.setAttribute("aria-pressed", String(isStarred));
      button.setAttribute("aria-label", label);
      button.title = label;
      button.replaceChildren(createIcon(isStarred ? "StarFilled.svg" : "Star.svg"));
    };
    renderState(starredIdentifiers.has(entryIdentifier));
    button.addEventListener("click", () => {
      const entries = readCheatSheet();
      const isStarred = entries.some(entry => entry.id === entryIdentifier);
      const pageTitle = (document.querySelector(".hero-title") || document.querySelector("title")).textContent.trim();
      const sectionTitle = readPanelTitle(panel);
      const headers = [...table.querySelectorAll("thead th")].map(header => header.textContent.trim());
      const newEntry = { id: entryIdentifier, pagePath, pageTitle, sectionId: panel.id, sectionTitle, headers, cells: cells.map(cell => ({ text: readCellText(cell), isCommand: Boolean(cell.querySelector("code.copy")) })), savedAt: new Date().toISOString() };
      const updatedEntries = isStarred ? entries.filter(entry => entry.id !== entryIdentifier) : entries.concat([newEntry]);
      if (writeCheatSheet(updatedEntries)) renderState(!isStarred);
    });
    return button;
  };
  const addStarButtons = () => {
    if (document.body.hasAttribute("data-no-stars")) return;
    const starredIdentifiers = new Set(readCheatSheet().map(entry => entry.id));
    document.querySelectorAll(".content > .panel[id] .data-table tbody tr").forEach(row => {
      const firstCell = row.children[0];
      if (firstCell) firstCell.append(createStarButton(row, row.closest(".data-table"), row.closest(".panel[id]"), starredIdentifiers));
    });
  };
  const registerOfflineSupport = () => {
    if (!("serviceWorker" in navigator)) return;
    const isSecureOrigin = window.location.protocol === "https:" || ["localhost", "127.0.0.1"].includes(window.location.hostname);
    if (!isSecureOrigin) return;
    navigator.serviceWorker.register(rootPath + "ServiceWorker.js").then(() => navigator.serviceWorker.ready).then(() => {
      const status = document.querySelector("[data-offline-status]");
      if (status) status.hidden = false;
    }).catch(() => {});
  };
  const enhanceContent = () => {
    document.querySelectorAll(".data-table").forEach(table => {
      const labels = [...table.querySelectorAll("thead th")].map(header => header.textContent.trim());
      if (labels.length && !table.hasAttribute("data-no-stack")) table.classList.add("is-stackable");
      if (labels.length) table.setAttribute("data-columns", String(labels.length));
      table.querySelectorAll("tbody tr").forEach(row => [...row.children].forEach((cell, index) => {
        if (labels[index] && !cell.hasAttribute("data-label")) cell.setAttribute("data-label", labels[index]);
      }));
    });
    document.querySelectorAll(".data-table td code:not(.copy), .definition code").forEach(code => {
      if (code.children.length || code.textContent.length < 24) return;
      const parts = code.textContent.match(/[^\\/]*[\\/]?/g).filter(Boolean);
      if (parts.length > 1) code.replaceChildren(...parts.flatMap((part, index) => index ? [document.createElement("wbr"), part] : [part]));
    });
    document.querySelectorAll("code.copy").forEach(code => {
      const wrapper = createElement("span", { className: "code-cell" });
      code.before(wrapper);
      wrapper.append(code, createCopyButton(() => code.textContent));
    });
    document.querySelectorAll("pre > code").forEach(code => {
      const preformatted = code.parentElement;
      if (preformatted.parentElement.classList.contains("code-block")) return;
      const wrapper = createElement("div", { className: "code-block" });
      preformatted.before(wrapper);
      wrapper.append(preformatted, createCopyButton(() => code.textContent));
    });
    document.querySelectorAll("a[href^='http']").forEach(link => {
      if (link.hostname === window.location.hostname) return;
      link.setAttribute("target", "_blank");
      link.setAttribute("rel", "noopener noreferrer");
    });
  };
  const collapsiblePanels = () => [...document.querySelectorAll(".content > .panel[id]")].filter(panel => panel.querySelector(":scope > .panel-title"));
  const setPanelCollapsed = (panel, isCollapsed) => {
    const toggle = panel.querySelector(":scope > .panel-title > .panel-toggle");
    if (!toggle) return;
    panel.classList.toggle("is-collapsed", isCollapsed);
    toggle.setAttribute("aria-expanded", String(!isCollapsed));
    const label = (isCollapsed ? "Expand section: " : "Collapse section: ") + readPanelTitle(panel);
    toggle.setAttribute("aria-label", label);
    toggle.title = isCollapsed ? "Expand section" : "Collapse section";
  };
  const setAllPanelsCollapsed = isCollapsed => collapsiblePanels().forEach(panel => setPanelCollapsed(panel, isCollapsed));
  const decoratePanels = () => {
    const panels = collapsiblePanels();
    if (panels.length < 2) return;
    panels.forEach(panel => {
      const title = panel.querySelector(":scope > .panel-title");
      const titleText = createElement("span", { className: "panel-title-text" }, [...title.childNodes]);
      const anchor = createElement("a", { className: "panel-anchor", href: "#" + panel.id, "aria-label": "Link to section: " + titleText.textContent.trim(), title: "Link to this section", text: "#" });
      const toggle = createElement("button", { className: "panel-toggle", type: "button" }, [createIcon("Chevron.svg")]);
      toggle.addEventListener("click", () => setPanelCollapsed(panel, !panel.classList.contains("is-collapsed")));
      title.append(titleText, anchor, toggle);
      setPanelCollapsed(panel, false);
    });
    if (panels.length >= 6 && window.matchMedia("(max-width: 760px)").matches) panels.slice(1).forEach(panel => setPanelCollapsed(panel, true));
  };
  const revealHashTarget = () => {
    let target = null;
    try {
      target = window.location.hash.length > 1 ? document.getElementById(decodeURIComponent(window.location.hash.slice(1))) : null;
    } catch (error) {
      target = null;
    }
    const panel = target ? target.closest(".panel.is-collapsed") : null;
    if (!panel) return;
    setPanelCollapsed(panel, false);
    target.scrollIntoView();
  };
  const buildTableOfContents = () => {
    const tableOfContents = document.querySelector("[data-toc]");
    const panels = [...document.querySelectorAll(".content > .panel[id]")];
    if (!tableOfContents || panels.length < 2) {
      if (tableOfContents) tableOfContents.remove();
      document.querySelectorAll(".layout").forEach(layout => layout.classList.add("is-single"));
      return;
    }
    tableOfContents.classList.add("toc");
    tableOfContents.id = "site-table-of-contents";
    tableOfContents.setAttribute("aria-label", "On this page");
    const closeButton = createElement("button", { className: "icon-button toc-close", type: "button", "aria-label": "Close section list" }, [createIcon("Close.svg")]);
    const list = createElement("nav", { className: "toc-list", "aria-label": "Sections" });
    const collapseButton = createElement("button", { className: "toc-action", type: "button", text: "Collapse all" });
    const expandButton = createElement("button", { className: "toc-action", type: "button", text: "Expand all" });
    const backdrop = createElement("div", { className: "toc-backdrop" });
    const toggle = createElement("button", { className: "toc-toggle", type: "button", "aria-expanded": "false", "aria-controls": "site-table-of-contents" }, [createIcon("Contents.svg"), createElement("span", { text: "Sections" })]);
    const linksById = new Map();
    panels.forEach(panel => {
      const link = createElement("a", { className: "toc-link", href: "#" + panel.id }, [createElement("span", { text: readPanelTitle(panel) || panel.id })]);
      const rowCount = panel.querySelectorAll(".data-table tbody tr").length;
      if (rowCount) link.append(createElement("span", { className: "toc-count", text: String(rowCount), "aria-label": rowCount + " rows" }));
      linksById.set(panel.id, link);
      list.append(link);
    });
    tableOfContents.append(createElement("div", { className: "toc-header" }, [createElement("p", { className: "toc-title", text: "On this page" }), closeButton]), list);
    if (collapsiblePanels().some(panel => panel.querySelector(".panel-toggle"))) tableOfContents.append(createElement("div", { className: "toc-actions" }, [collapseButton, expandButton]));
    tableOfContents.after(backdrop);
    pageActions.prepend(toggle);
    const setSheetOpen = isOpen => {
      tableOfContents.classList.toggle("is-open", isOpen);
      backdrop.classList.toggle("is-open", isOpen);
      toggle.setAttribute("aria-expanded", String(isOpen));
      document.documentElement.classList.toggle("is-scroll-locked", isOpen);
      if (isOpen) (list.querySelector(".toc-link.is-active") || closeButton).focus();
    };
    const isSheetOpen = () => tableOfContents.classList.contains("is-open");
    toggle.addEventListener("click", () => setSheetOpen(!isSheetOpen()));
    closeButton.addEventListener("click", () => {
      setSheetOpen(false);
      toggle.focus();
    });
    backdrop.addEventListener("click", () => setSheetOpen(false));
    document.addEventListener("keydown", event => {
      if (event.key !== "Escape" || !isSheetOpen()) return;
      setSheetOpen(false);
      toggle.focus();
    });
    window.matchMedia("(min-width: 1025px)").addEventListener("change", event => { if (event.matches && isSheetOpen()) setSheetOpen(false); });
    list.addEventListener("click", event => {
      const link = event.target.closest(".toc-link");
      if (!link) return;
      const panel = document.getElementById(link.getAttribute("href").slice(1));
      if (panel) setPanelCollapsed(panel, false);
      if (isSheetOpen()) setSheetOpen(false);
    });
    collapseButton.addEventListener("click", () => {
      setAllPanelsCollapsed(true);
      if (isSheetOpen()) setSheetOpen(false);
      const firstPanel = collapsiblePanels()[0];
      if (firstPanel && firstPanel.getBoundingClientRect().top < 0) firstPanel.scrollIntoView();
    });
    expandButton.addEventListener("click", () => {
      setAllPanelsCollapsed(false);
      if (isSheetOpen()) setSheetOpen(false);
    });
    if (!("IntersectionObserver" in window)) return;
    const visiblePanels = new Set();
    let activeIdentifier = "";
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => entry.isIntersecting ? visiblePanels.add(entry.target) : visiblePanels.delete(entry.target));
      const firstVisible = panels.find(panel => visiblePanels.has(panel));
      if (!firstVisible || firstVisible.id === activeIdentifier) return;
      activeIdentifier = firstVisible.id;
      linksById.forEach((link, identifier) => {
        const isActive = identifier === activeIdentifier;
        link.classList.toggle("is-active", isActive);
        if (isActive) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      });
      const activeLink = linksById.get(activeIdentifier);
      if (list.scrollHeight > list.clientHeight) list.scrollTop = activeLink.offsetTop - list.offsetTop - list.clientHeight / 2 + activeLink.offsetHeight / 2;
    }, { rootMargin: "-72px 0px -60% 0px" });
    panels.forEach(panel => observer.observe(panel));
  };
  const initializePageFilter = () => {
    const input = document.querySelector("[data-page-filter]");
    if (!input) return;
    const counter = document.querySelector("[data-page-filter-count]");
    const content = document.querySelector(".content");
    const itemSelector = ".data-table tbody tr, .disclosure, .card, .definition, .checklist li, [data-filter-item]";
    const emptyMessage = createElement("p", { className: "filter-empty", role: "status", hidden: "" });
    if (content) content.append(emptyMessage);
    const applyFilter = () => {
      const terms = normalizeText(input.value).trim().split(/\s+/).filter(Boolean);
      const panels = [...document.querySelectorAll(".content > .panel")];
      let visibleCount = 0;
      let totalItems = 0;
      let visiblePanelCount = 0;
      if (terms.length) setAllPanelsCollapsed(false);
      panels.forEach(panel => {
        const items = [...panel.querySelectorAll(itemSelector)];
        const headingText = normalizeText(readPanelTitle(panel));
        const isHeadingMatch = terms.length > 0 && terms.every(term => headingText.includes(term));
        let panelHasMatch = !terms.length || isHeadingMatch;
        totalItems += items.length;
        items.forEach(item => {
          const isMatch = !terms.length || isHeadingMatch || terms.every(term => normalizeText(item.textContent).includes(term));
          item.hidden = !isMatch;
          if (isMatch) {
            visibleCount += 1;
            panelHasMatch = true;
          }
        });
        if (!items.length && terms.length && !isHeadingMatch) panelHasMatch = terms.every(term => normalizeText(panel.textContent).includes(term));
        panel.hidden = !panelHasMatch;
        if (panelHasMatch) visiblePanelCount += 1;
        const tocLink = document.querySelector(".toc-link[href='#" + panel.id + "']");
        if (tocLink) tocLink.hidden = !panelHasMatch;
      });
      if (counter) counter.textContent = terms.length ? visibleCount + " of " + totalItems : totalItems + " items";
      emptyMessage.hidden = !terms.length || visiblePanelCount > 0;
      emptyMessage.textContent = emptyMessage.hidden ? "" : "Nothing on this page matches \"" + input.value.trim() + "\". Press Escape to clear the filter, or press / to search the whole site.";
    };
    input.addEventListener("input", applyFilter);
    input.addEventListener("keydown", event => {
      if (event.key === "Escape") {
        input.value = "";
        applyFilter();
      }
    });
    applyFilter();
  };
  const topbar = renderTopbar();
  renderFooter();
  watchScroll(topbar);
  watchShortcuts(topbar);
  document.querySelectorAll("[data-search]").forEach(initializeSearch);
  enhanceContent();
  addStarButtons();
  decoratePanels();
  addDensityControl();
  buildTableOfContents();
  initializePageFilter();
  revealHashTarget();
  window.addEventListener("hashchange", revealHashTarget);
  window.addEventListener("beforeprint", () => setAllPanelsCollapsed(false));
  registerOfflineSupport();
})();
