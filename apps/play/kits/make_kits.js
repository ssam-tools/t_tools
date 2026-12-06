/* 미리 만든 PDF 꾸러미(ZIP) 만들기 — 사람이 가끔 돌리는 도구(앱에는 포함되지 않음).
   쓰는 법: 저장소 맨 위에서 `python3 -m http.server 8765` 를 켠 뒤 `node apps/play/kits/make_kits.js 출력폴더`
   (playwright 필요). 출력 폴더에 PDF들이 생기고, 같은 폴더의 zip_kits.py 로 ZIP 4개를 묶습니다.
   파일 이름은 모두 영어 ASCII(윈도우 압축 해제 깨짐 방지). 회차 번호는 고정(2026)이라 다시 돌려도 같은 문제입니다. */
const {chromium} = require('playwright'), fs = require('fs'), path = require('path');
const OUT = process.argv[2] || '/tmp/kits', URL = process.argv[3] || 'http://127.0.0.1:8765/apps/play/index.html', SEED = 2026;
(async () => {
  const b = await chromium.launch(), p = await b.newPage(); await p.goto(URL); await p.waitForTimeout(1500);
  async function pdf(name, html){
    const q = await b.newPage(); await q.goto(URL); await q.waitForTimeout(500);
    await q.evaluate(h => { window.print = () => {}; K.PRINT.out(h); }, html); await q.waitForTimeout(200);
    fs.mkdirSync(path.dirname(name), {recursive: true}); fs.writeFileSync(name, await q.pdf({preferCSSPageSize: true, printBackground: true})); await q.close();
  }
  const ev = {grade: 'mix', booths: 8, people: 60, time: 90, lv: 1, credit: true, seed: SEED, parts: {}};
  const names = [['guide', '1_Guide'], ['booth', '2_BoothCards'], ['stamp', '3_StampCards'], ['escape', '4_EscapeRoom'], ['award', '5_Awards'], ['ans', '6_TeacherAnswers']];
  for (const [k, n] of names){
    const e = JSON.parse(JSON.stringify(ev)); e.parts[k] = 1; if(k === 'ans'){ e.parts.booth = 1; e.parts.escape = 1; e.parts.ans = 1; }
    let html = await p.evaluate(e => new Promise(ok => K.PRINT5.build(e, () => {}, h => ok(h))), e);
    if(k === 'ans'){ html = html.split('<section class="ps">').slice(1).slice(e.booths + 1).map(x => '<section class="ps">' + x).join(''); }   // 문제 쪽(부스 카드·방탈출)은 빼고 정답 쪽만
    await pdf(`${OUT}/Event_Kit_AllGrades/${n}.pdf`, html);
  }
  const kinds = await p.evaluate(() => Object.keys(K.PRINT.kinds).map(k => [k, !!K.PRINT.kinds[k].grade, K.PRINT.kinds[k].grades || [0, 1, 2, 3]]));
  for (const g of [1, 2, 3]){
    let i = 0;
    for (const [k, gr, gs] of kinds){
      if(gr && gs.indexOf(g) < 0) continue; i++;
      const html = await p.evaluate(o => new Promise(ok => K.PRINT.build(o, () => {}, h => ok(h))), {kind: k, lv: 'mix', mix: [1, 1, 1, 1, 0], per: 4, pages: 1, ans: true, grade: gr ? g : 0, credit: true, seed: SEED});
      await pdf(`${OUT}/Grade${g}_Worksheets/${String(i).padStart(2, '0')}_${k}.pdf`, html);
    }
  }
  await b.close();
})();
