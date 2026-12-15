(() => {
  "use strict";
  const textEncoder = new TextEncoder();
  const crcTable = (() => {
    const table = new Uint32Array(256);
    for (let index = 0; index < 256; index++) {
      let value = index;
      for (let bit = 0; bit < 8; bit++) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
      table[index] = value >>> 0;
    }
    return table;
  })();
  const computeCrc32 = bytes => {
    let crc = 0xffffffff;
    for (let index = 0; index < bytes.length; index++) crc = crcTable[(crc ^ bytes[index]) & 0xff] ^ (crc >>> 8);
    return (crc ^ 0xffffffff) >>> 0;
  };
  const toDosDateTime = date => ({ time: (date.getHours() << 11) | (date.getMinutes() << 5) | Math.floor(date.getSeconds() / 2), date: ((date.getFullYear() - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate() });
  const buildZip = (files, modifiedAt = new Date()) => {
    const { time, date } = toDosDateTime(modifiedAt);
    const localParts = [];
    const centralParts = [];
    let offset = 0;
    files.forEach(file => {
      const nameBytes = textEncoder.encode(file.name);
      const dataBytes = typeof file.content === "string" ? textEncoder.encode(file.content) : file.content;
      const crc = computeCrc32(dataBytes);
      const localHeader = new DataView(new ArrayBuffer(30));
      localHeader.setUint32(0, 0x04034b50, true);
      localHeader.setUint16(4, 20, true);
      localHeader.setUint16(6, 0x0800, true);
      localHeader.setUint16(8, 0, true);
      localHeader.setUint16(10, time, true);
      localHeader.setUint16(12, date, true);
      localHeader.setUint32(14, crc, true);
      localHeader.setUint32(18, dataBytes.length, true);
      localHeader.setUint32(22, dataBytes.length, true);
      localHeader.setUint16(26, nameBytes.length, true);
      localHeader.setUint16(28, 0, true);
      const centralHeader = new DataView(new ArrayBuffer(46));
      centralHeader.setUint32(0, 0x02014b50, true);
      centralHeader.setUint16(4, 20, true);
      centralHeader.setUint16(6, 20, true);
      centralHeader.setUint16(8, 0x0800, true);
      centralHeader.setUint16(10, 0, true);
      centralHeader.setUint16(12, time, true);
      centralHeader.setUint16(14, date, true);
      centralHeader.setUint32(16, crc, true);
      centralHeader.setUint32(20, dataBytes.length, true);
      centralHeader.setUint32(24, dataBytes.length, true);
      centralHeader.setUint16(28, nameBytes.length, true);
      centralHeader.setUint32(42, offset, true);
      localParts.push(new Uint8Array(localHeader.buffer), nameBytes, dataBytes);
      centralParts.push(new Uint8Array(centralHeader.buffer), nameBytes);
      offset += 30 + nameBytes.length + dataBytes.length;
    });
    const centralSize = centralParts.reduce((sum, part) => sum + part.length, 0);
    const endRecord = new DataView(new ArrayBuffer(22));
    endRecord.setUint32(0, 0x06054b50, true);
    endRecord.setUint16(8, files.length, true);
    endRecord.setUint16(10, files.length, true);
    endRecord.setUint32(12, centralSize, true);
    endRecord.setUint32(16, offset, true);
    const parts = [...localParts, ...centralParts, new Uint8Array(endRecord.buffer)];
    const output = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
    let position = 0;
    parts.forEach(part => {
      output.set(part, position);
      position += part.length;
    });
    return output;
  };
  const escapeXml = value => String(value).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f￾￿]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const columnName = index => {
    let name = "";
    let number = index + 1;
    while (number > 0) {
      const remainder = (number - 1) % 26;
      name = String.fromCharCode(65 + remainder) + name;
      number = Math.floor((number - 1) / 26);
    }
    return name;
  };
  const cleanSheetName = (name, index) => (String(name || "Sheet " + (index + 1)).replace(/[\\/?*[\]:]/g, " ").trim() || "Sheet " + (index + 1)).slice(0, 31);
  const buildCell = (value, reference, styleIndex) => {
    if (typeof value === "number" && Number.isFinite(value)) return "<c r=\"" + reference + "\" s=\"" + styleIndex + "\"><v>" + value + "</v></c>";
    const text = value === undefined || value === null ? "" : String(value);
    if (!text) return "<c r=\"" + reference + "\" s=\"" + styleIndex + "\"/>";
    return "<c r=\"" + reference + "\" s=\"" + styleIndex + "\" t=\"inlineStr\"><is><t xml:space=\"preserve\">" + escapeXml(text) + "</t></is></c>";
  };
  const buildSheet = sheet => {
    const rows = sheet.rows || [];
    const columnCount = Math.max(1, ...rows.map(row => row.length));
    const widths = sheet.columnWidths || [];
    const columns = Array.from({ length: columnCount }, (unused, index) => "<col min=\"" + (index + 1) + "\" max=\"" + (index + 1) + "\" width=\"" + (widths[index] || 16) + "\" customWidth=\"1\"/>").join("");
    const rowsXml = rows.map((row, rowIndex) => "<row r=\"" + (rowIndex + 1) + "\">" + row.map((value, columnIndex) => buildCell(value, columnName(columnIndex) + (rowIndex + 1), rowIndex === 0 && sheet.hasHeader ? 1 : 2)).join("") + "</row>").join("");
    const lastCell = columnName(columnCount - 1) + Math.max(1, rows.length);
    const view = sheet.hasHeader ? "<sheetViews><sheetView workbookViewId=\"0\"><pane ySplit=\"1\" topLeftCell=\"A2\" activePane=\"bottomLeft\" state=\"frozen\"/></sheetView></sheetViews>" : "<sheetViews><sheetView workbookViewId=\"0\"/></sheetViews>";
    const filter = sheet.hasHeader && rows.length > 1 ? "<autoFilter ref=\"A1:" + lastCell + "\"/>" : "";
    return "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?><worksheet xmlns=\"http://schemas.openxmlformats.org/spreadsheetml/2006/main\" xmlns:r=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships\"><dimension ref=\"A1:" + lastCell + "\"/>" + view + "<sheetFormatPr defaultRowHeight=\"15\"/><cols>" + columns + "</cols><sheetData>" + rowsXml + "</sheetData>" + filter + "</worksheet>";
  };
  const stylesXml = "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?><styleSheet xmlns=\"http://schemas.openxmlformats.org/spreadsheetml/2006/main\"><fonts count=\"2\"><font><sz val=\"11\"/><name val=\"Calibri\"/><family val=\"2\"/></font><font><b/><sz val=\"11\"/><color rgb=\"FFFFFFFF\"/><name val=\"Calibri\"/><family val=\"2\"/></font></fonts><fills count=\"3\"><fill><patternFill patternType=\"none\"/></fill><fill><patternFill patternType=\"gray125\"/></fill><fill><patternFill patternType=\"solid\"><fgColor rgb=\"FF1F4E79\"/><bgColor indexed=\"64\"/></patternFill></fill></fills><borders count=\"2\"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style=\"thin\"><color rgb=\"FFBFBFBF\"/></left><right style=\"thin\"><color rgb=\"FFBFBFBF\"/></right><top style=\"thin\"><color rgb=\"FFBFBFBF\"/></top><bottom style=\"thin\"><color rgb=\"FFBFBFBF\"/></bottom><diagonal/></border></borders><cellStyleXfs count=\"1\"><xf numFmtId=\"0\" fontId=\"0\" fillId=\"0\" borderId=\"0\"/></cellStyleXfs><cellXfs count=\"3\"><xf numFmtId=\"0\" fontId=\"0\" fillId=\"0\" borderId=\"0\" xfId=\"0\"/><xf numFmtId=\"0\" fontId=\"1\" fillId=\"2\" borderId=\"1\" xfId=\"0\" applyFont=\"1\" applyFill=\"1\" applyBorder=\"1\" applyAlignment=\"1\"><alignment vertical=\"center\" wrapText=\"1\"/></xf><xf numFmtId=\"0\" fontId=\"0\" fillId=\"0\" borderId=\"1\" xfId=\"0\" applyBorder=\"1\" applyAlignment=\"1\"><alignment vertical=\"top\" wrapText=\"1\"/></xf></cellXfs><cellStyles count=\"1\"><cellStyle name=\"Normal\" xfId=\"0\" builtinId=\"0\"/></cellStyles></styleSheet>";
  const build = ({ sheets, title = "", modifiedAt = new Date() }) => {
    const names = [];
    sheets.forEach((sheet, index) => {
      let name = cleanSheetName(sheet.name, index);
      let suffix = 2;
      while (names.some(existing => existing.toLowerCase() === name.toLowerCase())) name = cleanSheetName(sheet.name, index).slice(0, 28) + " " + suffix++;
      names.push(name);
    });
    const stamp = modifiedAt.toISOString().replace(/\.\d+Z$/, "Z");
    const files = [
      { name: "[Content_Types].xml", content: "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?><Types xmlns=\"http://schemas.openxmlformats.org/package/2006/content-types\"><Default Extension=\"rels\" ContentType=\"application/vnd.openxmlformats-package.relationships+xml\"/><Default Extension=\"xml\" ContentType=\"application/xml\"/><Override PartName=\"/xl/workbook.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml\"/><Override PartName=\"/xl/styles.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml\"/>" + names.map((unused, index) => "<Override PartName=\"/xl/worksheets/sheet" + (index + 1) + ".xml\" ContentType=\"application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml\"/>").join("") + "<Override PartName=\"/docProps/core.xml\" ContentType=\"application/vnd.openxmlformats-package.core-properties+xml\"/><Override PartName=\"/docProps/app.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.extended-properties+xml\"/></Types>" },
      { name: "_rels/.rels", content: "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?><Relationships xmlns=\"http://schemas.openxmlformats.org/package/2006/relationships\"><Relationship Id=\"rId1\" Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument\" Target=\"xl/workbook.xml\"/><Relationship Id=\"rId2\" Type=\"http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties\" Target=\"docProps/core.xml\"/><Relationship Id=\"rId3\" Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties\" Target=\"docProps/app.xml\"/></Relationships>" },
      { name: "docProps/core.xml", content: "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?><cp:coreProperties xmlns:cp=\"http://schemas.openxmlformats.org/package/2006/metadata/core-properties\" xmlns:dc=\"http://purl.org/dc/elements/1.1/\" xmlns:dcterms=\"http://purl.org/dc/terms/\" xmlns:xsi=\"http://www.w3.org/2001/XMLSchema-instance\"><dc:title>" + escapeXml(title) + "</dc:title><dc:creator>Cyber Epistemology</dc:creator><dcterms:created xsi:type=\"dcterms:W3CDTF\">" + stamp + "</dcterms:created><dcterms:modified xsi:type=\"dcterms:W3CDTF\">" + stamp + "</dcterms:modified></cp:coreProperties>" },
      { name: "docProps/app.xml", content: "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?><Properties xmlns=\"http://schemas.openxmlformats.org/officeDocument/2006/extended-properties\"><Application>Cyber Epistemology</Application></Properties>" },
      { name: "xl/workbook.xml", content: "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?><workbook xmlns=\"http://schemas.openxmlformats.org/spreadsheetml/2006/main\" xmlns:r=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships\"><sheets>" + names.map((name, index) => "<sheet name=\"" + escapeXml(name) + "\" sheetId=\"" + (index + 1) + "\" r:id=\"rId" + (index + 1) + "\"/>").join("") + "</sheets></workbook>" },
      { name: "xl/_rels/workbook.xml.rels", content: "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?><Relationships xmlns=\"http://schemas.openxmlformats.org/package/2006/relationships\">" + names.map((unused, index) => "<Relationship Id=\"rId" + (index + 1) + "\" Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet\" Target=\"worksheets/sheet" + (index + 1) + ".xml\"/>").join("") + "<Relationship Id=\"rId" + (names.length + 1) + "\" Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles\" Target=\"styles.xml\"/></Relationships>" },
      { name: "xl/styles.xml", content: stylesXml },
      ...sheets.map((sheet, index) => ({ name: "xl/worksheets/sheet" + (index + 1) + ".xml", content: buildSheet(sheet) }))
    ];
    return buildZip(files, modifiedAt);
  };
  const mimeType = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
  globalThis.excelWorkbook = Object.freeze({ build, buildZip, computeCrc32, columnName, escapeXml, mimeType });
})();
