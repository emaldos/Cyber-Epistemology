# Cyber Epistemology V3.2.1
A free cyber security knowledge base for students, analysts, admins and penetration testers. Plain HTML, CSS and JavaScript with no build step, no frameworks and no online dependencies. Works on phones, tablets and computers.
Live site:
## https://emaldos.github.io/Cyber-Epistemology/
![Home page](Screenshots/Home.webp)
## What is inside
| Section | What you find there |
| --- | --- |
| Operating Systems | Where Windows 11, Windows Server, macOS, iOS, Android, Ubuntu Server and Kali Linux keep passwords, logs, startup items and evidence, tagged with MITRE ATT&CK |
| Commands | Bash, PowerShell, CMD and macOS Terminal cheat sheets grouped by task, plus the same task side by side in each shell |
| Kali Tools | The tools for each phase of an assessment, with example commands and ATT&CK tags |
| ATT&CK Index | Every ATT&CK technique tagged on the site, grouped by tactic, with links to where it is covered |
| AI Security | Attacking and defending LLM applications: prompt injection, agent and tool attacks, AI red teaming and legal labs, mapped to the OWASP Top 10 for LLM Applications and MITRE ATLAS |
| Command Builder | Build commands for 14 tools, from nmap and hashcat to curl and ssh, with every flag explained |
| Guides | Cloud Security (AWS, Azure, Google Cloud), Ports and Protocols, Wireshark Filters |
| Cyber Websites | Checked links to labs, CTFs, threat intelligence, sandboxes, OSINT and knowledge bases |
| Start Here | Reading paths for beginners, SOC analysts, penetration testers, admins and everyday users |
| Study Planner | A week by week study schedule for 8 fields including AI Security, with where to study and where to practice (CTFs and labs) |
| Practice Quizzes | 263 questions on 11 topics, each with an explanation and a link to the page that covers it |
| Incident Response | Checklists for 10 incidents, from a phishing click to a compromised server, with a timeline you can export |
| Certification Roadmap | Current certifications by career track and level |
| Personal Security | Passwords, passkeys, phishing, updates, backups and what to do after a bad click |
| Glossary | Security terms in plain language, each with its own link |
| Utilities | 12 tools: encode and decode, hashes, hash identifier, JWT, subnets, timestamps, recipe decoder, regex tester, CIDR tools, password strength, defang and refang, CVSS 4.0 calculator |
| My Cheat Sheet | Every row you starred across the site on one page, plus one backup file for everything the site saved |
| Changelog | What changed in each version |
## Screenshots
| | |
| --- | --- |
| ![Menus grouped by topic](Screenshots/Menu.webp) | ![Windows 11 security paths with ATT&CK tags](Screenshots/SecurityPaths.webp) |
| Menus grouped by topic | Security paths with ATT&CK tags |
| ![Kali tools by phase](Screenshots/KaliTools.webp) | ![Study planner schedule](Screenshots/StudyPlanner.webp) |
| Kali tools by phase, star any row | Study planner with milestones and exports |
| ![CVSS 4.0 calculator](Screenshots/Utilities.webp) | ![My cheat sheet](Screenshots/CheatSheet.webp) |
| Utilities that run in your browser | My cheat sheet, ready to print or export |
| ![ATT&CK index](Screenshots/AttackIndex.webp) | ![Light theme](Screenshots/LightTheme.webp) |
| ATT&CK techniques by tactic | Light theme, also dark and high contrast |
| ![AI security overview](Screenshots/AiSecurity.webp) | ![Command builder](Screenshots/CommandBuilder.webp) |
| AI Security mapped to OWASP LLM Top 10 and ATLAS | Command builder with every flag explained |
| ![Practice quizzes](Screenshots/PracticeQuiz.webp) | ![Incident response checklists](Screenshots/IncidentResponse.webp) |
| Practice quizzes on 11 topics | Incident response checklists with a timeline |
### On a phone
<img src="Screenshots/Mobile.webp" alt="Home page on a phone" width="240"> <img src="Screenshots/MobileMenu.webp" alt="Menu on a phone" width="240"> <img src="Screenshots/MobilePlanner.webp" alt="Study planner on a phone" width="240">
## Features
- Search the whole site from any page with `/` or `Ctrl K`. It forgives typos, filters by Commands, OS paths, Tools, Guides, Learn or Glossary, and only loads its index when you first search.
- Filter any page as you type.
- Tables fit the screen without sideways scrolling: headers stay visible while you read, rows turn into cards on narrow screens, and rows can be comfortable or compact.
- Long pages have a section list that follows you, sections you can fold, and a Sections button on phones and tablets.
- Three themes: dark, light and high contrast. The first visit follows your system setting.
- Star a command, path or tool and it goes to My Cheat Sheet. Print it or export it as Markdown.
- Build a study plan from your field, level, hours per week and start date. Tick weeks as you finish them and export the plan as an Excel workbook (.xlsx), CSV, Markdown, a calendar file (.ics) or PDF.
- Continue where you left off and recently viewed pages on the home page.
- Practice quizzes keep your best score and the questions you missed, so you can retry only those.
- Incident response checklists record when you ticked each step and export the timeline.
- One backup file for your stars, study plan, reading history and settings, with a preview before anything is restored.
- Each section shows when it was last reviewed.
- Works offline after the first visit and can be installed as an app.
- Everything you save stays in your browser. Nothing is sent anywhere, and the utilities never upload what you paste.
## Quick start
1. Download the repository ZIP from GitHub, or clone it.
2. Open `index.html` in your browser.
Opening the files from disk works for everything except offline mode and installing the app, which need a web server. To run one locally:
```bash
git clone https://github.com/emaldos/Cyber-Epistemology.git
cd Cyber-Epistemology
python -m http.server 8080
```
Then open http://localhost:8080/
## Project structure
```
index.html
ServiceWorker.js              offline support
Manifest.webmanifest          app name and icons for installing
Data/                         pages
  Commands/                   Bash, PowerShell, CMD, macOS Terminal
  OS/                         one page per operating system
  Guides/                     Cloud Security, Ports and Protocols, Wireshark Filters
  AI_Security/                AI Security overview, prompt injection, agent and tool attacks, red teaming, labs
Assets/
  Style/                      Site.css plus page and feature styles
  Script/Theme.js             sets the theme and table density before the page paints
  Script/Site.js              menus, page filter, contents list, copy buttons, stars, offline
  Script/SearchEngine.js      site search: lazy loading, typo tolerant ranking, section filters
  Script/ReadingHistory.js    continue where you left off and recently viewed
  Script/DataBackup.js        one backup file for everything the site saved
  Script/ReviewedDates.js     reviewed month badges from data-reviewed
  Script/SearchIndex/         generated search index, one file per section
  Script/AttackIndexData.js   generated ATT&CK index
  Script/OfflineFiles.js      generated list of files kept for offline use
  Script/ExcelWorkbook.js     writes .xlsx files in the browser with no library
  Script/                     page scripts (Roadmap, CheatSheet, Utilities, StudyPlanner, AttackIndex, Quiz, IncidentResponse, CommandBuilder)
  Icon/                       local SVG icons
  Image/                      logo, favicon, app icons, background
Screenshots/                  images used in this README
Tools/
  BuildSearchIndex.py         rebuilds Assets/Script/SearchIndex/
  BuildAttackIndex.py         rebuilds Assets/Script/AttackIndexData.js
  BuildOfflineFiles.py        rebuilds Assets/Script/OfflineFiles.js
  CheckSite.py                checks links, anchors, classes and code style
  CheckReviewedDates.py       reports sections with no review date
  CheckLinks.py               checks every external link
.github/workflows/            runs the builds and checks on every push, and the link check weekly
```
## Editing content
1. Copy the structure of an existing page in `Data/`. Every page sets `data-root` (the path back to the root) and `data-section` (which menu is highlighted) on `<body>`, and loads the same scripts and styles in `<head>`.
2. Use the components in `Assets/Style/Site.css`: `panel`, `data-table`, `tag`, `attack-tag`, `callout`, `checklist`, `steps`, `disclosure`, `card-grid`, `definition-grid`. Put commands in `<code class="copy">` to get a copy button. Every table row gets a star button on its own.
3. Load `Assets/Script/Theme.js` without `defer` just before `Site.css`, as the existing pages do, so the saved theme applies before the first paint.
4. `data-section` also picks the accent color of the page: green for `commands` and `command-builder`, red for `kali-tools` and `attack-index`, teal for `guides`, purple for `ai-security`, amber for the learning pages, neutral for `utilities` and `cheat-sheet`, blue for everything else. Use `var(--color-section)` in page styles.
5. Copyable commands get a `$ ` prompt from CSS. Set `data-prompt` on `<body>` to `powershell` (`PS> `), `generic` (`> `) or `none` to change it.
6. Set `data-reviewed="YYYY-MM"` on `<main>` for the whole page, or on a `.panel` you checked later. Use `skip` where a date makes no sense.
7. To add a page to the menus, add it to `navigationGroups` in `Assets/Script/Site.js`.
8. Rebuild the generated files and run the checks:
```bash
python Tools/BuildSearchIndex.py
python Tools/BuildAttackIndex.py
python Tools/BuildOfflineFiles.py
python Tools/CheckSite.py
python Tools/CheckReviewedDates.py --strict
```
Run `BuildOfflineFiles.py` after every change so visitors get the new version instead of the copy saved for offline use. GitHub runs the same builds on every push and fails if a generated file was not rebuilt.
## Design tokens
Colors, spacing, type sizes and radii are custom properties at the top of `Assets/Style/Site.css`, with one block per theme. Page styles use the tokens instead of fixed colors, so a new component works in all three themes. Settings are saved in the browser under keys that start with `cyberEpistemology.`.
## Code style
No blank lines, no comments, one CSS rule per line, HTML, CSS and JS in separate files, local assets only, and no em dash or en dash characters.
## License
GNU General Public License v3.0. See `LICENSE`. The CVSS 4.0 scoring is ported from the FIRST reference calculator under the BSD 2-Clause License, see `ThirdPartyNotices.md`.
