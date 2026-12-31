/* 쌤 노트 · 단축키 (PLAN_통일 3단계)
   모든 화면(첫 화면·도구 화면)에서 같은 단축키를 씁니다. tt.js가 자동으로 붙입니다.
   글자를 쓰는 칸에 있을 때는 Alt 조합만 듣고, ? 는 듣지 않습니다.
   한/영 상태와 상관없도록 e.code(자판 위치)로 봅니다.
   Alt 키만 잠깐 누르고 있으면 메뉴 단추 위에 단축키 딱지가 보입니다. */
(function(){
  "use strict";
  if(window.TT_KEYS) return;
  var BASE = (function(){ var s = document.currentScript && document.currentScript.src; try{ return new URL("../", s).href; }catch(e){ return "./"; } })();
  var HOME = !/\/apps\//.test(location.pathname);
  var MENUS = [["Digit1", "home", "홈"], ["Digit2", "class", "수업"], ["Digit3", "homeroom", "우리 반"], ["Digit4", "student", "학생"], ["Digit5", "school", "학교"], ["Digit6", "kit", "도구함"], ["Digit0", "settings", "설정"]];
  /* v2.72.1 단축키 안내 — 한 키에 한 줄, 빠짐없이. 번호 = 메뉴 순서, 글자 = 기능 첫 글자 (B 쌤비 · N 노트 · T 시간 · S 사이트)
     LIST 는 [묶음 제목, [[키, 설명, "in"(적는 글이면)], …], 묶음 id] — 왼쪽 칸 COL_L 개 묶음, 나머지는 오른쪽 칸 */
  var LIST = [
    ["이동", [
      ["Alt + 1~6", "메뉴 순서대로: 1 홈 · 2 수업 · 3 우리 반 · 4 학생 · 5 학교 · 6 도구함"],
      ["Alt + 0", "설정"],
      ["Alt + ←", "이전 화면"],
      ["Alt", "잠깐 누르고 있으면 메뉴·단추 위에 단축키 딱지"]
    ]],
    ["찾기", [
      ["/ 또는 Ctrl + K", "지금 화면의 검색창으로 (어디서나)"],
      ["Ctrl + F", "문서·업무판을 볼 때: 그 안에서 찾기"],
      ["Alt + C", "연락처 찾기 (왼쪽 메뉴 맨 아래 칸 · 번호는 마우스를 올린 줄만)"],
      ["Enter / Shift + Enter", "찾은 곳 다음 / 이전"],
      ["↑ / ↓", "찾은 결과 고르기"]
    ]],
    ["검색창에 이렇게 적기", [
      ["+ 내일 공문 회신", "내 할 일에 넣기", "in"],
      ["37", "숫자만 적으면 그 쪽으로", "in"],
      ["3번 지각", "홈에서 바로 기록", "in"],
      ["학년: 내일 체육복 등교", "학년부 전달 창에 채워 열기 (담당 선생님)", "in"]
    ]],
    ["바로 열기", [
      ["Alt + B", "쌤비 (말로 입력·찾기·오늘 브리핑)"],
      ["Alt + N", "학생 기록 한 줄"],
      ["Alt + G", "학년부 전달 적기 (학년부 담당 선생님 기기에서)"],
      ["Ctrl + Enter", "학생 기록 창에서 바로 저장 · 학년부 전달 보내기"],
      ["Alt + T", "큰 시계·타이머 (수업 모드에서는 수업 타이머)"],
      ["Alt + S", "자주 가는 사이트"],
      ["?", "이 단축키 안내"],
      ["Esc", "열린 창 닫기 · 검색창 비우기"]
    ]],
    ["교과서 수업 모드", [
      ["← / →", "쪽 넘기기 (PageUp · PageDown)"],
      ["1 ~ 4", "① 따라오기 · ② 개념 정리 · ③ 교과서 문제 · ④ 도전 문제"],
      ["Shift + 1~6", "수업 길 단계로"],
      ["T", "이 차시 도구·실험실"],
      ["G", "빈 그래프판"],
      ["P", "쪽 바로 가기 (숫자판 · 단원 바로가기) — 위쪽 쪽 번호를 눌러도 돼요"],
      ["B", "아래 수업 단계 줄 펼치기·접기"],
      ["+ / −", "크게 / 작게"],
      ["Ctrl + Z / Ctrl + Y", "판서 되돌리기 / 다시"]
    ], "lesson"]
  ];
  var COL_L = 3;
  var FOOT = "한/영 상태와 상관없이 됩니다. 글자를 쓰는 칸에서는 Alt·Ctrl 조합만 됩니다.";
  function typing(t){ t = t || document.activeElement; if(!t) return false; var n = (t.tagName || "").toLowerCase(); return n === "input" || n === "textarea" || n === "select" || t.isContentEditable; }
  function goMenu(id){
    if(HOME){
      if(id === "home"){ var a = document.querySelector('.mnav a[data-menu="home"]'); if(a){ a.click(); return; } if(location.hash) history.pushState(null, "", location.pathname + location.search); window.dispatchEvent(new HashChangeEvent("hashchange")); return; }
      location.hash = id; return;
    }
    location.href = BASE + (id === "home" ? "" : "#" + id);
  }
  /* ---------- 단축키 안내 창 ---------- */
  var dlg = null;
  function css(){
    if(document.getElementById("ttKeyCss")) return;
    var st = document.createElement("style"); st.id = "ttKeyCss";
    st.textContent = ".ttk-dlg{border:0;border-radius:16px;padding:18px 20px;max-width:96vw;max-height:94vh;overflow:auto;box-shadow:0 18px 50px rgba(20,40,70,.28);font-family:var(--t-font,'Malgun Gothic','Apple SD Gothic Neo',system-ui,sans-serif);color:var(--t-ink,#1d2733);background:var(--t-card,#fff)}"
      + ".ttk-dlg::backdrop{background:rgba(20,30,45,.4)}"
      + ".ttk-dlg h2{font-size:18px;font-weight:800;margin:0 0 10px;display:flex;align-items:center;gap:8px}.ttk-dlg h2 button{margin-left:auto;border:1px solid var(--t-line,#dde3ea);background:var(--t-card,#fff);border-radius:9px;padding:4px 10px;font:inherit;font-size:13px;cursor:pointer}"
      + ".ttk-dlg table{border-collapse:collapse;width:100%;font-size:14px}.ttk-dlg td{padding:6px 4px;border-top:1px solid var(--t-line,#dde3ea);vertical-align:top}"
      + ".ttk-dlg td:first-child{white-space:nowrap;width:1%;padding-right:12px}"
      + ".ttk-dlg p{font-size:12.5px;color:var(--t-sub,#5b6773);margin:10px 0 0;line-height:1.5}.ttk-dlg p.tip{color:var(--t-ink,#1d2733);background:var(--t-bg,#f3f6f9);border-radius:10px;padding:7px 10px}"
      + ".ttk-dlg{width:min(980px,96vw)}.ttk-cols{display:grid;gap:22px;grid-template-columns:1fr 1fr}@media(max-width:760px){.ttk-cols{grid-template-columns:1fr}}code.ttk{font:700 12.5px/1.3 var(--t-font,\'Malgun Gothic\',system-ui,sans-serif);background:#fff7e0;border:1px dashed #e2c46b;border-radius:6px;padding:3px 7px;color:var(--t-ink,#1d2733);white-space:nowrap}"
      + ".ttk-dlg tr.ttk-g th{text-align:left;font-size:12px;font-weight:800;color:var(--t-sub,#5b6773);padding:10px 4px 3px;letter-spacing:.02em}.ttk-dlg tr.ttk-g:first-child th{padding-top:0}.ttk-dlg tr.ttk-g.pg th{color:var(--t-now,#2f6fb5)}.ttk-dlg td{padding:5px 4px}"
      + "kbd.ttk{display:inline-block;font:700 12px/1 var(--t-font,'Malgun Gothic',system-ui,sans-serif);background:var(--t-bg,#f3f6f9);border:1px solid var(--t-line,#dde3ea);border-bottom-width:2px;border-radius:6px;padding:4px 7px;color:var(--t-ink,#1d2733)}"
      /* Alt 를 누르고 있을 때 메뉴 단추 위 딱지 */
      + "html.ttk-tips [data-ttk]{position:relative}"
      + "html.ttk-tips [data-ttk]::after{content:attr(data-ttk);position:absolute;top:2px;right:2px;z-index:30;font:800 11px/1 var(--t-font,'Malgun Gothic',system-ui,sans-serif);background:var(--t-ink,#1d2733);color:#fff;border-radius:6px;padding:3px 5px;box-shadow:0 2px 6px rgba(0,0,0,.25);pointer-events:none}";
    document.head.appendChild(st);
  }
  function kb(s){ return s.split(" 또는 ").map(function(o){ return o.split(" / ").map(function(p){ return p.split(" + ").map(function(k){ return '<kbd class="ttk">' + k + '</kbd>'; }).join(" + "); }).join(" / "); }).join(" 또는 "); }
  function rowsHTML(rows){ return rows.map(function(r){ return "<tr><td>" + (r[2] === "in" ? '<code class="ttk">' + r[0] + "</code>" : kb(r[0])) + "</td><td>" + r[1] + "</td></tr>"; }).join(""); }
  function groupHTML(g, hl){ return '<tr class="ttk-g' + (hl && g[2] === hl ? " pg" : "") + '"><th colspan="2">' + g[0] + (hl && g[2] === hl ? " · 지금 화면" : "") + "</th></tr>" + rowsHTML(g[1]); }
  function help(){
    css();
    if(!dlg){
      dlg = document.createElement("dialog"); dlg.className = "ttk-dlg"; dlg.setAttribute("aria-label", "단축키 안내");
      dlg.addEventListener("click", function(e){ if(e.target === dlg || (e.target.closest && e.target.closest("[data-x]"))) dlg.close(); });
      document.body.appendChild(dlg);
    }
    if(dlg.open){ dlg.close(); return; }
    var hl = window.TT_KEYS_PAGE && (typeof TT_KEYS_PAGE.hl === "function" ? TT_KEYS_PAGE.hl() : TT_KEYS_PAGE.hl);   // 지금 화면의 묶음(교과서 수업 모드)은 색으로 표시
    var col = function(L){ return "<div><table>" + L.map(function(g){ return groupHTML(g, hl); }).join("") + "</table></div>"; };
    dlg.innerHTML = '<h2>⌨️ 쌤 노트 단축키<button type="button" data-x>닫기 Esc</button></h2><div class="ttk-cols">'
      + col(LIST.slice(0, COL_L)) + col(LIST.slice(COL_L)) + "</div><p>" + FOOT + "</p>";
    if(dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
  }
  /* ---------- 딱지 표시할 단추에 data-ttk 달기 (메뉴는 나중에 그려지므로 그때그때) ---------- */
  function tag(){
    MENUS.forEach(function(m){
      var key = m[0] === "Digit0" ? "0" : m[0].slice(5);
      Array.prototype.forEach.call(document.querySelectorAll('.mnav a[data-menu="' + m[1] + '"], .tt-rail a.tt-top[data-menu="' + m[1] + '"]'), function(a){ a.setAttribute("data-ttk", "Alt+" + key); if(a.title && a.title.indexOf("Alt+") < 0) a.title += " (Alt+" + key + ")"; else if(!a.title) a.title = m[2] + " (Alt+" + key + ")"; });
      Array.prototype.forEach.call(document.querySelectorAll('#sbHero a[data-m="' + m[1] + '"], #sbRail a[data-m="' + m[1] + '"], #sbBar a[data-m="' + m[1] + '"]'), function(a){ a.setAttribute("data-ttk", "Alt+" + key); });   // v2.71 쌤비 화면 메뉴에도 딱지
      if(m[1] === "settings") Array.prototype.forEach.call(document.querySelectorAll('.tt-rail .tt-foot a[href$="#settings"], .mnav a[data-menu="settings"], #setBtn'), function(a){ a.setAttribute("data-ttk", "Alt+0"); });
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-tt="rec"], #qRec'), function(a){ a.setAttribute("data-ttk", "Alt+N"); });
    ["sbBtn", "sbBarOwl", "sbBarOwl2"].forEach(function(id){ var sb = document.getElementById(id); if(sb) sb.setAttribute("data-ttk", "Alt+B"); });
    Array.prototype.forEach.call(document.querySelectorAll("#sbFav"), function(a){ a.setAttribute("data-ttk", "Alt+S"); });
  }
  var tipT = null;
  function tipsOn(){ tag(); css(); document.documentElement.classList.add("ttk-tips"); }
  function tipsOff(){ clearTimeout(tipT); tipT = null; document.documentElement.classList.remove("ttk-tips"); }
  function hit(){ try{ if(window.TT && TT.joy) TT.joy.count("keys"); }catch(e){} }
  document.addEventListener("keydown", function(e){
    if(e.key === "Alt" && !e.repeat){ clearTimeout(tipT); tipT = setTimeout(tipsOn, 450); return; }
    if(e.key !== "Alt") tipsOff();
    if(e.defaultPrevented) return;
    var alt = e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey;
    if(alt){
      var m = MENUS.filter(function(x){ return x[0] === e.code; })[0];
      if(m){ e.preventDefault(); hit(); goMenu(m[1]); return; }
      if(e.code === "KeyN"){ e.preventDefault(); hit(); if(window.TT && TT.notes && TT.notes.quick) TT.notes.quick({}); return; }
      if(e.code === "KeyT"){ e.preventDefault(); if(window.TT_KEYS_PAGE && TT_KEYS_PAGE.altT && TT_KEYS_PAGE.altT()) return; var c = document.getElementById("hClock"); if(c) c.click(); else if(!HOME) location.href = BASE + "?clock=1"; return; }
      if(e.code === "ArrowLeft" && !HOME){ e.preventDefault(); history.back(); return; }
      return;
    }
    if((e.ctrlKey || e.metaKey) && !e.altKey && e.code === "KeyK" && !HOME && !window.TT_FIND){   // v2.71 도구 화면 Ctrl+K = / (화면을 떠나지 않고 왼쪽 검색창)
      e.preventDefault(); hit();
      try{ if(window.TT_SBAR && TT_SBAR.focusSearch && TT_SBAR.focusSearch("")) return; }catch(x){}
      location.href = BASE + "?sb=find"; return;
    }
    if(!e.ctrlKey && !e.metaKey && !e.altKey && (e.key === "?" || (e.shiftKey && e.code === "Slash")) && !typing(e.target)){ e.preventDefault(); help(); }
  }, true);
  document.addEventListener("keyup", function(e){ if(e.key === "Alt") tipsOff(); });
  window.addEventListener("blur", tipsOff);
  if(HOME && /[?&]clock=1/.test(location.search)){   // 도구 화면에서 Alt+T → 첫 화면 큰 시계
    history.replaceState(null, "", location.pathname + location.hash);
    var n = 0, iv = setInterval(function(){ var c = document.getElementById("hClock"); if(c || ++n > 20){ clearInterval(iv); if(c) c.click(); } }, 150);
  }
  window.TT_KEYS = {help: help, list: LIST};
})();

/* 검색창 지름길: 정해 둔 말을 적으면 그 화면으로 (말은 요약값으로만 둠 · 교실 기기에서는 쓰지 않음) */
(function(){
  "use strict";
  if(window.TT_WAY || window.top !== window) return; window.TT_WAY = 1;
  var BASE = (function(){ var s = document.currentScript && document.currentScript.src; try{ return new URL("../", s).href; }catch(e){ return "./"; } })();
  var WAY = {"9.139971133": "sing/"};
  function sum(t){ for(var h = 5381, i = 0; i < t.length; i++) h = (Math.imul(h, 33) ^ t.charCodeAt(i)) >>> 0; return t.length + "." + h; }
  document.addEventListener("input", function(e){
    var el = e.target; if(!el || el.tagName !== "INPUT" || !/찾기|검색/.test((el.placeholder || "") + (el.getAttribute("aria-label") || ""))) return;
    var go = WAY[sum(el.value.replace(/\s+/g, ""))];
    if(!go || (window.TT && TT.classroom)) return;
    e.stopImmediatePropagation(); el.value = ""; el.blur(); location.href = BASE + go;
  }, true);
})();
