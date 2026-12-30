/* 쌤 노트 v2.100 · 🧷 내 바로가기 (TT_SHORT) — PLAN_바로가기
   · 휴대폰 홈 6칸 · PC 홈 검색창 아래 한 줄(최대 6개)을 선생님이 직접 고릅니다. 두 목록은 따로.
   · 자료 tt_short_v1 = {phone:[id], pc:[id], tipOff, tipAt, no:[id]} — 도구·사이트 id 만 (개인정보 없음). 백업·동기화에 함께.
   · 안 고른 목록은 저장하지 않아 처음 값(담임/교과)이 그대로 따라갑니다. [처음대로] = 그 목록 지우기.
   · 쌤비 추천: 빠진 도구를 최근 14일 중 4일 이상 열면 한 번 물어봄 (한 달에 한 번 이하 · 편집 창에서 끌 수 있음).
     연 날짜는 이 기기에만(sn_short_use, 동기화 안 함).
   · 교실 기기에는 없음. */
(function(){
  "use strict";
  if(!window.TT || window.TT_SHORT) return;
  var KEY = "tt_short_v1", USE = "sn_short_use", MAX = 6, HOME = !/\/apps\//.test(location.pathname), BASE = TT.BASE || "./";
  function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
  function isRoom(){ if(TT.classroom) return true; try{ return localStorage.getItem("ttv_device") === "classroom"; }catch(e){ return false; } }
  function phone(){ return typeof ttIsPhone === "function" && ttIsPhone(); }
  function dev(){ return phone() ? "phone" : "pc"; }
  function homeroom(){ return typeof ttMenuShown !== "function" || ttMenuShown("homeroom"); }
  function load(){ var d = TT.store.get(KEY, null); return d && typeof d === "object" ? d : {}; }
  function save(d){ TT.store.set(KEY, d); window.dispatchEvent(new Event("tt-short-change")); }

  /* ── 후보 ── 도구는 shared/tools.js, 도구가 아닌 칸은 아래 SP */
  var SP = {
    att:  {t: "지각·결석", art: "clock", g: "room", hr: 1, href: "apps/tardy/", ph: function(){ if(window.TT_QUICK && TT_QUICK.att) TT_QUICK.att(); else location.href = BASE + "apps/tardy/"; }},
    qrec: {t: "빠른 기록", art: "pencil", emoji: "✍️", g: "stu", run: function(){ TT.notes.quick({src: "빠른 기록"}); }},
    todo: {t: "할 일", art: "list", g: "etc", run: function(){ if(window.TT_FIND) TT_FIND.open("할 일: "); }},
    ext:  {t: "연락처", art: "phone", emoji: "📇", g: "etc", href: "apps/school/?tab=ext"},
    help: {t: "도움·의견", art: "help", g: "etc", run: function(){ if(window.TT_HUB) TT_HUB.open("help"); else location.href = BASE + "?hub=help"; }}
  };
  var ART = {journal: "notebook", remote: "remote", voice: "mic", stuprog: "qr"};   // v2.59 휴대폰 6칸에서 쓰던 그림 그대로
  var LABEL = {journal: "수업 기록", remote: "리모컨", voice: "말로 기록", stuprog: "학생 프로그램", ai: "문서 도우미", merge: "파일 합치기", parent: "학부모 문자"};
  var SKIP = {tardy: 1, setup: 1, admin: 1, train: 1, lessonkit: 1, sites: 1};   // tardy = 지각·결석 칸 · 설정류는 설정에서
  var GROUPS = [["class", "수업"], ["room", "우리 반"], ["stu", "학생"], ["etc", "학교·기타"], ["site", "내 사이트"]];
  function sites(){
    if(window.TT_SITES_SEED) try{ TT_SITES_SEED(); }catch(e){}
    var D = TT.store.get("tt_sites_v1", null); return D && D.items ? D.items.filter(function(x){ return x.u && x.id; }) : [];
  }
  function item(id, d){
    d = d || dev();
    if(SP[id]){
      var s = SP[id]; if(s.hr && !homeroom()) return null;
      return {id: id, t: s.t, art: s.art, emoji: s.emoji || "", g: s.g, href: s.href || "", run: d === "phone" && s.ph ? s.ph : s.run || null};
    }
    if(String(id).indexOf("s:") === 0){
      var x = sites().filter(function(y){ return "s:" + y.id === id; })[0]; if(!x) return null;
      return {id: id, t: x.t, art: "", emoji: "🌐", g: "site", site: x};
    }
    var t = typeof ttTool === "function" ? ttTool(id) : null;
    if(!t || !t.ready || !t.href || SKIP[id]) return null;
    if(d === "phone" && t.pc) return null;
    if(d === "pc" && id === "remote") return null;                       // 리모컨은 휴대폰에서 쓰는 것
    if((t.home || t.menu === "homeroom") && !homeroom()) return null;
    if(t.subject && typeof ttPackOnly === "function" && ttPackOnly() && t.subject !== ttPackId()) return null;
    var g = t.menu === "class" ? "class" : t.menu === "homeroom" ? "room" : t.menu === "student" ? "stu" : "etc";
    return {id: id, t: LABEL[id] || t.short || t.name, art: ART[id] || "", emoji: t.icon, tid: id, g: g, href: t.href};
  }
  function all(d){
    var ids = Object.keys(SP).concat((typeof TT_TOOLS !== "undefined" ? TT_TOOLS : []).map(function(t){ return t.id; }), sites().map(function(x){ return "s:" + x.id; }));
    return ids.map(function(id){ return item(id, d); }).filter(Boolean);
  }
  function defaults(d){
    var hr = homeroom();
    if(d === "phone") return [hr ? "att" : "todo", "journal", "remote", "voice", "stuprog", "help"];
    return ["journal", hr ? "parent" : "counsel", "ai", "merge"];       // PC: 왼쪽 메뉴를 누르면 바로 열리는 대표 도구는 뺌
  }
  function list(d){
    d = d || dev(); var o = load();
    return (Array.isArray(o[d]) ? o[d] : defaults(d)).filter(function(id, i, a){ return a.indexOf(id) === i && item(id, d); }).slice(0, MAX);
  }
  function setList(d, L){ var o = load(); if(L) o[d] = L.slice(0, MAX); else delete o[d]; save(o); }

  /* ── 알림 점 ── */
  function dot(id){
    try{
      if(id === "help") return window.TT_FBM && TT_FBM.unseen ? TT_FBM.unseen() : 0;
      if(id === "ask"){ var q = window.TT_POCKET && TT_POCKET.ask ? TT_POCKET.ask() : null; return q ? q.done.length + (q.desk ? q.desk.newN || 0 : 0) : 0; }
    }catch(e){}
    return 0;
  }
  function ico(it, size){
    var A = window.TT_SBART;
    if(A && it.art && A.icon) return A.icon(it.art, size);
    if(A && it.tid && A.toolIcon) return A.toolIcon(it.tid, it.emoji, size);
    if(A && it.g === "site") return '<em class="shL">' + esc(Array.from(String(it.t).trim() || "·")[0]) + "</em>";
    return esc(it.emoji || "•");
  }
  function badge(id){ var n = dot(id); return n ? '<i class="pdot" aria-label="새 소식 ' + n + '개"></i>' : ""; }

  /* ── 쌤비 추천 ── */
  function today(off){ var d = new Date(); d.setDate(d.getDate() - (off || 0)); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); }
  function uses(){ try{ return JSON.parse(localStorage.getItem(USE)) || {}; }catch(e){ return {}; } }
  function visit(id){
    if(!id || isRoom()) return;
    var u = uses(), td = today(), from = today(14), a = (u[id] || []).filter(function(x){ return x > from; });
    if(a.indexOf(td) < 0) a.push(td);
    u[id] = a; try{ localStorage.setItem(USE, JSON.stringify(u)); }catch(e){}
  }
  var tipNow = "";
  function tip(){
    var o = load(), d = dev(); if(o.tipOff) return "";
    var L = list(d);
    if(tipNow && L.indexOf(tipNow) < 0 && (o.no || []).indexOf(tipNow) < 0) return tipNow;     // 한 번 물어본 것은 답할 때까지 그대로
    tipNow = "";
    if(o.tipAt && Date.now() - o.tipAt < 30 * 864e5) return "";
    var u = uses(), from = today(14), best = "", n = 3;
    Object.keys(u).forEach(function(id){
      var c = u[id].filter(function(x){ return x > from; }).length;
      if(c > n && L.indexOf(id) < 0 && (o.no || []).indexOf(id) < 0 && item(id, d)){ best = id; n = c; }
    });
    if(best){ tipNow = best; o.tipAt = Date.now(); TT.store.set(KEY, o); }
    return best;
  }
  function tipHTML(){
    var id = tip(); if(!id) return "";
    var it = item(id), full = list().length >= MAX;
    return '<p class="shTip"><span><i class=tti data-ic=owl></i><b>' + esc(it.t) + "</b>" + (typeof ttJosa === "function" ? ttJosa(it.t, "을").slice(it.t.length) : "을") + " 자주 여시네요.</span>"
      + '<button type="button" data-shyes="' + esc(id) + '">' + (full ? "바꾸기" : "바로가기에 넣기") + '</button><button type="button" data-shno="' + esc(id) + '">괜찮아요</button></p>';
  }

  /* ── 홈에 그리기 (shared/sbhome.js 가 부름) ── */
  function html(){
    if(isRoom()) return "";
    css();
    var d = dev(), L = list(d).map(function(id){ return item(id, d); });
    if(d === "phone"){
      var cells = L.map(function(it){
        return '<button type="button" class="pq" data-sk="' + esc(it.id) + '"><span class="pi">' + ico(it, 24) + badge(it.id) + "</span><b>" + esc(it.t) + "</b></button>";
      });
      if(!cells.length) cells = ['<button type="button" class="pq add" data-shedit><span class="pi">＋</span><b>바로가기 넣기</b></button>'];
      return '<nav class="sbPhQ" aria-label="내 바로가기">' + cells.join("") + "</nav>" + tipHTML();
    }
    var t = tipHTML();
    if(!L.length) return t;                                              // PC: 모두 빼면 줄이 사라짐 (설정 → 꾸미기 → 바로가기)
    return '<nav class="shRow" aria-label="내 바로가기">' + L.map(function(it){
      return '<button type="button" class="sh" data-sk="' + esc(it.id) + '" title="' + esc(it.t) + '"><span>' + ico(it, 17) + "</span><b>" + esc(it.t) + "</b>" + badge(it.id) + "</button>";
    }).join("") + '<button type="button" class="sh ed" data-shedit title="바로가기 바꾸기" aria-label="바로가기 바꾸기"><i class=tti data-ic=pencil></i></button></nav>' + t;
  }
  function go(id){
    var it = item(id); if(!it) return;
    visit(id);
    if(it.site){ if(window.TT_FAVS) TT_FAVS.mark(it.site.id); window.open(it.site.u, "_blank", "noopener"); return; }
    if(it.run){ it.run(); return; }
    if(it.href) location.href = BASE + it.href;
  }

  /* ── 편집 창 (PC·휴대폰 같은 방식) ── */
  var dlg = null, sel = -1, tab = "class", msg = "";
  function draw(){
    var d = dev(), L = list(d), C = all(d), o = load();
    var G = GROUPS.filter(function(g){ return C.some(function(c){ return c.g === g[0]; }); });
    if(!G.some(function(g){ return g[0] === tab; })) tab = G.length ? G[0][0] : "class";
    var slots = "";
    for(var i = 0; i < MAX; i++){
      var it = L[i] ? item(L[i], d) : null;
      slots += it ? '<div class="shS' + (i === sel ? " on" : "") + '"><button type="button" class="in" data-slot="' + i + '" aria-pressed="' + (i === sel) + '"><span>' + ico(it, 20) + "</span><b>" + esc(it.t) + '</b></button><button type="button" class="x" data-del="' + i + '" aria-label="' + esc(it.t) + ' 빼기">✕</button></div>'
        : '<div class="shS empty"><i>' + (i + 1) + "</i></div>";
    }
    var owl = window.TT_SBART && TT_SBART.svg ? TT_SBART.svg({item: "toolbag", size: 54}) : "🦉";
    dlg.innerHTML = '<div class="shH"><span class="ow" aria-hidden="true">' + owl + '</span><div><b>내 바로가기 · ' + (d === "phone" ? "휴대폰" : "PC") + '</b><small role="status">' + esc(msg || (sel >= 0 ? "바꿀 칸을 누르면 자리 바꾸기 · 아래를 누르면 갈아 끼우기" : "아래에서 눌러 넣기 · 칸 두 개를 차례로 누르면 자리 바꾸기")) + '</small></div><button type="button" class="cl" data-close aria-label="닫기">✕</button></div>'
      + '<div class="shSs">' + slots + "</div>"
      + '<div class="shTs" role="tablist">' + G.map(function(g){ return '<button type="button" role="tab" data-tab="' + g[0] + '" aria-selected="' + (g[0] === tab) + '">' + g[1] + "</button>"; }).join("") + "</div>"
      + '<div class="shCs">' + C.filter(function(c){ return c.g === tab; }).map(function(c){
          var on = L.indexOf(c.id) >= 0;
          return '<button type="button" class="shC' + (on ? " on" : "") + '" data-add="' + esc(c.id) + '" aria-pressed="' + on + '"><span>' + ico(c, 20) + "</span><b>" + esc(c.t) + "</b>" + (on ? "<u>✓</u>" : "") + "</button>";
        }).join("") + "</div>"
      + '<div class="shF"><label><input type="checkbox" data-tipon' + (o.tipOff ? "" : " checked") + '> 쌤비 추천</label><button type="button" data-reset>처음대로</button><button type="button" class="ok" data-close>완료</button></div>';
  }
  function open(preset){
    if(isRoom()) return;
    css();
    if(!dlg){
      dlg = document.createElement("dialog"); dlg.id = "shDlg"; dlg.setAttribute("aria-label", "내 바로가기 바꾸기"); document.body.appendChild(dlg);
      dlg.addEventListener("click", function(e){
        e.stopPropagation();
        if(e.target === dlg){ dlg.close(); return; }
        var b = e.target.closest("button"); if(!b) return;
        var d = dev(), L = list(d); msg = "";
        if(b.hasAttribute("data-close")){ dlg.close(); return; }
        if(b.hasAttribute("data-reset")){ setList(d, null); sel = -1; msg = "처음 모습으로 되돌렸어요"; }
        else if(b.dataset.tab){ tab = b.dataset.tab; }
        else if(b.dataset.del != null){ L.splice(+b.dataset.del, 1); sel = -1; setList(d, L); }
        else if(b.dataset.slot != null){
          var i = +b.dataset.slot;
          if(sel < 0) sel = i; else if(sel === i) sel = -1;
          else { var t = L[i]; L[i] = L[sel]; L[sel] = t; sel = -1; setList(d, L); msg = "자리를 바꿨어요"; }
        }else if(b.dataset.add){
          var id = b.dataset.add, at = L.indexOf(id);
          if(sel >= 0){ if(at >= 0){ L[at] = L[sel]; } L[sel] = id; sel = -1; setList(d, L); }
          else if(at >= 0){ L.splice(at, 1); setList(d, L); }
          else if(L.length < MAX){ L.push(id); setList(d, L); }
          else msg = "6칸이 꽉 찼어요 — 바꿀 칸을 먼저 누르세요";
        }
        draw();
      });
      dlg.addEventListener("change", function(e){ if(e.target.hasAttribute("data-tipon")){ var o = load(); o.tipOff = !e.target.checked; save(o); } });
    }
    sel = -1; msg = "";
    if(preset && item(preset)){ tab = item(preset).g; msg = "바꿀 칸을 누른 뒤 ‘" + item(preset).t + "’를 누르세요"; }
    draw(); if(!dlg.open) dlg.showModal();
  }

  /* ── 홈에서 누르기 · 휴대폰은 길게 누르면 편집 ── */
  var hold = 0, held = 0, px = 0, py = 0;
  function stop(){ clearTimeout(hold); hold = 0; }
  if(HOME){
    document.addEventListener("click", function(e){
      var b = e.target.closest && e.target.closest("[data-sk],[data-shedit],[data-shyes],[data-shno]"); if(!b) return;
      e.preventDefault(); e.stopPropagation();
      if(held && Date.now() - held < 900){ held = 0; return; }           // 길게 눌러 편집을 연 직후의 누름은 무시
      if(b.hasAttribute("data-shedit")){ open(); return; }
      if(b.dataset.shyes){
        var id = b.dataset.shyes, L = list();
        if(L.length < MAX){ L.push(id); tipNow = ""; setList(dev(), L); TT.ui.toast("바로가기에 넣었어요"); }
        else { tipNow = ""; open(id); window.dispatchEvent(new Event("tt-short-change")); }
        return;
      }
      if(b.dataset.shno){ var o = load(); o.no = (o.no || []).concat(b.dataset.shno).slice(-40); tipNow = ""; save(o); return; }
      try{ sessionStorage.setItem("mob_from", "write"); }catch(x){}
      go(b.dataset.sk);
    }, true);
    document.addEventListener("pointerdown", function(e){
      held = 0;
      var b = e.target.closest && e.target.closest(".sbPhQ [data-sk]"); if(!b || !phone()) return;
      px = e.clientX; py = e.clientY; stop();
      hold = setTimeout(function(){ held = Date.now(); if(navigator.vibrate) try{ navigator.vibrate(15); }catch(x){} open(); }, 550);
    }, true);
    document.addEventListener("pointerup", function(){ stop(); if(held) held = Date.now(); }, true);
    document.addEventListener("pointercancel", stop, true);
    document.addEventListener("pointermove", function(e){ if(hold && Math.abs(e.clientX - px) + Math.abs(e.clientY - py) > 12) stop(); }, true);
    document.addEventListener("contextmenu", function(e){ if(phone() && e.target.closest && e.target.closest(".sbPhQ")) e.preventDefault(); }, true);
  }else{
    var count = function(){                                              // 도구 화면: 어떤 도구를 연 날인지만 이 기기에
      var m = location.pathname.match(/\/apps\/([^\/]+)\//), id = m ? m[1] : "";
      if(id === "sguide") id = /[?&]tab=counsel/.test(location.search) ? "counsel" : "gquick";
      if(id === "short" && /[?&]tab=(vote|assign)\b/.test(location.search)) id = "vote";
      if(window.top === window) visit(id);
    };
    if(document.readyState === "complete") count(); else window.addEventListener("load", count);
  }

  var styled = false;
  function css(){
    if(styled) return; styled = true;
    var s = document.createElement("style");
    s.textContent = ".shRow{display:flex;flex-wrap:nowrap;gap:6px;margin:0 0 14px;min-width:0}"
      + ".shRow .sh{position:relative;flex:0 1 auto;min-width:0;display:flex;align-items:center;justify-content:center;gap:6px;height:36px;padding:0 12px;border:1px solid var(--t-line);border-radius:999px;background:var(--t-card);color:var(--t-ink);font:inherit;font-size:13.5px;cursor:pointer}"
      + ".shRow .sh:hover{border-color:var(--t-accent);background:var(--t-accent-soft)}"
      + ".shRow .sh span{display:grid;place-items:center;color:var(--t-accent);flex:none}.shRow .sh b{font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}"
      + ".shRow .ed{flex:none;margin-left:auto;width:36px;padding:0;border-color:transparent;background:none;opacity:.55}.shRow .ed:hover{opacity:1}"
      + "@media (min-width:761px) and (max-height:700px){html body:has(.shRow) #sbHero{margin-bottom:8px!important}html body:has(.shRow) #sbHero .top{margin-bottom:8px!important}html body:has(.shRow) .shRow{margin-bottom:6px}html body:has(.shRow) .shRow .sh{height:32px}html body:has(.shRow) #sbCredit{padding-top:2px!important;padding-bottom:2px!important}}"
      + "@media (min-width:761px) and (max-height:800px){.shRow:has(+.shTip){display:none}.shTip{padding:2px 8px;margin-bottom:6px}.shTip button{min-height:28px}}"
      + ".shRow .pdot{position:absolute;top:1px;right:3px;width:9px;height:9px;border-radius:50%;background:#e5484d}"
      + "html.mob .sbPhQ .pq{-webkit-touch-callout:none;user-select:none;-webkit-user-select:none;min-width:0}"
      + "html.mob .sbPhQ b{max-width:100%;overflow:hidden;text-overflow:ellipsis}"
      + ".shL{font-style:normal;font-weight:800;font-size:.95em}"
      + ".shTip{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:0 0 12px;padding:8px 12px;border:1px dashed var(--t-accent);border-radius:12px;font-size:13.5px}"
      + ".shTip span{flex:1 1 180px}.shTip button{font:inherit;font-size:13px;min-height:32px;padding:0 12px;border-radius:999px;border:1px solid var(--t-line);background:var(--t-card);color:var(--t-ink);cursor:pointer}"
      + ".shTip button:first-of-type{background:var(--t-accent);border-color:var(--t-accent);color:#fff}"
      + "#shDlg{width:min(560px,calc(100vw - 20px));max-height:calc(100dvh - 20px);padding:14px;border:1px solid var(--t-line,#ddd);border-radius:20px;background:var(--t-card,#fff);color:var(--t-ink,#222);font-family:var(--t-font,inherit);overflow:hidden}"
      + "#shDlg[open]{display:flex;flex-direction:column;gap:10px}#shDlg::backdrop{background:rgba(0,0,0,.4)}"
      + "#shDlg button{font:inherit;color:inherit;cursor:pointer}"
      + "#shDlg .shH{display:flex;align-items:center;gap:8px}#shDlg .shH div{flex:1;min-width:0}#shDlg .shH b{display:block;font-size:17px}#shDlg .shH small{display:block;font-size:12.5px;color:var(--t-sub,#667);min-height:2.6em;line-height:1.3}"
      + "#shDlg .ow{flex:none;width:54px;height:54px;overflow:hidden}#shDlg .ow svg{width:54px;height:54px}"
      + "#shDlg .cl{border:0;background:none;font-size:18px;align-self:flex-start;min-width:32px;min-height:32px}"
      + "#shDlg .shSs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;flex:none}"
      + "#shDlg .shS{position:relative;height:62px;border:1px solid var(--t-line,#ddd);border-radius:14px;display:grid}"
      + "#shDlg .shS.on{border:2px solid var(--t-accent,#2f6fb5);background:var(--t-accent-soft,#eef)}"
      + "#shDlg .shS.empty{border-style:dashed;place-items:center}#shDlg .shS.empty i{font-style:normal;color:var(--t-faint,#aaa)}"
      + "#shDlg .shS .in{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;border:0;background:none;min-width:0;padding:4px}"
      + "#shDlg .shS .x{position:absolute;top:1px;right:1px;border:0;background:none;font-size:12px;width:26px;height:26px;opacity:.55}"
      + "#shDlg span{display:grid;place-items:center;color:var(--t-accent,#2f6fb5)}"
      + "#shDlg b{font-size:13px;letter-spacing:-.02em;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}"
      + "#shDlg .shTs{display:flex;gap:4px;flex:none;overflow-x:auto;scrollbar-width:none}"
      + "#shDlg .shTs button{flex:1 0 auto;min-height:34px;padding:0 8px;border:1px solid var(--t-line,#ddd);border-radius:999px;background:none;font-size:13px;white-space:nowrap}"
      + "#shDlg .shTs [aria-selected=true]{background:var(--t-accent,#2f6fb5);border-color:var(--t-accent,#2f6fb5);color:#fff;font-weight:700}"
      + "#shDlg .shCs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;align-content:start;height:204px;min-height:96px;flex:0 1 auto;overflow-y:auto}"
      + "#shDlg .shC{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;height:64px;padding:4px 2px;border:1px solid var(--t-line,#ddd);border-radius:12px;background:none;min-width:0}"
      + "#shDlg .shC b{font-weight:600;font-size:12px;white-space:normal;line-height:1.2;text-align:center;word-break:keep-all;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}#shDlg .shC.on{background:var(--t-accent-soft,#eef);border-color:var(--t-accent,#2f6fb5)}#shDlg .shC u{position:absolute;top:2px;right:6px;text-decoration:none;font-size:12px;color:var(--t-accent,#2f6fb5)}"
      + "#shDlg .shF{display:flex;align-items:center;gap:8px;flex:none}#shDlg .shF label{margin-right:auto;font-size:13px;display:flex;align-items:center;gap:6px}"
      + "#shDlg .shF button{min-height:38px;padding:0 14px;border:1px solid var(--t-line,#ddd);border-radius:12px;background:none;font-size:14px}#shDlg .shF .ok{background:var(--t-accent,#2f6fb5);border-color:var(--t-accent,#2f6fb5);color:#fff;font-weight:700}";
    document.head.appendChild(s);
  }
  window.TT_SHORT = {html: html, open: open, list: list, item: item, go: go, dot: dot};
})();
