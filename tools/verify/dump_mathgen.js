/* 🔢 문항 생성기 점검 1/2 — 영역×난이도×씨앗으로 문제를 많이 만들어 JSON 으로 저장합니다.
   쓰는 법: node tools/verify/dump_mathgen.js [씨앗 수=200] [출력=/tmp/mathgen_dump.json]
   그다음 python3 -I tools/verify/check_mathgen.py /tmp/mathgen_dump.json  (문제 글을 읽고 따로 풀어 대조)
   학생 정보는 없고, 브라우저 없이 node 만 씁니다. */
const fs = require("fs"), vm = require("vm"), path = require("path");
const src = fs.readFileSync(path.resolve(__dirname, "../../shared/mathgen.js"), "utf8");
const ctx = {}; vm.createContext(ctx); vm.runInContext(src + "\n;this.MG = MG;", ctx);
const MG = ctx.MG, N = +process.argv[2] || 200, OUT = process.argv[3] || "/tmp/mathgen_dump.json";
const out = [], errs = [];
MG.T.forEach(t => [1, 2, 3].forEach(lv => { for (let s = 1; s <= N; s++) {
  try { const o = MG.make(t.id, lv, "chk" + s); out.push({id: t.id, g: t.g, lv, seed: "chk" + s, q: o.q, a: o.a, t: o.t, extra: Object.keys(o).filter(k => !["q","a","t","type","lv"].includes(k)).reduce((m,k)=>(m[k]=o[k],m),{})}); }
  catch (e) { errs.push({id: t.id, lv, seed: s, err: String(e)}); } } }));
fs.writeFileSync(OUT, JSON.stringify({items: out, errs}));
console.log("types", MG.T.length, "items", out.length, "errors", errs.length);
