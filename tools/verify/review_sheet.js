/* 🔎 사람이 볼 글 확인표 만들기 — 기계가 못 보는 고정 글(개념 설명·수학사·타 교과 문항·해설)을 영역별 표본으로 뽑아
   선생님이 ✓/✗ 로 확인하는 표(마크다운)를 만들고, 기계로 할 수 있는 형식 검사(보기 중복·정답 번호·풀이 없음·같은 문제 다른 정답)를 함께 돌립니다.
   쓰는 법: node tools/verify/review_sheet.js [영역당 표본 수=12] [출력=/tmp/review.md]
   학생·교사 정보는 없습니다(저장소에 이미 올라가 있는 글만 다룹니다). 같은 표본이 나오도록 씨앗이 고정돼 있습니다. */
const fs = require("fs"), vm = require("vm"), path = require("path");
const root = path.resolve(__dirname, "../..");
const N = +process.argv[2] || 12, OUT = process.argv[3] || "/tmp/review.md";
const mk = () => { const c = {console, Math, document: {createElement: () => ({style: {}, getContext: () => null}), addEventListener() {}, getElementById() { return null; }, querySelector() { return null; }}, localStorage: {getItem() { return null; }, setItem() {}}, navigator: {}, location: {search: "", href: ""}, setTimeout, clearTimeout}; c.window = c; return vm.createContext(c); };
const run = (c, f) => vm.runInContext(fs.readFileSync(path.join(root, f), "utf8"), c, {filename: f});
let seed = 20261221; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
function sample(arr, n, keyf) {   // 단원(키)별로 고르게 뽑기
  const g = {}; arr.forEach(x => { (g[keyf(x)] = g[keyf(x)] || []).push(x); });
  const keys = Object.keys(g), out = []; let i = 0;
  while (out.length < Math.min(n, arr.length)) { const k = keys[i++ % keys.length], a = g[k]; if (a.length) out.push(a.splice(Math.floor(rnd() * a.length), 1)[0]); if (i > 10000) break; }
  return out;
}
const T = s => String(s == null ? "" : s).replace(/<[^>]+>/g, "").replace(/\s+/g, " ").replace(/\|/g, "∣").trim();
let md = [], findings = [];
// ---- 공부 Gym 전 과목(고정 문항) ----
const g = mk();
["../kread/data.js", "math.js", "math2.js", "math3.js", "math4.js", "math5.js", "kor2.js", "kor3.js", "kor4.js", "kor5.js", "kor.js", "kor6.js", "eng.js", "eng2.js", "eng3.js", "warm.js", "sci.js", "sci2.js", "sci3.js", "soc.js", "soc2.js", "soc3.js", "coach.js", "core.js", "feedback.js", "base.js", "map.js", "his.js", "rooms.js", "vary.js", "more25.js"].forEach(f => { try { run(g, "apps/gym/" + f); } catch (e) {} });
const R = g.GYM_ROOMS, stat = [];
for (const k of R.order) {
  const r = R[k], all = [].concat(r.bank || [], r.deep || [], r.vocab || []).filter(it => it && it.q);
  const ids = {}, qs = {}; let dupId = 0, badA = 0, dupC = 0, noE = 0, conflict = 0;
  all.forEach(it => {
    if (ids[it.id]) dupId++; ids[it.id] = 1;
    if (it.c) { if (typeof it.a !== "number" || it.a < 0 || it.a >= it.c.length) badA++; if (new Set(it.c).size !== it.c.length) dupC++; }
    if (!it.e || !String(it.e).trim()) noE++;
    if (it.c && typeof it.a === "number" && it.c[it.a] != null) { const key = T(it.q) + "‖" + T(it.ask) + "‖" + T(it.p) + "‖" + T(it.say) + "‖" + it.c.map(T).sort().join("¦"); const ans = T(it.c[it.a]); if (qs[key] && qs[key] !== ans) { conflict++; if (conflict <= 3) findings.push(`[${r.name}] 같은 문제인데 정답이 다름: "${T(it.q).slice(0, 60)}" → "${qs[key]}" / "${ans}" (id ${it.id})`); } qs[key] = ans; }
  });
  stat.push([r.name, all.length, dupId, badA, dupC, noE, conflict]);
  const pick = sample(all, N, it => it.u || it.tag || "");
  md.push(`\n### ${r.emo || ""} ${r.name} — 고정 문항 ${all.length}개 중 ${pick.length}개 표본\n`);
  md.push("| ✓/✗ | 근섬유 | 문제 | 정답 | 해설 |\n|---|---|---|---|---|");
  pick.forEach(it => { const ans = it.c && typeof it.a === "number" ? it.c[it.a] : it.vocab ? "(뜻 고르기: 해설의 뜻이 정답)" : ""; md.push(`| ☐ | ${T(it.u || it.tag)} | ${T(it.q).slice(0, 110)}${it.ask ? " ▸ " + T(it.ask) : ""} | ${T(ans).slice(0, 60)} | ${T(it.e).slice(0, 110)} |`); });
}
// ---- 개념지도 카드 ----
const c1 = mk(); run(c1, "shared/concepts.js"); const CARDS = c1.TT_CONCEPTS.CARDS;
const cards = (Array.isArray(CARDS) ? CARDS : Object.values(CARDS)).filter(x => x && x.n);
const cs = sample(cards, N, x => x.g + "|" + (x.u || [""])[0]);
md.push(`\n### 🗺️ 개념지도 카드 — ${cards.length}장 중 ${cs.length}장 표본(정의·공식·예시가 맞는지)\n`);
md.push("| ✓/✗ | 학년 | 카드 | 핵심 문장 |\n|---|---|---|---|");
cs.forEach(x => md.push(`| ☐ | ${x.g} | ${T(x.n)} | ${T((x.p || []).slice(0, 3).join(" / ")).slice(0, 260)} |`));
// ---- 수업 길(수학사·수학자) 전부 ----
const c2 = mk(); run(c2, "shared/lessonkit.js"); const LK = c2.TT_LESSONKIT.units;
md.push(`\n### 📜 수업 길 — 수학사 이야기·수학자 카드 전부 (연도·나라·사실을 꼭 확인)\n`);
md.push("| ✓/✗ | 단원 | 항목 | 내용 |\n|---|---|---|---|");
Object.keys(LK).forEach(u => { const x = LK[u]; (x.people || []).forEach(p => md.push(`| ☐ | ${T(x.title)} | 수학자 ${T(p.n)} (${T(p.when)}) | ${T(p.one)} · ${T(p.fun)} |`)); if (x.story) md.push(`| ☐ | ${T(x.title)} | 역사 이야기 | ${T(x.story.scene).slice(0, 200)} ${T(JSON.stringify(x.story.facts)).slice(0, 220)} |`); });
// ---- 고1 수학 노트 ----
const c3 = mk(); run(c3, "apps/hmath/data.js"); const topics = [];
c3.HMATH.books.forEach(b => b.units.forEach(u => u.topics.forEach(t => topics.push({b: b.name, u: u.name, t}))));
const ht = sample(topics, N, x => x.b + x.u);
md.push(`\n### 📐 고1 수학 노트 — 소단원 ${topics.length}개 중 ${ht.length}개 표본 (달라지는 점·자주 하는 실수·학생 질문 답)\n`);
md.push("| ✓/✗ | 소단원 | 달라지는 점 | 자주 하는 실수 | 학생 질문 하나 |\n|---|---|---|---|---|");
ht.forEach(x => md.push(`| ☐ | ${T(x.b)} · ${T(x.t.name)} | ${T(x.t.diff).slice(0, 150)} | ${T((x.t.mist || []).join(" / ")).slice(0, 150)} | ${T(((x.t.qa || [])[0] || {}).q)} → ${T(((x.t.qa || [])[0] || {}).a).slice(0, 120)} |`));
const head = `# 사람 확인표 (자동 생성 · 씨앗 고정)\n\n기계가 정답을 따로 풀 수 없는 **고정 글**의 영역별 표본입니다. 틀렸거나 어색하면 ✗ 로 바꾸고 옆에 한 줄만 적어 주세요(예: "2022 개정에서는 ~로 표현").\n- 교과 선생님 확인이 필요한 곳: 국어·영어·통합과학·통합사회·한국사 (수학은 지당 선생님).\n- 표본이 전부 맞으면 그 영역은 '표본 통과'로 보고, 하나라도 틀리면 그 영역 전체를 더 뽑아 봅니다.\n\n## 자동 형식 검사 (전 과목 고정 문항)\n| 방 | 문항 | 번호 겹침 | 정답 번호 밖 | 보기 겹침 | 해설 없음 | 같은 문제 다른 정답 |\n|---|---|---|---|---|---|---|\n` + stat.map(s => "| " + s.join(" | ") + " |").join("\n") + (findings.length ? "\n\n**발견**\n" + findings.map(f => "- " + f).join("\n") : "\n\n발견 없음") + "\n\n## 표본\n";
fs.writeFileSync(OUT, head + md.join("\n") + "\n");
console.log(stat.map(s => s.join(" ")).join("\n")); console.log(findings.join("\n")); console.log("written", OUT, (head + md.join("\n")).length);
