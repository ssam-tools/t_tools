/* 🧩 놀이터 학습지 점검 1/2 — 학습지 종류(K.PRINT.kinds)마다 학년×난이도×씨앗으로 문제를 만들어 JSON 으로 저장합니다.
   쓰는 법: node tools/verify/dump_play.js [종류당 씨앗 수=20] [출력=/tmp/play_dump.json] [종류 쉼표목록(생략=전부)]
   그다음 python3 -I tools/verify/check_play.py /tmp/play_dump.json
   playwright 필요. 방탈출 퍼즐(sudoku·ken·nono)은 apps/play/verify/ 쪽. */
const path = require("path"), fs = require("fs");
const {chromium} = require("playwright");
const N = +process.argv[2] || 20, OUT = process.argv[3] || "/tmp/play_dump.json", ONLY = process.argv[4] ? process.argv[4].split(",") : null;
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  p.on("pageerror", e => console.log("PAGEERR", e.message));
  await p.goto("file://" + path.resolve(__dirname, "../../apps/play/index.html"));
  await p.waitForFunction(() => window.K && K.PRINT && K.PRINT.kinds && K.PRINT.kinds.prob);
  const kinds = await p.evaluate(() => Object.keys(K.PRINT.kinds));
  const out = [], errs = [];
  for (const k of kinds) {
    if (ONLY && !ONLY.includes(k)) continue;
    const r = await p.evaluate(([k, N]) => {
      const kd = K.PRINT.kinds[k], res = [], er = [];
      if (!kd.make || !kd.grade && false) return {res, er};
      const grades = kd.grade ? (kd.grades || [0, 1, 2, 3]) : [0];
      const strip = (v, d) => { if (d > 6) return null; if (typeof v === "function") return undefined; if (Array.isArray(v)) return v.map(x => strip(x, d + 1)); if (v && typeof v === "object") { const o = {}; for (const q in v) { const s = strip(v[q], d + 1); if (s !== undefined) o[q] = s; } return o; } return v; };
      for (const g of grades) for (let lv = 1; lv <= 5; lv++) {
        const used = {};
        for (let s = 1; s <= N; s++) {
          K.setSeed(K.mkrng(s * 7919 + lv * 131 + g * 17 + 5));
          try { const P = kd.make(lv, used, g, true); if (P) { const o = strip(P, 0); o._k = k;
            if (typeof P.lab === "function") { o._lab = [1,2,3,4,5,6,7,8,9].map(P.lab); o._ans = [1,2,3,4,5,6,7,8,9].map(P.ans); }
            if (typeof P.str === "function") o._str = P.val.map(r => r.map(v => P.str(v))); o._g = g; o._lv = lv; o._s = s; try { o._ansCap = kd.ansCap ? kd.ansCap(P) : null; o._foot = typeof kd.foot === "function" ? String(kd.foot(P)).replace(/<[^>]*>/g, "|") : null; } catch (e) {} res.push(o); } else er.push({k, g, lv, s, err: "null"}); }
          catch (e) { er.push({k, g, lv, s, err: String(e)}); }
          finally { K.setSeed(null); }
        }
      }
      return {res, er};
    }, [k, N]);
    out.push(...r.res); errs.push(...r.er);
    console.log(k, r.res.length, "문제,", r.er.length, "빈/오류");
  }
  fs.writeFileSync(OUT, JSON.stringify({items: out, errs}));
  await b.close();
})();
