/* 쌤 노트 · 칠판 게시물 만들기 (PLAN_교실화면 3단계, v2.83)
   PDF·그림 파일 → A4 쪽 그림(JPEG, 폭 1240px ≈ 150dpi) 몇 장으로 바꿉니다. 이 기기 안에서만 합니다(파일은 밖으로 나가지 않음).
   · 우리 반 게시물(shared/cboard.js) · 학교 공통 게시물(설정 → 관리 → 교실 기기)이 함께 씁니다.
   · 글자도 함께 읽어(pdf.js) 학생 이름이 들어 있는지 확인할 수 있게 돌려줍니다.
   TT_CPOST.make(file, {max: 6}) → Promise {pages: ["data:image/jpeg;base64,…"], text: "…", total: 쪽 수, title: "파일 이름"} */
(function(){
  "use strict";
  if(window.TT_CPOST) return;
  var W = 1240, Q = 0.8, BASE = (window.TT && TT.BASE) || "./";
  function base(){ return new URL(BASE + "shared/vendor/pdfjs/", location.href).href; }
  function canvasOf(w, h){ var c = document.createElement("canvas"); c.width = Math.round(w); c.height = Math.round(h); var g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); return {c: c, g: g}; }
  function shrink(c){                                                  // 한 쪽이 너무 크면(사진 PDF) 품질을 낮춤
    var q = Q, s = c.toDataURL("image/jpeg", q);
    while(s.length > 1400000 && q > 0.45){ q -= 0.12; s = c.toDataURL("image/jpeg", q); }
    return s;
  }
  function title(name){ return String(name || "게시물").replace(/\.[A-Za-z0-9]{1,5}$/, "").replace(/[_]+/g, " ").trim().slice(0, 30) || "게시물"; }
  async function fromPdf(file, max){
    var b = base(), pdfjs = await import(b + "pdf.min.mjs"); pdfjs.GlobalWorkerOptions.workerSrc = b + "pdf.worker.min.mjs";
    var u8 = new Uint8Array(await file.arrayBuffer());
    var lt = pdfjs.getDocument({data: u8, cMapUrl: b + "cmaps/", cMapPacked: true, isEvalSupported: false}), doc = await lt.promise;
    var n = Math.min(doc.numPages, max), pages = [], text = "";
    try{
      for(var i = 1; i <= n; i++){
        var p = await doc.getPage(i), v1 = p.getViewport({scale: 1}), sc = W / v1.width;
        var vp = p.getViewport({scale: sc}), k = canvasOf(vp.width, vp.height);
        await p.render({canvasContext: k.g, viewport: vp, background: "#ffffff"}).promise;
        pages.push(shrink(k.c));
        try{ var tc = await p.getTextContent(); text += tc.items.map(function(x){ return x.str; }).join("") + "\n"; }catch(e){}
        k.c.width = k.c.height = 0;
      }
      return {pages: pages, text: text, total: doc.numPages, title: title(file.name)};
    }finally{ try{ lt.destroy(); }catch(e){} }
  }
  function fromImage(file){
    return new Promise(function(res, rej){
      var u = URL.createObjectURL(file), im = new Image();
      im.onload = function(){ var s = Math.min(1, W / im.naturalWidth), k = canvasOf(im.naturalWidth * s, im.naturalHeight * s); k.g.drawImage(im, 0, 0, k.c.width, k.c.height); URL.revokeObjectURL(u); res({pages: [shrink(k.c)], text: "", total: 1, title: title(file.name)}); };
      im.onerror = function(){ URL.revokeObjectURL(u); rej(new Error("그림을 열지 못했어요.")); };
      im.src = u;
    });
  }
  function make(file, o){
    o = o || {}; var max = o.max || 6;
    if(!file) return Promise.reject(new Error("파일이 없어요."));
    if(file.size > 30 * 1024 * 1024) return Promise.reject(new Error("30MB보다 큰 파일은 올릴 수 없어요."));
    if(/\.pdf$/i.test(file.name) || file.type === "application/pdf") return fromPdf(file, max);
    if(/^image\/(png|jpeg|webp|gif)$/.test(file.type) || /\.(png|jpe?g|webp|gif)$/i.test(file.name)) return fromImage(file);
    return Promise.reject(new Error("PDF나 그림(JPG·PNG) 파일만 올릴 수 있어요. 한글(hwp) 문서는 PDF로 저장해서 올려 주세요."));
  }
  /* 게시물 '잘 보일 시간대' */
  var SLOTS = [["always", "늘"], ["morning", "등교"], ["class", "수업"], ["lunch", "점심"], ["end", "종례"]];
  function uid(){ return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function termEnd(){ var d = new Date(), y = d.getFullYear(), m = d.getMonth() + 1; return m >= 3 && m <= 7 ? y + "-07-31" : m >= 8 ? y + 1 + "-02-28" : y + "-02-28"; }   // 기한을 안 적으면 = 이번 학기 끝
  window.TT_CPOST = {make: make, SLOTS: SLOTS, uid: uid, termEnd: termEnd, title: title};
})();
