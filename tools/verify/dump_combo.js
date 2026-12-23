/* 🧩 종합형 문항 점검 1/2 — 틀 × 씨앗으로 문제를 많이 만들어 JSON 으로 저장합니다.
   쓰는 법: node tools/verify/dump_combo.js [씨앗 수=300] [출력=/tmp/combo_dump.json]
   그다음 python3 -I tools/verify/check_combo.py /tmp/combo_dump.json  (문제 글만 읽고 따로 풀어 대조) */
const fs = require("fs"), vm = require("vm"), path = require("path");
const ctx = {}; vm.createContext(ctx);
["mathgen.js", "mathgen_combo.js"].forEach(f => vm.runInContext(fs.readFileSync(path.resolve(__dirname, "../../shared/" + f), "utf8"), ctx));
vm.runInContext("this.MC = MC;", ctx);
const MC = ctx.MC, N = +process.argv[2] || 300, OUT = process.argv[3] || "/tmp/combo_dump.json";
const items = [], errs = [];
MC.T.forEach(t => { for (let s = 1; s <= N; s++) {
  try { const o = MC.make(t.id, "chk" + s), o2 = MC.make(t.id, "chk" + s);
    if (JSON.stringify(o) !== JSON.stringify(o2)) errs.push({id: t.id, seed: s, err: "같은 씨앗인데 다른 문제"});
    items.push({id: t.id, g: t.g, lv: t.lv, un: t.un, seed: "chk" + s, q: o.q, a: o.a || "", t: o.t || "", s: o.s || "", h: o.h || [], w: o.w || "", wa: o.wa || "", parts: (o.parts || []).map(p => ({q: p.q, a: p.a, t: p.t, s: p.s}))}); }
  catch (e) { errs.push({id: t.id, seed: s, err: String(e)}); } } });
const units = {}; [1, 2, 3].forEach(g => units[g] = ctx.MG.units(g).map(u => u.k));
fs.writeFileSync(OUT, JSON.stringify({items, errs, units}));
console.log("templates", MC.T.length, "items", items.length, "errors", errs.length);
