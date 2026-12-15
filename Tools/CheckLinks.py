import argparse
import socket
import sys
import threading
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urldefrag, urlparse
siteRoot = Path(__file__).resolve().parent.parent
userAgent = "Mozilla/5.0 (compatible; LinkChecker/1.0)"
blockedStatuses = {401, 403, 405, 406, 429, 999}
singlePageAppHosts = {"atlas.mitre.org"}
hostLocks = {}
hostLocksGuard = threading.Lock()
class LinkCollector(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.links = []
    def handle_starttag(self, tag, attributes):
        for name, value in attributes:
            if name in ("href", "src") and value and urlparse(value.strip()).scheme in ("http", "https"):
                self.links.append((urldefrag(value.strip()).url, self.getpos()[0]))
def collectPages(targets):
    if not targets:
        return [siteRoot / "index.html"] + sorted((siteRoot / "Data").rglob("*.html"))
    pages = []
    for target in targets:
        path = Path(target).resolve()
        pages.extend(sorted(path.rglob("*.html")) if path.is_dir() else [path])
    return pages
def describePage(page):
    try:
        return page.relative_to(siteRoot).as_posix()
    except ValueError:
        return page.as_posix()
def collectLinks(pages):
    links = {}
    for page in pages:
        collector = LinkCollector()
        collector.feed(page.read_text(encoding="utf-8"))
        for address, line in collector.links:
            links.setdefault(address, []).append(f"{describePage(page)}:{line}")
    return links
def hostLock(address, perHost):
    host = urlparse(address).netloc.lower()
    with hostLocksGuard:
        if host not in hostLocks:
            hostLocks[host] = threading.Semaphore(perHost)
        return hostLocks[host]
def requestStatus(address, method, timeout):
    request = urllib.request.Request(address, method=method, headers={"User-Agent": userAgent, "Accept": "text/html,application/xhtml+xml,*/*;q=0.8", "Accept-Language": "en"})
    try:
        with urllib.request.urlopen(request, timeout=timeout) as response:
            if method == "GET":
                response.read(1024)
            return response.status, ""
    except urllib.error.HTTPError as error:
        return error.code, ""
    except (urllib.error.URLError, socket.timeout, TimeoutError, ConnectionError, OSError, ValueError) as error:
        return 0, str(getattr(error, "reason", error)) or type(error).__name__
def checkLink(address, timeout, retries, perHost):
    with hostLock(address, perHost):
        status, reason = requestStatus(address, "HEAD", timeout)
        attempts = 0
        while not 200 <= status < 400 and attempts <= retries:
            status, reason = requestStatus(address, "GET", timeout)
            attempts += 1
    if 200 <= status < 400:
        return address, "ok", str(status)
    if status in blockedStatuses:
        return address, "blocked", f"HTTP {status}"
    host = urlparse(address).hostname or ""
    if status == 404 and host in singlePageAppHosts:
        rootStatus, rootReason = requestStatus(f"https://{host}/", "GET", timeout)
        if 200 <= rootStatus < 400:
            return address, "blocked", "single page app answers 404 to scripts"
    return address, "broken", f"HTTP {status}" if status else reason
def printGroup(title, results, links):
    if not results:
        return
    print(title)
    for address, detail in sorted(results):
        print(f"  {detail}  {address}")
        for place in links[address][:3]:
            print(f"    {place}")
        if len(links[address]) > 3:
            print(f"    and {len(links[address]) - 3} more")
def main():
    parser = argparse.ArgumentParser(description="Check every external link on the site.")
    parser.add_argument("files", nargs="*", help="HTML files or folders to check, the whole site when empty")
    parser.add_argument("--timeout", type=float, default=20, help="seconds to wait for each request")
    parser.add_argument("--workers", type=int, default=12, help="number of links checked at the same time")
    parser.add_argument("--per-host", type=int, default=2, help="number of requests sent to one host at the same time")
    parser.add_argument("--retries", type=int, default=1, help="extra GET attempts before a link counts as broken")
    arguments = parser.parse_args()
    pages = collectPages(arguments.files)
    missingPages = [page for page in pages if not page.is_file()]
    if missingPages:
        parser.error("not a file: " + ", ".join(str(page) for page in missingPages))
    links = collectLinks(pages)
    with ThreadPoolExecutor(max_workers=max(1, arguments.workers)) as executor:
        results = list(executor.map(lambda address: checkLink(address, arguments.timeout, arguments.retries, max(1, arguments.per_host)), sorted(links)))
    broken = [(address, detail) for address, state, detail in results if state == "broken"]
    blocked = [(address, detail) for address, state, detail in results if state == "blocked"]
    printGroup("Broken links", broken, links)
    printGroup("Links that refuse automated checks, open them by hand", blocked, links)
    print(f"{len(broken)} broken, {len(blocked)} blocked, {len(results) - len(broken) - len(blocked)} working, {len(links)} links on {len(pages)} pages")
    sys.exit(1 if broken else 0)
if __name__ == "__main__":
    main()
