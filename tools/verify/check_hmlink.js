// 고1 수학 미리 보기의 '틀렸을 때 돌아갈 곳'(apps/hmath/hmlink.js)이 실제로 있는 개념·유형을 가리키는지 봄. 쓰는 법: node tools/verify/check_hmlink.js
const path = require("path"), fs = require("fs"), dir = path.join(__dirname, "../../apps/hmath");
global.window = {}; require(path.join(dir, "study0.js")); global.HMT = window.HMT;
fs.readdirSync(dir).filter(f => /^(study[1-9]|hmgen|hmlink)\.js$/.test(f)).forEach(f => { global.HMSTUDY = window.HMSTUDY; require(path.join(dir, f)); });
let bad = 0;
for (const k of Object.keys(window.HMSTUDY)) {
  const L = window.HMLINK[k], d = window.HMSTUDY[k], n = d.drill.length + d.check.length;
  const say = m => { bad++; console.log("✗", k, m); };
  if (!L) { say("칸 없음"); continue; }
  if (L[0].length !== n || L[1].length !== n) say("글자 수 " + L[0].length + "·" + L[1].length + " (문제 " + n + ")");
  if ([...L[0]].some(c => !d.learn[+c])) say("없는 개념 번호");
  if ([...L[1]].some(c => c !== "-" && window.HMGEN.list(k)[+c] == null)) say("없는 연습 유형");
}
console.log(bad ? "오류 " + bad : "통과 " + Object.keys(window.HMSTUDY).length + "단원"); process.exit(bad ? 1 : 0);
