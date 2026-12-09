/* 쌤 노트 — 켜면 저절로 열기 (v2.134) · PLAN_자동실행
   웹페이지는 컴퓨터 시작프로그램에 스스로 등록할 수 없어요(브라우저가 막음).
   그래서 [① 앱 설치] 뒤에 브라우저에 맞는 '자동 시작' 방법을 한 번에 안내합니다.
   저장: tt_autostart_v1 = {done: 1, asked: 1}  (이 기기에만, 개인정보 없음) */
(function(){
  var KEY = "tt_autostart_v1";
  function ld(){ try{ return JSON.parse(localStorage.getItem(KEY)) || {}; }catch(e){ return {}; } }
  function sv(o){ try{ localStorage.setItem(KEY, JSON.stringify(o)); }catch(e){} }
  var ua = navigator.userAgent;
  var phone = /Android|iPhone|iPad|iPod/.test(ua);
  var br = /Edg\//.test(ua) ? "edge" : /OPR\/|Whale\/|SamsungBrowser/.test(ua) ? "other" : /Chrome\//.test(ua) ? "chrome" : "other";
  function standalone(){ return matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true; }
  function el(t, c, x){ var e = document.createElement(t); if(c) e.className = c; if(x != null) e.textContent = x; return e; }
  function html(t, c, h){ var e = el(t, c); e.innerHTML = h; return e; }
  function copy(t, done){ try{ navigator.clipboard.writeText(t).then(function(){ done(true); }, function(){ done(false); }); }catch(e){ done(false); } }

  /* 옛 방식(안 될 때): 시작프로그램 폴더에 실행 파일을 만드는 파일 — 한 번 더블클릭 */
  function cmdFile(){
    var url = new URL("./", location.href).href, exe = br === "edge" ? "msedge" : "chrome";
    var L = 'start "" ' + exe + ' --app="' + url + '"';
    var bat = ["@echo off", "rem ssam note auto start setup (jidangmath with Claude)",
      'set "F=%APPDATA%\\Microsoft\\Windows\\Start Menu\\Programs\\Startup\\ssamnote_start.cmd"',
      'if not exist "%F%" goto install',
      'choice /c UR /m " Auto start is already on. [U] Update  [R] Remove"', "if errorlevel 2 goto remove",
      ":install", '> "%F%" echo @echo off', '>> "%F%" echo ' + L,
      "echo.", "echo  [OK] Ssam Note will open when this PC starts. (Run this file again to remove.)", "echo.", L, "timeout /t 6 >nul", "exit /b",
      ":remove", 'del "%F%"', "echo  [OK] Auto start is now OFF.", "timeout /t 4 >nul", ""].join("\r\n");
    var a = el("a"); a.href = URL.createObjectURL(new Blob([bat], {type: "application/octet-stream"})); a.download = "ssamnote_start.cmd";
    document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); }, 800);
  }

  /* o.install(cb) = 설치 창 열기(index.html이 넘겨 줌), o.installed = 이미 설치됨 */
  function open(o){
    o = o || {};
    var d = el("dialog"), f = el("form"); d.appendChild(f); document.body.appendChild(d);
    d.addEventListener("close", function(){ d.remove(); });
    f.addEventListener("submit", function(e){ e.preventDefault(); });
    function close(){ d.close(); }
    function acts(btns){ var a = el("div", "acts"), r = el("div", "r"); a.appendChild(el("span")); btns.forEach(function(b){ r.appendChild(b); }); a.appendChild(r); f.appendChild(a); }
    function btn(txt, cls, fn){ var b = el("button", "btn" + (cls ? " " + cls : ""), txt); b.type = "button"; b.onclick = fn; return b; }

    f.appendChild(el("h2", "", "📲 앱 설치 · 켜면 저절로 열기"));
    if(phone){
      f.appendChild(html("p", "", "휴대폰은 앱이 <b>켜질 때 저절로 열리는 기능이 없어요.</b> 홈 화면의 🦉 쌤 노트 아이콘을 한 번 누르면 열려요.<br>아침 알림은 <b>텔레그램 브리핑</b>이 대신 해 줘요."));
      acts([btn("알겠어요", "primary", close)]); d.showModal(); return;
    }
    var inst = o.installed || standalone();
    var ol = el("ul"); ol.style.cssText = "list-style:none;padding-left:0;line-height:1.7;margin:.4em 0";
    var li1 = el("li"); li1.innerHTML = inst ? "<b>① 설치</b> ✅ 이미 앱으로 설치되어 있어요" : "<b>① 설치</b> — 아래 [앱 설치] 단추를 누르세요" + (br === "edge" ? "<br><small>설치 창에서 <b>‘장치 로그인 시 자동 시작’에 ☑ 체크</b>하면 ②가 이걸로 끝나요.</small>" : "");
    var li2 = el("li"); li2.innerHTML = "<b>② 켜면 저절로 열기</b>";
    var adr = br === "edge" ? "edge://apps" : "chrome://apps";
    var how = br === "edge" ? "<li>아래 [주소 복사]를 누르고, 새 탭 주소창에 <b>붙여 넣기</b> (Ctrl+V · Enter)</li><li>쌤 노트 오른쪽 <b>⋯</b> 누르기</li><li><b>장치 로그인 시 자동 시작</b> 켜기</li>"
      : br === "chrome" ? "<li>아래 [주소 복사]를 누르고, 새 탭 주소창에 <b>붙여 넣기</b> (Ctrl+V · Enter)</li><li>쌤 노트 아이콘을 <b>마우스 오른쪽 단추</b>로 누르기</li><li><b>로그인할 때 앱 시작</b> 켜기</li>" : "";
    if(how){ var u = el("ul"); u.style.cssText = "list-style:decimal;padding-left:1.2em;margin:.3em 0;font-size:.95em"; u.innerHTML = how; li2.appendChild(u); }
    else li2.appendChild(html("div", "", "<small>이 브라우저는 안내를 드릴 수 없어요. <b>크롬·엣지</b>에서 설치하거나, 아래 ‘안 될 때’ 방법을 써 주세요.</small>"));
    ol.appendChild(li1); ol.appendChild(li2); f.appendChild(ol);
    var det = el("details"); det.style.cssText = "font-size:.85em;margin:.4em 0";
    det.appendChild(el("summary", "", "안 될 때 (학교 PC에서 앱 설치가 막혔다면)"));
    det.appendChild(html("p", "", "파일을 받아 <b>한 번 더블클릭</b>하면 켤 때 쌤 노트가 열려요. 파란 ‘PC 보호’ 창이 뜨면 <b>추가 정보 → 실행</b>. 다시 실행하면 해제할 수 있어요."));
    det.appendChild(btn("⬇ 시작 파일 받기", "", cmdFile)); f.appendChild(det);

    var bs = [btn(o.after ? "나중에 할게요" : "닫기", "", function(){ var s = ld(); s.asked = 1; sv(s); close(); })];
    if(how && br !== "other"){
      var cp = btn("📋 " + adr + " 주소 복사", "", function(){ copy(adr, function(ok){ cp.textContent = ok ? "✅ 복사됨 — 새 탭에 붙여 넣기" : adr + " 를 직접 입력하세요"; }); });
      bs.push(cp);
    }
    var inst2 = !inst && o.install;
    if(inst2) bs.push(btn("📲 앱 설치", "primary", function(){ o.install(function(ok){ if(ok){ li1.innerHTML = "<b>① 설치</b> ✅ 설치했어요" + (br === "edge" ? " (설치 창 체크를 못 했다면 ②로)" : ""); } }); }));
    bs.push(btn("✔ 했어요", inst2 ? "" : "primary", function(){ var s = ld(); s.done = 1; s.asked = 1; sv(s); close(); if(window.TT && TT.ui) TT.ui.toast("🦉 다음엔 컴퓨터를 켜면 제가 먼저 인사할게요"); }));
    acts(bs); d.showModal();
  }

  /* 앱 창으로 열었는데 아직 안 했다면, 딱 한 번만 살짝 물어봄 */
  function nudge(){
    if(phone || !standalone()) return;
    var s = ld(); if(s.done || s.asked) return;
    setTimeout(function(){
      s = ld(); if(s.done || s.asked || !window.TT || !TT.ui) return;
      s.asked = 1; sv(s);
      TT.ui.toast("🦉 컴퓨터를 켜면 쌤 노트가 저절로 열리게 할까요?", function(){ open({installed: true}); }, "방법 보기", 15000);
    }, 6000);
  }
  window.TT_AUTOSTART = {open: open, nudge: nudge, browser: br};
})();
