// 고1 수학 노트 학생용 자료(apps/hmath/study*.js)를 JSON 으로 내보냅니다. 쓰는 법: node tools/verify/dump_hmstudy.js /tmp/hmstudy.json
const fs = require("fs"), path = require("path");
global.window = {};
const dir = path.join(__dirname, "../../apps/hmath");
fs.readdirSync(dir).filter(f => /^study\d*\.js$/.test(f)).sort().forEach(f => { require(path.join(dir, f)); if(window.HMT) global.HMT = window.HMT; });
fs.writeFileSync(process.argv[2] || "/tmp/hmstudy.json", JSON.stringify(window.HMSTUDY));
console.log("소단원", Object.keys(window.HMSTUDY).length, "→", process.argv[2] || "/tmp/hmstudy.json");
