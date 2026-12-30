/* 쌤 노트 · 도움 칸 (공용) — 학생 칸 옆에 '도움말 · 우리 학교 규정 메모 · 자료실 바로가기 · 칸 크기'를 보여 줍니다.
   빠른 지도·생기부 마감이 같이 씁니다(출결 지도의 도움 칸과 같은 모양).
   · 쌤 노트는 학교·교육청 규정의 내용을 적어 두지 않습니다. 규정은 선생님이 적은 메모와 학교 자료실 원문으로 연결만 합니다.
   · 메모는 이 기기에만 저장합니다(저장 자리는 부르는 화면이 정함).
   TTHelp.mount(root, cards, ctx)
     cards: [{h:"제목", p:"본문", s:"작은 글", rule:{k:"메모 키", ph:"안내 글"}, libs:[["단추 글", "자료실 검색어"]], size:true}]
     ctx  : {rule:{get(k), set(k, v)}, size:{get(), set(v)}, onSize(v)}   (필요한 것만)
   TTHelp.openLib(q) → 학교 자료실을 q 검색어로 엶 */
var TTHelp = (function(){
  "use strict";
  var css = ".hsWrap{display:flex;flex:0 0 clamp(240px,24vw,320px);min-height:0;overflow:auto}.hsWrap>summary{display:none}"
    + ".hsSide{display:flex;flex-direction:column;gap:10px;width:100%}"
    + ".hsCard{border:1px solid var(--line,#dfe5ec);background:var(--surface,var(--card,#fff));border-radius:12px;padding:10px 12px;display:flex;flex-direction:column;gap:6px}"
    + ".hsCard h4{margin:0;font-size:14px}.hsCard p{margin:0;font-size:13px;line-height:1.5;color:var(--muted,var(--sub,#5a6676))}.hsCard .hsS{font-size:12px;color:var(--muted,var(--sub,#5a6676))}"
    + ".hsCard textarea{min-height:66px;font:inherit;font-size:13px;border:1px solid var(--line,#dfe5ec);border-radius:9px;padding:6px 8px;resize:vertical;width:100%;box-sizing:border-box}"
    + ".hsRow{display:flex;gap:6px;flex-wrap:wrap;align-items:center}"
    + ".hsBtn{font:inherit;font-size:12.5px;font-weight:700;border:1px solid var(--line,#dfe5ec);background:var(--surface,var(--card,#fff));color:var(--ink,#18202b);border-radius:999px;padding:4px 11px;cursor:pointer}"
    + ".hsSz{display:inline-flex;border:1px solid var(--line,#dfe5ec);border-radius:999px;overflow:hidden}.hsSz button{border:0;background:none;font:inherit;padding:3px 10px;font-size:12.5px;min-height:26px;cursor:pointer;color:var(--ink,#18202b)}"
    + ".hsSz button[aria-pressed=true]{background:var(--accent-soft,#e6eefb);color:var(--accent,#2a6fb5);font-weight:800}"
    + "@media (max-width:800px){.hsWrap{flex:none;width:100%;display:block;overflow:visible}.hsWrap>summary{display:block;cursor:pointer;font-weight:800;font-size:13.5px;padding:8px 12px;border:1px solid var(--line,#dfe5ec);border-radius:12px;background:var(--surface,var(--card,#fff))}.hsWrap[open]>summary{margin-bottom:8px}}";
  function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]; }); }
  function inject(){ if(document.getElementById("hsCss")) return; var st = document.createElement("style"); st.id = "hsCss"; st.textContent = css; document.head.appendChild(st); }
  function openLib(q){
    try{ if(q) sessionStorage.setItem("sn_libq", q); else sessionStorage.removeItem("sn_libq");
      var u = TT.store.get("tt_ui_v1", {}) || {}; u.mtab = u.mtab || {}; u.mtab.school = "lib"; TT.store.set("tt_ui_v1", u); }catch(e){}
    location.href = TT.BASE + "#school";
  }
  function mount(root, cards, ctx){
    inject(); ctx = ctx || {};
    var wide = !(window.matchMedia && window.matchMedia("(max-width:800px)").matches);
    var h = '<details class="hsWrap" aria-label="도움"' + (wide ? " open" : "") + '><summary><i class=tti data-ic=clip></i>도움 · 우리 학교 규정 · 자료실</summary><aside class="hsSide">' + cards.map(function(c){
      var b = "<h4>" + esc(c.h) + "</h4>" + (c.p ? "<p>" + esc(c.p) + "</p>" : "");
      if(c.rule && ctx.rule) b += '<textarea data-hsr="' + esc(c.rule.k) + '" maxlength="600" placeholder="' + esc(c.rule.ph || "") + '" aria-label="학교 규정 메모">' + esc(ctx.rule.get(c.rule.k) || "") + "</textarea>";
      if(c.libs) b += '<div class="hsRow">' + c.libs.map(function(l){ return '<button type="button" class="hsBtn" data-hsl="' + esc(l[1]) + '">' + esc(l[0]) + "</button>"; }).join("") + "</div>";
      if(c.size && ctx.size){ var v = ctx.size.get(); b += '<div class="hsRow"><span class="hsS">학생 칸 크기</span><span class="hsSz" role="group" aria-label="학생 칸 크기">' + [["s", "작게"], ["m", "보통"], ["l", "크게"]].map(function(z){ return '<button type="button" data-hsz="' + z[0] + '" aria-pressed="' + (v === z[0]) + '">' + z[1] + "</button>"; }).join("") + "</span></div>"; }
      if(c.s) b += '<div class="hsS">' + esc(c.s) + "</div>";
      return '<div class="hsCard">' + b + "</div>";
    }).join("") + "</aside></details>";
    root.innerHTML = h;
    root.onchange = function(e){ var t = e.target.closest && e.target.closest("[data-hsr]"); if(t && ctx.rule){ ctx.rule.set(t.dataset.hsr, t.value.trim().slice(0, 600)); if(TT.ui && TT.ui.toast) TT.ui.toast("규정 메모를 저장했어요"); } };
    root.onclick = function(e){
      var z = e.target.closest("[data-hsz]"), l = e.target.closest("[data-hsl]");
      if(z && ctx.size){ ctx.size.set(z.dataset.hsz); if(ctx.onSize) ctx.onSize(z.dataset.hsz); }
      else if(l) openLib(l.dataset.hsl);
    };
  }
  return {mount: mount, openLib: openLib};
})();
