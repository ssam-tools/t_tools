/* 🧪 수학 실험실 점검 1/2 — apps/mlab 의 실험 20개를 브라우저에서 움직여 화면에 나온 수·글·그림 값을 JSON 으로 저장합니다.
   쓰는 법: node tools/verify/dump_lab.js [출력=/tmp/lab_dump.json]   그다음 python3 -I tools/verify/check_lab.py /tmp/lab_dump.json
   playwright 필요. 학생 정보 없음(예시 자료만). */
const path = require("path"), fs = require("fs");
const {chromium} = require("playwright");
const OUT = process.argv[2] || "/tmp/lab_dump.json";
(async () => {
  const b = await chromium.launch(), p = await b.newPage({viewport: {width: 1200, height: 800}});
  const errs = []; p.on("pageerror", e => errs.push(e.message));
  await p.goto("file://" + path.resolve(__dirname, "../../apps/mlab/index.html"));
  await p.waitForFunction(() => window.TT_LAB);
  const mount = id => p.evaluate(id => { const h = document.getElementById("host"); TT_LAB.mount(h, id); }, id);
  const txt = sel => p.evaluate(sel => { const e = document.querySelector(sel); return e ? e.innerText : null; }, "#host " + sel);
  const setv = (id, v) => p.evaluate(([id, v]) => { const e = document.querySelector("#host #" + id); e.value = String(v); e.dispatchEvent(new Event("input", {bubbles: true})); }, [id, v]);
  const click = sel => p.evaluate(sel => { document.querySelector("#host " + sel).click(); }, sel);
  const out = {errs, list: await p.evaluate(() => TT_LAB.list), obs: {}};
  const O = out.obs;
  // ---- sieve
  await mount("sieve"); O.sieve = [];
  for (const seq of [[], ["1"], ["1", "2"], ["1", "2", "3", "5", "7"], ["1", "2", "3", "5"]]) {
    await click('[data-p="0"]'); for (const q of seq) await click('[data-p="' + q + '"]');
    O.sieve.push({seq, say: await txt("#lsSay"), left: await p.evaluate(() => [...document.querySelectorAll("#host #lsG button")].filter(b => !b.classList.contains("x") && +b.dataset.n > 1).map(b => +b.dataset.n))});
  }
  // ---- pyth
  await mount("pyth"); O.pyth = [];
  for (let a = 1; a <= 9; a++) for (let bb = 1; bb <= 9; bb++) for (const r of [true, false]) {
    await p.evaluate(r => { const c = document.querySelector("#host #lpr"); c.checked = r; }, r);
    await setv("lpa", a); await setv("lpb", bb);
    O.pyth.push({a, b: bb, right: r, say: await txt("#lpSay"), labs: await p.evaluate(() => [...document.querySelectorAll("#host #lpS text")].map(t => t.textContent))});
  }
  // ---- qe
  await mount("qe"); O.qe_sq = [];
  for (const bb of [2, 4, 6, 8, 10, 12]) for (const k of [0, 1, 3, 5, 8, 12, 16, 21, 27, 33, 39, 45, 52, 60]) for (const f of [false, true]) {
    await p.evaluate(f => { document.querySelector("#host #lqf").checked = f; }, f);
    await setv("lqb", bb); await setv("lqk", k);
    O.qe_sq.push({b: bb, k, f, say: await txt("#lqSay")});
  }
  await click('[data-t="gr"]'); O.qe_gr = [];
  for (const a of [-3, -2.5, -2, -1.5, -1, -0.5, 0, 0.5, 1, 1.5, 2, 3]) for (const bb of [-10, -6, -4, -2, 0, 1, 3, 4, 6, 10]) for (const c of [-10, -5, -3, -1, 0, 2, 4, 8, 10]) {
    await setv("lga", a); await setv("lgb", bb); await setv("lgc", c);
    O.qe_gr.push({a, b: bb, c, say: await txt("#lgSay"), labs: await p.evaluate(() => ["lgav", "lgbv", "lgcv"].map(i => document.querySelector("#host #" + i).textContent))});
  }
  // ---- prob
  await mount("prob"); O.prob = [];
  for (const kind of ["dice", "coin"]) { await click('[data-k="' + kind + '"]');
    for (const n of ["1", "10", "100", "1000", "0"]) { await click('[data-n="' + n + '"]'); O.prob.push({kind, n, say: await txt("#lrSay"), bars: await p.evaluate(() => [...document.querySelectorAll("#host #lrS rect")].map(r => +r.getAttribute("height"))), texts: await p.evaluate(() => [...document.querySelectorAll("#host #lrS text")].map(t => t.textContent))}); } }
  // ---- scatter
  await mount("scatter"); O.scatter = [];
  for (const s of ["1", "2", "3"]) { await click('[data-s="' + s + '"]'); O.scatter.push({s, data: await p.evaluate(() => document.querySelector("#host #lcT").value), say: await txt("#lcSay")}); }
  for (const data of ["1 1\n2 2\n3 3", "1 5\n2 5\n3 5", "1 1", "1 1\n2 1\n3 2\n4 1\n5 2\n6 3", "1 3\n2 4\n3 1\n4 5\n5 2\n6 6\n7 3"]) {
    await p.evaluate(d => { const t = document.querySelector("#host #lcT"); t.value = d; t.dispatchEvent(new Event("input", {bubbles: true})); }, data);
    O.scatter.push({s: "custom", data, say: await txt("#lcSay")});
  }
  // ---- graph
  await mount("graph"); O.graph = [];
  const ex = ["2x + 1", "x^2 - 3", "-x^2", "2^-1", "1/x", "sqrt(x)", "abs(x-2)", "(x+1)(x-1)", "3x^2+2x", "2^3^2", "sin(x)", "cos(2x)", "tan(x)", "x^3", "2x(x-1)", "pi x", "−x² + 3", "1/(x-1)", "sqrt(16-x^2)", "x^2+y", "2*x÷4", "(x-2)^2+1", "10/x+x", "x^0.5", "5", "-x", "--x", "2^x", "x^2+2x+1", "x^2-2x-3", "x+x+x", "2x+1+3", "x*x*x", "x^3-x^2+x", "1+x+x^2", "2x*3x", "x-1-1", "x^2/2+x/2+1", "1/x^2", "(x-1)(x+2)(x-3)", "2^2^2"];
  for (const e of ex) {
    await p.evaluate(e => { for (const [i, v] of [["lg0", e], ["lg1", ""], ["lg2", ""]]) { const t = document.querySelector("#host #" + i); t.value = v; t.dispatchEvent(new Event("input", {bubbles: true})); } }, e);
    O.graph.push({e, say: await txt("#lgSay"), pts: await p.evaluate(() => [...document.querySelectorAll("#host #lgP polyline")].map(pl => pl.getAttribute("points")))});
  }
  // 확대·축소
  await p.evaluate(() => { const t = document.querySelector("#host #lg0"); t.value = "tan(x)"; t.dispatchEvent(new Event("input", {bubbles: true})); });
  O.graph_tan = {};
  for (const z of ["2", "2", "0.5", "0.5", "0.5"]) { await click('[data-z="' + z + '"]'); O.graph_tan[z + "_" + Math.random()] = {vb: await p.evaluate(() => document.querySelector("#host #lgP").getAttribute("viewBox")), pts: await p.evaluate(() => [...document.querySelectorAll("#host #lgP polyline")].map(pl => pl.getAttribute("points")))}; }
  // ---- balance
  await mount("balance"); O.balance = [];
  for (let i = 0; i < 12; i++) {
    await click('[data-a="new"]'); const rec = {start: await txt("#lbSay"), steps: []};
    const n0 = await p.evaluate(() => document.querySelectorAll("#host #lbS circle").length);
    for (const a of ["m1", "m1", "m1", "m1", "m1", "m1", "div"]) { await click('[data-a="' + a + '"]'); rec.steps.push({a, say: await txt("#lbSay")}); }
    O.balance.push(rec);
  }
  // ---- invprop
  await mount("invprop"); O.invprop = [];
  for (const kind of ["dir", "inv"]) { await click('[data-k="' + kind + '"]');
    for (const a of [-6, -3, -1, 0, 1, 2, 5, 6]) for (const x of [-8, -4, -2, -0.5, 0, 0.5, 1, 2, 3.5, 8]) { await setv("lia", a); await setv("lix", x); O.invprop.push({kind, a, x, say: await txt("#liSay"), labs: await p.evaluate(() => [document.querySelector("#host #liav").textContent, document.querySelector("#host #lixv").textContent])}); } }
  // ---- polyang
  await mount("polyang"); O.polyang = [];
  for (let n = 3; n <= 12; n++) { await setv("lpn", n); O.polyang.push({n, say: await txt("#lpgSay"), tri: await p.evaluate(() => document.querySelectorAll("#host #lpgS polygon").length)}); }
  // ---- tridet
  await mount("tridet"); O.tridet = [];
  for (const mode of ["sss", "sas", "ssa"]) { await click('[data-m="' + mode + '"]');
    const vals = (id) => [1, 2, 3.5, 5, 6, 8, 10, 12];
    if (mode === "sss") for (const a of vals()) for (const bb of vals()) for (const c of vals()) { await setv("lta", a); await setv("ltb", bb); await setv("ltc", c); O.tridet.push({mode, a, b: bb, c, say: await txt("#ltSay"), n: await p.evaluate(() => document.querySelectorAll("#host #ltS polygon").length)}); }
    if (mode === "sas") for (const bb of vals()) for (const c of [2, 8]) for (const A of [10, 45, 90, 135, 170]) { await setv("ltb", bb); await setv("ltc", c); await setv("ltA", A); O.tridet.push({mode, b: bb, c, A, say: await txt("#ltSay"), n: await p.evaluate(() => document.querySelectorAll("#host #ltS polygon").length)}); }
    if (mode === "ssa") for (const a of vals()) for (const c of [2, 5, 8, 12]) for (const A of [10, 35, 60, 80]) { await setv("lta", a); await setv("ltc", c); await setv("ltA", A); O.tridet.push({mode, a, c, A, say: await txt("#ltSay"), n: await p.evaluate(() => document.querySelectorAll("#host #ltS polygon").length)}); }
  }
  // ---- hist
  await mount("hist"); O.hist = [];
  for (let w = 2; w <= 20; w++) for (const poly of [false, true]) { await p.evaluate(v => { document.querySelector("#host #lhp").checked = v; }, poly); await setv("lhw", w);
    O.hist.push({w, poly, say: await txt("#lhSay"), svg: await p.evaluate(() => ({rects: [...document.querySelectorAll("#host #lhS rect")].map(r => [+r.getAttribute("x"), +r.getAttribute("width"), +r.getAttribute("height")]), texts: [...document.querySelectorAll("#host #lhS text")].map(t => t.textContent)}))}); }
  // ---- sys
  await mount("sys"); O.sys = [];
  for (const m1 of [-4, -2, -1, -0.5, 0, 0.5, 1, 2, 4]) for (const k1 of [-8, -3, 0, 1, 5, 8]) for (const m2 of [-4, -1, 0, 1, 0.5, 2, 4]) for (const k2 of [-8, 0, 1, 5]) {
    await setv("ls1", m1); await setv("lk1", k1); await setv("ls2", m2); await setv("lk2", k2);
    O.sys.push({m1, k1, m2, k2, say: await txt("#lsSay2")}); }
  // ---- trig
  await mount("trig"); O.trig = [];
  for (const A of [5, 15, 30, 35, 45, 60, 75, 85]) for (const k of [1, 1.25, 2, 3]) { await setv("lgA", A); await setv("lgk", k); O.trig.push({A, k, say: await txt("#ltrSay"), texts: await p.evaluate(() => [...document.querySelectorAll("#host #ltrS text")].map(t => t.textContent))}); }
  // ---- vertex
  await mount("vertex"); O.vertex = [];
  for (const a of [-3, -1.5, -0.5, 0, 0.5, 1, 2, 3]) for (const pp of [-6, -2, 0, 3, 6]) for (const q of [-6, -3, 0, 2, 6]) { await setv("lva", a); await setv("lvp", pp); await setv("lvq", q); O.vertex.push({a, p: pp, q, say: await txt("#lvSay"), lab: await p.evaluate(() => document.querySelector("#host #lvav").textContent)}); }
  // ---- sqrt
  await mount("sqrt"); O.sqrt = [];
  for (let i = 0; i < 5; i++) { await click('[data-v="' + i + '"]'); O.sqrt.push({i, btn: await p.evaluate(i => document.querySelectorAll("#host [data-v]")[i].textContent, i), say: await txt("#lrtSay")}); }
  // ---- circle
  await mount("circle"); O.circle = [];
  for (const n of [4, 8, 14, 16, 30, 48]) { await setv("lcn", n); O.circle.push({n, say: await txt("#lcSay")}); }
  // ---- mean (끌기)
  await mount("mean"); O.mean = [];
  const dragTo = async (svgSel, name, tx, ty) => {
    const box = await p.evaluate(([s, n]) => { const c = document.querySelector("#host " + s + " [data-dr=\"" + n + "\"]"); const r = c.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, [svgSel, name]);
    const to = await p.evaluate(([s, tx, ty]) => { const svg = document.querySelector("#host " + s), pt = svg.createSVGPoint(); pt.x = tx; pt.y = ty; const q = pt.matrixTransform(svg.getScreenCTM()); return [q.x, q.y]; }, [svgSel, tx, ty]);
    await p.mouse.move(box[0], box[1]); await p.mouse.down(); await p.mouse.move((box[0] + to[0]) / 2, (box[1] + to[1]) / 2, {steps: 3}); await p.mouse.move(to[0], to[1], {steps: 3}); await p.mouse.up();
  };
  const grab = async (svg, say) => ({say: await txt(say), dr: await p.evaluate(s => [...document.querySelectorAll("#host " + s + " [data-dr]")].map(c => [c.getAttribute("data-dr"), +c.getAttribute("cx"), +c.getAttribute("cy")]), svg), texts: await p.evaluate(s => [...document.querySelectorAll("#host " + s + " text")].map(t => t.textContent), svg)});
  O.mean.push({step: "init", ...await grab("#lmS", "#lmSay")});
  for (const [i, x] of [[8, 20 * 19 + 30], [8, 30 + 12 * 19], [0, 30 + 19], [3, 30 + 3 * 19], [7, 30 + 0.7 * 19]]) { await dragTo("#lmS", String(i), x, 100); O.mean.push({step: "drag " + i + " " + x, ...await grab("#lmS", "#lmSay")}); }
  await click('[data-r="1"]'); O.mean.push({step: "reset", ...await grab("#lmS", "#lmSay")});
  // ---- center / para / inscribed (끌기)
  await mount("center"); O.center = [];
  const tri = [[["A", 90, 230], ["B", 350, 240], ["C", 200, 60]], [["A", 50, 250], ["B", 250, 250], ["C", 50, 100]], [["A", 40, 200], ["B", 400, 220], ["C", 120, 60]], [["A", 100, 150], ["B", 340, 150], ["C", 220, 40]], [["A", 20, 280], ["B", 380, 270], ["C", 230, 30]], [["A", 60, 240], ["B", 300, 160], ["C", 120, 100]]];
  for (const mode of ["out", "in"]) { await click('[data-m="' + mode + '"]');
    for (const T of tri) { for (const [n, x, y] of T) await dragTo("#lxS", n, x, y); O.center.push({mode, ...await grab("#lxS", "#lxSay"), circles: await p.evaluate(() => [...document.querySelectorAll("#host #lxS circle:not([data-dr])")].map(c => [+c.getAttribute("cx"), +c.getAttribute("cy"), +c.getAttribute("r"), c.getAttribute("fill-opacity")]))}); } }
  await mount("para"); O.para = [];
  for (const T of [[["A", 80, 220], ["B", 300, 220], ["D", 150, 90]], [["A", 80, 220], ["B", 300, 220], ["D", 80, 100]], [["A", 100, 200], ["B", 300, 200], ["D", 100, 100]], [["A", 100, 200], ["B", 250, 200], ["D", 175, 100]], [["A", 100, 200], ["B", 240, 200], ["D", 100, 60]], [["A", 150, 150], ["B", 250, 150], ["D", 150, 50]], [["A", 60, 250], ["B", 240, 200], ["D", 200, 80]]]) {
    for (const [n, x, y] of T) await dragTo("#lqpS", n, x, y);
    O.para.push({...await grab("#lqpS", "#lqpSay")}); }
  await mount("inscribed"); O.inscribed = [];
  for (const T of [[["A", 220 + 115 * Math.cos(200 * Math.PI / 180), 150 + 115 * Math.sin(200 * Math.PI / 180)], ["P", 220 + 115 * Math.cos(95 * Math.PI / 180), 150 + 115 * Math.sin(95 * Math.PI / 180)]], [["P", 220 + 115 * Math.cos(250 * Math.PI / 180), 150 + 115 * Math.sin(250 * Math.PI / 180)]], [["B", 220 + 115 * Math.cos(20 * Math.PI / 180), 150 + 115 * Math.sin(20 * Math.PI / 180)]], [["B", 220 + 115 * Math.cos(20 * Math.PI / 180), 150 + 115 * Math.sin(20 * Math.PI / 180)], ["A", 220 - 115, 150]], [["P", 220 + 115 * Math.cos(-90 * Math.PI / 180), 150 - 115]], [["A", 220 + 115 * Math.cos(130 * Math.PI / 180), 150 + 115 * Math.sin(130 * Math.PI / 180)], ["B", 220 + 115 * Math.cos(50 * Math.PI / 180), 150 + 115 * Math.sin(50 * Math.PI / 180)], ["P", 220, 150 + 115]]]) {
    for (const [n, x, y] of T) await dragTo("#lnS", n, x, y);
    O.inscribed.push({...await grab("#lnS", "#lnSay")}); }
  fs.writeFileSync(OUT, JSON.stringify(out));
  console.log("관찰", Object.entries(O).map(([k, v]) => k + ":" + (Array.isArray(v) ? v.length : Object.keys(v).length)).join(" "), "페이지 오류", errs.length, errs.slice(0, 3));
  await b.close();
})();
