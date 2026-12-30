/* 쌤 노트 v2.98 · 🤝 학년부장과 나누기 (PLAN_연락처 7단계) — shared/clsbook.js 다음에 불러옵니다.
   · 담임: 학년부장 화면에 뜬 숫자 6자리를 넣어 허락 → 나눔 전용 보관함 칸(임의 열쇠)에 잠긴 글자를 올림. 번호가 바뀌면 다시 올리고, 언제든 끝낼 수 있음.
     기간(길어도 학년말)이 지나면 칸을 지움. 나눔 기록은 우리 반 연락처 안에(잠긴 채) 둠.
   · 학년부장: 받은 연락처는 이 기기에 저장하지 않고 열 때마다 받아 옴. 이 기기에는 '칸 열쇠'만 학년부장 비밀번호로 잠가 ttcls_in 에 둠
     (tt_ 밖 → 전체 백업·보관함 동기화에 안 들어감). 교실 기기에서는 열 수 없음. */
(function(){
  "use strict";
  var C = window.TT_CLS; if(!C || window.TT_CLSH) return;
  var H_ = C._, IN = "ttcls_in", APP = "ssamnote-class-in", SLOT = "tt_cb_v1", PRE = "나눔:", ITER = 310000, IDLE = 3 * 60000, AWAY = 60000, MINPW = 10;
  var enc = new TextEncoder(), dec = new TextDecoder(), esc = H_.esc;
  function J(s){ try{ return JSON.parse(s); }catch(e){ return null; } }
  function ymd(d){ var p = function(x){ return ("0" + x).slice(-2); }; return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()); }
  function today(){ return ymd(new Date()); }
  function yearEnd(){ return ymd(new Date(H_.schoolYear(Date.now()) + 1, 2, 0)); }   // 2월 마지막 날
  function until(days){ if(!days) return yearEnd(); var d = new Date(); d.setDate(d.getDate() + days); var u = ymd(d), e = yearEnd(); return u > e ? e : u; }
  function md(s){ var a = String(s || "").split("-"); return a.length > 2 ? (+a[1]) + "/" + (+a[2]) : ""; }
  function vault(){
    return new Promise(function(ok, no){ if(H_.room() || (!window.TT_VAULT && !(window.TT && TT.vault))) return no(new Error("NOSRV")); var n = 0; (function w(){ if(window.TT_VAULT) return ok(window.TT_VAULT()); if(++n > 40) return no(new Error("NOSRV")); setTimeout(w, 100); })(); })
      .then(function(v){ var s = v.server(); if(!s.url || !s.hasPw) throw new Error("NOSRV"); return v; });
  }
  function err(e){
    var m = String(e && e.message || e);
    if(/^MSG:.*칠판/.test(m)) return "그 숫자로 기다리는 '반 받기'가 없어요. 학년부장 화면의 숫자를 다시 확인해 주세요.";   // 연결 숫자 방식을 칠판과 함께 씀
    return {NOSRV: "먼저 설정 → 기기 연결에서 이 기기를 보관함에 '내 기기'로 연결해 주세요.", PASS: "비밀번호가 맞지 않아요.", SHORT: "비밀번호는 " + MINPW + "자 이상으로 정해 주세요.", NOSTOP: "나눔을 끝내지 못했어요. 인터넷을 확인하고 다시 해 주세요."}[m] || (/^MSG:/.test(m) ? m.slice(4) : C.errText(e));
  }
  function must(r){ if(!r || r.error) throw new Error("MSG:" + (r && r.error || "보내지 못했어요.")); return r; }

  /* ── 담임 쪽 ── */
  var pushed = {};
  function active(d){ return (d && d.shares || []).filter(function(s){ return !s.off; }); }
  function content(d, s){
    return {v: 1, kind: "ssam-share", cls: s.cls, from: s.from, until: s.until, st: !!s.st,
      list: d.list.map(function(e){ return {no: e.no, name: e.name, s: s.st ? e.s || "" : "", g: e.g || [], first: !s.st && e.first === "s" ? "" : e.first || ""}; })};
  }
  /* 칸을 지움. 이미 없으면 끝난 것으로 봄 */
  function drop(v, s){ return v.cbWipe(s.cred).then(function(r){ if(!r.error) return; return v.cbPull(s.cred, SLOT, 0).then(function(p){ if(!p.gone) throw new Error("NOSTOP"); }); }); }
  function markOff(ids){ var d = C.data(); if(!d || !ids.length) return Promise.resolve(); d.shares.forEach(function(s){ if(ids.indexOf(s.cred.id) >= 0 && !s.off) s.off = Date.now(); }); return C.save(d).then(function(){ return C.sync(); }); }
  var ticking = null;
  function tick(){
    if(ticking || !active(C.data()).length) return ticking || Promise.resolve();
    ticking = vault().then(function(v){
      var d = C.data(); if(!d) return; var off = [];
      return active(d).reduce(function(p, s){
        return p.then(function(){
          if(s.until < today()) return drop(v, s).then(function(){ off.push(s.cred.id); }, function(){});
          var body = content(d, s), h = JSON.stringify(body); if(pushed[s.cred.id] === h) return;
          return v.cbPush(s.cred, SLOT, body).then(function(r){ if(!r.error) pushed[s.cred.id] = h; else if(r.gone) off.push(s.cred.id); });
        });
      }, Promise.resolve()).then(function(){ return markOff(off); });
    }).catch(function(){}).then(function(){ ticking = null; });
    return ticking;
  }
  function stopAll(){
    var L = active(C.data()); if(!L.length) return Promise.resolve();
    return vault().then(function(v){ return L.reduce(function(p, s){ return p.then(function(){ return drop(v, s); }); }, Promise.resolve()); })
      .then(function(){ return markOff(L.map(function(s){ return s.cred.id; })); }, function(){ throw new Error("NOSTOP"); });
  }
  function manage(){
    var d = H_.dialog("<h3><i class=tti data-ic=group></i>학년부장과 나누기</h3><div id='shb'></div>"), B = d.querySelector("#shb"), found = null, days = 0;
    function list(){
      var L = active(C.data());
      B.innerHTML = (L.length ? L.map(function(s){ return '<div class="shr"><span><b>' + esc(s.to) + "</b><small>" + md(s.until) + "까지 · " + (s.st ? "학생+보호자" : "보호자만") + '</small></span><button type="button" class="btn" data-w="stop" data-id="' + esc(s.cred.id) + '">나눔 끝내기</button></div>'; }).join("") : "<p>지금 나누고 있는 사람이 없어요.</p>")
        + "<p>학년부장이 <b>학교 → 📇 연락처 → 🤝 학년 → ＋ 반 받기</b>를 누르면 숫자 6자리가 떠요. 그 숫자를 여기에 넣으세요.</p>"
        + '<form class="shf" autocomplete="off"><input inputmode="numeric" maxlength="6" placeholder="숫자 6자리" aria-label="학년부장 화면의 숫자 6자리"><button type="submit" class="btn primary">찾기</button></form>'
        + '<div class="acts"><span class="sp er"></span><button type="button" class="btn" data-w="x">닫기</button></div>';
      B.querySelector("form").onsubmit = function(ev){
        ev.preventDefault(); var code = B.querySelector("input").value.replace(/\D/g, ""), E = B.querySelector(".er"); E.textContent = "찾는 중…";
        vault().then(function(v){ return v.pairLook({code: code}); }).then(must).then(function(r){
          if(String(r.room).indexOf(PRE) !== 0) throw new Error("MSG:학년부장의 '반 받기' 숫자가 아니에요.");
          found = {code: code, to: String(r.room).slice(PRE.length) || "학년부장"}; ask();
        }).catch(function(x){ E.textContent = err(x); });
      };
    }
    function ask(){
      B.innerHTML = "<p><b>" + esc(found.to) + "</b> 선생님이 맞나요? 맞으면 기간을 고르고 나누세요.</p>"
        + '<div class="cch" role="group" aria-label="기간">' + [[7, "1주"], [30, "1개월"], [0, "학년말(" + md(yearEnd()) + ")"]].map(function(o){ return '<button type="button" data-w="days" data-v="' + o[0] + '" aria-pressed="' + (days === o[0]) + '">' + o[1] + "</button>"; }).join("") + "</div>"
        + '<label class="shk"><input type="checkbox" id="shs"> 학생 본인 번호도 함께 (끄면 보호자 번호만)</label>'
        + '<label class="shk"><input type="checkbox" id="shok"> 학교의 수집·이용 동의 범위 안에서, 학년 업무에만 쓰도록 나눠요</label>'
        + '<div class="acts"><span class="sp er"></span><button type="button" class="btn" data-w="back">취소</button><button type="button" class="btn primary" data-w="go">나누기</button></div>';
    }
    function go(btn){
      var E = B.querySelector(".er"); if(!B.querySelector("#shok").checked){ E.textContent = "아래 확인에 표시해 주세요."; return; }
      var st = B.querySelector("#shs").checked, cur = C.data(), Hm = H_.home(), T = ""; try{ T = TT.school.load().teacher || ""; }catch(e){}
      var s = {to: found.to, cls: String(Hm ? Hm.name : cur.cls || "우리 반").slice(0, 20), from: String(T).slice(0, 12), until: until(days), st: st, at: Date.now(), off: 0}, code = found.code;
      btn.disabled = true; E.textContent = "나누는 중…";
      vault().then(function(v){
        return v.cbCreate().then(must).then(function(r){
          s.cred = r.cred;
          return v.cbPush(s.cred, SLOT, content(cur, s)).then(must).then(function(){ var d2 = C.data(); if(!d2) throw new Error("LOCKED"); d2.shares.push(s); return C.save(d2); })   // 기록을 먼저 남겨야 언제든 끝낼 수 있음
            .then(function(){ return v.pairOk({code: code, cred: s.cred, label: s.cls, by: s.from}).then(must).catch(function(x){ return drop(v, s).then(function(){ return markOff([s.cred.id]); }).then(function(){ throw x; }, function(){ throw x; }); }); });
        });
      }).then(function(){ C.sync(); H_.toast("🤝 " + s.to + " 선생님과 나눴어요"); list(); }, function(x){ btn.disabled = false; E.textContent = err(x); });
    }
    d.addEventListener("click", function(ev){
      var w = ev.target.closest("[data-w]"); if(!w) return; var k = w.dataset.w;
      if(k === "x") d.close(); else if(k === "back") list(); else if(k === "days"){ days = +w.dataset.v; Array.prototype.forEach.call(B.querySelectorAll("[data-w=days]"), function(b){ b.setAttribute("aria-pressed", b === w); }); }
      else if(k === "go") go(w);
      else if(k === "stop"){
        var s = active(C.data()).filter(function(x){ return x.cred.id === w.dataset.id; })[0]; if(!s || !confirm(s.to + " 선생님과의 나눔을 끝낼까요?")) return;
        var E = B.querySelector(".er"); E.textContent = "끝내는 중…"; w.disabled = true;
        vault().then(function(v){ return drop(v, s); }).then(function(){ return markOff([s.cred.id]); }).then(function(){ H_.toast("나눔을 끝냈어요"); list(); }, function(x){ w.disabled = false; E.textContent = err(x); });
      }
    });
    list();
  }

  /* ── 학년부장 쪽 ── */
  var mem = null, timer = 0, hidAt = 0, box = null, live = {}, notes = [], pend = [], sel = "", pick = "", q = "", dlgs = [], pairing = null;
  function raw(){ return J(localStorage.getItem(IN) || "null"); }
  function write(d, k, salt){
    var iv = crypto.getRandomValues(new Uint8Array(12));
    return crypto.subtle.encrypt({name: "AES-GCM", iv: iv, additionalData: enc.encode(APP)}, k, enc.encode(JSON.stringify(d))).then(function(ct){ localStorage.setItem(IN, JSON.stringify({v: 1, salt: H_.b64(salt), iter: ITER, iv: H_.b64(iv), ct: H_.b64(new Uint8Array(ct))})); });
  }
  function save(){ return mem ? write(mem.d, mem.k, mem.salt) : Promise.reject(new Error("LOCKED")); }
  function create(pass, me){
    if(H_.room()) return Promise.reject(new Error("ROOM"));
    if(String(pass).length < MINPW) return Promise.reject(new Error("SHORT"));
    var salt = crypto.getRandomValues(new Uint8Array(16)), d = {v: 1, me: me, list: []};
    return H_.keyOf(pass, salt, ITER).then(function(k){ return write(d, k, salt).then(function(){ mem = {d: d, k: k, salt: salt}; touch(); }); });
  }
  function open(pass){
    var e = raw(); if(!e) return Promise.reject(new Error("EMPTY"));
    var salt = H_.unb64(e.salt);
    return H_.keyOf(pass, salt, +e.iter || ITER).then(function(k){
      return crypto.subtle.decrypt({name: "AES-GCM", iv: H_.unb64(e.iv), additionalData: enc.encode(APP)}, k, H_.unb64(e.ct)).then(function(pt){ var d = J(dec.decode(new Uint8Array(pt))); mem = {d: {v: 1, me: d.me || "", list: d.list || []}, k: k, salt: salt}; touch(); }, function(){ throw new Error("PASS"); });
    });
  }
  function touch(){ if(!mem) return; clearTimeout(timer); timer = setTimeout(close, IDLE); }
  function close(){ var was = !!mem; mem = null; live = {}; sel = ""; q = ""; clearTimeout(timer); dlgs.splice(0).forEach(function(d){ try{ d.close(); }catch(e){} d.remove(); }); if(was) draw(); }
  document.addEventListener("visibilitychange", function(){ if(document.hidden){ hidAt = Date.now(); if(mem){ clearTimeout(timer); timer = setTimeout(close, AWAY); } } else if(mem){ if(hidAt && Date.now() - hidAt > AWAY) close(); else touch(); } });
  window.addEventListener("pagehide", close);
  window.addEventListener("storage", function(e){ if(e.key === IN || e.key === null) close(); });
  document.addEventListener("pointerdown", function(){ touch(); }, true);
  function alive(){ return box && box.isConnected; }
  /* 받아 둔 칸 열쇠로 지금 내용을 받아 옴 (저장하지 않음) */
  function load(){
    if(!mem) return Promise.resolve();
    var added = pend.splice(0); added.forEach(function(x){ mem.d.list.push(x); });
    return (added.length ? save() : Promise.resolve()).then(function(){
      if(!mem.d.list.length) return;
      return vault().then(function(v){
        return Promise.all(mem.d.list.slice().map(function(x){
          function gone(why){ if(!mem) return; mem.d.list = mem.d.list.filter(function(y){ return y !== x; }); delete live[x.cred.id]; notes.push(x.label + ": " + why); }
          return v.cbPull(x.cred, SLOT, 0).then(function(r){
            if(!mem) return;
            if(r.gone) return gone("담임이 나눔을 끝냈어요");
            var o = r.obj; if(r.error || !o || o.kind !== "ssam-share"){ live[x.cred.id] = {err: "지금은 불러오지 못했어요"}; return; }
            if(o.until < today()) return v.cbWipe(x.cred).then(function(){ gone("나눔 기간이 끝났어요"); });
            live[x.cred.id] = o;
          });
        })).then(function(){ return mem ? save() : null; });
      }).catch(function(x){ if(mem) mem.d.list.forEach(function(y){ live[y.cred.id] = {err: err(x)}; }); });
    }).then(draw);
  }
  function render(el){ H_.css(); box = el; draw(); if(mem) load(); }
  function draw(){
    if(!alive()) return;
    if(H_.room()){ box.innerHTML = '<div class="msg">교실 기기(공용)에서는 열 수 없어요.</div>'; return; }
    if(!mem) return raw() ? locked() : fresh();
    opened();
  }
  function fresh(){
    var T = ""; try{ T = TT.school.load().teacher || ""; }catch(e){}
    box.innerHTML = '<form class="lock" autocomplete="off"><b><i class=tti data-ic=group></i>학년 연락처 (학년부장)</b><span class="note">담임이 허락한 반의 연락처를 열 때마다 받아 봐요. 이 기기에 번호를 저장하지 않아요.</span>'
      + '<input id="hn" maxlength="14" placeholder="받는 사람 (예: 3학년부장 ○○○)" aria-label="받는 사람" value="' + esc(T) + '">'
      + '<input type="password" id="h1" placeholder="새 학년 연락처 비밀번호 (' + MINPW + '자 이상)" autocomplete="off"><input type="password" id="h2" placeholder="한 번 더" autocomplete="off">'
      + '<span class="er"></span><button type="submit" class="btn primary">만들기</button></form>';
    box.querySelector("form").onsubmit = function(ev){
      ev.preventDefault(); var E = box.querySelector(".er"), n = box.querySelector("#hn").value.trim(), a = box.querySelector("#h1").value;
      if(!n){ E.textContent = "담임이 알아볼 수 있게 받는 사람을 적어 주세요."; return; }
      if(a !== box.querySelector("#h2").value){ E.textContent = "두 번 넣은 비밀번호가 달라요."; return; }
      E.textContent = "만드는 중…"; create(a, n).then(function(){ draw(); receive(); }, function(x){ E.textContent = err(x); });
    };
  }
  function locked(){
    box.innerHTML = '<form class="lock" autocomplete="off"><b><i class=tti data-ic=group></i>학년 연락처</b>' + (pend.length ? '<span class="note">새로 받은 반이 있어요. 비밀번호를 넣으면 저장돼요.</span>' : "")
      + '<input type="password" placeholder="학년 연락처 비밀번호" aria-label="학년 연락처 비밀번호" autocomplete="off"><span class="er"></span><button type="submit" class="btn primary">열기</button><span class="note">3분 쓰지 않으면 다시 잠겨요</span><button type="button" class="btn btn-sm" data-h="forget">비밀번호를 잊었어요</button></form>';
    var i = box.querySelector("input"); i.focus();
    box.querySelector("form").onsubmit = function(ev){ ev.preventDefault(); if(!i.value) return; var E = box.querySelector(".er"); E.textContent = "여는 중…"; open(i.value).then(function(){ draw(); load(); }, function(x){ E.textContent = err(x); }); };
    box.querySelector("[data-h=forget]").onclick = function(){ if(confirm("이 기기의 받은 반 목록을 지우고 새로 만들까요? 담임께 다시 받아야 해요.")){ localStorage.removeItem(IN); draw(); } };
  }
  function people(){
    var out = []; if(!mem) return out;
    mem.d.list.forEach(function(x){ var o = live[x.cred.id]; if(o && o.list) o.list.slice().sort(function(a, b){ return a.no - b.no; }).forEach(function(e){ out.push({c: x, key: x.cred.id + "|" + e.no + "|" + e.name, no: e.no, name: e.name, e: {s: e.s || "", g: e.g || [], first: e.first || ""}}); }); });
    return out;
  }
  function found(P){
    if(!q) return null; var d = H_.digits(q), isNum = /^[\d\s\-]+$/.test(q);
    if(isNum) return d.length < 4 ? [] : P.filter(function(p){ return H_.keysOf(p.e).some(function(k){ return H_.digits(H_.numOf(p.e, k)).slice(-d.length) === d; }); });
    return P.filter(function(p){ return p.name.indexOf(H_.nk(q)) >= 0; });
  }
  function opened(){
    var L = mem.d.list; if(!L.some(function(x){ return x.cred.id === pick; })) pick = L[0] ? L[0].cred.id : "";
    box.innerHTML = '<div class="cl"><div class="clh">' + (L.length ? L.map(function(x){ return '<button type="button" class="btn btn-sm shc' + (x.cred.id === pick && !q ? " on" : "") + '" data-h="cls" data-id="' + esc(x.cred.id) + '">' + esc(x.label) + "</button>"; }).join("") : "<b>받은 반</b>")
      + '<span class="sp"></span>' + (L.length ? '<input type="search" class="clq" placeholder="🔎 이름·뒷번호 4자리" aria-label="받은 반에서 찾기" autocomplete="off" value="' + esc(q) + '">' : "")
      + '<button type="button" class="btn btn-sm" data-h="get" title="반 받기">＋<span class="ft"> 반 받기</span></button><button type="button" class="btn btn-sm" data-h="set" title="받은 반 관리"><i class=tti data-ic=settings></i></button><button type="button" class="btn btn-sm" data-h="lock" title="잠그기"><i class=tti data-ic=lock></i><span class="ft"> 잠그기</span></button></div>'
      + notes.map(function(n){ return '<div class="clf">ℹ️ ' + esc(n) + "</div>"; }).join("")
      + '<div class="clb"><div class="clg"></div><div class="clc empty"></div></div></div>';
    notes = [];
    box.querySelector(".cl").onclick = onClick;
    var s = box.querySelector(".clq"); if(s) s.oninput = function(){ q = s.value.trim(); touch(); grid(); };
    grid();
  }
  function grid(){
    var G = box.querySelector(".clg"); if(!G) return;
    var P = people(), F = found(P), o = live[pick], x = mem.d.list.filter(function(y){ return y.cred.id === pick; })[0];
    if(F && F.length === 1) sel = F[0].key;
    var show = F || P.filter(function(p){ return p.c.cred.id === pick; });
    G.innerHTML = show.map(function(p){ return '<button type="button" data-p="' + esc(p.key) + '" class="' + (p.key === sel ? "on" : "") + (H_.keysOf(p.e).length ? "" : " none") + '"><i>' + (F ? esc(p.c.label) + " " : "") + esc(p.no) + "</i><span>" + esc(p.name) + "</span></button>"; }).join("")
      || '<div class="msg" style="grid-column:1/-1">' + (F ? (/^\d{1,3}$/.test(q) ? "번호는 뒤 4자리 이상을 넣어 주세요." : "찾는 학생이 없어요.") : !x ? "[＋ 반 받기]를 눌러 담임께 숫자를 알려 주세요." : o && o.err ? esc(o.err) : o ? "아직 학생이 없어요." : "받아 오는 중…") + "</div>";
    card(P);
  }
  function card(P){
    var el = box.querySelector(".clc"); if(!el) return; var p = P.filter(function(y){ return y.key === sel; })[0], ph = H_.phone();
    if(!p){ var o = live[pick]; el.className = "clc empty"; el.innerHTML = '<p class="m"><i class=tti data-ic=owl></i>학생을 고르면 번호가 보여요.</p>' + (o && o.list ? '<p class="m">' + esc((o.from ? o.from + " 담임 · " : "") + md(o.until) + "까지 · " + (o.st ? "학생+보호자" : "보호자만")) + "</p>" : ""); return; }
    var K = H_.keysOf(p.e).sort(function(a, b){ return (b === p.e.first) - (a === p.e.first); });
    el.className = "clc"; el.innerHTML = "<h3><span>" + esc(p.c.label + " · " + p.no + "번 " + p.name) + '</span><button type="button" class="btn btn-sm x" data-h="shut" aria-label="닫기">✕</button></h3>'
      + (K.length ? K.map(function(k){ var l = H_.roleName(p.e, k); return '<div class="r"><i>' + (p.e.first === k ? "⭐ " : "") + esc(l) + "</i><b>" + esc(H_.numOf(p.e, k)) + '</b><span class="go">' + (ph ? '<button type="button" data-h="tel" data-k="' + k + '" aria-label="' + esc(l) + ' 전화"><i class=tti data-ic=phone></i></button><button type="button" data-h="sms" data-k="' + k + '" aria-label="' + esc(l) + ' 문자"><i class=tti data-ic=chat></i></button>' : '<button type="button" data-h="copy" data-k="' + k + '" aria-label="' + esc(l) + ' 번호 복사"><i class=tti data-ic=list></i></button>') + "</span></div>"; }).join("") + (ph ? '<p class="m">통화·문자 내역은 이 휴대폰에 남아요.</p>' : "") : '<p class="m">번호가 없어요.</p>');
  }
  function onClick(ev){
    touch();
    var p = ev.target.closest("[data-p]"); if(p){ sel = sel === p.dataset.p ? "" : p.dataset.p; Array.prototype.forEach.call(box.querySelectorAll(".clg [data-p]"), function(b){ b.classList.toggle("on", b.dataset.p === sel); }); card(people()); return; }
    var b = ev.target.closest("[data-h]"); if(!b) return; var k = b.dataset.h;
    if(k === "lock") close(); else if(k === "get") receive(); else if(k === "set") settings();
    else if(k === "cls"){ pick = b.dataset.id; q = ""; sel = ""; draw(); }
    else if(k === "shut"){ sel = ""; grid(); }
    else{
      var x = people().filter(function(y){ return y.key === sel; })[0]; if(!x) return; var n = H_.numOf(x.e, b.dataset.k);
      if(k === "copy") H_.copy(n, "번호를 복사했어요 · 30초 뒤 비워요");
      else{ var a = document.createElement("a"); a.href = (k === "sms" ? "sms:" : "tel:") + H_.digits(n); document.body.appendChild(a); a.click(); a.remove(); }
    }
  }
  function mk(html){ var d = document.createElement("dialog"); d.className = "cld clx"; d.innerHTML = html; document.body.appendChild(d); d.addEventListener("close", function(){ d.remove(); }); d.showModal(); return d; }
  /* 반 받기: 숫자를 띄우고 담임의 허락을 기다림. 기다리는 동안 화면이 잠겨도 받은 것은 다음에 열 때 저장 */
  function receive(){
    if(!mem || pairing) return;
    var me = mem.d.me, d = mk('<h3>＋ 반 받기</h3><p>아래 숫자를 담임 선생님께 알려 주세요. 담임은 <b>우리 반 연락처 → ⚙ → 🤝 학년부장과 나누기</b>에 넣어요.</p><div class="shn">······</div><p class="er"></p><div class="acts"><button type="button" class="btn" data-w="x">닫기</button></div>');
    var me2 = {code: "", stop: false, t: 0}, V = null, E = d.querySelector(".er"), t0 = Date.now(); pairing = me2;
    d.querySelector("[data-w=x]").onclick = function(){ d.close(); };
    d.addEventListener("close", function(){ me2.stop = true; clearTimeout(me2.t); if(pairing === me2) pairing = null; if(V && me2.code) V.pairStop({code: me2.code}); });
    vault().then(function(v){ V = v; return v.pairStart({room: PRE + me.slice(0, 14), g: 0, c: 0}); }).then(must).then(function(r){
      me2.code = r.code; if(me2.stop){ V.pairStop({code: r.code}); return; }
      d.querySelector(".shn").textContent = r.code.slice(0, 3) + " " + r.code.slice(3); E.textContent = "기다리는 중… (10분)";
      (function wait(){
        me2.t = setTimeout(function(){
          if(me2.stop) return;
          if(Date.now() - t0 > 10 * 60000){ E.textContent = "시간이 지났어요. 닫고 다시 해 주세요."; return; }
          V.pairWait({code: r.code}).then(function(w){
            if(me2.stop) return;
            if(w.wait){ touch(); return wait(); }
            if(w.error){ E.textContent = w.error; return wait(); }
            var c = w.cred; me2.code = "";
            if(mem) mem.d.list = mem.d.list.filter(function(y){ return y.cred.id !== c.id; });
            pend.push({cred: {id: c.id, k: c.k, auth: c.auth}, label: String(c.label || "받은 반"), by: String(c.by || ""), at: Date.now()}); pick = c.id; d.close(); H_.toast("🤝 " + (c.label || "") + " 연락처를 받았어요"); if(mem) load(); else draw();
          }, function(){ if(!me2.stop) wait(); });
        }, me2.delay || 3000);
      })();
    }).catch(function(x){ E.textContent = err(x); });
  }
  function settings(){
    var d = mk("<h3><i class=tti data-ic=settings></i>받은 반</h3><div id='shl'></div><div class='acts'><span class='sp er'></span><button type='button' class='btn' data-w='x'>닫기</button></div>"); dlgs.push(d);
    function list(){ d.querySelector("#shl").innerHTML = mem.d.list.length ? mem.d.list.map(function(x){ var o = live[x.cred.id]; return '<div class="shr"><span><b>' + esc(x.label) + "</b><small>" + esc((x.by ? x.by + " · " : "") + (o && o.until ? md(o.until) + "까지" : "")) + '</small></span><button type="button" class="btn" data-w="del" data-id="' + esc(x.cred.id) + '">받기 그만</button></div>'; }).join("") : "<p>받은 반이 없어요.</p>"; }
    list();
    d.onclick = function(ev){ touch(); var w = ev.target.closest("[data-w]"); if(!w) return; if(w.dataset.w === "x") d.close(); else if(mem && confirm("이 반을 목록에서 지울까요? 다시 보려면 담임께 새로 받아야 해요.")){ mem.d.list = mem.d.list.filter(function(x){ return x.cred.id !== w.dataset.id; }); delete live[w.dataset.id]; save().then(function(){ list(); draw(); }); } };
  }
  window.TT_CLSH = {render: render, manage: manage, tick: tick, stopAll: stopAll, active: active, close: close,
    filter: function(t){ q = H_.nk(t); if(!mem) return null; var F = found(people()); draw(); return F ? F.length : 0; }};
})();
