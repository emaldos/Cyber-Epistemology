import json
import re
import sys
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
siteRoot = Path(__file__).resolve().parent.parent
outputPath = siteRoot / "Assets" / "Script" / "AttackIndexData.js"
indexPagePath = siteRoot / "Data" / "Attack_Index.html"
attackVersion = "20.1"
tactics = [
    ("reconnaissance", "Reconnaissance", "TA0043"),
    ("resource-development", "Resource Development", "TA0042"),
    ("initial-access", "Initial Access", "TA0001"),
    ("execution", "Execution", "TA0002"),
    ("persistence", "Persistence", "TA0003"),
    ("privilege-escalation", "Privilege Escalation", "TA0004"),
    ("stealth", "Stealth", "TA0005"),
    ("defense-impairment", "Defense Impairment", "TA0112"),
    ("defense-evasion", "Defense Evasion (Mobile)", "TA0030"),
    ("credential-access", "Credential Access", "TA0006"),
    ("discovery", "Discovery", "TA0007"),
    ("lateral-movement", "Lateral Movement", "TA0008"),
    ("collection", "Collection", "TA0009"),
    ("command-and-control", "Command and Control", "TA0011"),
    ("exfiltration", "Exfiltration", "TA0010"),
    ("impact", "Impact", "TA0040")
]
enterpriseTechniqueTactics = {"T1003": "credential-access", "T1016": "discovery", "T1018": "discovery", "T1021": "lateral-movement", "T1027": "stealth", "T1037": "persistence privilege-escalation", "T1039": "collection", "T1040": "credential-access discovery", "T1046": "discovery", "T1052": "exfiltration", "T1053": "execution persistence privilege-escalation", "T1057": "discovery", "T1059": "execution", "T1068": "privilege-escalation", "T1069": "discovery", "T1070": "stealth", "T1071": "command-and-control", "T1074": "collection", "T1078": "stealth persistence privilege-escalation initial-access", "T1082": "discovery", "T1087": "discovery", "T1090": "command-and-control", "T1095": "command-and-control", "T1098": "persistence privilege-escalation", "T1105": "command-and-control", "T1110": "credential-access", "T1114": "collection", "T1133": "persistence initial-access", "T1135": "discovery", "T1137": "persistence", "T1190": "initial-access", "T1197": "stealth persistence execution", "T1210": "lateral-movement", "T1218": "stealth", "T1482": "discovery", "T1484": "defense-impairment privilege-escalation", "T1490": "impact", "T1505": "persistence", "T1530": "collection", "T1539": "credential-access", "T1542": "stealth persistence", "T1543": "persistence privilege-escalation", "T1546": "privilege-escalation persistence", "T1547": "persistence privilege-escalation", "T1548": "privilege-escalation", "T1550": "lateral-movement", "T1552": "credential-access", "T1553": "defense-impairment", "T1555": "credential-access", "T1556": "defense-impairment persistence credential-access", "T1557": "credential-access collection", "T1558": "credential-access", "T1564": "stealth", "T1566": "initial-access", "T1567": "exfiltration", "T1569": "execution", "T1570": "lateral-movement", "T1572": "command-and-control", "T1574": "stealth execution", "T1580": "discovery", "T1587": "resource-development", "T1588": "resource-development", "T1589": "reconnaissance", "T1590": "reconnaissance", "T1592": "reconnaissance", "T1593": "reconnaissance", "T1594": "reconnaissance", "T1595": "reconnaissance", "T1596": "reconnaissance", "T1610": "execution", "T1611": "privilege-escalation", "T1649": "credential-access", "T1685": "defense-impairment", "T1686": "defense-impairment"}
mobileTechniqueTactics = {"T1398": "persistence", "T1409": "collection", "T1422": "discovery", "T1430": "collection discovery", "T1453": "collection credential-access", "T1461": "initial-access", "T1476": "initial-access", "T1517": "collection credential-access", "T1533": "collection", "T1603": "execution persistence", "T1624": "persistence", "T1626": "privilege-escalation", "T1629": "defense-evasion", "T1632": "defense-evasion", "T1634": "credential-access", "T1636": "collection", "T1638": "collection"}
techniquePattern = re.compile(r"T\d{4}(?:\.\d{3})?")
def cleanText(text):
    return re.sub(r"\s+", " ", text or "").strip()
def shortenText(text, limit=110):
    text = cleanText(text)
    return text if len(text) <= limit else text[: limit - 3].rstrip() + "..."
class AttackTagCollector(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.pageTitle = ""
        self.sectionTitle = ""
        self.nearestIdentifier = ""
        self.rowIdentifier = ""
        self.rowLabel = None
        self.cellIndex = -1
        self.capture = None
        self.captureKind = ""
        self.pendingTag = None
        self.rowTags = []
        self.occurrences = []
    def startCapture(self, kind):
        self.capture = []
        self.captureKind = kind
    def handle_starttag(self, tag, attributes):
        attributeMap = dict(attributes)
        classes = (attributeMap.get("class") or "").split()
        identifier = attributeMap.get("id") or ""
        if tag == "section" and "panel" in classes:
            self.sectionTitle = ""
            self.nearestIdentifier = identifier
        elif identifier and self.nearestIdentifier:
            self.nearestIdentifier = identifier
        if tag == "h1" and not self.pageTitle:
            self.startCapture("pageTitle")
        elif tag == "h2" and "panel-title" in classes:
            self.startCapture("sectionTitle")
        elif tag == "tr":
            self.rowIdentifier = identifier
            self.rowLabel = None
            self.cellIndex = -1
            self.rowTags = []
        elif tag in ("td", "th"):
            self.cellIndex += 1
            if tag == "td" and self.cellIndex == 0:
                self.startCapture("rowLabel")
        elif tag == "a" and "attack-tag" in classes and "atlas.mitre.org" not in (attributeMap.get("href") or ""):
            self.pendingTag = {"title": attributeMap.get("title") or "", "href": attributeMap.get("href") or "", "text": []}
    def handle_data(self, data):
        if self.capture is not None:
            self.capture.append(data)
        if self.pendingTag is not None:
            self.pendingTag["text"].append(data)
    def handle_endtag(self, tag):
        endingKinds = {"h1": "pageTitle", "h2": "sectionTitle", "td": "rowLabel"}
        if self.capture is not None and endingKinds.get(tag) == self.captureKind:
            text = cleanText("".join(self.capture))
            self.capture = None
            if self.captureKind == "pageTitle":
                self.pageTitle = text
            elif self.captureKind == "sectionTitle":
                self.sectionTitle = text
            else:
                self.rowLabel = text
        if tag == "a" and self.pendingTag is not None:
            self.finishTag()
        elif tag == "tr":
            self.rowLabel = None
            self.rowIdentifier = ""
    def finishTag(self):
        pendingTag, self.pendingTag = self.pendingTag, None
        text = cleanText("".join(pendingTag["text"]))
        match = techniquePattern.search(text) or techniquePattern.search(pendingTag["href"].replace("/", "."))
        if not match:
            return
        self.occurrences.append({"id": match.group(0), "name": cleanText(pendingTag["title"]) or text, "section": self.sectionTitle, "label": shortenText(self.rowLabel or self.sectionTitle), "anchor": self.rowIdentifier or self.nearestIdentifier})
def techniqueSortKey(identifier):
    return [int(part) for part in identifier[1:].split(".")]
def main():
    pagePaths = [path for path in sorted((siteRoot / "Data").rglob("*.html"), key=lambda path: path.relative_to(siteRoot).as_posix()) if path != indexPagePath]
    pages = []
    techniques = {}
    names = {}
    for pagePath in pagePaths:
        collector = AttackTagCollector()
        collector.feed(pagePath.read_text(encoding="utf-8"))
        if not collector.occurrences:
            continue
        pageIndex = len(pages)
        pages.append({"path": pagePath.relative_to(siteRoot).as_posix(), "title": collector.pageTitle})
        for occurrence in collector.occurrences:
            names.setdefault(occurrence["id"], Counter())[occurrence["name"]] += 1
            place = {"page": pageIndex, "section": occurrence["section"], "label": occurrence["label"], "anchor": occurrence["anchor"]}
            places = techniques.setdefault(occurrence["id"], [])
            if place not in places:
                places.append(place)
    problems = []
    entries = []
    for identifier in sorted(techniques, key=techniqueSortKey):
        parentIdentifier = identifier.split(".")[0]
        isMobile = parentIdentifier in mobileTechniqueTactics
        tacticKeys = (mobileTechniqueTactics.get(parentIdentifier) or enterpriseTechniqueTactics.get(parentIdentifier) or "").split()
        if not tacticKeys:
            problems.append(f"{identifier} has no tactic, add {parentIdentifier} to the table in Tools/BuildAttackIndex.py")
        if len(names[identifier]) > 1:
            problems.append(f"{identifier} has different names on different pages: {sorted(names[identifier])}")
        entries.append({"id": identifier, "name": names[identifier].most_common(1)[0][0], "matrix": "Mobile" if isMobile else "Enterprise", "tactics": tacticKeys, "places": techniques[identifier]})
    usedTactics = {tacticKey for entry in entries for tacticKey in entry["tactics"]}
    payload = {"version": attackVersion, "tactics": [{"key": key, "name": name, "id": tacticIdentifier} for key, name, tacticIdentifier in tactics if key in usedTactics], "pages": pages, "techniques": entries}
    outputPath.write_text("window.attackIndexData = " + json.dumps(payload, ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf-8", newline="\n")
    placeCount = sum(len(entry["places"]) for entry in entries)
    print(f"Indexed {len(entries)} techniques in {placeCount} places from {len(pages)} pages into {outputPath.relative_to(siteRoot).as_posix()} ({outputPath.stat().st_size // 1024} KB)")
    for problem in problems:
        print("  " + problem)
    sys.exit(1 if problems else 0)
if __name__ == "__main__":
    main()
