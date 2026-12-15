import argparse
import re
import sys
from datetime import date
from html.parser import HTMLParser
from pathlib import Path
siteRoot = Path(__file__).resolve().parent.parent
reviewedPattern = re.compile(r"^(\d{4})-(\d{2})(?:-\d{2})?$")
heroBadgePattern = re.compile(r"Reviewed (January|February|March|April|May|June|July|August|September|October|November|December) (\d{4})")
sectionTagPattern = re.compile(r"<section\b[^>]*>")
classPattern = re.compile(r"\bclass=\"([^\"]*)\"")
monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]
carrierTags = {"body", "main", "section"}
skipValue = "skip"
def parseReviewed(value):
    match = reviewedPattern.match((value or "").strip())
    if not match:
        return None
    year, month = int(match.group(1)), int(match.group(2))
    if year < 2000 or year > 2100 or month < 1 or month > 12:
        return None
    return year, month
def monthsSince(reviewed, today):
    return (today.year - reviewed[0]) * 12 + today.month - reviewed[1]
class PanelParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.carriers = []
        self.panels = []
    def handle_starttag(self, tag, attributes):
        if tag not in carrierTags:
            return
        attributeMap = dict(attributes)
        inherited = self.carriers[-1] if self.carriers else None
        value = attributeMap.get("data-reviewed", inherited)
        self.carriers.append(value)
        if tag == "section" and "panel" in (attributeMap.get("class") or "").split():
            self.panels.append({"line": self.getpos()[0], "id": attributeMap.get("id") or "", "value": value, "isOwn": "data-reviewed" in attributeMap})
    def handle_endtag(self, tag):
        if tag in carrierTags and self.carriers:
            self.carriers.pop()
def checkPage(path, today, staleMonths):
    parser = PanelParser()
    parser.feed(path.read_text(encoding="utf-8"))
    report = {"path": path, "panels": len(parser.panels), "dated": 0, "skipped": 0, "missing": [], "invalid": [], "future": [], "stale": [], "dates": []}
    for panel in parser.panels:
        label = f"line {panel['line']}: panel #{panel['id'] or '(no id)'}"
        if panel["value"] is None or not panel["value"].strip():
            report["missing"].append(label)
            continue
        if panel["value"].strip() == skipValue:
            report["skipped"] += 1
            continue
        reviewed = parseReviewed(panel["value"])
        if not reviewed:
            report["invalid"].append(f"{label} has data-reviewed=\"{panel['value']}\", expected YYYY-MM")
            continue
        report["dated"] += 1
        report["dates"].append(reviewed)
        age = monthsSince(reviewed, today)
        if age < 0:
            report["future"].append(f"{label} is dated {reviewed[0]}-{reviewed[1]:02d}, which is in the future")
        elif age > staleMonths:
            report["stale"].append(f"{label} was reviewed {reviewed[0]}-{reviewed[1]:02d}, {age} months ago")
    return report
def findHeroDate(text):
    match = heroBadgePattern.search(text)
    return f"{match.group(2)}-{monthNames.index(match.group(1)) + 1:02d}" if match else None
def stampPage(path, fixedValue, useHero):
    with open(path, encoding="utf-8", newline="") as source:
        text = source.read()
    value = (findHeroDate(text) if useHero else None) or fixedValue
    if not value:
        return 0, None
    stampedCount = 0
    def stampTag(match):
        nonlocal stampedCount
        tag = match.group(0)
        classMatch = classPattern.search(tag)
        if not classMatch or "panel" not in classMatch.group(1).split() or "data-reviewed=" in tag:
            return tag
        stampedCount += 1
        return tag[:-1] + f" data-reviewed=\"{value}\">"
    stampedText = sectionTagPattern.sub(stampTag, text)
    if stampedCount:
        with open(path, "w", encoding="utf-8", newline="") as target:
            target.write(stampedText)
    return stampedCount, value
def collectPages(targets):
    pages = []
    for target in targets:
        if target.is_dir():
            pages.extend(sorted(path for path in target.rglob("*.html") if ".git" not in path.parts))
        elif target.suffix == ".html":
            pages.append(target)
    return pages
def displayPath(path):
    try:
        return path.relative_to(siteRoot).as_posix()
    except ValueError:
        return path.as_posix()
def main():
    argumentParser = argparse.ArgumentParser(description="Report panels that have no data-reviewed date.")
    argumentParser.add_argument("targets", nargs="*", help="pages or folders to check, default is the whole site")
    argumentParser.add_argument("--stale-months", type=int, default=12, help="report panels reviewed longer ago than this")
    argumentParser.add_argument("--strict", action="store_true", help="exit with status 1 when a panel is missing, invalid or dated in the future")
    argumentParser.add_argument("--stamp", metavar="YYYY-MM", help="write this date on every panel that has none")
    argumentParser.add_argument("--stamp-from-hero", action="store_true", help="write the date from each page's Reviewed badge on every panel that has none")
    arguments = argumentParser.parse_args()
    if arguments.stamp and not parseReviewed(arguments.stamp):
        argumentParser.error("--stamp expects YYYY-MM")
    targets = [Path(target).resolve() for target in arguments.targets] or [siteRoot / "index.html", siteRoot / "Data"]
    pages = collectPages(targets)
    today = date.today()
    if arguments.stamp or arguments.stamp_from_hero:
        for page in pages:
            stampedCount, value = stampPage(page, arguments.stamp, arguments.stamp_from_hero)
            if stampedCount:
                print(f"Stamped {stampedCount} panels in {displayPath(page)} with {value}")
    reports = [checkPage(page, today, arguments.stale_months) for page in pages]
    problemCount = 0
    for report in reports:
        if not report["panels"]:
            continue
        dates = sorted(report["dates"])
        span = f", oldest {dates[0][0]}-{dates[0][1]:02d}, newest {dates[-1][0]}-{dates[-1][1]:02d}" if dates else ""
        print(f"{displayPath(report['path'])}: {report['panels']} panels, {report['dated']} dated, {report['skipped']} skipped, {len(report['missing'])} missing{span}")
        for kind in ("missing", "invalid", "future", "stale"):
            for line in report[kind]:
                print(f"  {kind}: {line}")
        problemCount += len(report["missing"]) + len(report["invalid"]) + len(report["future"])
    totalPanels = sum(report["panels"] for report in reports)
    totalDated = sum(report["dated"] for report in reports)
    totalStale = sum(len(report["stale"]) for report in reports)
    print(f"Checked {len(pages)} pages: {totalPanels} panels, {totalDated} dated, {sum(len(report['missing']) for report in reports)} missing, {sum(len(report['invalid']) for report in reports)} invalid, {totalStale} due for review")
    if arguments.strict and problemCount:
        sys.exit(1)
if __name__ == "__main__":
    main()
