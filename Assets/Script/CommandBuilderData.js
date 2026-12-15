(() => {
  "use strict";
  const bashSafe = /^[A-Za-z0-9_@%+=:,.\/-]+$/;
  const quoteBash = value => {
    if (value === "") return "''";
    if (bashSafe.test(value)) return value;
    return "'" + value.replace(/'/g, "'\\''") + "'";
  };
  const quotePowerShell = value => {
    if (value === "") return "''";
    if (bashSafe.test(value)) return value;
    return "'" + value.replace(/'/g, "''") + "'";
  };
  const quoters = { bash: quoteBash, powershell: quotePowerShell };
  const makeBuilder = () => {
    const parts = [];
    const warnings = [];
    return {
      parts,
      warnings,
      add(code, note) {
        parts.push({ code, note });
        return this;
      },
      warn(text) {
        warnings.push(text);
        return this;
      },
      done(commandOverride) {
        return { command: commandOverride === undefined ? parts.map(part => part.code).join(" ") : commandOverride, parts, warnings };
      }
    };
  };
  const readers = values => ({
    text: name => (values[name] === undefined || values[name] === null ? "" : String(values[name])).trim(),
    flag: name => values[name] === true || values[name] === "true" || values[name] === "on",
    choice: (name, fallback) => {
      const raw = values[name] === undefined || values[name] === null ? "" : String(values[name]);
      return raw === "" ? fallback : raw;
    }
  });
  const tools = [
    {
      id: "nmap",
      name: "Nmap",
      summary: "Host discovery, port scanning and service, version and OS detection.",
      docsUrl: "https://nmap.org/book/man.html",
      docsLabel: "Nmap reference guide",
      kali: { href: "Kali_Tools.html#information-gathering", label: "nmap on Kali Tools" },
      fields: [
        { name: "target", label: "Target", type: "text", placeholder: "10.10.10.0/24", help: "A host, a CIDR range, a space separated list, or iL for a file." },
        { name: "scanType", label: "Scan type", type: "select", default: "-sS", options: [["-sS", "SYN half open (-sS)"], ["-sT", "TCP connect (-sT)"], ["-sU", "UDP (-sU)"], ["-sn", "Ping sweep, no ports (-sn)"], ["-sA", "ACK, firewall mapping (-sA)"]] },
        { name: "ports", label: "Ports", type: "text", placeholder: "22,80,443 or 1-1000", help: "Leave empty for the default 1000 ports. Use -p- for all 65535." },
        { name: "topPorts", label: "Top ports", type: "number", placeholder: "100", help: "Scan the N most common ports instead of a port list." },
        { name: "serviceVersion", label: "Service and version (-sV)", type: "checkbox" },
        { name: "defaultScripts", label: "Default scripts (-sC)", type: "checkbox" },
        { name: "osDetection", label: "OS detection (-O)", type: "checkbox" },
        { name: "timing", label: "Timing", type: "select", default: "", options: [["", "Default (-T3)"], ["-T0", "Paranoid (-T0)"], ["-T1", "Sneaky (-T1)"], ["-T2", "Polite (-T2)"], ["-T4", "Aggressive (-T4)"], ["-T5", "Insane (-T5)"]] },
        { name: "outputFormat", label: "Output format", type: "select", default: "-oA", options: [["-oA", "All formats (-oA)"], ["-oN", "Normal (-oN)"], ["-oX", "XML (-oX)"], ["-oG", "Greppable (-oG)"]] },
        { name: "outputBase", label: "Output file base name", type: "text", placeholder: "scan", help: "Leave empty to print to the screen only." }
      ],
      build(values, quote) {
        const read = readers(values);
        const builder = makeBuilder();
        builder.add("nmap", "The Nmap network scanner.");
        const scan = read.choice("scanType", "-sS");
        const scanNotes = { "-sS": "SYN half open scan, the default when run with root rights.", "-sT": "TCP connect scan, used when you do not have root rights.", "-sU": "UDP scan, slower and often needs longer timeouts.", "-sn": "Ping sweep: find live hosts only, do not scan ports.", "-sA": "ACK scan, used to map firewall rules rather than find services." };
        builder.add(scan, scanNotes[scan] || "Scan type.");
        if (scan === "-sS" || scan === "-sU" || scan === "-sA") builder.warn("This scan type needs root or administrator rights (raw packets). Without them Nmap cannot run it.");
        if (read.flag("serviceVersion")) builder.add("-sV", "Probe open ports to identify the service and its version.");
        if (read.flag("defaultScripts")) builder.add("-sC", "Run the default safe NSE scripts, the same as --script=default.");
        if (read.flag("osDetection")) builder.add("-O", "Try to fingerprint the operating system (needs root rights).");
        const ports = read.text("ports");
        const topPorts = read.text("topPorts");
        if (ports) builder.add("-p " + quote(ports), "Scan only these ports, for example 22,80,443 or 1-1000.");
        else if (topPorts) builder.add("--top-ports " + quote(topPorts), "Scan the " + topPorts + " most common ports.");
        const timing = read.text("timing");
        if (timing) {
          const timingNotes = { "-T0": "Paranoid timing: one probe at a time, used to dodge detection.", "-T1": "Sneaky timing: slow, low profile.", "-T2": "Polite timing: lighter on the network.", "-T4": "Aggressive timing: fast, assumes a reliable network.", "-T5": "Insane timing: fastest, accuracy drops." };
          builder.add(timing, timingNotes[timing] || "Timing template.");
          if (timing === "-T4" || timing === "-T5") builder.warn("Timing " + timing + " is fast and noisy. It is easy for defenders to spot and can overload fragile hosts. Prefer -T3 or lower on networks you do not own.");
        }
        const outputBase = read.text("outputBase");
        if (outputBase) builder.add(read.choice("outputFormat", "-oA") + " " + quote(outputBase), "Save the results to files with this base name.");
        builder.add(read.text("target") ? quote(read.text("target")) : "<target>", "The host, CIDR range or list to scan.");
        if (!read.text("target")) builder.warn("No target set. Enter the host or range you are authorized to scan.");
        return builder.done();
      }
    },
    {
      id: "gobuster",
      name: "Gobuster",
      summary: "Brute force directories and files on a web server, or subdomains of a domain, from a wordlist.",
      docsUrl: "https://github.com/OJ/gobuster",
      docsLabel: "gobuster README",
      kali: { href: "Kali_Tools.html#web-application-testing", label: "gobuster on Kali Tools" },
      fields: [
        { name: "mode", label: "Mode", type: "select", default: "dir", options: [["dir", "Directories and files (dir)"], ["dns", "Subdomains (dns)"]] },
        { name: "url", label: "Target URL (dir mode)", type: "text", placeholder: "https://target.example.com", help: "Used in dir mode." },
        { name: "domain", label: "Domain (dns mode)", type: "text", placeholder: "example.com", help: "Used in dns mode." },
        { name: "wordlist", label: "Wordlist", type: "text", placeholder: "/usr/share/wordlists/dirb/common.txt" },
        { name: "extensions", label: "Extensions (dir mode)", type: "text", placeholder: "php,html,txt", help: "Comma separated, no dots." },
        { name: "threads", label: "Threads", type: "number", placeholder: "10" }
      ],
      build(values, quote) {
        const read = readers(values);
        const builder = makeBuilder();
        builder.add("gobuster", "The Gobuster brute force tool.");
        const mode = read.choice("mode", "dir");
        if (mode === "dns") {
          builder.add("dns", "DNS mode: look for subdomains of a domain.");
          builder.add("-do " + (read.text("domain") ? quote(read.text("domain")) : "<domain>"), "The base domain to enumerate subdomains for.");
          if (!read.text("domain")) builder.warn("No domain set.");
        } else {
          builder.add("dir", "Directory mode: look for paths on a web server.");
          builder.add("-u " + (read.text("url") ? quote(read.text("url")) : "<url>"), "The base URL to search under.");
          if (!read.text("url")) builder.warn("No URL set.");
        }
        builder.add("-w " + (read.text("wordlist") ? quote(read.text("wordlist")) : "<wordlist>"), "The wordlist file to try each entry from.");
        if (mode === "dir" && read.text("extensions")) builder.add("-x " + quote(read.text("extensions")), "Also try each word with these file extensions.");
        if (read.text("threads")) builder.add("-t " + quote(read.text("threads")), "Run this many concurrent requests.");
        return builder.done();
      }
    },
    {
      id: "ffuf",
      name: "ffuf",
      summary: "A fast web fuzzer. The FUZZ keyword marks where each wordlist entry is placed: a path, a virtual host, or a parameter.",
      docsUrl: "https://github.com/ffuf/ffuf",
      docsLabel: "ffuf README",
      kali: { href: "Kali_Tools.html#web-application-testing", label: "ffuf on Kali Tools" },
      fields: [
        { name: "mode", label: "Fuzz target", type: "select", default: "path", options: [["path", "Paths and files"], ["vhost", "Virtual hosts"], ["param", "GET parameters"]] },
        { name: "host", label: "Base URL or host", type: "text", placeholder: "https://target.example.com", help: "The FUZZ keyword is added for you based on the fuzz target." },
        { name: "wordlist", label: "Wordlist", type: "text", placeholder: "/usr/share/seclists/Discovery/Web-Content/common.txt" },
        { name: "paramValue", label: "Parameter value (parameter mode)", type: "text", placeholder: "1", help: "The value sent with the fuzzed parameter name." },
        { name: "matchCodes", label: "Match status codes", type: "text", placeholder: "200,204,301,302", help: "-mc, responses to keep." },
        { name: "filterCodes", label: "Filter out status codes", type: "text", placeholder: "404", help: "-fc, responses to drop." },
        { name: "filterSize", label: "Filter out response size", type: "text", placeholder: "4242", help: "-fs, drop responses of this byte size." }
      ],
      build(values, quote) {
        const read = readers(values);
        const builder = makeBuilder();
        builder.add("ffuf", "The ffuf web fuzzer.");
        const mode = read.choice("mode", "path");
        const host = read.text("host") || "https://target";
        if (mode === "vhost") {
          builder.add("-u " + quote(host), "The URL to request.");
          builder.add("-H " + quote("Host: FUZZ." + host.replace(/^https?:\/\//, "")), "Fuzz the Host header to find virtual hosts behind the same address.");
        } else if (mode === "param") {
          const value = read.text("paramValue") || "1";
          builder.add("-u " + quote(host.replace(/\/+$/, "") + "/?FUZZ=" + value), "Fuzz the parameter name in the query string.");
        } else {
          builder.add("-u " + quote(host.replace(/\/+$/, "") + "/FUZZ"), "Fuzz the path under the base URL.");
        }
        builder.add("-w " + (read.text("wordlist") ? quote(read.text("wordlist")) : "<wordlist>"), "The wordlist whose entries replace FUZZ.");
        if (read.text("matchCodes")) builder.add("-mc " + quote(read.text("matchCodes")), "Only show responses with these status codes.");
        if (read.text("filterCodes")) builder.add("-fc " + quote(read.text("filterCodes")), "Hide responses with these status codes.");
        if (read.text("filterSize")) builder.add("-fs " + quote(read.text("filterSize")), "Hide responses of this exact byte size, a quick way to drop a common error page.");
        return builder.done();
      }
    },
    {
      id: "hydra",
      name: "Hydra",
      summary: "Online password guessing against a network service, using user and password lists.",
      docsUrl: "https://github.com/vanhauser-thc/thc-hydra",
      docsLabel: "THC Hydra README",
      kali: { href: "Kali_Tools.html#password-attacks", label: "hydra on Kali Tools" },
      fields: [
        { name: "service", label: "Service", type: "select", default: "ssh", options: [["ssh", "ssh"], ["ftp", "ftp"], ["smb", "smb"], ["rdp", "rdp"], ["http-get", "http-get"], ["http-post-form", "http-post-form"]] },
        { name: "target", label: "Target host", type: "text", placeholder: "10.10.10.10" },
        { name: "user", label: "Single user", type: "text", placeholder: "admin", help: "Use this or a user list, not both." },
        { name: "userList", label: "User list file", type: "text", placeholder: "/usr/share/wordlists/users.txt" },
        { name: "passList", label: "Password list file", type: "text", placeholder: "/usr/share/wordlists/rockyou.txt" },
        { name: "threads", label: "Threads", type: "number", placeholder: "4", help: "Parallel attempts (-t). Keep low to avoid lockouts." },
        { name: "form", label: "http-post-form string", type: "text", placeholder: "/login:user=^USER^&pass=^PASS^:F=incorrect", help: "Only for the http-post-form service." }
      ],
      build(values, quote) {
        const read = readers(values);
        const builder = makeBuilder();
        builder.add("hydra", "The Hydra online password guessing tool.");
        if (read.text("user")) builder.add("-l " + quote(read.text("user")), "Try this single username.");
        else builder.add("-L " + (read.text("userList") ? quote(read.text("userList")) : "<users>"), "Try every username from this file.");
        builder.add("-P " + (read.text("passList") ? quote(read.text("passList")) : "<passwords>"), "Try every password from this file.");
        if (read.text("threads")) {
          builder.add("-t " + quote(read.text("threads")), "Run this many attempts in parallel.");
          if (Number(read.text("threads")) > 16) builder.warn("More than 16 parallel attempts often trips rate limits or account lockout and can knock a service over.");
        }
        builder.add(read.text("target") ? quote(read.text("target")) : "<target>", "The host to attack.");
        const service = read.choice("service", "ssh");
        if (service === "http-post-form") builder.add("http-post-form " + (read.text("form") ? quote(read.text("form")) : quote("/login:user=^USER^&pass=^PASS^:F=incorrect")), "The service, the login path, the POST body with ^USER^ and ^PASS^ placeholders, and the failure string.");
        else builder.add(service, "The service to attack.");
        builder.warn("Guessing passwords against live accounts can lock them out and is loud. Only do it against systems you are explicitly authorized to test.");
        return builder.done();
      }
    },
    {
      id: "hashcat",
      name: "Hashcat",
      summary: "Offline password cracking on the GPU. Pick the hash mode (-m) that matches your hash and the attack mode (-a).",
      docsUrl: "https://hashcat.net/wiki/doku.php?id=hashcat",
      docsLabel: "hashcat wiki",
      kali: { href: "Kali_Tools.html#password-attacks", label: "hashcat on Kali Tools" },
      fields: [
        { name: "attackMode", label: "Attack mode (-a)", type: "select", default: "0", options: [["0", "Straight, wordlist (0)"], ["1", "Combinator (1)"], ["3", "Brute force, mask (3)"], ["6", "Hybrid wordlist + mask (6)"], ["7", "Hybrid mask + wordlist (7)"]] },
        { name: "hashMode", label: "Hash mode (-m)", type: "select", default: "0", options: [["0", "MD5 (0)"], ["100", "SHA1 (100)"], ["1400", "SHA2-256 (1400)"], ["1700", "SHA2-512 (1700)"], ["1000", "NTLM (1000)"], ["5600", "NetNTLMv2 (5600)"], ["1800", "sha512crypt $6$ (1800)"], ["500", "md5crypt $1$ (500)"], ["3200", "bcrypt $2* (3200)"], ["13100", "Kerberos TGS-REP RC4 (13100)"], ["18200", "Kerberos AS-REP etype 23 (18200)"], ["22000", "WPA-PBKDF2-PMKID+EAPOL (22000)"]] },
        { name: "hashFile", label: "Hash file", type: "text", placeholder: "hashes.txt" },
        { name: "wordlist", label: "Wordlist", type: "text", placeholder: "/usr/share/wordlists/rockyou.txt", help: "For attack modes 0, 6 and 7." },
        { name: "mask", label: "Mask", type: "text", placeholder: "?u?l?l?l?l?d?d", help: "For attack mode 3, or the mask part of a hybrid attack." }
      ],
      build(values, quote) {
        const read = readers(values);
        const builder = makeBuilder();
        builder.add("hashcat", "The hashcat password recovery tool.");
        const hashMode = read.choice("hashMode", "0");
        const hashModeNames = { "0": "MD5", "100": "SHA1", "1400": "SHA2-256", "1700": "SHA2-512", "1000": "NTLM", "5600": "NetNTLMv2", "1800": "sha512crypt $6$", "500": "md5crypt $1$", "3200": "bcrypt $2*$", "13100": "Kerberos 5 TGS-REP etype 23 (Kerberoasting)", "18200": "Kerberos 5 AS-REP etype 23 (AS-REP roasting)", "22000": "WPA-PBKDF2-PMKID+EAPOL" };
        builder.add("-m " + hashMode, "Hash mode: " + (hashModeNames[hashMode] || "the selected hash type") + ".");
        const attackMode = read.choice("attackMode", "0");
        const attackNames = { "0": "straight, try each word in the wordlist.", "1": "combinator, join words from two lists.", "3": "brute force using a mask.", "6": "hybrid, wordlist followed by a mask.", "7": "hybrid, mask followed by a wordlist." };
        builder.add("-a " + attackMode, "Attack mode: " + (attackNames[attackMode] || "the selected mode") + ".");
        builder.add(read.text("hashFile") ? quote(read.text("hashFile")) : "<hashes>", "The file of hashes to crack.");
        if (attackMode === "3") builder.add(read.text("mask") ? quote(read.text("mask")) : "?a?a?a?a?a?a", "The mask: each ?x is a character class, for example ?l lowercase, ?d digit, ?a all.");
        else if (attackMode === "6" || attackMode === "7") {
          builder.add(read.text("wordlist") ? quote(read.text("wordlist")) : "<wordlist>", "The wordlist part of the hybrid attack.");
          builder.add(read.text("mask") ? quote(read.text("mask")) : "?d?d?d?d", "The mask part of the hybrid attack.");
        } else builder.add(read.text("wordlist") ? quote(read.text("wordlist")) : "<wordlist>", "The wordlist to try.");
        return builder.done();
      }
    },
    {
      id: "john",
      name: "John the Ripper",
      summary: "Offline password cracking on the CPU, with automatic format detection, wordlists and rules.",
      docsUrl: "https://www.openwall.com/john/doc/",
      docsLabel: "John the Ripper docs",
      kali: { href: "Kali_Tools.html#password-attacks", label: "john on Kali Tools" },
      fields: [
        { name: "action", label: "Action", type: "select", default: "crack", options: [["crack", "Crack with a wordlist"], ["show", "Show cracked passwords (--show)"]] },
        { name: "hashFile", label: "Hash file", type: "text", placeholder: "hashes.txt" },
        { name: "format", label: "Format", type: "text", placeholder: "sha512crypt", help: "Pass to --format when you know the hash type." },
        { name: "wordlist", label: "Wordlist", type: "text", placeholder: "/usr/share/wordlists/rockyou.txt" },
        { name: "rules", label: "Rules", type: "text", placeholder: "best64", help: "Mangling rule set for --rules." }
      ],
      build(values, quote) {
        const read = readers(values);
        const builder = makeBuilder();
        builder.add("john", "John the Ripper.");
        if (read.choice("action", "crack") === "show") {
          builder.add("--show", "Show passwords already cracked for this file, read from the pot file.");
          if (read.text("format")) builder.add("--format=" + quote(read.text("format")), "Read the file as this hash format.");
          builder.add(read.text("hashFile") ? quote(read.text("hashFile")) : "<hashes>", "The hash file to report on.");
          return builder.done();
        }
        if (read.text("wordlist")) builder.add("--wordlist=" + quote(read.text("wordlist")), "Try each word from this file.");
        if (read.text("rules")) builder.add("--rules=" + quote(read.text("rules")), "Apply this set of mangling rules to each word.");
        if (read.text("format")) builder.add("--format=" + quote(read.text("format")), "Read the file as this hash format instead of guessing.");
        builder.add(read.text("hashFile") ? quote(read.text("hashFile")) : "<hashes>", "The file of hashes to crack.");
        return builder.done();
      }
    },
    {
      id: "sqlmap",
      name: "sqlmap",
      summary: "Automatic detection and exploitation of SQL injection. Point it at a request and set how hard it tries.",
      docsUrl: "https://github.com/sqlmapproject/sqlmap/wiki/Usage",
      docsLabel: "sqlmap usage wiki",
      kali: { href: "Kali_Tools.html#database-assessment", label: "sqlmap on Kali Tools" },
      fields: [
        { name: "url", label: "Target URL", type: "text", placeholder: "https://target.example.com/item?id=1" },
        { name: "data", label: "POST data", type: "text", placeholder: "id=1&name=test", help: "Set this to send a POST request." },
        { name: "level", label: "Level", type: "select", default: "1", options: [["1", "1 (default)"], ["2", "2"], ["3", "3"], ["4", "4"], ["5", "5"]] },
        { name: "risk", label: "Risk", type: "select", default: "1", options: [["1", "1 (default)"], ["2", "2"], ["3", "3"]] },
        { name: "batch", label: "Batch, never ask (--batch)", type: "checkbox" }
      ],
      build(values, quote) {
        const read = readers(values);
        const builder = makeBuilder();
        builder.add("sqlmap", "The sqlmap SQL injection tool.");
        builder.add("-u " + (read.text("url") ? quote(read.text("url")) : "<url>"), "The target URL, including the parameters to test.");
        if (!read.text("url")) builder.warn("No URL set.");
        if (read.text("data")) builder.add("--data=" + quote(read.text("data")), "Send this POST body, and test its parameters too.");
        const level = read.choice("level", "1");
        const risk = read.choice("risk", "1");
        if (level !== "1") builder.add("--level=" + level, "How many tests to run, 1 to 5. Higher adds more places to test, such as headers and cookies.");
        if (risk !== "1") {
          builder.add("--risk=" + risk, "How risky the tests may be, 1 to 3.");
          if (risk === "3") builder.warn("Risk level 3 includes heavy and OR based injection tests that can change or delete data. Only use it with permission and a backup.");
        }
        if (read.flag("batch")) builder.add("--batch", "Never stop to ask: take the default answer for every prompt.");
        return builder.done();
      }
    },
    {
      id: "nikto",
      name: "Nikto",
      summary: "A web server scanner that checks for known dangerous files, outdated software and common misconfigurations.",
      docsUrl: "https://github.com/sullo/nikto/wiki",
      docsLabel: "Nikto wiki",
      kali: { href: "Kali_Tools.html#vulnerability-analysis", label: "nikto on Kali Tools" },
      fields: [
        { name: "host", label: "Target host or URL", type: "text", placeholder: "https://target.example.com" },
        { name: "port", label: "Port", type: "number", placeholder: "443" },
        { name: "ssl", label: "Force TLS (-ssl)", type: "checkbox" },
        { name: "output", label: "Output file", type: "text", placeholder: "nikto.txt" }
      ],
      build(values, quote) {
        const read = readers(values);
        const builder = makeBuilder();
        builder.add("nikto", "The Nikto web server scanner.");
        builder.add("-h " + (read.text("host") ? quote(read.text("host")) : "<host>"), "The host or URL to scan.");
        if (!read.text("host")) builder.warn("No host set.");
        if (read.text("port")) builder.add("-p " + quote(read.text("port")), "Connect on this port.");
        if (read.flag("ssl")) builder.add("-ssl", "Force a TLS connection rather than guessing.");
        if (read.text("output")) builder.add("-o " + quote(read.text("output")), "Write the findings to this file.");
        builder.warn("Nikto is loud: it sends thousands of requests and is logged. Run it only against servers you are authorized to test.");
        return builder.done();
      }
    },
    {
      id: "curl",
      name: "curl",
      summary: "Send HTTP requests from the command line: set the method, headers, body and proxy, and control redirects and certificate checks.",
      docsUrl: "https://curl.se/docs/manpage.html",
      docsLabel: "curl man page",
      kali: { href: "Kali_Tools.html#all-tools", label: "curl on Kali Tools" },
      fields: [
        { name: "url", label: "URL", type: "text", placeholder: "https://target.example.com/api" },
        { name: "method", label: "Method", type: "select", default: "", options: [["", "GET (default)"], ["POST", "POST"], ["PUT", "PUT"], ["DELETE", "DELETE"], ["PATCH", "PATCH"], ["HEAD", "HEAD"]] },
        { name: "header1", label: "Header", type: "text", placeholder: "Authorization: Bearer TOKEN" },
        { name: "header2", label: "Second header", type: "text", placeholder: "Content-Type: application/json" },
        { name: "data", label: "Request body", type: "text", placeholder: "{\"name\":\"test\"}" },
        { name: "proxy", label: "Proxy", type: "text", placeholder: "http://127.0.0.1:8080", help: "Route the request through a proxy such as Burp." },
        { name: "insecure", label: "Skip certificate check (-k)", type: "checkbox" },
        { name: "follow", label: "Follow redirects (-L)", type: "checkbox" }
      ],
      build(values, quote) {
        const read = readers(values);
        const builder = makeBuilder();
        builder.add("curl", "The curl HTTP client.");
        if (read.choice("method", "")) builder.add("-X " + read.choice("method", ""), "Use this HTTP method.");
        [read.text("header1"), read.text("header2")].forEach(header => {
          if (header) builder.add("-H " + quote(header), "Send this request header.");
        });
        if (read.text("data")) builder.add("--data " + quote(read.text("data")), "Send this request body. On its own this also makes the request a POST.");
        if (read.text("proxy")) builder.add("-x " + quote(read.text("proxy")), "Send the request through this proxy.");
        if (read.flag("follow")) builder.add("-L", "Follow HTTP redirects to the final location.");
        if (read.flag("insecure")) {
          builder.add("-k", "Do not verify the server TLS certificate.");
          builder.warn("-k turns off certificate checking, so the connection can be intercepted. Use it only against test systems, never for anything real.");
        }
        builder.add(read.text("url") ? quote(read.text("url")) : "<url>", "The URL to request.");
        return builder.done();
      }
    },
    {
      id: "openssl",
      name: "OpenSSL",
      summary: "Inspect a TLS server, make a key and self signed certificate, or hash a file.",
      docsUrl: "https://docs.openssl.org/master/man1/",
      docsLabel: "OpenSSL manuals",
      kali: { href: "Kali_Tools.html#all-tools", label: "openssl on Kali Tools" },
      fields: [
        { name: "operation", label: "Operation", type: "select", default: "sclient", options: [["sclient", "Check a TLS server (s_client)"], ["selfsigned", "Key and self signed certificate"], ["dgst", "Hash a file"]] },
        { name: "host", label: "Host (s_client)", type: "text", placeholder: "example.com" },
        { name: "port", label: "Port (s_client)", type: "number", placeholder: "443" },
        { name: "days", label: "Valid days (certificate)", type: "number", placeholder: "365" },
        { name: "keyOut", label: "Key file out (certificate)", type: "text", placeholder: "key.pem" },
        { name: "certOut", label: "Certificate file out", type: "text", placeholder: "cert.pem" },
        { name: "digest", label: "Digest (hash a file)", type: "select", default: "-sha256", options: [["-sha256", "SHA-256"], ["-sha1", "SHA-1"], ["-sha512", "SHA-512"], ["-md5", "MD5"]] },
        { name: "file", label: "File to hash", type: "text", placeholder: "firmware.bin" }
      ],
      build(values, quote) {
        const read = readers(values);
        const builder = makeBuilder();
        builder.add("openssl", "The OpenSSL command line tool.");
        const operation = read.choice("operation", "sclient");
        if (operation === "selfsigned") {
          builder.add("req", "Run the certificate request command.");
          builder.add("-x509", "Make a self signed certificate instead of a signing request.");
          builder.add("-newkey rsa:4096", "Generate a fresh 4096 bit RSA key at the same time.");
          builder.add("-keyout " + (read.text("keyOut") ? quote(read.text("keyOut")) : "key.pem"), "Write the private key here.");
          builder.add("-out " + (read.text("certOut") ? quote(read.text("certOut")) : "cert.pem"), "Write the certificate here.");
          builder.add("-days " + (read.text("days") ? quote(read.text("days")) : "365"), "How many days the certificate is valid for.");
          builder.add("-nodes", "Do not encrypt the private key with a passphrase.");
          return builder.done();
        }
        if (operation === "dgst") {
          builder.add("dgst", "Calculate a message digest.");
          builder.add(read.choice("digest", "-sha256"), "The hash algorithm to use.");
          builder.add(read.text("file") ? quote(read.text("file")) : "<file>", "The file to hash.");
          return builder.done();
        }
        builder.add("s_client", "Open a TLS connection and print the handshake and certificate.");
        const host = read.text("host") || "example.com";
        const port = read.text("port") || "443";
        builder.add("-connect " + quote(host + ":" + port), "The host and port to connect to.");
        builder.add("-servername " + quote(host), "Send this name in the TLS SNI extension, needed for name based virtual hosts.");
        return builder.done();
      }
    },
    {
      id: "tcpdump-tshark",
      name: "tcpdump and tshark",
      summary: "Capture and read packets. Choose the tool, the interface, a filter, and whether to write to or read from a file.",
      docsUrl: "https://www.tcpdump.org/manpages/tcpdump.1.html",
      docsLabel: "tcpdump man page",
      kali: { href: "Kali_Tools.html#sniffing-and-spoofing", label: "tcpdump on Kali Tools" },
      fields: [
        { name: "tool", label: "Tool", type: "select", default: "tcpdump", options: [["tcpdump", "tcpdump"], ["tshark", "tshark"]] },
        { name: "interface", label: "Interface", type: "text", placeholder: "eth0" },
        { name: "captureFilter", label: "Capture filter (BPF)", type: "text", placeholder: "tcp port 443 and host 10.10.10.10" },
        { name: "displayFilter", label: "Display filter (tshark -Y)", type: "text", placeholder: "http.request", help: "tshark only." },
        { name: "readFile", label: "Read from file", type: "text", placeholder: "capture.pcap" },
        { name: "writeFile", label: "Write to file", type: "text", placeholder: "capture.pcap" },
        { name: "count", label: "Packet count", type: "number", placeholder: "100" },
        { name: "noResolve", label: "No name resolution (-n)", type: "checkbox" }
      ],
      build(values, quote) {
        const read = readers(values);
        const builder = makeBuilder();
        const tool = read.choice("tool", "tcpdump");
        builder.add(tool, tool === "tshark" ? "The tshark command line of Wireshark." : "The tcpdump packet capture tool.");
        const readFile = read.text("readFile");
        if (readFile) builder.add("-r " + quote(readFile), "Read packets from this capture file instead of the network.");
        else if (read.text("interface")) builder.add("-i " + quote(read.text("interface")), "Capture on this network interface.");
        if (read.flag("noResolve")) builder.add("-n", "Do not resolve addresses or ports to names, which is faster and quieter.");
        if (read.text("count")) builder.add("-c " + quote(read.text("count")), "Stop after this many packets.");
        if (read.text("writeFile")) builder.add("-w " + quote(read.text("writeFile")), "Write the raw packets to this file.");
        if (tool === "tshark" && read.text("displayFilter")) builder.add("-Y " + quote(read.text("displayFilter")), "Show only packets matching this display filter.");
        if (read.text("captureFilter")) {
          if (tool === "tshark" && !readFile) builder.add("-f " + quote(read.text("captureFilter")), "Only capture packets matching this BPF filter.");
          else if (tool === "tcpdump") builder.add(quote(read.text("captureFilter")), "The BPF capture filter: only keep packets that match.");
        }
        if (!readFile && !read.text("interface")) builder.warn("No interface set. Capturing usually needs root rights and the right interface name.");
        return builder.done();
      }
    },
    {
      id: "ssh",
      name: "SSH port forwarding",
      summary: "Tunnel traffic over SSH: local, remote and dynamic forwarding, and reaching a host through a jump box.",
      docsUrl: "https://man.openbsd.org/ssh",
      docsLabel: "ssh man page",
      kali: { href: "Kali_Tools.html#all-tools", label: "ssh on Kali Tools" },
      fields: [
        { name: "mode", label: "Forwarding", type: "select", default: "local", options: [["local", "Local (-L)"], ["remote", "Remote (-R)"], ["dynamic", "Dynamic SOCKS (-D)"], ["jump", "Jump host (-J)"]] },
        { name: "user", label: "SSH user", type: "text", placeholder: "user" },
        { name: "sshHost", label: "SSH host", type: "text", placeholder: "10.10.10.10" },
        { name: "sshPort", label: "SSH port", type: "number", placeholder: "22" },
        { name: "listenPort", label: "Listen port", type: "number", placeholder: "8080", help: "The port opened on your side (or the remote side for -R)." },
        { name: "destHost", label: "Destination host", type: "text", placeholder: "127.0.0.1", help: "Where traffic is sent, as seen from the SSH server." },
        { name: "destPort", label: "Destination port", type: "number", placeholder: "80" },
        { name: "jumpHost", label: "Jump host", type: "text", placeholder: "user@jump.example.com", help: "For jump mode." },
        { name: "background", label: "Background, no shell (-f -N)", type: "checkbox" }
      ],
      build(values, quote) {
        const read = readers(values);
        const builder = makeBuilder();
        builder.add("ssh", "The OpenSSH client.");
        const mode = read.choice("mode", "local");
        const listen = read.text("listenPort") || "8080";
        const destHost = read.text("destHost") || "127.0.0.1";
        const destPort = read.text("destPort") || "80";
        const sshPort = read.text("sshPort");
        const target = (read.text("user") ? read.text("user") + "@" : "") + (read.text("sshHost") || "<ssh-host>");
        if (read.flag("background")) builder.add("-f -N", "Go to the background and run no remote command, just hold the tunnel open.");
        if (sshPort) builder.add("-p " + quote(sshPort), "Connect to the SSH server on this port.");
        if (mode === "local") builder.add("-L " + quote(listen + ":" + destHost + ":" + destPort), "Local forward: a port on your machine reaches " + destHost + ":" + destPort + " through the server.");
        else if (mode === "remote") builder.add("-R " + quote(listen + ":" + destHost + ":" + destPort), "Remote forward: a port on the server reaches " + destHost + ":" + destPort + " on your side.");
        else if (mode === "dynamic") builder.add("-D " + quote(listen), "Dynamic forward: open a SOCKS proxy on this local port that routes through the server.");
        if (mode === "jump") {
          builder.add("-J " + (read.text("jumpHost") ? quote(read.text("jumpHost")) : "<jump-host>"), "Connect through this jump host first, then on to the target.");
          if (!read.text("jumpHost")) builder.warn("No jump host set.");
        }
        builder.add(quote(target), mode === "jump" ? "The final host to reach, beyond the jump host." : "The SSH server to connect to.");
        return builder.done();
      }
    },
    {
      id: "netcat",
      name: "Netcat",
      summary: "Open a raw TCP connection: listen, connect, check whether ports are open, or move a file between two hosts.",
      docsUrl: "https://nmap.org/ncat/guide/index.html",
      docsLabel: "Ncat user guide",
      kali: { href: "Kali_Tools.html#all-tools", label: "netcat on Kali Tools" },
      fields: [
        { name: "binary", label: "Binary", type: "select", default: "nc", options: [["nc", "nc"], ["ncat", "ncat"]] },
        { name: "mode", label: "Mode", type: "select", default: "listen", options: [["listen", "Listen on a port"], ["connect", "Connect to a host"], ["portcheck", "Check if ports are open"], ["sendfile", "Send a file"], ["recvfile", "Receive a file"]] },
        { name: "host", label: "Host", type: "text", placeholder: "10.10.10.10" },
        { name: "port", label: "Port", type: "text", placeholder: "4444", help: "A single port, or a range such as 20-25 for a port check." },
        { name: "file", label: "File", type: "text", placeholder: "data.bin", help: "For sending or receiving a file." }
      ],
      build(values, quote) {
        const read = readers(values);
        const builder = makeBuilder();
        const binary = read.choice("binary", "nc");
        const mode = read.choice("mode", "listen");
        const host = read.text("host") ? quote(read.text("host")) : "<host>";
        const port = read.text("port") ? quote(read.text("port")) : "<port>";
        const file = read.text("file") ? quote(read.text("file")) : "<file>";
        if (mode === "listen") {
          builder.add(binary, "The netcat tool.");
          builder.add("-lvnp " + port, "Listen (-l) verbosely (-v) without name lookups (-n) on this port (-p).");
          return builder.done();
        }
        if (mode === "portcheck") {
          builder.add(binary, "The netcat tool.");
          builder.add("-zv", "Scan only (-z, make no data connection) and report each result (-v).");
          builder.add(host, "The host to check.");
          builder.add(port, "The port or range to check, for example 20-25.");
          builder.warn("Port scanning a host you do not own can breach its acceptable use policy. Only scan with permission.");
          return builder.done();
        }
        if (mode === "sendfile") {
          builder.add(binary, "The netcat tool, the sending side.");
          builder.add(host, "The listening host to send to.");
          builder.add(port, "The port the receiver is listening on.");
          builder.add("< " + file, "Read the file and send its bytes over the connection.");
          return builder.done(binary + " " + host + " " + port + " < " + file);
        }
        if (mode === "recvfile") {
          builder.add(binary, "The netcat tool, the receiving side.");
          builder.add("-lvnp " + port, "Listen on this port for the sender.");
          builder.add("> " + file, "Write everything received into this file.");
          return builder.done(binary + " -lvnp " + port + " > " + file);
        }
        builder.add(binary, "The netcat tool.");
        builder.add(host, "The host to connect to.");
        builder.add(port, "The port to connect to.");
        return builder.done();
      }
    }
  ];
  const toolsById = Object.fromEntries(tools.map(tool => [tool.id, tool]));
  const build = (toolId, values, shell) => {
    const tool = toolsById[toolId];
    if (!tool) throw new Error("Unknown tool: " + toolId);
    const quote = quoters[shell] || quoteBash;
    return tool.build(values || {}, quote);
  };
  const commandBuilderData = { tools, toolsById, build, quoteBash, quotePowerShell };
  if (typeof module !== "undefined" && module.exports) module.exports = commandBuilderData;
  if (typeof globalThis !== "undefined") globalThis.commandBuilderData = commandBuilderData;
})();
