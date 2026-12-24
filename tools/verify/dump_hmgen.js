// 고1 수학 미리 보기 '숫자 바꿔 연습'(apps/hmath/hmgen.js) 문제를 JSON 으로. 쓰는 법: node tools/verify/dump_hmgen.js /tmp/hmgen.json [유형마다 몇 문제=60]
const fs = require("fs"), path = require("path"), dir = path.join(__dirname, "../../apps/hmath");
global.window = {}; require(path.join(dir, "study0.js")); global.HMT = window.HMT; require(path.join(dir, "hmgen.js"));
const N = +(process.argv[3] || 60), out = [];
for (const k of window.HMGEN.keys) window.HMGEN.list(k).forEach((n, i) => { for (let s = 1; s <= N; s++) out.push(Object.assign({k: k + "." + i, seed: s * 7919}, window.HMGEN.make(k, i, s * 7919))); });
fs.writeFileSync(process.argv[2] || "/tmp/hmgen.json", JSON.stringify(out)); console.log("문제", out.length);
