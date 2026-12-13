/* 🔐 방탈출 점검 1/2 — 브라우저로 방탈출을 많이 만들어 퍼즐·열쇠를 JSON 으로 저장해요.
   쓰는 법: node apps/play/verify/dump_escape.js [세트 수=3] [출력=/tmp/escape_dump.json]
   그다음 python3 apps/play/verify/check_escape.py /tmp/escape_dump.json  (퍼즐을 처음부터 다시 풀어 대조)
   playwright 가 필요해요(이미 설치된 환경에서만). 학생 정보는 없어요. */
const path = require("path"), fs = require("fs");
const {chromium} = require("playwright");
const N = +process.argv[2] || 3, OUT = process.argv[3] || "/tmp/escape_dump.json";
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  p.on("pageerror", e => { console.log("PAGEERR", e.message); });
  await p.goto("file://" + path.resolve(__dirname, "../index.html"));
  await p.waitForFunction(() => window.K && K.PRINT && K.PRINT.escape);
  const data = await p.evaluate(N => {
    const out = [];
    for(const g of [0, 1, 2, 3, "mix"]) for(let ramp = 0; ramp < 4; ramp++) for(let s = 1; s <= N; s++){
      for(const [vi, kinds, extra] of [[0, null, {}], [1, ["kakuro", "maze", "nono", "sudoku", "magic", "crypt"], {}], [2, null, {last: true, hints: true, theme: 1}], [3, ["maze", "nono", "kakuro", "ken", "pyramid", "sudoku"], {last: true, hints: true, theme: 2}]]){
      const seed = 100 * s + ramp * 7 + 13 + vi * 5000, r = K.PRINT.escape.make(Object.assign({grade: g, ramp, groups: 1, ans: true, credit: false, seed, kinds: kinds || undefined}, extra));
      r.sets[0].S.answers.forEach((a, i) => {
        const m = a.meta, P = m.P, o = {grade: g, ramp, seed, slot: i, kind: m.kind, lv: m.lv, g: m.g, d: m.d, at: m.at, code: r.code, setId: seed + "/" + vi, rules: r.sets[0].S.rules, keys: r.sets[0].S.keys, hints: m.hints};
        if(m.kind === "sudoku" || m.kind === "ken"){ o.n = P.n; o.puz = P.puz; o.sol = P.sol; o.box = P.box; o.cages = P.cages && P.cages.map(c => ({cells: c.cells, op: c.op, t: c.t, tv: c.tv})); }
        if(m.kind === "magic"){ o.sq = P.sq; o.given = P.given; o.list = !!P.list; o.labels = [1,2,3,4,5,6,7,8,9].map(k => P.ans(k)); }
        if(m.kind === "crypt"){ o.op = P.op; o.ws = P.ws; o.res = P.res; o.map = P.map; o.hints_given = P.hints; }
        if(m.kind === "pyramid"){ o.n = P.n; o.val = P.val; o.given = P.given; }
        if(m.kind === "kakuro"){ o.n = P.n; o.sol = P.sol; o.rs = P.rs; o.cs = P.cs; o.fix = P.fix; o.D = P.D; }
        if(m.kind === "maze"){ o.w = P.w; o.h = P.h; o.path = P.path; o.on = Object.keys(P.on).map(Number); }
        if(m.kind === "nono"){ o.n = P.n; o.sol = P.sol; o.rows = P.rows; o.cols = P.cols; }
        out.push(o);
      });
      }
    }
    return out;
  }, N);
  fs.writeFileSync(OUT, JSON.stringify(data));
  console.log("퍼즐", data.length, "개 →", OUT);
  await b.close();
})();
