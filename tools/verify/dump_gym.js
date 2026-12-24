/* 🏋️ 공부 Gym 수학 생성기 점검 1/2 — 난수를 고정해 모든 유형에서 문제를 많이 만들어 JSON 으로 저장합니다.
   쓰는 법: node tools/verify/dump_gym.js [유형당 문제 수=150] [출력=/tmp/gym_dump.json]
   그다음 python3 -I tools/verify/check_gym.py /tmp/gym_dump.json */
const fs = require("fs"), vm = require("vm"), path = require("path");
const N = +process.argv[2] || 150, OUT = process.argv[3] || "/tmp/gym_dump.json";
let seed = 12345; const ctx = {Math: Object.create(Math), console};
ctx.Math.random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
vm.createContext(ctx);
["math.js", "math2.js", "math3.js", "math4.js", "math5.js"].forEach(f => vm.runInContext(fs.readFileSync(path.resolve(__dirname, "../../apps/gym", f), "utf8") + "\n;this.GYM_MATH = GYM_MATH;", ctx));
const G = ctx.GYM_MATH, out = [], errs = [];
G.genTags.forEach(tag => { for (let lv = 0; lv <= 2; lv++) for (let i = 0; i < N; i++) {
  try { const o = G.gen(lv, tag); out.push({tag, lv, q: o.q, n: o.n, fr: o.fr, c: o.c, a: o.a, ox: o.ox, e: o.e, u: o.u, ask: o.ask}); }
  catch (e) { errs.push({tag, lv, err: String(e)}); } } });
fs.writeFileSync(OUT, JSON.stringify({items: out, errs, concept: G.concept, deep: G.deep}));
console.log("tags", G.genTags.length, "items", out.length, "errors", errs.length, "concept", G.concept.length, "deep", G.deep.length);
