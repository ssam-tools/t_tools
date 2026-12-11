/* 쌤 노트 · 나이스 '일괄 업로드 양식'(엑셀) 채우기
   나이스에서 내려받은 빈 양식(번호·학년·반이 미리 들어 있고 글 칸만 비어 있음)을 이 기기 안에서 열어
   확정한 글을 번호에 맞춰 글 칸에 넣고 새 파일로 돌려줍니다. 서식·다른 칸은 그대로 둡니다.
   파일과 글은 어디로도 보내지 않고 저장하지 않습니다.
     TTNeisFill.open(arrayBuffer)           → Promise<info>  {area, name, year, grade, cls, rows:[{r,no,has}], textCol, ...}
     TTNeisFill.fill(info, {texts:{번호:글}, hopes:{번호:희망분야}, names:{번호:이름}|null, overwrite:bool}) → Promise<Blob>   (엑셀 파일)
   area: subj(세부능력) beh(행동특성) auto(자율) club(동아리) career(진로) */
var TTNeisFill = (function(){
  "use strict";
  var NS = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
  function colIdx(ref){ var m = /^([A-Z]+)/i.exec(ref || ""), n = 0; if(!m) return -1; m[1].toUpperCase().split("").forEach(function(ch){ n = n * 26 + ch.charCodeAt(0) - 64; }); return n; }
  function dec(u8){ return new TextDecoder("utf-8").decode(u8); }
  function parse(xml){ var d = new DOMParser().parseFromString(xml, "application/xml"); if(d.getElementsByTagName("parsererror").length) throw TT.file.userErr("엑셀 양식을 읽지 못했습니다."); return d; }
  function siText(el){ var s = ""; Array.prototype.forEach.call(el.getElementsByTagName("t"), function(t){ s += t.textContent; }); return s; }
  function cellText(c, ss){
    var t = c.getAttribute("t"), v = c.getElementsByTagName("v")[0];
    if(t === "s") return v ? (ss[+v.textContent] || "") : "";
    if(t === "inlineStr"){ var is = c.getElementsByTagName("is")[0]; return is ? siText(is) : ""; }
    return v ? v.textContent : "";
  }
  function clean(v){ return String(v == null ? "" : v).replace(/\s+/g, " ").trim(); }

  async function open(buf){
    var files = await TT.file.unzip(buf);
    var sheet = files.filter(function(f){ return /^xl\/worksheets\/[^\/]+\.xml$/.test(f.name); })
      .sort(function(a, b){ return (parseInt(a.name.replace(/\D/g, ""), 10) || 0) - (parseInt(b.name.replace(/\D/g, ""), 10) || 0); })[0];
    if(!sheet) throw TT.file.userErr("엑셀 파일에서 표를 찾지 못했습니다. 나이스에서 내려받은 일괄 업로드 양식인지 확인해 주세요.");
    var ssf = files.filter(function(f){ return f.name === "xl/sharedStrings.xml"; })[0], ss = [];
    if(ssf) Array.prototype.forEach.call(parse(dec(ssf.data)).getElementsByTagName("si"), function(si){ ss.push(siText(si)); });
    var doc = parse(dec(sheet.data)), rows = doc.getElementsByTagName("row"), head = {}, hrow = null, i;
    for(i = 0; i < rows.length && !hrow; i++){
      var cs = rows[i].getElementsByTagName("c"), hit = 0;
      Array.prototype.forEach.call(cs, function(c){ if(/^(성\s*명|번호|반\/번호|학년)$/.test(clean(cellText(c, ss)))) hit++; });
      if(hit >= 2) hrow = rows[i];
    }
    if(!hrow) throw TT.file.userErr("머리글(번호·성명 …)을 찾지 못했습니다. 나이스 [양식 내려받기] 파일을 그대로 올려 주세요.");
    Array.prototype.forEach.call(hrow.getElementsByTagName("c"), function(c){ var t = clean(cellText(c, ss)); if(t) head[colIdx(c.getAttribute("r"))] = t; });
    var cols = {}; Object.keys(head).forEach(function(k){ var h = head[k];
      if(/^반\/번호$/.test(h)) cols.cn = +k; else if(/^번호$/.test(h)) cols.no = +k; else if(/^학년도$/.test(h)) cols.year = +k;
      else if(/^학년$/.test(h)) cols.grade = +k; else if(/^반$/.test(h)) cols.cls = +k; else if(/^성\s*명$/.test(h)) cols.name = +k;
      else if(/희망\s*분야/.test(h)) cols.hope = +k; else if(/^영역\s*구분$/.test(h)) cols.kind = +k;
      else if(cols.text == null && /특기\s*사항|종합\s*의견|세부\s*능력/.test(h)) cols.text = +k; });
    if(cols.text == null) throw TT.file.userErr("글을 넣을 칸(특기사항·종합의견)을 찾지 못했습니다.");
    if(cols.no == null && cols.cn == null) throw TT.file.userErr("번호 칸을 찾지 못했습니다.");
    var hr = +hrow.getAttribute("r"), data = [], grade = "", cls = "", year = "", kindTxt = "";
    for(i = 0; i < rows.length; i++){
      var r = +rows[i].getAttribute("r"); if(r <= hr) continue;
      var v = {}; Array.prototype.forEach.call(rows[i].getElementsByTagName("c"), function(c){ v[colIdx(c.getAttribute("r"))] = clean(cellText(c, ss)); });
      var no = cols.no != null ? v[cols.no] : (v[cols.cn] || "").split("/").pop();
      if(!/^\d+$/.test(no || "")) continue;
      if(!grade && cols.grade != null) grade = v[cols.grade] || "";
      if(!cls) cls = cols.cls != null ? (v[cols.cls] || "") : cols.cn != null ? (v[cols.cn] || "").split("/")[0] : "";
      if(!year && cols.year != null) year = v[cols.year] || "";
      if(!kindTxt && cols.kind != null) kindTxt = v[cols.kind] || "";
      data.push({r: r, no: +no, has: !!clean(v[cols.text]), hasHope: cols.hope != null && !!clean(v[cols.hope])});
    }
    var all = Object.keys(head).map(function(k){ return head[k]; }).join(" ") + " " + kindTxt;
    var area = /행동\s*특성|종합\s*의견/.test(all) ? "beh" : /자율/.test(all) ? "auto" : /동아리/.test(all) ? "club" : /진로|희망\s*분야/.test(all) ? "career" : /세부\s*능력|과목/.test(all) ? "subj" : "";
    return {files: files, sheetName: sheet.name, doc: doc, cols: cols, area: area, year: year, grade: grade, cls: cls, rows: data, head: head, textHead: head[cols.text]};
  }

  function setCell(doc, rowEl, r, col, text){
    var ref = colName(col) + r, cells = rowEl.getElementsByTagName("c"), c = null, after = null, k;
    for(k = 0; k < cells.length; k++){ var ci = colIdx(cells[k].getAttribute("r")); if(ci === col){ c = cells[k]; break; } if(ci < col) after = cells[k]; }
    if(!c){
      c = doc.createElementNS(NS, "c"); c.setAttribute("r", ref);
      var sib = null; for(k = 0; k < cells.length; k++) if(colIdx(cells[k].getAttribute("r")) > col){ sib = cells[k]; break; }
      rowEl.insertBefore(c, sib);
      if(after && after.getAttribute("s")) c.setAttribute("s", after.getAttribute("s"));
    }
    while(c.firstChild) c.removeChild(c.firstChild);
    c.setAttribute("t", "inlineStr");
    var is = doc.createElementNS(NS, "is"), t = doc.createElementNS(NS, "t");
    t.setAttributeNS("http://www.w3.org/XML/1998/namespace", "xml:space", "preserve");
    t.textContent = String(text).replace(/\r\n?/g, "\n"); is.appendChild(t); c.appendChild(is);
  }
  function colName(n){ var s = ""; while(n > 0){ var m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; }

  async function fill(info, o){
    o = o || {}; var texts = o.texts || {}, names = o.names || null, hopes = o.hopes || {}, done = 0;
    var rowEls = {}; Array.prototype.forEach.call(info.doc.getElementsByTagName("row"), function(r){ rowEls[r.getAttribute("r")] = r; });
    info.rows.forEach(function(x){
      var el = rowEls[String(x.r)]; if(!el) return;
      var hp = hopes[x.no]; if(hp && info.cols.hope != null && (!x.hasHope || o.overwrite)) setCell(info.doc, el, x.r, info.cols.hope, hp);   // 진로 희망분야
      var t = texts[x.no]; if(t == null || t === "") return;
      if(x.has && !o.overwrite) return;
      setCell(info.doc, el, x.r, info.cols.text, t); done++;
      if(names && info.cols.name != null && names[x.no]) setCell(info.doc, el, x.r, info.cols.name, names[x.no]);
    });
    var xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' + new XMLSerializer().serializeToString(info.doc).replace(/^<\?xml[^>]*\?>\s*/, "");
    var enc = new TextEncoder(), out = info.files.map(function(f){ return f.name === info.sheetName ? {name: f.name, data: enc.encode(xml)} : f; });
    var blob = TT.file.zip(out);
    return new Blob([blob], {type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"});
  }
  return {open: open, fill: fill};
})();
