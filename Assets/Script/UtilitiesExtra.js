(() => {
  "use strict";
  const shared = globalThis.cyberEpistemologyUtilities || {};
  const textEncoder = new TextEncoder();
  const strictUtf8Decoder = new TextDecoder("utf-8", { fatal: true });
  const looseUtf8Decoder = new TextDecoder("utf-8");
  const encodeText = text => textEncoder.encode(text);
  const decodeTextStrict = bytes => {
    try {
      return strictUtf8Decoder.decode(bytes);
    } catch (error) {
      return null;
    }
  };
  const decodeTextLoose = bytes => looseUtf8Decoder.decode(bytes);
  const bytesToBinaryString = bytes => {
    let binaryString = "";
    for (let offset = 0; offset < bytes.length; offset += 32768) binaryString += String.fromCharCode(...bytes.subarray(offset, offset + 32768));
    return binaryString;
  };
  const binaryStringToBytes = binaryString => Uint8Array.from(binaryString, character => character.charCodeAt(0));
  const bytesToHex = bytes => Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
  const isReadableText = text => text.length > 0 && !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f�]/.test(text);
  const describeBytes = bytes => {
    const text = decodeTextStrict(bytes);
    if (text !== null && (text.length === 0 || isReadableText(text))) return { text, isBinary: false };
    return { text: Array.from(bytes.subarray(0, 4096), byte => byte.toString(16).padStart(2, "0")).join(" ") + (bytes.length > 4096 ? " ..." : ""), isBinary: true };
  };
  const requireText = bytes => {
    const text = decodeTextStrict(bytes);
    if (text === null) throw new Error("The data at this step is binary, not text, so this operation cannot read it.");
    return text;
  };
  const decodeBase64Flexible = text => {
    const cleaned = text.replace(/\s+/g, "").replace(/-/g, "+").replace(/_/g, "/").replace(/=+$/, "");
    if (!/^[A-Za-z0-9+/]*$/.test(cleaned) || cleaned.length % 4 === 1) throw new Error("This is not valid Base64. Allowed characters are A to Z, a to z, 0 to 9, + and / (or - and _) with optional = padding.");
    return binaryStringToBytes(atob(cleaned + "=".repeat((4 - (cleaned.length % 4)) % 4)));
  };
  const base32Alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const encodeBase32 = bytes => {
    let output = "";
    let buffer = 0;
    let bitCount = 0;
    for (const byte of bytes) {
      buffer = (buffer << 8) | byte;
      bitCount += 8;
      while (bitCount >= 5) {
        output += base32Alphabet[(buffer >>> (bitCount - 5)) & 31];
        bitCount -= 5;
      }
      buffer &= (1 << bitCount) - 1;
    }
    if (bitCount > 0) output += base32Alphabet[(buffer << (5 - bitCount)) & 31];
    return output + "=".repeat((8 - (output.length % 8)) % 8);
  };
  const decodeBase32 = text => {
    const cleaned = text.replace(/\s+/g, "").replace(/=+$/, "").toUpperCase();
    if (!/^[A-Z2-7]*$/.test(cleaned) || [1, 3, 6].includes(cleaned.length % 8)) throw new Error("This is not valid Base32. Allowed characters are A to Z and 2 to 7 with optional = padding.");
    const output = [];
    let buffer = 0;
    let bitCount = 0;
    for (const character of cleaned) {
      buffer = (buffer << 5) | base32Alphabet.indexOf(character);
      bitCount += 5;
      if (bitCount >= 8) {
        output.push((buffer >>> (bitCount - 8)) & 255);
        bitCount -= 8;
      }
      buffer &= (1 << bitCount) - 1;
    }
    return Uint8Array.from(output);
  };
  const decodeHexFlexible = text => {
    const cleaned = text.replace(/0x|\\x/gi, "").replace(/[\s:,-]/g, "");
    if (!/^[0-9a-fA-F]*$/.test(cleaned)) throw new Error("This is not valid hex. Allowed characters are 0 to 9 and a to f.");
    if (cleaned.length % 2 === 1) throw new Error("This is not valid hex: there is an odd number of digits, one is probably missing.");
    return Uint8Array.from(cleaned.match(/../g) || [], pair => parseInt(pair, 16));
  };
  const isHexDigitCode = code => (code >= 48 && code <= 57) || (code >= 65 && code <= 70) || (code >= 97 && code <= 102);
  const decodeUrlBytes = bytes => {
    const output = [];
    for (let index = 0; index < bytes.length; index += 1) {
      if (bytes[index] === 37 && index + 2 < bytes.length && isHexDigitCode(bytes[index + 1]) && isHexDigitCode(bytes[index + 2])) {
        output.push(parseInt(String.fromCharCode(bytes[index + 1], bytes[index + 2]), 16));
        index += 2;
      } else output.push(bytes[index]);
    }
    return Uint8Array.from(output);
  };
  const htmlEncodeMap = { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" };
  const htmlNamedEntities = { amp: "&", lt: "<", gt: ">", quot: "\"", apos: "'", nbsp: " ", copy: "©", reg: "®", trade: "™", hellip: "…", euro: "€", pound: "£", yen: "¥", cent: "¢", sect: "§", deg: "°", laquo: "«", raquo: "»", middot: "·", bull: "•", tab: "\t", newline: "\n", colon: ":", semi: ";", comma: ",", period: ".", sol: "/", bsol: "\\", lpar: "(", rpar: ")", lsqb: "[", rsqb: "]", lbrace: "{", rbrace: "}", equals: "=", plus: "+", num: "#", dollar: "$", percnt: "%", excl: "!", quest: "?", commat: "@", lowbar: "_", grave: "`", verbar: "|", ast: "*", hyphen: "-" };
  const encodeHtmlEntities = text => text.replace(/[&<>"']/g, character => htmlEncodeMap[character]);
  const decodeHtmlEntities = text => text.replace(/&(?:#(\d{1,7})|#[xX]([0-9a-fA-F]{1,6})|([A-Za-z]{2,8}));?/g, (whole, decimal, hexadecimal, name) => {
    if (name) return Object.hasOwn(htmlNamedEntities, name) ? htmlNamedEntities[name] : Object.hasOwn(htmlNamedEntities, name.toLowerCase()) && whole.endsWith(";") ? htmlNamedEntities[name.toLowerCase()] : whole;
    const codePoint = decimal ? Number(decimal) : parseInt(hexadecimal, 16);
    return codePoint > 0 && codePoint <= 0x10ffff && !(codePoint >= 0xd800 && codePoint <= 0xdfff) ? String.fromCodePoint(codePoint) : whole;
  });
  const applyRot13 = text => text.replace(/[A-Za-z]/g, letter => {
    const base = letter <= "Z" ? 65 : 97;
    return String.fromCharCode(((letter.charCodeAt(0) - base + 13) % 26) + base);
  });
  const reverseText = text => Array.from(text).reverse().join("");
  const maximumInflatedBytes = 8 * 1024 * 1024;
  const inflateBytes = async bytes => {
    if (typeof DecompressionStream !== "function") throw new Error("This browser has no DecompressionStream, so compressed data cannot be unpacked here.");
    if (bytes.length === 0) throw new Error("There is nothing to unpack.");
    const isGzip = bytes[0] === 0x1f && bytes[1] === 0x8b;
    const isZlib = (bytes[0] & 0x0f) === 8 && ((bytes[0] << 8) | bytes[1]) % 31 === 0;
    const format = isGzip ? "gzip" : isZlib ? "deflate" : "deflate-raw";
    const chunks = [];
    let total = 0;
    try {
      const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream(format)).getReader();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        total += value.length;
        if (total > maximumInflatedBytes) {
          await reader.cancel();
          throw new RangeError("limit");
        }
        chunks.push(value);
      }
    } catch (error) {
      if (error instanceof RangeError && error.message === "limit") throw new Error("The unpacked data is larger than 8 MB, so it was stopped to protect the browser.");
      throw new Error("This is not valid gzip, zlib or raw deflate data. Decode it to bytes first, for example with Base64 decode.");
    }
    const output = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
      output.set(chunk, offset);
      offset += chunk.length;
    }
    return output;
  };
  const textOperation = transform => bytes => encodeText(transform(requireText(bytes)));
  const recipeOperations = [
    { identifier: "base64-decode", label: "Base64 decode", run: bytes => decodeBase64Flexible(decodeTextLoose(bytes)) },
    { identifier: "base64-encode", label: "Base64 encode", run: bytes => encodeText(btoa(bytesToBinaryString(bytes))) },
    { identifier: "base32-decode", label: "Base32 decode", run: bytes => decodeBase32(decodeTextLoose(bytes)) },
    { identifier: "base32-encode", label: "Base32 encode", run: bytes => encodeText(encodeBase32(bytes)) },
    { identifier: "hex-decode", label: "Hex decode", run: bytes => decodeHexFlexible(decodeTextLoose(bytes)) },
    { identifier: "hex-encode", label: "Hex encode", run: bytes => encodeText(bytesToHex(bytes)) },
    { identifier: "url-decode", label: "URL decode", run: decodeUrlBytes },
    { identifier: "url-encode", label: "URL encode", run: bytes => encodeText(Array.from(bytes, byte => (/[A-Za-z0-9_.~-]/.test(String.fromCharCode(byte)) ? String.fromCharCode(byte) : "%" + byte.toString(16).toUpperCase().padStart(2, "0"))).join("")) },
    { identifier: "html-decode", label: "HTML entities decode", run: textOperation(decodeHtmlEntities) },
    { identifier: "html-encode", label: "HTML entities encode", run: textOperation(encodeHtmlEntities) },
    { identifier: "rot13", label: "ROT13", run: textOperation(applyRot13) },
    { identifier: "reverse", label: "Reverse", run: bytes => (decodeTextStrict(bytes) === null ? Uint8Array.from(bytes).reverse() : encodeText(reverseText(decodeTextStrict(bytes)))) },
    { identifier: "gunzip", label: "Gunzip (gzip, zlib, deflate)", run: inflateBytes },
    { identifier: "json-pretty", label: "JSON pretty print", run: textOperation(text => {
      try {
        return JSON.stringify(JSON.parse(text), null, 2);
      } catch (error) {
        throw new Error("This is not valid JSON: " + error.message);
      }
    }) }
  ];
  const recipeOperationsByIdentifier = Object.fromEntries(recipeOperations.map(operation => [operation.identifier, operation]));
  const runRecipe = async (inputText, operationIdentifiers) => {
    const results = [];
    let bytes = encodeText(inputText);
    let hasFailed = false;
    for (const identifier of operationIdentifiers) {
      const operation = recipeOperationsByIdentifier[identifier];
      if (!operation) {
        hasFailed = true;
        results.push({ identifier, label: identifier, error: "Unknown operation." });
        continue;
      }
      if (hasFailed) {
        results.push({ identifier, label: operation.label, isSkipped: true });
        continue;
      }
      try {
        bytes = await operation.run(bytes);
        results.push({ identifier, label: operation.label, bytes, ...describeBytes(bytes) });
      } catch (error) {
        hasFailed = true;
        results.push({ identifier, label: operation.label, error: error.message });
      }
    }
    return { results, finalBytes: hasFailed ? null : bytes };
  };
  const commonEnglishWords = new Set(["the", "and", "that", "this", "with", "from", "have", "your", "flag", "http", "https", "password", "user", "admin", "hello", "secret", "key", "for", "you", "not", "are", "was", "www", "com", "login", "token", "is", "to", "of", "in"]);
  const countCommonWords = text => (text.toLowerCase().match(/[a-z]+/g) || []).filter(word => commonEnglishWords.has(word)).length;
  const hashNamesByHexLength = { 32: "MD5 or NTLM", 40: "SHA-1", 56: "SHA-224", 64: "SHA-256", 96: "SHA-384", 128: "SHA-512" };
  const tryDecode = decode => {
    try {
      return decode();
    } catch (error) {
      return null;
    }
  };
  const isMostlyReadable = bytes => {
    const text = bytes === null ? null : decodeTextStrict(bytes);
    return text !== null && isReadableText(text);
  };
  const detectEncodings = bytes => {
    const hints = [];
    if (bytes.length >= 2 && bytes[0] === 0x1f && bytes[1] === 0x8b) hints.push({ identifier: "gunzip", confidence: 95, reason: "Starts with the gzip magic bytes 1f 8b." });
    const text = decodeTextStrict(bytes);
    if (text === null || !isReadableText(text)) {
      if (bytes.length >= 2 && bytes[0] === 0x78 && ((bytes[0] << 8) | bytes[1]) % 31 === 0) hints.push({ identifier: "gunzip", confidence: 80, reason: "Starts with a zlib header." });
      return hints;
    }
    const trimmed = text.trim();
    if (!trimmed) return hints;
    const compact = trimmed.replace(/\s+/g, "");
    if (/^eyJ[A-Za-z0-9_-]+\.eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]*$/.test(compact)) hints.push({ identifier: null, confidence: 99, reason: "Looks like a JSON Web Token. Use the JWT Decoder on this page to read it." });
    if (/^[[{]/.test(trimmed)) {
      const parsed = tryDecode(() => JSON.stringify(JSON.parse(trimmed), null, 2));
      if (parsed !== null && parsed !== trimmed) hints.push({ identifier: "json-pretty", confidence: 90, reason: "Parses as JSON." });
    }
    const hexDigits = trimmed.replace(/0x|\\x/gi, "").replace(/[\s:,]/g, "");
    const isHex = hexDigits.length >= 8 && hexDigits.length % 2 === 0 && /^[0-9a-fA-F]+$/.test(hexDigits);
    if (isHex) {
      const decoded = decodeHexFlexible(trimmed);
      const hashName = hexDigits === trimmed ? hashNamesByHexLength[hexDigits.length] : undefined;
      if (isMostlyReadable(decoded)) hints.push({ identifier: "hex-decode", confidence: 92, reason: "Only hex digits, and they decode to readable text." });
      else hints.push({ identifier: "hex-decode", confidence: hashName ? 30 : 60, reason: hashName ? "Only hex digits, but " + hexDigits.length + " of them is the length of a " + hashName + " hash, which cannot be decoded. Try the Hash Identifier." : "Only hex digits. They decode to binary data." });
    }
    const unpadded = compact.replace(/=+$/, "");
    if (!isHex && unpadded.length >= 8 && unpadded.length % 4 !== 1 && /^[A-Za-z0-9+/]+={0,2}$|^[A-Za-z0-9_-]+={0,2}$/.test(compact)) {
      const decoded = tryDecode(() => decodeBase64Flexible(compact));
      const hasPadding = compact.endsWith("=");
      const isMixed = /[a-z]/.test(compact) && /[A-Z]/.test(compact) && /[0-9+/_-]/.test(compact);
      if (decoded !== null && decoded[0] === 0x1f && decoded[1] === 0x8b) hints.push({ identifier: "base64-decode", confidence: 93, reason: "Base64 that decodes to gzip data. Add Base64 decode, then Gunzip." });
      else if (isMostlyReadable(decoded)) hints.push({ identifier: "base64-decode", confidence: hasPadding || isMixed ? 90 : 70, reason: "Base64 alphabet, and it decodes to readable text." });
      else if (decoded !== null && (hasPadding || (isMixed && compact.length % 4 === 0 && compact.length >= 16))) hints.push({ identifier: "base64-decode", confidence: 55, reason: "Base64 alphabet. It decodes to binary data." });
    }
    if (compact.length >= 8 && /^[A-Z2-7]+=*$/.test(compact) && (compact.length % 8 === 0 || compact.endsWith("="))) {
      const decoded = tryDecode(() => decodeBase32(compact));
      if (isMostlyReadable(decoded)) hints.push({ identifier: "base32-decode", confidence: 88, reason: "Base32 alphabet (A to Z, 2 to 7), and it decodes to readable text." });
      else if (decoded !== null && compact.endsWith("=")) hints.push({ identifier: "base32-decode", confidence: 50, reason: "Base32 alphabet with padding. It decodes to binary data." });
    }
    if (/%[0-9a-fA-F]{2}/.test(trimmed)) hints.push({ identifier: "url-decode", confidence: isMostlyReadable(decodeUrlBytes(encodeText(trimmed))) ? 85 : 40, reason: "Contains percent escapes such as " + trimmed.match(/%[0-9a-fA-F]{2}/)[0] + "." });
    const entity = trimmed.match(/&(?:#\d{1,7}|#[xX][0-9a-fA-F]{1,6}|[A-Za-z]{2,8});/);
    if (entity && decodeHtmlEntities(trimmed) !== trimmed) hints.push({ identifier: "html-decode", confidence: 85, reason: "Contains HTML entities such as " + entity[0] + "." });
    const plainWordCount = countCommonWords(trimmed);
    const rotatedWordCount = countCommonWords(applyRot13(trimmed));
    if (rotatedWordCount > plainWordCount) hints.push({ identifier: "rot13", confidence: 60 + Math.min(30, rotatedWordCount * 10), reason: "ROT13 turns this into text with common English words." });
    const reversed = reverseText(trimmed);
    const isReversedLink = /^(?:https?(?::\/\/|%3a)|eyJ)/i.test(reversed);
    if (isReversedLink || /^={1,2}[A-Za-z0-9+/]{6,}$/.test(compact) || countCommonWords(reversed) > Math.max(plainWordCount, rotatedWordCount)) hints.push({ identifier: "reverse", confidence: isReversedLink ? 90 : 65, reason: isReversedLink ? "Backwards it starts like a URL or token." : "Reads more naturally backwards." });
    return hints.sort((first, second) => second.confidence - first.confidence);
  };
  const regexPresets = [
    { identifier: "ipv4", label: "IPv4 address", pattern: "\\b(?:(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)\\.){3}(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)\\b", flags: "g", sample: "Failed login from 203.0.113.45 port 51122\nAccepted password for root from 198.51.100.7\nNot an address: 999.1.1.1 or 10.0.0" },
    { identifier: "email", label: "Email address", pattern: "\\b[A-Za-z0-9._%+-]+@(?:[A-Za-z0-9-]+\\.)+[A-Za-z]{2,}\\b", flags: "g", sample: "From: billing@example.com\nReply-To: Support Team <help.desk+urgent@mail.example.org>\nnot-an-email@localhost" },
    { identifier: "url", label: "URL (http and https)", pattern: "\\bhttps?:\\/\\/[^\\s<>\"')\\]]+", flags: "gi", sample: "GET https://example.com/login?next=%2Fadmin HTTP/1.1\nReferer: http://198.51.100.20:8080/payload.bin\nSee (https://example.org/a_b) for details" },
    { identifier: "md5", label: "MD5 hash (32 hex)", pattern: "\\b[a-fA-F0-9]{32}\\b", flags: "g", sample: "5f4dcc3b5aa765d61d8327deb882cf99  password.txt\nd41d8cd98f00b204e9800998ecf8427e  empty.bin" },
    { identifier: "sha1", label: "SHA-1 hash (40 hex)", pattern: "\\b[a-fA-F0-9]{40}\\b", flags: "g", sample: "da39a3ee5e6b4b0d3255bfef95601890afd80709  empty.bin\n5baa61e4c9b93f3f0682250b6cf8331b7ee68fd8  password.txt" },
    { identifier: "sha256", label: "SHA-256 hash (64 hex)", pattern: "\\b[a-fA-F0-9]{64}\\b", flags: "g", sample: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855  empty.bin" },
    { identifier: "hashes", label: "MD5, SHA-1, SHA-256 or SHA-512 hash", pattern: "\\b(?:[a-fA-F0-9]{128}|[a-fA-F0-9]{64}|[a-fA-F0-9]{40}|[a-fA-F0-9]{32})\\b", flags: "g", sample: "md5 5f4dcc3b5aa765d61d8327deb882cf99\nsha1 5baa61e4c9b93f3f0682250b6cf8331b7ee68fd8\nsha256 e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855" },
    { identifier: "aws", label: "AWS access key ID", pattern: "\\b(AKIA|ASIA)[A-Z0-9]{16}\\b", flags: "g", sample: "aws_access_key_id = AKIAIOSFODNN7EXAMPLE\ntemporary key ASIAIOSFODNN7EXAMPLE from STS\nnot a key: AKIA1234" },
    { identifier: "jwt", label: "JSON Web Token", pattern: "\\b(eyJ[A-Za-z0-9_-]{5,})\\.(eyJ[A-Za-z0-9_-]{5,})\\.([A-Za-z0-9_-]*)", flags: "g", sample: "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c" },
    { identifier: "card", label: "Credit card like number", pattern: "\\b\\d(?:[ -]?\\d){12,18}\\b", flags: "g", sample: "Test card 4111 1111 1111 1111 exp 12/30\nAmex 3782-822463-10005\nOrder number 1234567890123456" },
    { identifier: "cve", label: "CVE identifier", pattern: "\\bCVE-(\\d{4})-(\\d{4,7})\\b", flags: "gi", sample: "Patched CVE-2021-44228 (Log4Shell) and cve-2017-0144 this week." },
    { identifier: "mac", label: "MAC address", pattern: "\\b(?:[0-9A-Fa-f]{2}[:-]){5}[0-9A-Fa-f]{2}\\b", flags: "g", sample: "ether 00:1A:2B:3C:4D:5E brd ff:ff:ff:ff:ff:ff\nPhysical Address: 00-1a-2b-3c-4d-5f" },
    { identifier: "private-key", label: "Private key header", pattern: "-----BEGIN (?:(RSA|EC|DSA|OPENSSH|ENCRYPTED) )?PRIVATE KEY-----", flags: "g", sample: "-----BEGIN OPENSSH PRIVATE KEY-----\n-----BEGIN PRIVATE KEY-----\n-----BEGIN PUBLIC KEY-----" }
  ];
  const passesLuhn = text => {
    const digits = text.replace(/\D/g, "");
    if (digits.length < 12) return false;
    let sum = 0;
    for (let index = 0; index < digits.length; index += 1) {
      let digit = Number(digits[digits.length - 1 - index]);
      if (index % 2 === 1) {
        digit *= 2;
        if (digit > 9) digit -= 9;
      }
      sum += digit;
    }
    return sum % 10 === 0;
  };
  const findRegexMatches = (pattern, flags, text, limit = 1000, timeBudgetMilliseconds = 1500) => {
    if (!/^[dgimsuvy]*$/.test(flags)) throw new Error("Unknown flag. The valid flags are d, g, i, m, s, u, v and y.");
    if (new Set(flags).size !== flags.length) throw new Error("Each flag can be used only once.");
    let expression;
    try {
      expression = new RegExp(pattern, flags);
    } catch (error) {
      throw new Error(error.message.replace(/^Invalid regular expression: /, "Invalid pattern: "));
    }
    const matches = [];
    const isRepeating = expression.global || expression.sticky;
    const startedAt = Date.now();
    let isTruncated = false;
    let hasTimedOut = false;
    for (;;) {
      const match = expression.exec(text);
      if (match === null) break;
      matches.push({ index: match.index, end: match.index + match[0].length, text: match[0], groups: match.slice(1), namedGroups: match.groups ? { ...match.groups } : null });
      if (!isRepeating) break;
      if (match[0] === "") expression.lastIndex += expression.unicode && text.codePointAt(expression.lastIndex) > 0xffff ? 2 : 1;
      if (expression.lastIndex > text.length) break;
      if (matches.length >= limit) {
        isTruncated = true;
        break;
      }
      if (Date.now() - startedAt > timeBudgetMilliseconds) {
        hasTimedOut = true;
        break;
      }
    }
    const groupCount = new RegExp(pattern + "|", flags).exec("").length - 1;
    return { matches, isTruncated, hasTimedOut, isRepeating, groupCount };
  };
  const buildHighlightSegments = (text, matches) => {
    const segments = [];
    let cursor = 0;
    let matchNumber = 0;
    for (const match of matches) {
      matchNumber += 1;
      if (match.end === match.index || match.index < cursor) continue;
      if (match.index > cursor) segments.push({ text: text.slice(cursor, match.index), matchNumber: 0 });
      segments.push({ text: text.slice(match.index, match.end), matchNumber });
      cursor = match.end;
    }
    if (cursor < text.length) segments.push({ text: text.slice(cursor), matchNumber: 0 });
    return segments;
  };
  const parseIpv6 = text => {
    let source = text.trim().toLowerCase();
    if (!source.includes(":") || /[^0-9a-f:.]/.test(source)) return null;
    const embedded = source.match(/^(.*:)(\d{1,3}(?:\.\d{1,3}){3})$/);
    if (embedded) {
      const lowBits = shared.parseIpv4(embedded[2]);
      if (lowBits === null) return null;
      source = embedded[1] + Math.floor(lowBits / 65536).toString(16) + ":" + (lowBits % 65536).toString(16);
    }
    const halves = source.split("::");
    if (halves.length > 2) return null;
    const head = halves[0] ? halves[0].split(":") : [];
    const tail = halves.length === 2 && halves[1] ? halves[1].split(":") : [];
    const missing = 8 - head.length - tail.length;
    if (halves.length === 1 ? missing !== 0 : missing < 1) return null;
    const groups = [...head, ...Array(halves.length === 2 ? missing : 0).fill("0"), ...tail];
    if (groups.some(group => !/^[0-9a-f]{1,4}$/.test(group))) return null;
    return groups.reduce((value, group) => (value << 16n) | BigInt(parseInt(group, 16)), 0n);
  };
  const formatIpv6 = value => {
    const groups = [];
    for (let shift = 112n; shift >= 0n; shift -= 16n) groups.push(Number((value >> shift) & 0xffffn));
    let bestStart = -1;
    let bestLength = 0;
    for (let index = 0; index < 8; index += 1) {
      let length = 0;
      while (index + length < 8 && groups[index + length] === 0) length += 1;
      if (length > bestLength && length >= 2) {
        bestStart = index;
        bestLength = length;
      }
      index += length;
    }
    const toText = part => part.map(group => group.toString(16)).join(":");
    if (bestStart < 0) return toText(groups);
    return toText(groups.slice(0, bestStart)) + "::" + toText(groups.slice(bestStart + bestLength));
  };
  const parseAddress = text => {
    const trimmed = text.trim();
    const ipv4 = shared.parseIpv4(trimmed);
    if (ipv4 !== null) return { version: 4, bits: 32, value: BigInt(ipv4) };
    const ipv6 = parseIpv6(trimmed);
    if (ipv6 !== null) return { version: 6, bits: 128, value: ipv6 };
    return null;
  };
  const formatAddress = (value, version) => (version === 4 ? shared.formatIpv4(Number(value)) : formatIpv6(value));
  const formatBlock = block => formatAddress(block.start, block.version) + "/" + block.prefix;
  const parseNetwork = text => {
    const trimmed = text.trim();
    if (!trimmed) throw new Error("Enter a network such as 10.10.10.0/24.");
    const rangeMatch = trimmed.match(/^(\S+?)\s*-\s*(\S+)$/);
    if (rangeMatch && !trimmed.includes("/")) {
      const first = parseAddress(rangeMatch[1]);
      if (first === null) throw new Error("\"" + rangeMatch[1] + "\" is not a valid IP address.");
      let last = parseAddress(rangeMatch[2]);
      if (last === null && first.version === 4 && /^\d{1,3}$/.test(rangeMatch[2]) && Number(rangeMatch[2]) <= 255) last = { version: 4, bits: 32, value: (first.value & 0xffffff00n) | BigInt(rangeMatch[2]) };
      if (last === null) throw new Error("\"" + rangeMatch[2] + "\" is not a valid IP address.");
      if (last.version !== first.version) throw new Error("Both ends of a range must be the same IP version.");
      if (last.value < first.value) throw new Error("The range " + trimmed + " ends before it starts.");
      return { version: first.version, bits: first.bits, start: first.value, end: last.value, prefix: null, isNormalized: false };
    }
    const pieces = trimmed.split("/");
    if (pieces.length > 2) throw new Error("\"" + trimmed + "\" is not a valid CIDR. Use one slash, such as 10.10.10.0/24.");
    const address = parseAddress(pieces[0]);
    if (address === null) throw new Error("\"" + pieces[0].trim() + "\" is not a valid IP address.");
    let prefix = address.bits;
    if (pieces.length === 2) {
      const prefixText = pieces[1].trim();
      const maskValue = address.version === 4 && prefixText.includes(".") ? shared.parseIpv4(prefixText) : null;
      if (maskValue !== null) {
        prefix = shared.maskToPrefix(maskValue);
        if (prefix < 0) throw new Error("The netmask " + prefixText + " is not contiguous.");
      } else {
        if (!/^\d{1,3}$/.test(prefixText) || Number(prefixText) > address.bits) throw new Error("The prefix length in \"" + trimmed + "\" must be between 0 and " + address.bits + ".");
        prefix = Number(prefixText);
      }
    }
    const size = 1n << BigInt(address.bits - prefix);
    const start = (address.value / size) * size;
    return { version: address.version, bits: address.bits, start, end: start + size - 1n, prefix, isNormalized: start !== address.value };
  };
  const formatNetwork = network => (network.prefix === null ? formatAddress(network.start, network.version) + " - " + formatAddress(network.end, network.version) : formatBlock(network));
  const formatCount = value => value.toLocaleString("en-US");
  const expandNetwork = (text, limit = 4096, hostsOnly = false) => {
    const network = parseNetwork(text);
    let first = network.start;
    let last = network.end;
    const canTrim = hostsOnly && network.version === 4 && network.prefix !== null && network.prefix <= 30;
    if (canTrim) {
      first += 1n;
      last -= 1n;
    }
    const total = last - first + 1n;
    const count = total > BigInt(limit) ? limit : Number(total);
    const addresses = [];
    for (let offset = 0; offset < count; offset += 1) addresses.push(formatAddress(first + BigInt(offset), network.version));
    return { network, total, addresses, isTruncated: total > BigInt(limit), isTrimmed: canTrim };
  };
  const splitEntries = text => text.split(/[\n,;]+/).map(entry => entry.trim()).filter(Boolean);
  const checkContainment = (addressText, networksText) => {
    const address = parseAddress(addressText);
    if (address === null) throw new Error(addressText.trim() ? "\"" + addressText.trim() + "\" is not a valid IPv4 or IPv6 address." : "Enter an IP address to check.");
    const entries = splitEntries(networksText);
    if (!entries.length) throw new Error("Enter at least one network such as 10.0.0.0/8.");
    const rows = entries.map(entry => {
      try {
        const network = parseNetwork(entry);
        if (network.version !== address.version) return { entry, status: "mismatch", detail: "IPv" + network.version + " network, the address is IPv" + address.version };
        const isInside = address.value >= network.start && address.value <= network.end;
        return { entry, status: isInside ? "inside" : "outside", detail: (isInside ? "Inside " : "Outside ") + formatNetwork(network) + " (" + formatAddress(network.start, network.version) + " to " + formatAddress(network.end, network.version) + ")" };
      } catch (error) {
        return { entry, status: "error", detail: error.message };
      }
    });
    return { address: formatAddress(address.value, address.version), version: address.version, rows, insideCount: rows.filter(row => row.status === "inside").length };
  };
  const rangeToBlocks = (start, end, version, bits) => {
    const blocks = [];
    let cursor = start;
    while (cursor <= end) {
      let size = cursor === 0n ? 1n << BigInt(bits) : cursor & -cursor;
      while (size > end - cursor + 1n) size >>= 1n;
      blocks.push({ version, start: cursor, prefix: bits - (size.toString(2).length - 1) });
      cursor += size;
    }
    return blocks;
  };
  const summarizeNetworks = text => {
    const entries = splitEntries(text);
    const errors = [];
    const ranges = [];
    for (const entry of entries) {
      try {
        ranges.push(parseNetwork(entry));
      } catch (error) {
        errors.push(entry + ": " + error.message);
      }
    }
    const blocks = [];
    let addressCount = 0n;
    for (const version of [4, 6]) {
      const sorted = ranges.filter(range => range.version === version).sort((first, second) => (first.start < second.start ? -1 : first.start > second.start ? 1 : 0));
      const merged = [];
      for (const range of sorted) {
        const previous = merged[merged.length - 1];
        if (previous && range.start <= previous.end + 1n) {
          if (range.end > previous.end) previous.end = range.end;
        } else merged.push({ start: range.start, end: range.end });
      }
      for (const range of merged) {
        addressCount += range.end - range.start + 1n;
        blocks.push(...rangeToBlocks(range.start, range.end, version, version === 4 ? 32 : 128));
      }
    }
    return { inputCount: ranges.length, blocks: blocks.map(formatBlock), addressCount, errors };
  };
  const commonPasswords = new Set("123456 password 123456789 12345678 12345 qwerty 1234567 111111 1234567890 123123 abc123 1234 password1 iloveyou 1q2w3e4r 000000 qwerty123 zaq12wsx dragon sunshine princess letmein 654321 monkey 1qaz2wsx 123321 qwertyuiop superman asdfghjkl football baseball welcome admin login master hello freedom whatever qazwsx trustno1 jordan23 harley password123 robert matthew jordan daniel andrew michael shadow ashley bailey passw0rd charlie donald flower loveme zxcvbnm 666666 7777777 888888 555555 121212 112233 123qwe 1q2w3e 1234qwer qwe123 admin123 root toor changeme secret letmein1 welcome1 welcome123 summer winter spring autumn monday friday mustang jennifer hunter soccer hockey killer george thomas pepper ginger buster tigger batman starwars computer internet michelle jessica amanda nicole chelsea liverpool arsenal ranger cookie banana cheese coffee chocolate purple orange silver golden diamond hello123 test test123 guest default pass temp user administrator access qwerty1 abcd1234 a1b2c3 aa123456 iloveyou1 lovely angel babygirl jesus ninja azerty 147258369 159753 987654321 123654 0987654321 1111111 11111111 00000000 999999 696969 222222 333333 444444 qweasd asdasd zxcvbn samsung google apple pokemon naruto minecraft matrix phoenix thunder maverick merlin cowboy eagle falcon tiger dolphin maggie sophie daisy lucky happy peanut snoopy password12 password2 pass123 pass1234 mypassword security letmein123 opensesame qwerty12345 1qazxsw2 q1w2e3r4 q1w2e3r4t5 123456a a123456 123abc abc12345 passpass asdf asdf1234 asdfgh zxcv 12341234 11223344 123123123 102030 131313 232323 789456 789456123 456789 147258 159357 753951 love family friends forever cheater nothing michael1 jordan1 superman1 batman1 master1 dragon1 monkey1 shadow1 sunshine1 princess1 football1 baseball1 welcome2 summer1 winter1 spring1 company office manager service support backup server database oracle cisco letmeinnow p4ssword".split(" "));
  const characterClasses = [["lowercase letters", /[a-z]/, 26], ["uppercase letters", /[A-Z]/, 26], ["digits", /[0-9]/, 10], ["symbols", /[\x20-\x2f\x3a-\x40\x5b-\x60\x7b-\x7e]/, 33], ["other characters", /[^\x20-\x7e]/, 100]];
  const sequenceRows = [["abcdefghijklmnopqrstuvwxyz", 3], ["0123456789", 3], ["1234567890", 3], ["qwertyuiop", 4], ["asdfghjkl", 4], ["zxcvbnm", 4], ["1qaz2wsx3edc4rfv5tgb6yhn7ujm", 4], ["qazwsxedcrfvtgb", 4], ["!@#$%^&*()", 4]].flatMap(([row, minimumLength]) => [[row, minimumLength], [reverseText(row), minimumLength]]);
  const longestSequenceAt = (lowerText, start) => {
    let best = 0;
    for (const [row, minimumLength] of sequenceRows) {
      const rowIndex = row.indexOf(lowerText[start]);
      if (rowIndex < 0) continue;
      let length = 1;
      while (start + length < lowerText.length && rowIndex + length < row.length && lowerText[start + length] === row[rowIndex + length]) length += 1;
      if (length >= minimumLength && length > best) best = length;
    }
    return best;
  };
  const measurePool = text => characterClasses.filter(([, pattern]) => pattern.test(text));
  const estimatePatternBits = (text, bitsPerCharacter) => {
    const lowerText = text.toLowerCase();
    const counts = { sequences: 0, repeats: 0, years: 0, longestSequence: 0, longestRepeat: 0 };
    let bits = 0;
    let index = 0;
    while (index < text.length) {
      let repeatLength = 1;
      while (index + repeatLength < text.length && text[index + repeatLength] === text[index]) repeatLength += 1;
      const sequenceLength = longestSequenceAt(lowerText, index);
      const hasYear = /^(?:19|20)\d\d/.test(text.slice(index, index + 4));
      if (repeatLength >= 3 && repeatLength >= sequenceLength) {
        bits += bitsPerCharacter + Math.log2(repeatLength);
        counts.repeats += 1;
        counts.longestRepeat = Math.max(counts.longestRepeat, repeatLength);
        index += repeatLength;
      } else if (sequenceLength > 0 && (sequenceLength >= 4 || !hasYear)) {
        bits += bitsPerCharacter + 1 + Math.log2(sequenceLength);
        counts.sequences += 1;
        counts.longestSequence = Math.max(counts.longestSequence, sequenceLength);
        index += sequenceLength;
      } else if (hasYear) {
        bits += Math.min(4 * bitsPerCharacter, Math.log2(130));
        counts.years += 1;
        index += 4;
      } else {
        bits += bitsPerCharacter;
        index += 1;
      }
    }
    return { bits, counts };
  };
  const findRepeatedBlockLength = text => {
    for (let size = 2; size <= text.length / 2; size += 1) {
      if (text.length % size === 0 && text.slice(0, size).repeat(text.length / size) === text) return size;
    }
    return 0;
  };
  const leetSubstitutions = { "0": "o", "3": "e", "4": "a", "5": "s", "7": "t", "8": "b", "@": "a", "$": "s", "!": "i", "+": "t" };
  const undoLeet = (text, replacementForOne) => Array.from(text, character => (character === "1" ? replacementForOne : leetSubstitutions[character] || character)).join("");
  const matchCommonPassword = lowerText => {
    const variantsOf = text => [text, undoLeet(text, "l"), undoLeet(text, "i")];
    const exactIndex = variantsOf(lowerText).findIndex(variant => commonPasswords.has(variant));
    if (exactIndex >= 0) return { kind: "exact", usesLeet: exactIndex > 0, affix: "" };
    const core = lowerText.replace(/^[^a-z]+|[^a-z]+$/g, "");
    if (core.length >= 4 && core !== lowerText) {
      const coreIndex = variantsOf(core).findIndex(variant => commonPasswords.has(variant));
      if (coreIndex >= 0) return { kind: "core", usesLeet: coreIndex > 0, affix: lowerText.replace(core, "") };
    }
    return null;
  };
  const guessRates = [["Online login, rate limited (100 guesses an hour)", 100 / 3600], ["Online login, no rate limit (100 guesses a second)", 100], ["Stolen hash, slow such as bcrypt or Argon2 (10,000 guesses a second)", 1e4], ["Stolen hash, fast such as MD5 or NTLM (100 billion guesses a second)", 1e11]];
  const formatDuration = seconds => {
    if (seconds < 1) return "less than a second";
    const units = [["minute", 60], ["hour", 3600], ["day", 86400], ["month", 2629800], ["year", 31557600]];
    let label = "second";
    let amount = seconds;
    for (const [unitLabel, unitSeconds] of units) {
      if (seconds >= unitSeconds) {
        label = unitLabel;
        amount = seconds / unitSeconds;
      }
    }
    if (label === "year" && amount >= 1e12) return "more than a trillion years";
    if (label === "year" && amount >= 1000) {
      const scales = [["billion", 1e9], ["million", 1e6], ["thousand", 1e3]];
      const [scaleLabel, scaleSize] = scales.find(([, size]) => amount >= size);
      return Math.round(amount / scaleSize) + " " + scaleLabel + " years";
    }
    const rounded = Math.max(1, Math.round(amount));
    return rounded + " " + label + (rounded === 1 ? "" : "s");
  };
  const strengthRatings = [[28, "Very weak"], [40, "Weak"], [60, "Fair"], [80, "Strong"], [Infinity, "Very strong"]];
  const analyzePassword = password => {
    if (!password) return null;
    const characters = Array.from(password);
    const pool = measurePool(password);
    const poolSize = pool.reduce((sum, [, , size]) => sum + size, 0);
    const bitsPerCharacter = Math.log2(poolSize);
    const naiveBits = characters.length * bitsPerCharacter;
    const patterns = estimatePatternBits(password, bitsPerCharacter);
    const findings = [];
    let estimatedBits = Math.min(naiveBits, patterns.bits);
    const blockLength = findRepeatedBlockLength(password);
    if (blockLength > 0 && new Set(password).size > 1) {
      estimatedBits = Math.min(estimatedBits, estimatePatternBits(password.slice(0, blockLength), bitsPerCharacter).bits + Math.log2(password.length / blockLength));
      findings.push({ kind: "bad", text: "The same block of " + blockLength + " characters is repeated " + password.length / blockLength + " times. Repeating a short password adds almost nothing." });
    }
    if (patterns.counts.repeats > 0) findings.push({ kind: "bad", text: "Contains a run of " + patterns.counts.longestRepeat + " identical characters." });
    if (patterns.counts.sequences > 0) findings.push({ kind: "bad", text: "Contains a keyboard walk or sequence " + patterns.counts.longestSequence + " characters long, such as qwerty, asdf, abc or 1234. Cracking rules try these early." });
    if (patterns.counts.years > 0) findings.push({ kind: "bad", text: "Contains a year. Dates and years are among the first things added to a guess." });
    const lowerText = password.toLowerCase();
    const commonMatch = matchCommonPassword(lowerText);
    if (commonMatch) {
      const variationBits = (password !== lowerText ? 1 : 0) + (commonMatch.usesLeet ? 1 : 0);
      const affixBits = commonMatch.affix ? estimatePatternBits(commonMatch.affix, Math.log2(measurePool(commonMatch.affix).reduce((sum, [, , size]) => sum + size, 0))).bits : 0;
      estimatedBits = Math.min(estimatedBits, Math.log2(commonPasswords.size) + variationBits + affixBits);
      findings.unshift({ kind: "bad", text: commonMatch.kind === "exact" ? "This is one of the most common passwords" + (commonMatch.usesLeet ? " with letters swapped for look alike symbols" : "") + ". It is in every wordlist and is tried first." : "This is a very common password with extra characters added to the start or end" + (commonMatch.usesLeet ? " and letters swapped for look alike symbols" : "") + ". Wordlist rules do exactly this." });
    }
    if (characters.length < 12) findings.push({ kind: "bad", text: "Shorter than 12 characters. Length matters more than anything else: aim for 16 or more, or a passphrase of 4 to 6 random words." });
    if (pool.length === 1 && characters.length < 20) findings.push({ kind: "info", text: "Uses only " + pool[0][0] + ". That is fine for a long random passphrase, but a short password needs more variety." });
    if (!findings.some(finding => finding.kind === "bad")) findings.push({ kind: "good", text: "No common password, keyboard walk, repeat or year was found. This check cannot see reuse or names and dates that are personal to you." });
    estimatedBits = Math.max(0, estimatedBits);
    const level = strengthRatings.findIndex(([limit]) => estimatedBits < limit);
    const crackTimes = guessRates.map(([label, guessesPerSecond]) => [label, formatDuration(2 ** (estimatedBits - 1) / guessesPerSecond)]);
    return { length: characters.length, classes: pool.map(([label]) => label), poolSize, naiveBits, estimatedBits, level, rating: strengthRatings[level][1], isCommon: Boolean(commonMatch), findings, crackTimes };
  };
  const defangSchemes = { http: "hxxp", https: "hxxps", ftp: "fxp", sftp: "sfxp" };
  const refangSchemes = { hxxp: "http", hxxps: "https", fxp: "ftp", sfxp: "sftp" };
  const defangDots = text => text.replace(/\./g, "[.]");
  const indicatorPattern = /\b[A-Za-z][A-Za-z0-9+.-]*:\/\/[^\s<>"'`]+|[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+|(?<![\w.])\d{1,3}(?:\.\d{1,3}){3}(?![\w.]*\w)(?::\d{1,5})?|(?<![\w:.])(?:[0-9A-Fa-f]{0,4}:){2,7}[0-9A-Fa-f]{0,4}(?![\w:])|(?<![\w.@-])(?:[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?\.)+[A-Za-z]{2,24}(?![\w-])(?:[/:][^\s<>"'`]*)?/g;
  const defangIndicator = (token, bracketScheme) => {
    const trailing = token.match(/[.,;:!?)\]}>]+$/);
    const body = trailing ? token.slice(0, trailing.index) : token;
    const suffix = trailing ? trailing[0] : "";
    const url = body.match(/^([A-Za-z][A-Za-z0-9+.-]*)(:\/\/)([^/?#]*)(.*)$/);
    if (url) {
      const scheme = defangSchemes[url[1].toLowerCase()] || url[1];
      const separator = bracketScheme || !defangSchemes[url[1].toLowerCase()] ? "[://]" : "://";
      return scheme + separator + defangDots(url[3]).replace(/@/g, "[@]") + url[4] + suffix;
    }
    if (body.includes("@")) {
      const atIndex = body.lastIndexOf("@");
      return body.slice(0, atIndex) + "[@]" + defangDots(body.slice(atIndex + 1)) + suffix;
    }
    if (!body.includes(".") && body.includes(":")) return parseIpv6(body) === null ? token : body.replace(/:/g, "[:]") + suffix;
    const pathIndex = body.search(/[/:]/);
    if (pathIndex < 0) return defangDots(body) + suffix;
    return defangDots(body.slice(0, pathIndex)) + body.slice(pathIndex) + suffix;
  };
  const defangText = (text, bracketScheme = false) => text.replace(indicatorPattern, token => defangIndicator(token, bracketScheme));
  const refangText = text => text.replace(/\b(s?fxp|hxxps?)(?=\[?:\/\/)/gi, scheme => refangSchemes[scheme.toLowerCase()]).replace(/\[:\/\/\]/g, "://").replace(/\[:\]/g, ":").replace(/\[\/\]/g, "/").replace(/[[({]\s*(?:\.|dot)\s*[\])}]/gi, ".").replace(/[[({]\s*(?:@|at)\s*[\])}]/gi, "@").replace(/\\\./g, ".");
  const countIndicators = text => (text.match(indicatorPattern) || []).filter(token => defangIndicator(token, false) !== token).length;
  const cvssMetricGroups = [
    { identifier: "base", label: "Base metrics", metrics: [
      { name: "AV", label: "Attack Vector", values: [["N", "Network"], ["A", "Adjacent"], ["L", "Local"], ["P", "Physical"]] },
      { name: "AC", label: "Attack Complexity", values: [["L", "Low"], ["H", "High"]] },
      { name: "AT", label: "Attack Requirements", values: [["N", "None"], ["P", "Present"]] },
      { name: "PR", label: "Privileges Required", values: [["N", "None"], ["L", "Low"], ["H", "High"]] },
      { name: "UI", label: "User Interaction", values: [["N", "None"], ["P", "Passive"], ["A", "Active"]] },
      { name: "VC", label: "Vulnerable System Confidentiality", values: [["H", "High"], ["L", "Low"], ["N", "None"]] },
      { name: "VI", label: "Vulnerable System Integrity", values: [["H", "High"], ["L", "Low"], ["N", "None"]] },
      { name: "VA", label: "Vulnerable System Availability", values: [["H", "High"], ["L", "Low"], ["N", "None"]] },
      { name: "SC", label: "Subsequent System Confidentiality", values: [["H", "High"], ["L", "Low"], ["N", "None"]] },
      { name: "SI", label: "Subsequent System Integrity", values: [["H", "High"], ["L", "Low"], ["N", "None"]] },
      { name: "SA", label: "Subsequent System Availability", values: [["H", "High"], ["L", "Low"], ["N", "None"]] }
    ] },
    { identifier: "threat", label: "Threat metrics", metrics: [
      { name: "E", label: "Exploit Maturity", values: [["X", "Not Defined"], ["A", "Attacked"], ["P", "Proof of Concept"], ["U", "Unreported"]] }
    ] },
    { identifier: "environmental", label: "Environmental metrics", metrics: [
      { name: "CR", label: "Confidentiality Requirement", values: [["X", "Not Defined"], ["H", "High"], ["M", "Medium"], ["L", "Low"]] },
      { name: "IR", label: "Integrity Requirement", values: [["X", "Not Defined"], ["H", "High"], ["M", "Medium"], ["L", "Low"]] },
      { name: "AR", label: "Availability Requirement", values: [["X", "Not Defined"], ["H", "High"], ["M", "Medium"], ["L", "Low"]] },
      { name: "MAV", label: "Modified Attack Vector", values: [["X", "Not Defined"], ["N", "Network"], ["A", "Adjacent"], ["L", "Local"], ["P", "Physical"]] },
      { name: "MAC", label: "Modified Attack Complexity", values: [["X", "Not Defined"], ["L", "Low"], ["H", "High"]] },
      { name: "MAT", label: "Modified Attack Requirements", values: [["X", "Not Defined"], ["N", "None"], ["P", "Present"]] },
      { name: "MPR", label: "Modified Privileges Required", values: [["X", "Not Defined"], ["N", "None"], ["L", "Low"], ["H", "High"]] },
      { name: "MUI", label: "Modified User Interaction", values: [["X", "Not Defined"], ["N", "None"], ["P", "Passive"], ["A", "Active"]] },
      { name: "MVC", label: "Modified Vulnerable System Confidentiality", values: [["X", "Not Defined"], ["H", "High"], ["L", "Low"], ["N", "None"]] },
      { name: "MVI", label: "Modified Vulnerable System Integrity", values: [["X", "Not Defined"], ["H", "High"], ["L", "Low"], ["N", "None"]] },
      { name: "MVA", label: "Modified Vulnerable System Availability", values: [["X", "Not Defined"], ["H", "High"], ["L", "Low"], ["N", "None"]] },
      { name: "MSC", label: "Modified Subsequent System Confidentiality", values: [["X", "Not Defined"], ["H", "High"], ["L", "Low"], ["N", "Negligible"]] },
      { name: "MSI", label: "Modified Subsequent System Integrity", values: [["X", "Not Defined"], ["S", "Safety"], ["H", "High"], ["L", "Low"], ["N", "Negligible"]] },
      { name: "MSA", label: "Modified Subsequent System Availability", values: [["X", "Not Defined"], ["S", "Safety"], ["H", "High"], ["L", "Low"], ["N", "Negligible"]] }
    ] },
    { identifier: "supplemental", label: "Supplemental metrics", metrics: [
      { name: "S", label: "Safety", values: [["X", "Not Defined"], ["N", "Negligible"], ["P", "Present"]] },
      { name: "AU", label: "Automatable", values: [["X", "Not Defined"], ["N", "No"], ["Y", "Yes"]] },
      { name: "R", label: "Recovery", values: [["X", "Not Defined"], ["A", "Automatic"], ["U", "User"], ["I", "Irrecoverable"]] },
      { name: "V", label: "Value Density", values: [["X", "Not Defined"], ["D", "Diffuse"], ["C", "Concentrated"]] },
      { name: "RE", label: "Vulnerability Response Effort", values: [["X", "Not Defined"], ["L", "Low"], ["M", "Moderate"], ["H", "High"]] },
      { name: "U", label: "Provider Urgency", values: [["X", "Not Defined"], ["Clear", "Clear"], ["Green", "Green"], ["Amber", "Amber"], ["Red", "Red"]] }
    ] }
  ];
  const cvssMetrics = cvssMetricGroups.flatMap(group => group.metrics.map(metric => ({ ...metric, group: group.identifier })));
  const cvssMetricsByName = Object.fromEntries(cvssMetrics.map(metric => [metric.name, metric]));
  const cvssDefaultMetrics = () => Object.fromEntries(cvssMetrics.map(metric => [metric.name, metric.group === "base" ? (/^[VS][CIA]$/.test(metric.name) ? "N" : metric.values[0][0]) : "X"]));
  const cvssLookup = { "100000": 9.8, "100001": 9.5, "100010": 9.4, "100011": 8.7, "100020": 9.1, "100021": 8.1, "100100": 9.4, "100101": 8.9, "100110": 8.6, "100111": 7.4, "100120": 7.7, "100121": 6.4, "100200": 8.7, "100201": 7.5, "100210": 7.4, "100211": 6.3, "100220": 6.3, "100221": 4.9, "101000": 9.4, "101001": 8.9, "101010": 8.8, "101011": 7.7, "101020": 7.6, "101021": 6.7, "101100": 8.6, "101101": 7.6, "101110": 7.4, "101111": 5.8, "101120": 5.9, "101121": 5, "101200": 7.2, "101201": 5.7, "101210": 5.7, "101211": 5.2, "101220": 5.2, "101221": 2.5, "102001": 8.3, "102011": 7, "102021": 5.4, "102101": 6.5, "102111": 5.8, "102121": 2.6, "102201": 5.3, "102211": 2.1, "102221": 1.3, "110000": 9.5, "110001": 9, "110010": 8.8, "110011": 7.6, "110020": 7.6, "110021": 7, "110100": 9, "110101": 7.7, "110110": 7.5, "110111": 6.2, "110120": 6.1, "110121": 5.3, "110200": 7.7, "110201": 6.6, "110210": 6.8, "110211": 5.9, "110220": 5.2, "110221": 3, "111000": 8.9, "111001": 7.8, "111010": 7.6, "111011": 6.7, "111020": 6.2, "111021": 5.8, "111100": 7.4, "111101": 5.9, "111110": 5.7, "111111": 5.7, "111120": 4.7, "111121": 2.3, "111200": 6.1, "111201": 5.2, "111210": 5.7, "111211": 2.9, "111220": 2.4, "111221": 1.6, "112001": 7.1, "112011": 5.9, "112021": 3, "112101": 5.8, "112111": 2.6, "112121": 1.5, "112201": 2.3, "112211": 1.3, "112221": 0.6, "200000": 9.3, "200001": 8.7, "200010": 8.6, "200011": 7.2, "200020": 7.5, "200021": 5.8, "200100": 8.6, "200101": 7.4, "200110": 7.4, "200111": 6.1, "200120": 5.6, "200121": 3.4, "200200": 7, "200201": 5.4, "200210": 5.2, "200211": 4, "200220": 4, "200221": 2.2, "201000": 8.5, "201001": 7.5, "201010": 7.4, "201011": 5.5, "201020": 6.2, "201021": 5.1, "201100": 7.2, "201101": 5.7, "201110": 5.5, "201111": 4.1, "201120": 4.6, "201121": 1.9, "201200": 5.3, "201201": 3.6, "201210": 3.4, "201211": 1.9, "201220": 1.9, "201221": 0.8, "202001": 6.4, "202011": 5.1, "202021": 2, "202101": 4.7, "202111": 2.1, "202121": 1.1, "202201": 2.4, "202211": 0.9, "202221": 0.4, "210000": 8.8, "210001": 7.5, "210010": 7.3, "210011": 5.3, "210020": 6, "210021": 5, "210100": 7.3, "210101": 5.5, "210110": 5.9, "210111": 4, "210120": 4.1, "210121": 2, "210200": 5.4, "210201": 4.3, "210210": 4.5, "210211": 2.2, "210220": 2, "210221": 1.1, "211000": 7.5, "211001": 5.5, "211010": 5.8, "211011": 4.5, "211020": 4, "211021": 2.1, "211100": 6.1, "211101": 5.1, "211110": 4.8, "211111": 1.8, "211120": 2, "211121": 0.9, "211200": 4.6, "211201": 1.8, "211210": 1.7, "211211": 0.7, "211220": 0.8, "211221": 0.2, "212001": 5.3, "212011": 2.4, "212021": 1.4, "212101": 2.4, "212111": 1.2, "212121": 0.5, "212201": 1, "212211": 0.3, "212221": 0.1, "000000": 10, "000001": 9.9, "000010": 9.8, "000011": 9.5, "000020": 9.5, "000021": 9.2, "000100": 10, "000101": 9.6, "000110": 9.3, "000111": 8.7, "000120": 9.1, "000121": 8.1, "000200": 9.3, "000201": 9, "000210": 8.9, "000211": 8, "000220": 8.1, "000221": 6.8, "001000": 9.8, "001001": 9.5, "001010": 9.5, "001011": 9.2, "001020": 9, "001021": 8.4, "001100": 9.3, "001101": 9.2, "001110": 8.9, "001111": 8.1, "001120": 8.1, "001121": 6.5, "001200": 8.8, "001201": 8, "001210": 7.8, "001211": 7, "001220": 6.9, "001221": 4.8, "002001": 9.2, "002011": 8.2, "002021": 7.2, "002101": 7.9, "002111": 6.9, "002121": 5, "002201": 6.9, "002211": 5.5, "002221": 2.7, "010000": 9.9, "010001": 9.7, "010010": 9.5, "010011": 9.2, "010020": 9.2, "010021": 8.5, "010100": 9.5, "010101": 9.1, "010110": 9, "010111": 8.3, "010120": 8.4, "010121": 7.1, "010200": 9.2, "010201": 8.1, "010210": 8.2, "010211": 7.1, "010220": 7.2, "010221": 5.3, "011000": 9.5, "011001": 9.3, "011010": 9.2, "011011": 8.5, "011020": 8.5, "011021": 7.3, "011100": 9.2, "011101": 8.2, "011110": 8, "011111": 7.2, "011120": 7, "011121": 5.9, "011200": 8.4, "011201": 7, "011210": 7.1, "011211": 5.2, "011220": 5, "011221": 3, "012001": 8.6, "012011": 7.5, "012021": 5.2, "012101": 7.1, "012111": 5.2, "012121": 2.9, "012201": 6.3, "012211": 2.9, "012221": 1.7 };
  const cvssMaxComposed = {
    eq1: { 0: ["AV:N/PR:N/UI:N/"], 1: ["AV:A/PR:N/UI:N/", "AV:N/PR:L/UI:N/", "AV:N/PR:N/UI:P/"], 2: ["AV:P/PR:N/UI:N/", "AV:A/PR:L/UI:P/"] },
    eq2: { 0: ["AC:L/AT:N/"], 1: ["AC:H/AT:N/", "AC:L/AT:P/"] },
    eq3: { 0: { 0: ["VC:H/VI:H/VA:H/CR:H/IR:H/AR:H/"], 1: ["VC:H/VI:H/VA:L/CR:M/IR:M/AR:H/", "VC:H/VI:H/VA:H/CR:M/IR:M/AR:M/"] }, 1: { 0: ["VC:L/VI:H/VA:H/CR:H/IR:H/AR:H/", "VC:H/VI:L/VA:H/CR:H/IR:H/AR:H/"], 1: ["VC:L/VI:H/VA:L/CR:H/IR:M/AR:H/", "VC:L/VI:H/VA:H/CR:H/IR:M/AR:M/", "VC:H/VI:L/VA:H/CR:M/IR:H/AR:M/", "VC:H/VI:L/VA:L/CR:M/IR:H/AR:H/", "VC:L/VI:L/VA:H/CR:H/IR:H/AR:M/"] }, 2: { 1: ["VC:L/VI:L/VA:L/CR:H/IR:H/AR:H/"] } },
    eq4: { 0: ["SC:H/SI:S/SA:S/"], 1: ["SC:H/SI:H/SA:H/"], 2: ["SC:L/SI:L/SA:L/"] },
    eq5: { 0: ["E:A/"], 1: ["E:P/"], 2: ["E:U/"] }
  };
  const cvssMaxSeverity = { eq1: { 0: 1, 1: 4, 2: 5 }, eq2: { 0: 1, 1: 2 }, eq3eq6: { 0: { 0: 7, 1: 6 }, 1: { 0: 8, 1: 8 }, 2: { 1: 10 } }, eq4: { 0: 6, 1: 5, 2: 4 } };
  const cvssLevels = { AV: { N: 0.0, A: 0.1, L: 0.2, P: 0.3 }, PR: { N: 0.0, L: 0.1, H: 0.2 }, UI: { N: 0.0, P: 0.1, A: 0.2 }, AC: { L: 0.0, H: 0.1 }, AT: { N: 0.0, P: 0.1 }, VC: { H: 0.0, L: 0.1, N: 0.2 }, VI: { H: 0.0, L: 0.1, N: 0.2 }, VA: { H: 0.0, L: 0.1, N: 0.2 }, SC: { H: 0.1, L: 0.2, N: 0.3 }, SI: { S: 0.0, H: 0.1, L: 0.2, N: 0.3 }, SA: { S: 0.0, H: 0.1, L: 0.2, N: 0.3 }, CR: { H: 0.0, M: 0.1, L: 0.2 }, IR: { H: 0.0, M: 0.1, L: 0.2 }, AR: { H: 0.0, M: 0.1, L: 0.2 } };
  const cvssEffectiveValue = (metrics, name) => {
    const selected = metrics[name];
    if (name === "E" && selected === "X") return "A";
    if ((name === "CR" || name === "IR" || name === "AR") && selected === "X") return "H";
    const modified = metrics["M" + name];
    if (modified !== undefined && modified !== "X") return modified;
    return selected;
  };
  const cvssMacroVector = metrics => {
    const read = name => cvssEffectiveValue(metrics, name);
    const isNetworkAttack = read("AV") === "N";
    const needsNoPrivileges = read("PR") === "N";
    const needsNoInteraction = read("UI") === "N";
    let eq1 = 2;
    if (isNetworkAttack && needsNoPrivileges && needsNoInteraction) eq1 = 0;
    else if ((isNetworkAttack || needsNoPrivileges || needsNoInteraction) && read("AV") !== "P") eq1 = 1;
    const eq2 = read("AC") === "L" && read("AT") === "N" ? 0 : 1;
    let eq3 = 2;
    if (read("VC") === "H" && read("VI") === "H") eq3 = 0;
    else if (read("VC") === "H" || read("VI") === "H" || read("VA") === "H") eq3 = 1;
    let eq4 = 2;
    if (read("MSI") === "S" || read("MSA") === "S") eq4 = 0;
    else if (read("SC") === "H" || read("SI") === "H" || read("SA") === "H") eq4 = 1;
    const eq5 = { A: 0, P: 1, U: 2 }[read("E")];
    const eq6 = (read("CR") === "H" && read("VC") === "H") || (read("IR") === "H" && read("VI") === "H") || (read("AR") === "H" && read("VA") === "H") ? 0 : 1;
    return "" + eq1 + eq2 + eq3 + eq4 + eq5 + eq6;
  };
  const parseCvssFragment = fragment => Object.fromEntries(fragment.split("/").filter(Boolean).map(part => part.split(":")));
  const cvssScore = metrics => {
    const read = name => cvssEffectiveValue(metrics, name);
    if (["VC", "VI", "VA", "SC", "SI", "SA"].every(name => read(name) === "N")) return 0;
    const macroVector = cvssMacroVector(metrics);
    const [eq1, eq2, eq3, eq4, eq5, eq6] = Array.from(macroVector, Number);
    let value = cvssLookup[macroVector];
    const lookupScore = (...levels) => cvssLookup[levels.join("")];
    const lowerScoreEq1 = lookupScore(eq1 + 1, eq2, eq3, eq4, eq5, eq6);
    const lowerScoreEq2 = lookupScore(eq1, eq2 + 1, eq3, eq4, eq5, eq6);
    let lowerScoreEq3Eq6;
    if (eq3 === 1 && eq6 === 1) lowerScoreEq3Eq6 = lookupScore(eq1, eq2, eq3 + 1, eq4, eq5, eq6);
    else if (eq3 === 0 && eq6 === 1) lowerScoreEq3Eq6 = lookupScore(eq1, eq2, eq3 + 1, eq4, eq5, eq6);
    else if (eq3 === 1 && eq6 === 0) lowerScoreEq3Eq6 = lookupScore(eq1, eq2, eq3, eq4, eq5, eq6 + 1);
    else if (eq3 === 0 && eq6 === 0) {
      const leftScore = lookupScore(eq1, eq2, eq3, eq4, eq5, eq6 + 1);
      const rightScore = lookupScore(eq1, eq2, eq3 + 1, eq4, eq5, eq6);
      lowerScoreEq3Eq6 = leftScore > rightScore ? leftScore : rightScore;
    } else lowerScoreEq3Eq6 = lookupScore(eq1, eq2, eq3 + 1, eq4, eq5, eq6 + 1);
    const lowerScoreEq4 = lookupScore(eq1, eq2, eq3, eq4 + 1, eq5, eq6);
    const lowerScoreEq5 = lookupScore(eq1, eq2, eq3, eq4, eq5 + 1, eq6);
    const maximumVectors = [];
    for (const eq1Maximum of cvssMaxComposed.eq1[eq1]) for (const eq2Maximum of cvssMaxComposed.eq2[eq2]) for (const eq3Eq6Maximum of cvssMaxComposed.eq3[eq3][eq6]) for (const eq4Maximum of cvssMaxComposed.eq4[eq4]) for (const eq5Maximum of cvssMaxComposed.eq5[eq5]) maximumVectors.push(eq1Maximum + eq2Maximum + eq3Eq6Maximum + eq4Maximum + eq5Maximum);
    let distances = {};
    for (const maximumVector of maximumVectors) {
      const maximumMetrics = parseCvssFragment(maximumVector);
      distances = Object.fromEntries(Object.keys(cvssLevels).map(name => [name, cvssLevels[name][read(name)] - cvssLevels[name][maximumMetrics[name]]]));
      if (!Object.values(distances).some(distance => distance < 0)) break;
    }
    const currentDistanceEq1 = distances.AV + distances.PR + distances.UI;
    const currentDistanceEq2 = distances.AC + distances.AT;
    const currentDistanceEq3Eq6 = distances.VC + distances.VI + distances.VA + distances.CR + distances.IR + distances.AR;
    const currentDistanceEq4 = distances.SC + distances.SI + distances.SA;
    const step = 0.1;
    const availableDistanceEq1 = value - lowerScoreEq1;
    const availableDistanceEq2 = value - lowerScoreEq2;
    const availableDistanceEq3Eq6 = value - lowerScoreEq3Eq6;
    const availableDistanceEq4 = value - lowerScoreEq4;
    const availableDistanceEq5 = value - lowerScoreEq5;
    const maximumSeverityEq1 = cvssMaxSeverity.eq1[eq1] * step;
    const maximumSeverityEq2 = cvssMaxSeverity.eq2[eq2] * step;
    const maximumSeverityEq3Eq6 = cvssMaxSeverity.eq3eq6[eq3][eq6] * step;
    const maximumSeverityEq4 = cvssMaxSeverity.eq4[eq4] * step;
    let existingLowerCount = 0;
    let normalizedSeverityEq1 = 0;
    let normalizedSeverityEq2 = 0;
    let normalizedSeverityEq3Eq6 = 0;
    let normalizedSeverityEq4 = 0;
    let normalizedSeverityEq5 = 0;
    if (!Number.isNaN(availableDistanceEq1)) {
      existingLowerCount += 1;
      normalizedSeverityEq1 = availableDistanceEq1 * (currentDistanceEq1 / maximumSeverityEq1);
    }
    if (!Number.isNaN(availableDistanceEq2)) {
      existingLowerCount += 1;
      normalizedSeverityEq2 = availableDistanceEq2 * (currentDistanceEq2 / maximumSeverityEq2);
    }
    if (!Number.isNaN(availableDistanceEq3Eq6)) {
      existingLowerCount += 1;
      normalizedSeverityEq3Eq6 = availableDistanceEq3Eq6 * (currentDistanceEq3Eq6 / maximumSeverityEq3Eq6);
    }
    if (!Number.isNaN(availableDistanceEq4)) {
      existingLowerCount += 1;
      normalizedSeverityEq4 = availableDistanceEq4 * (currentDistanceEq4 / maximumSeverityEq4);
    }
    if (!Number.isNaN(availableDistanceEq5)) {
      existingLowerCount += 1;
      normalizedSeverityEq5 = availableDistanceEq5 * 0;
    }
    const meanDistance = existingLowerCount === 0 ? 0 : (normalizedSeverityEq1 + normalizedSeverityEq2 + normalizedSeverityEq3Eq6 + normalizedSeverityEq4 + normalizedSeverityEq5) / existingLowerCount;
    value -= meanDistance;
    if (value < 0) value = 0;
    if (value > 10) value = 10;
    return Math.round(value * 10) / 10;
  };
  const cvssSeverity = score => (score === 0 ? "None" : score < 4 ? "Low" : score < 7 ? "Medium" : score < 9 ? "High" : "Critical");
  const cvssNomenclature = metrics => {
    const hasThreat = metrics.E !== "X";
    const hasEnvironmental = cvssMetricGroups[2].metrics.some(metric => metrics[metric.name] !== "X");
    return "CVSS-B" + (hasThreat ? "T" : "") + (hasEnvironmental ? "E" : "");
  };
  const buildCvssVector = metrics => "CVSS:4.0/" + cvssMetrics.filter(metric => metric.group === "base" || metrics[metric.name] !== "X").map(metric => metric.name + ":" + metrics[metric.name]).join("/");
  const parseCvssVector = text => {
    const parts = text.trim().replace(/\/+$/, "").split("/");
    const prefix = parts[0].trim().toUpperCase();
    if (prefix !== "CVSS:4.0") throw new Error(/^CVSS:[23]/.test(prefix) ? "This is a " + prefix + " vector. This calculator scores CVSS 4.0 only, and the versions cannot be converted into each other." : "A CVSS 4.0 vector starts with CVSS:4.0/ followed by the 11 base metrics.");
    const metrics = Object.fromEntries(cvssMetrics.map(metric => [metric.name, metric.group === "base" ? undefined : "X"]));
    const seen = new Set();
    for (const part of parts.slice(1)) {
      const pieces = part.trim().split(":");
      const name = (pieces[0] || "").toUpperCase();
      const metric = cvssMetricsByName[name];
      if (pieces.length !== 2 || !metric) throw new Error("\"" + part.trim() + "\" is not a CVSS 4.0 metric.");
      if (seen.has(name)) throw new Error("The metric " + name + " appears more than once.");
      const allowed = metric.values.find(([value]) => value.toLowerCase() === pieces[1].toLowerCase());
      if (!allowed) throw new Error("\"" + pieces[1] + "\" is not a valid value for " + name + " (" + metric.label + "). Use one of: " + metric.values.map(([value]) => value).join(", ") + ".");
      seen.add(name);
      metrics[name] = allowed[0];
    }
    const missing = cvssMetricGroups[0].metrics.filter(metric => metrics[metric.name] === undefined).map(metric => metric.name);
    if (missing.length) throw new Error("Missing base metric" + (missing.length === 1 ? "" : "s") + ": " + missing.join(", ") + ". All 11 base metrics are required.");
    return metrics;
  };
  const describeCvss = metrics => {
    const score = cvssScore(metrics);
    return { score, scoreText: score.toFixed(1), severity: cvssSeverity(score), nomenclature: cvssNomenclature(metrics), macroVector: cvssMacroVector(metrics), vector: buildCvssVector(metrics) };
  };
  const logic = { encodeText, decodeTextStrict, bytesToHex, describeBytes, encodeBase32, decodeBase32, decodeBase64Flexible, decodeHexFlexible, decodeHtmlEntities, encodeHtmlEntities, applyRot13, recipeOperations, runRecipe, detectEncodings, regexPresets, passesLuhn, findRegexMatches, buildHighlightSegments, parseIpv6, formatIpv6, parseAddress, parseNetwork, formatNetwork, expandNetwork, checkContainment, summarizeNetworks, analyzePassword, formatDuration, defangText, refangText, countIndicators, cvssMetricGroups, cvssDefaultMetrics, cvssMacroVector, cvssScore, cvssSeverity, buildCvssVector, parseCvssVector, describeCvss };
  if (typeof document === "undefined") {
    globalThis.cyberEpistemologyUtilitiesExtra = logic;
    return;
  }
  const { getElement, showMessage, createElementWithText, renderResultList, clearOutput } = shared;
  const rootPath = document.body.dataset.root || "";
  const createIconButton = (iconName, label) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "remove-button";
    button.title = label;
    button.setAttribute("aria-label", label);
    const icon = document.createElement("img");
    icon.src = rootPath + "Assets/Icon/" + iconName + ".svg";
    icon.alt = "";
    icon.width = 15;
    icon.height = 15;
    button.append(icon);
    return button;
  };
  const readStoredList = key => {
    try {
      const stored = JSON.parse(localStorage.getItem(key) || "[]");
      return Array.isArray(stored) ? stored.filter(item => typeof item === "string") : [];
    } catch (error) {
      return [];
    }
  };
  const writeStoredList = (key, list) => {
    try {
      localStorage.setItem(key, JSON.stringify(list));
    } catch (error) {
      return;
    }
  };
  const initializeRecipeDecoder = () => {
    const storageKey = "cyberEpistemology.utilities.recipeSteps";
    const input = getElement("recipe-input");
    const operationSelect = getElement("recipe-operation");
    const hintList = getElement("recipe-hints");
    const stepList = getElement("recipe-steps");
    const output = getElement("recipe-output");
    const message = getElement("recipe-message");
    let steps = readStoredList(storageKey).filter(identifier => recipeOperationsByIdentifier[identifier]);
    let runNumber = 0;
    recipeOperations.forEach(operation => operationSelect.append(new Option(operation.label, operation.identifier)));
    const renderHints = bytes => {
      const hints = input.value ? detectEncodings(bytes).slice(0, 4) : [];
      if (!input.value) {
        hintList.replaceChildren(createElementWithText("p", "hint-text", "Paste something above and likely encodings are suggested here."));
        return;
      }
      if (!hints.length) {
        hintList.replaceChildren(createElementWithText("p", "hint-text", steps.length ? "The current output does not look encoded any further." : "No known encoding recognized. Pick an operation yourself."));
        return;
      }
      hintList.replaceChildren(...hints.map(hint => {
        const row = document.createElement("div");
        row.className = "hint-row";
        if (hint.identifier) {
          const button = createElementWithText("button", "link-button", "Add " + recipeOperationsByIdentifier[hint.identifier].label);
          button.type = "button";
          button.addEventListener("click", () => {
            steps.push(hint.identifier);
            update();
          });
          row.append(button);
        }
        row.append(createElementWithText("span", "hint-text", hint.reason));
        return row;
      }));
    };
    const renderSteps = results => {
      stepList.replaceChildren(...results.map((result, index) => {
        const item = document.createElement("li");
        item.className = "recipe-step";
        const header = document.createElement("div");
        header.className = "recipe-step-header";
        const actions = document.createElement("div");
        actions.className = "recipe-step-actions";
        const moveUp = createIconButton("ArrowUp", "Move step " + (index + 1) + " up");
        const moveDown = createIconButton("ArrowDown", "Move step " + (index + 1) + " down");
        const remove = createIconButton("Trash", "Remove step " + (index + 1));
        moveUp.disabled = index === 0;
        moveDown.disabled = index === results.length - 1;
        const move = offset => () => {
          [steps[index], steps[index + offset]] = [steps[index + offset], steps[index]];
          update();
        };
        moveUp.addEventListener("click", move(-1));
        moveDown.addEventListener("click", move(1));
        remove.addEventListener("click", () => {
          steps.splice(index, 1);
          update();
        });
        actions.append(moveUp, moveDown, remove);
        const detail = result.bytes ? result.bytes.length.toLocaleString("en-US") + " bytes" + (result.isBinary ? ", binary shown as hex" : "") : result.isSkipped ? "skipped" : "failed";
        header.append(createElementWithText("span", "recipe-step-number", String(index + 1)), createElementWithText("span", "recipe-step-name", result.label), createElementWithText("span", "recipe-step-detail", detail), actions);
        item.append(header);
        if (result.error) item.append(createElementWithText("p", "tool-message is-error", result.error));
        else if (result.isSkipped) item.append(createElementWithText("p", "hint-text", "Not run because an earlier step failed."));
        else {
          const preview = createElementWithText("pre", "tool-output-box recipe-step-output", result.text.length > 20000 ? result.text.slice(0, 20000) + "\n..." : result.text);
          preview.tabIndex = 0;
          item.append(preview);
        }
        return item;
      }));
    };
    const update = async () => {
      runNumber += 1;
      const currentRun = runNumber;
      writeStoredList(storageKey, steps);
      const { results, finalBytes } = await runRecipe(input.value, steps);
      if (currentRun !== runNumber) return;
      renderSteps(results);
      const lastGood = finalBytes || [...results].reverse().find(result => result.bytes)?.bytes || encodeText(input.value);
      const described = finalBytes ? describeBytes(finalBytes) : { text: "", isBinary: false };
      output.value = steps.length ? described.text : "";
      const failedIndex = results.findIndex(result => result.error);
      if (failedIndex >= 0) showMessage(message, "Step " + (failedIndex + 1) + " (" + results[failedIndex].label + ") failed: " + results[failedIndex].error, "error");
      else if (steps.length && described.isBinary) showMessage(message, "The final output is binary, so it is shown as hex. It may be compressed or encrypted data, or one more decoding step may be needed.", "warning");
      else showMessage(message, steps.length ? "" : "No steps yet. Add an operation, or use a suggestion from auto detect.");
      renderHints(lastGood);
    };
    getElement("recipe-add").addEventListener("click", () => {
      steps.push(operationSelect.value);
      update();
    });
    getElement("recipe-reset").addEventListener("click", () => {
      steps = [];
      update();
    });
    getElement("recipe-clear").addEventListener("click", () => {
      input.value = "";
      update();
      input.focus();
    });
    input.addEventListener("input", update);
    update();
  };
  const initializeRegexTester = () => {
    const presetSelect = getElement("regex-preset");
    const patternInput = getElement("regex-pattern");
    const flagsInput = getElement("regex-flags");
    const textInput = getElement("regex-text");
    const highlight = getElement("regex-highlight");
    const tableBody = getElement("regex-matches");
    const table = getElement("regex-table");
    const message = getElement("regex-message");
    regexPresets.forEach(preset => presetSelect.append(new Option(preset.label, preset.identifier)));
    const update = () => {
      const pattern = patternInput.value;
      const text = textInput.value;
      tableBody.replaceChildren();
      delete table.dataset.copyText;
      if (!pattern) {
        highlight.textContent = text;
        showMessage(message, "Enter a pattern, or pick a preset to load one with sample text.");
        return;
      }
      let result;
      try {
        result = findRegexMatches(pattern, flagsInput.value.trim(), text);
      } catch (error) {
        highlight.textContent = text;
        showMessage(message, error.message, "error");
        return;
      }
      highlight.replaceChildren(...buildHighlightSegments(text, result.matches).map(segment => {
        if (!segment.matchNumber) return document.createTextNode(segment.text);
        const mark = createElementWithText("mark", segment.matchNumber % 2 ? "regex-match" : "regex-match is-alternate", segment.text);
        mark.title = "Match " + segment.matchNumber;
        return mark;
      }));
      const isCardPreset = presetSelect.value === "card";
      tableBody.replaceChildren(...result.matches.slice(0, 200).map((match, index) => {
        const row = document.createElement("tr");
        const groupCell = document.createElement("td");
        groupCell.dataset.label = "Groups";
        const groupLines = match.groups.map((group, groupIndex) => {
          const groupName = match.namedGroups ? Object.keys(match.namedGroups).find(name => match.namedGroups[name] === group && group !== undefined) : undefined;
          return [(groupIndex + 1) + (groupName ? " (" + groupName + ")" : ""), group === undefined ? "did not take part" : group === "" ? "empty" : group, group === undefined || group === ""];
        });
        if (isCardPreset) groupLines.push(["Luhn check", passesLuhn(match.text) ? "passes, could be a real card number" : "fails, not a valid card number", false]);
        if (!groupLines.length) groupCell.append(createElementWithText("span", "regex-group-empty", "No capture groups"));
        groupLines.forEach(([label, value, isPlaceholder]) => {
          const line = document.createElement("div");
          line.className = "regex-group";
          line.append(createElementWithText("span", "regex-group-label", label), createElementWithText(isPlaceholder ? "span" : "code", isPlaceholder ? "regex-group-empty" : "", value));
          groupCell.append(line);
        });
        const cells = [["Match", String(index + 1)], ["Position", match.index + " to " + match.end]].map(([label, value]) => {
          const cell = createElementWithText("td", "", value);
          cell.dataset.label = label;
          return cell;
        });
        const textCell = document.createElement("td");
        textCell.dataset.label = "Text";
        textCell.append(match.text === "" ? createElementWithText("span", "regex-group-empty", "empty match") : createElementWithText("code", "", match.text));
        row.append(cells[0], cells[1], textCell, groupCell);
        return row;
      }));
      table.dataset.copyText = result.matches.map(match => match.text).join("\n");
      const count = result.matches.length;
      const notes = [];
      if (result.isTruncated) notes.push("Stopped at the first " + count + " matches.");
      if (result.hasTimedOut) notes.push("Stopped because matching took too long. The pattern may backtrack badly on this text.");
      if (count > 200) notes.push("The table shows the first 200.");
      if (!result.isRepeating && count) notes.push("Without the g flag only the first match is found.");
      showMessage(message, (count === 0 ? "No match." : count + (count === 1 ? " match" : " matches") + (result.groupCount ? ", " + result.groupCount + " capture group" + (result.groupCount === 1 ? "" : "s") : "") + ".") + (notes.length ? " " + notes.join(" ") : ""), count === 0 ? "warning" : notes.length && (result.isTruncated || result.hasTimedOut) ? "warning" : "success");
    };
    presetSelect.addEventListener("change", () => {
      const preset = regexPresets.find(candidate => candidate.identifier === presetSelect.value);
      if (!preset) return;
      patternInput.value = preset.pattern;
      flagsInput.value = preset.flags;
      textInput.value = preset.sample;
      update();
    });
    [patternInput, flagsInput, textInput].forEach(element => element.addEventListener("input", update));
    patternInput.addEventListener("input", () => {
      const preset = regexPresets.find(candidate => candidate.identifier === presetSelect.value);
      if (preset && preset.pattern !== patternInput.value) presetSelect.value = "";
    });
    getElement("regex-clear").addEventListener("click", () => {
      presetSelect.value = "";
      patternInput.value = "";
      flagsInput.value = "g";
      textInput.value = "";
      update();
      patternInput.focus();
    });
    update();
  };
  const initializeCidrTools = () => {
    const expandForm = getElement("cidr-expand-form");
    const expandInput = getElement("cidr-expand-input");
    const expandMode = getElement("cidr-expand-mode");
    const expandOutput = getElement("cidr-expand-output");
    const expandMessage = getElement("cidr-expand-message");
    const containsForm = getElement("cidr-contains-form");
    const containsAddress = getElement("cidr-contains-address");
    const containsNetworks = getElement("cidr-contains-networks");
    const containsOutput = getElement("cidr-contains-output");
    const containsMessage = getElement("cidr-contains-message");
    const mergeForm = getElement("cidr-merge-form");
    const mergeInput = getElement("cidr-merge-input");
    const mergeOutput = getElement("cidr-merge-output");
    const mergeMessage = getElement("cidr-merge-message");
    const expansionLimit = 4096;
    expandForm.addEventListener("submit", event => {
      event.preventDefault();
      expandOutput.value = "";
      try {
        const result = expandNetwork(expandInput.value, expansionLimit, expandMode.value === "hosts");
        expandOutput.value = result.addresses.join("\n");
        const notes = [formatNetwork(result.network) + " holds " + formatCount(result.total) + (result.isTrimmed ? " usable host" : " address") + (result.total === 1n ? "" : "es") + "."];
        if (result.network.isNormalized) notes.push("The address had host bits set, so the network was read as " + formatNetwork(result.network) + ".");
        if (result.isTruncated) notes.push("Only the first " + formatCount(expansionLimit) + " are listed to keep the page responsive.");
        showMessage(expandMessage, notes.join(" ").replace("usable hostes", "usable hosts"), result.isTruncated ? "warning" : "success");
      } catch (error) {
        showMessage(expandMessage, error.message, "error");
      }
    });
    getElement("cidr-expand-clear").addEventListener("click", () => {
      expandInput.value = "";
      expandOutput.value = "";
      showMessage(expandMessage, "");
      expandInput.focus();
    });
    containsForm.addEventListener("submit", event => {
      event.preventDefault();
      clearOutput(containsOutput);
      try {
        const result = checkContainment(containsAddress.value, containsNetworks.value);
        renderResultList(containsOutput, result.rows.map(row => [row.entry, row.detail]));
        showMessage(containsMessage, result.address + " is inside " + result.insideCount + " of " + result.rows.length + " network" + (result.rows.length === 1 ? "" : "s") + ".", result.insideCount ? "success" : "warning");
      } catch (error) {
        showMessage(containsMessage, error.message, "error");
      }
    });
    getElement("cidr-contains-clear").addEventListener("click", () => {
      containsAddress.value = "";
      containsNetworks.value = "";
      clearOutput(containsOutput);
      showMessage(containsMessage, "");
      containsAddress.focus();
    });
    mergeForm.addEventListener("submit", event => {
      event.preventDefault();
      mergeOutput.value = "";
      const result = summarizeNetworks(mergeInput.value);
      if (!result.inputCount && !result.errors.length) {
        showMessage(mergeMessage, "Enter networks, addresses or ranges, one per line.", "error");
        return;
      }
      mergeOutput.value = result.blocks.join("\n");
      const summary = result.inputCount + " entr" + (result.inputCount === 1 ? "y" : "ies") + " merged into " + result.blocks.length + " network" + (result.blocks.length === 1 ? "" : "s") + " covering " + formatCount(result.addressCount) + " address" + (result.addressCount === 1n ? "" : "es") + ".";
      showMessage(mergeMessage, result.errors.length ? summary + " Skipped " + result.errors.length + " line" + (result.errors.length === 1 ? "" : "s") + ": " + result.errors.join(" ") : summary, result.errors.length ? "warning" : "success");
    });
    getElement("cidr-merge-clear").addEventListener("click", () => {
      mergeInput.value = "";
      mergeOutput.value = "";
      showMessage(mergeMessage, "");
      mergeInput.focus();
    });
  };
  const initializePasswordChecker = () => {
    const input = getElement("password-input");
    const toggle = getElement("password-toggle");
    const meter = getElement("password-meter");
    const rating = getElement("password-rating");
    const details = getElement("password-details");
    const findings = getElement("password-findings");
    const crackTimes = getElement("password-crack-times");
    const segments = [...meter.querySelectorAll(".strength-segment")];
    const update = () => {
      const analysis = analyzePassword(input.value);
      segments.forEach((segment, index) => segment.classList.toggle("is-filled", Boolean(analysis) && index <= analysis.level));
      meter.dataset.level = analysis ? String(analysis.level) : "";
      if (!analysis) {
        rating.textContent = "Type a password to check it. It stays in this browser tab and is never saved or sent.";
        clearOutput(details);
        clearOutput(crackTimes);
        findings.replaceChildren();
        return;
      }
      rating.textContent = analysis.rating + ": about " + Math.round(analysis.estimatedBits) + " bits of entropy after pattern checks.";
      renderResultList(details, [["Length", analysis.length + " characters"], ["Character classes", analysis.classes.join(", ")], ["Character pool", analysis.poolSize + " possible characters"], ["Entropy if fully random", Math.round(analysis.naiveBits) + " bits"], ["Estimated entropy", Math.round(analysis.estimatedBits) + " bits"], ["Rating", analysis.rating]]);
      renderResultList(crackTimes, analysis.crackTimes);
      delete details.dataset.copyText;
      delete crackTimes.dataset.copyText;
      findings.replaceChildren(...analysis.findings.map(finding => createElementWithText("li", "finding is-" + finding.kind, finding.text)));
    };
    input.addEventListener("input", update);
    toggle.addEventListener("click", () => {
      const isHidden = input.type === "password";
      input.type = isHidden ? "text" : "password";
      toggle.textContent = isHidden ? "Hide" : "Show";
      toggle.setAttribute("aria-pressed", String(isHidden));
    });
    getElement("password-clear").addEventListener("click", () => {
      input.value = "";
      update();
      input.focus();
    });
    window.addEventListener("pagehide", () => {
      input.value = "";
    });
    update();
  };
  const initializeDefang = () => {
    const input = getElement("defang-input");
    const output = getElement("defang-output");
    const bracketScheme = getElement("defang-bracket-scheme");
    const message = getElement("defang-message");
    getElement("defang-run").addEventListener("click", () => {
      if (!input.value.trim()) {
        output.value = "";
        showMessage(message, "Paste URLs, domains, IP addresses or email addresses to defang.", "error");
        return;
      }
      const count = countIndicators(input.value);
      output.value = defangText(input.value, bracketScheme.checked);
      showMessage(message, count ? "Defanged " + count + " indicator" + (count === 1 ? "" : "s") + ". Safe to paste into a report, ticket or chat." : "Nothing that looks like a URL, domain, IP address or email address was found.", count ? "success" : "warning");
    });
    getElement("refang-run").addEventListener("click", () => {
      if (!input.value.trim()) {
        output.value = "";
        showMessage(message, "Paste defanged indicators to turn them back into their real form.", "error");
        return;
      }
      output.value = refangText(input.value);
      showMessage(message, output.value === input.value ? "Nothing was defanged in this text." : "Refanged. These are live indicators again: do not click or open them outside an isolated lab.", "warning");
    });
    getElement("defang-swap").addEventListener("click", () => {
      [input.value, output.value] = [output.value, input.value];
      showMessage(message, "");
    });
    getElement("defang-clear").addEventListener("click", () => {
      input.value = "";
      output.value = "";
      showMessage(message, "");
      input.focus();
    });
  };
  const initializeCvssCalculator = () => {
    const vectorInput = getElement("cvss-vector");
    const scoreElement = getElement("cvss-score");
    const severityElement = getElement("cvss-severity");
    const card = getElement("cvss-card");
    const details = getElement("cvss-details");
    const message = getElement("cvss-message");
    const selects = {};
    let metrics = cvssDefaultMetrics();
    const macroVectorLabels = ["Exploitability", "Complexity", "Vulnerable system", "Subsequent system", "Exploitation", "Security requirements"];
    const macroVectorLevels = ["High", "Medium", "Low"];
    const render = () => {
      const result = describeCvss(metrics);
      scoreElement.textContent = result.scoreText;
      severityElement.textContent = result.severity;
      card.dataset.severity = result.severity.toLowerCase();
      vectorInput.value = result.vector;
      cvssMetrics.forEach(metric => {
        selects[metric.name].value = metrics[metric.name];
      });
      renderResultList(details, [["Score", result.scoreText + " " + result.severity], ["Score type", result.nomenclature], ["Vector", result.vector], ["MacroVector", result.macroVector], ...macroVectorLabels.map((label, index) => [label, macroVectorLevels[Number(result.macroVector[index])]])]);
    };
    cvssMetricGroups.forEach(group => {
      const container = getElement("cvss-group-" + group.identifier);
      group.metrics.forEach(metric => {
        const field = document.createElement("div");
        field.className = "tool-field";
        const label = createElementWithText("label", "tool-label", metric.label + " (" + metric.name + ")");
        const select = document.createElement("select");
        select.className = "tool-select";
        select.id = "cvss-metric-" + metric.name.toLowerCase();
        label.htmlFor = select.id;
        metric.values.forEach(([value, valueLabel]) => select.append(new Option(valueLabel + " (" + value + ")", value)));
        select.addEventListener("change", () => {
          metrics[metric.name] = select.value;
          showMessage(message, "");
          render();
        });
        selects[metric.name] = select;
        field.append(label, select);
        container.append(field);
      });
    });
    const parseInput = isExplicit => {
      try {
        metrics = parseCvssVector(vectorInput.value);
        render();
        showMessage(message, isExplicit ? "Vector parsed. The form below now matches it." : "", "success");
      } catch (error) {
        showMessage(message, error.message, "error");
      }
    };
    getElement("cvss-form").addEventListener("submit", event => {
      event.preventDefault();
      parseInput(true);
    });
    vectorInput.addEventListener("change", () => parseInput(false));
    getElement("cvss-reset").addEventListener("click", () => {
      metrics = cvssDefaultMetrics();
      showMessage(message, "");
      render();
    });
    render();
  };
  initializeRecipeDecoder();
  initializeRegexTester();
  initializeCidrTools();
  initializePasswordChecker();
  initializeDefang();
  initializeCvssCalculator();
})();
