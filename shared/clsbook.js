/* 쌤 노트 v2.94 · 🧑‍🎓 우리 반 학생·학부모 연락처 (PLAN_연락처 3단계)
   - 담임만 아는 '우리 반 연락처 비밀번호'로 이 기기 안에서 잠가(AES-GCM 256 · PBKDF2 31만 번) 담습니다. 서버로 보내지 않습니다.
   - 저장 이름 ttcls_v1 (tt_ 밖) → 전체 백업·보관함 동기화·학교 세팅에 들어가지 않습니다. 비밀번호는 어디에도 저장하지 않습니다.
   - 3분 쓰지 않거나, 1분 넘게 다른 화면에 가 있으면 다시 잠깁니다. 교실 기기에서는 열 수 없습니다.
   - 자유 메모 칸은 없습니다. 찾기(전체 검색)·AI·인쇄에 번호가 들어가지 않습니다.
   TT_CLS: 저장소(만들기·열기·저장·지우기) + render(칸): 화면 */
(function(){
  "use strict";
  if(window.TT_CLS) return;
  var KEY = "ttcls_v1", APP = "ssamnote-class", ITER = 310000, IDLE = 3 * 60000, AWAY = 60000, MINPW = 10;
  var enc = new TextEncoder(), dec = new TextDecoder();
  var mem = null, timer = 0, hidAt = 0, subs = [], dlgs = [];

  /* ── 저장소 ── */
  function J(s){ try{ return JSON.parse(s); }catch(e){ return null; } }
  function raw(){ try{ return J(localStorage.getItem(KEY)); }catch(e){ return null; } }
  function room(){ var d = null; try{ d = localStorage.getItem("ttv_device"); }catch(e){} return !!(window.TT && TT.classroom) || d === "classroom"; }
  function b64(u8){ var s = ""; for(var i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); }
  function unb64(s){ var b = atob(s), u = new Uint8Array(b.length); for(var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
  function keyOf(pass, salt, iter){
    return crypto.subtle.importKey("raw", enc.encode(String(pass).normalize("NFC")), "PBKDF2", false, ["deriveKey"]).then(function(base){
      return crypto.subtle.deriveKey({name: "PBKDF2", hash: "SHA-256", salt: salt, iterations: iter}, base, {name: "AES-GCM", length: 256}, false, ["encrypt", "decrypt"]);
    });
  }
  function norm(d){ d = d || {}; return {v: 1, cls: String(d.cls || ""), list: Array.isArray(d.list) ? d.list : []}; }
  function write(d, key, salt, rev){
    var iv = crypto.getRandomValues(new Uint8Array(12));
    return crypto.subtle.encrypt({name: "AES-GCM", iv: iv, additionalData: enc.encode(APP)}, key, enc.encode(JSON.stringify(d))).then(function(ct){
      var cur = raw(); if(rev && (!cur || cur.rev !== rev)) throw new Error("CONFLICT");
      var env = {v: 1, salt: b64(salt), iter: ITER, iv: b64(iv), ct: b64(new Uint8Array(ct)), rev: Date.now() + "-" + Math.random().toString(36).slice(2, 6)};
      localStorage.setItem(KEY, JSON.stringify(env));
      return env.rev;
    });
  }
  function create(pass, d){
    if(room()) return Promise.reject(new Error("ROOM"));
    if(String(pass).length < MINPW) return Promise.reject(new Error("SHORT"));
    var salt = crypto.getRandomValues(new Uint8Array(16)), data = norm(d);
    return keyOf(pass, salt, ITER).then(function(k){ return write(data, k, salt, null).then(function(rev){ mem = {d: data, k: k, salt: salt, rev: rev}; touch(); fire(); return data; }); });
  }
  function open(pass){
    if(room()) return Promise.reject(new Error("ROOM"));
    var e = raw(); if(!e || !e.ct) return Promise.reject(new Error("EMPTY"));
    var salt = unb64(e.salt);
    return keyOf(pass, salt, +e.iter || ITER).then(function(k){
      return crypto.subtle.decrypt({name: "AES-GCM", iv: unb64(e.iv), additionalData: enc.encode(APP)}, k, unb64(e.ct))
        .then(function(pt){ mem = {d: norm(J(dec.decode(new Uint8Array(pt)))), k: k, salt: salt, rev: e.rev}; touch(); fire(); return mem.d; }, function(){ throw new Error("PASS"); });
    });
  }
  function save(d){
    var m = mem; if(!m) return Promise.reject(new Error("LOCKED"));
    var data = norm(d);
    return write(data, m.k, m.salt, m.rev).then(function(rev){ m.rev = rev; m.d = data; touch(); return data; });
  }
  function repass(oldPass, newPass){
    if(String(newPass).length < MINPW) return Promise.reject(new Error("SHORT"));
    return open(oldPass).then(function(d){ return create(newPass, d); });
  }
  function data(){ return mem ? JSON.parse(JSON.stringify(mem.d)) : null; }
  function touch(){ if(!mem) return; clearTimeout(timer); timer = setTimeout(close, IDLE); }
  function close(){ var was = !!mem; mem = null; clearTimeout(timer); dlgs.splice(0).forEach(function(d){ d.innerHTML = ""; try{ d.close(); }catch(e){} d.remove(); }); if(was) fire(); }
  function wipe(){ try{ localStorage.removeItem(KEY); }catch(e){} close(); fire(); }
  function fire(){ subs.forEach(function(f){ try{ f(); }catch(e){} }); }
  document.addEventListener("visibilitychange", function(){
    if(document.hidden){ hidAt = Date.now(); if(mem){ clearTimeout(timer); timer = setTimeout(close, AWAY); } }
    else if(mem){ if(hidAt && Date.now() - hidAt > AWAY) close(); else touch(); }
  });
  window.addEventListener("pagehide", close);
  window.addEventListener("storage", function(e){ if(e.key === KEY || e.key === null) close(); });
  function errText(e){
    var m = String(e && e.message || e);
    return {ROOM: "교실 기기(공용)에서는 열 수 없어요.", SHORT: "비밀번호는 " + MINPW + "자 이상으로 정해 주세요.", PASS: "비밀번호가 맞지 않아요.", EMPTY: "아직 만든 연락처가 없어요.",
            LOCKED: "다시 잠겼어요. 비밀번호를 넣고 해 주세요.", CONFLICT: "다른 창에서 먼저 바꿨어요. 다시 열어 주세요."}[m] || "저장하지 못했어요. 이 기기의 저장 공간을 확인해 주세요.";
  }

  /* ── 번호·표 읽기 ── */
  function digits(v){ return String(v == null ? "" : v).replace(/\D/g, ""); }
  function fmtPhone(v){
    var d = digits(v); if(!d) return "";
    if(/^82/.test(d)) d = "0" + d.slice(2); if(/^1[016789]\d{7,8}$/.test(d)) d = "0" + d;       // 엑셀이 앞 0을 지운 경우
    if(!/^0\d{8,10}$/.test(d)) return null;
    return d.replace(/^(02|0\d{2,3}?)(\d{3,4})(\d{4})$/, "$1-$2-$3");
  }
  function nk(s){ return String(s == null ? "" : s).replace(/\s+/g, ""); }
  var TEL = "(휴대폰|휴대전화|핸드폰|전화|연락처|HP)?(번호)?";
  var HEAD = [["no", /^(번호|번|학생번호)$/], ["hb", /^(학번)$/], ["name", /^(성명|이름|학생명|학생이름|학생성명)$/],
    ["s", new RegExp("^학생" + TEL + "$", "i")], ["f", new RegExp("^(부|아버지|부친)" + TEL + "$", "i")], ["m", new RegExp("^(모|어머니|모친)" + TEL + "$", "i")],
    ["r1", /^(보호자1?)?관계1?$/], ["r2", /^(보호자2)?관계2$|^보호자2관계$/], ["g2", new RegExp("^보호자2" + TEL + "$", "i")], ["g1", new RegExp("^보호자1?" + TEL + "$", "i")],
    ["s0", /^(휴대폰|휴대전화|핸드폰|전화번호|연락처)(번호)?$/], ["first", /^(먼저연락|우선연락|먼저연락할분)$/]];
  var REL = /^(부|모|아버지|어머니|조부|조모|할아버지|할머니|형|누나|언니|오빠|친척|기타|보호자)$/;
  function relName(v){ v = nk(v); return {"아버지": "부", "어머니": "모", "할아버지": "조부", "할머니": "조모"}[v] || v.slice(0, 6); }
  /* 표(행·열) → {list:[{no,name,s,g:[{r,p}],first,bad:[]}], header} */
  function parse(rows){
    rows = (rows || []).map(function(r){ return (r || []).map(function(c){ return String(c == null ? "" : c).trim().replace(/^"|"$/g, ""); }); }).filter(function(r){ return r.some(Boolean); });
    var h = -1, m = null;
    for(var i = 0; i < Math.min(rows.length, 10) && h < 0; i++){
      var mm = {};
      rows[i].forEach(function(v, ci){ var t = nk(v).replace(/[().]/g, ""); for(var k = 0; k < HEAD.length; k++) if(HEAD[k][1].test(t)){ if(mm[HEAD[k][0]] == null) mm[HEAD[k][0]] = ci; break; } });
      if(mm.name != null){ h = i; m = mm; }
    }
    var out = [];
    rows.slice(h + 1).forEach(function(row){
      var o = {no: 0, name: "", s: "", g: [], first: "", bad: []}, G = [];
      function ph(v, label){ if(!v) return ""; var p = fmtPhone(v); if(p === null){ o.bad.push(label + " 번호 모양"); return ""; } return p; }
      if(m){
        var c = function(k){ return m[k] == null ? "" : row[m[k]] || ""; };
        o.name = nk(c("name")); o.no = parseInt(c("no"), 10) || 0;
        if(!o.no && /^\d{5}$/.test(c("hb"))) o.no = +c("hb").slice(3);
        o.s = ph(c("s") || c("s0"), "학생");
        if(c("f")) G.push({r: "부", p: ph(c("f"), "부")});
        if(c("m")) G.push({r: "모", p: ph(c("m"), "모")});
        if(c("g1")) G.push({r: relName(c("r1")) || "보호자", p: ph(c("g1"), "보호자1")});
        if(c("g2")) G.push({r: relName(c("r2")) || "보호자", p: ph(c("g2"), "보호자2")});
        o.first = nk(c("first"));
      }else{
        var rel = "", seq = [];
        row.join("\t").split(/[\t,]| {1,}/).filter(Boolean).forEach(function(v){
          if(/^\d{1,2}$/.test(v) && !o.no) o.no = +v;
          else if(/^[\d\-+.]{8,}$/.test(v)){ seq.push({r: rel, v: v}); rel = ""; }
          else if(REL.test(v)) rel = relName(v);
          else if(!o.name && /^[가-힣]{2,5}$/.test(v)) o.name = v;
        });
        seq.forEach(function(x){ if(!x.r && !o.s && !G.length) o.s = ph(x.v, "학생"); else G.push({r: x.r || "보호자", p: ph(x.v, x.r || "보호자")}); });
      }
      G = G.filter(function(x){ return x.p; });
      if(G.length > 2) o.bad.push("보호자는 두 분까지");
      o.g = G.slice(0, 2);
      if(o.name || o.s || o.g.length) out.push(o);
    });
    return {list: out, header: !!m};
  }
  /* 우리 반 명렬과 맞춤: 이름이 하나뿐이면 이름으로, 같은 이름이 여럿이면 번호까지. 못 맞추면 why */
  function match(list, students){
    var used = {};
    return list.map(function(o){
      var x = Object.assign({}, o, {why: "", ok: true});
      if(!students.length){ if(!x.name || !x.no){ x.ok = false; x.why = "번호와 이름이 모두 있어야 해요"; } }
      else{
        var L = students.filter(function(s){ return nk(s.name) === x.name; });
        var hit = L.length === 1 ? L[0] : L.filter(function(s){ return +s.no === +x.no; })[0];
        if(!x.name){ x.ok = false; x.why = "이름이 없어요"; }
        else if(!L.length){ var byNo = students.filter(function(s){ return +s.no === +x.no; })[0]; x.ok = false; x.why = byNo ? x.no + "번은 명렬에 " + byNo.name : "우리 반 명렬에 없는 이름"; }
        else if(!hit){ x.ok = false; x.why = "같은 이름이 있어 번호가 필요해요"; }
        else { if(x.no && +hit.no !== +x.no) x.bad = x.bad.concat("번호는 명렬의 " + hit.no + "번으로"); x.no = +hit.no; x.name = hit.name; }
      }
      var k = x.no + "|" + nk(x.name); if(x.ok){ if(used[k]){ x.ok = false; x.why = "같은 학생이 두 줄"; } used[k] = 1; }
      if(x.ok && !x.s && !x.g.length){ x.ok = false; x.why = "넣을 번호가 없어요"; }
      return x;
    });
  }
  function find(list, no, name){
    var L = list.filter(function(e){ return nk(e.name) === nk(name); });
    return L.filter(function(e){ return +e.no === +no; })[0] || (L.length === 1 ? L[0] : null);
  }
  function firstOf(o){   // 표의 '먼저 연락' 글자 → "s" | "g0" | "g1" | ""
    var t = o.first; if(!t) return "";
    if(/학생|본인/.test(t)) return "s";
    if(/보호자?2/.test(t)) return "g1"; if(/보호자?1/.test(t)) return "g0";
    var i = o.g.map(function(g){ return g.r; }).indexOf(relName(t)); return i >= 0 ? "g" + i : "";
  }
  /* 새로 넣은 값만 덮어씀(빈칸은 그대로). 보호자는 같은 관계끼리 */
  function merge(old, o){
    var e = old ? JSON.parse(JSON.stringify(old)) : {no: o.no, name: o.name, s: "", g: [], first: ""};
    e.no = o.no; e.name = o.name; if(o.s) e.s = o.s;
    o.g.forEach(function(g, i){
      var j = e.g.map(function(x){ return x.r; }).indexOf(g.r);
      if(j < 0 && e.g.length < 2) j = e.g.length; if(j < 0) j = Math.min(i, 1);
      e.g[j] = {r: g.r, p: g.p};
    });
    var f = firstOf({first: o.first, g: e.g}); if(f) e.first = f;
    return e;
  }

  /* ── 화면 ── */
  var box = null, sel = "", q = "", editing = false, flash = "";
  function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
  function toast(t){ if(window.TT && TT.ui && TT.ui.toast) TT.ui.toast(t); }
  function home(){ try{ return TT.roster.home(); }catch(e){ return null; } }
  function css(){
    if(document.getElementById("clsCss")) return;
    var s = document.createElement("style"); s.id = "clsCss";
    s.textContent = ".cl{display:flex;flex-direction:column;gap:8px;min-height:0;flex:1 1 0}"
      + ".clh{display:flex;gap:6px;align-items:center;flex-wrap:wrap;flex:none}.clh .sp{flex:1}.clh b{font-size:15px}.clh small{color:var(--sub);font-size:12.5px}"
      + ".clb{display:grid;grid-template-columns:minmax(0,1fr) minmax(260px,330px);gap:10px;min-height:0;flex:1 1 0}"
      + ".clg{display:grid;grid-template-columns:repeat(auto-fill,minmax(112px,1fr));gap:6px;align-content:start;overflow:auto;min-height:0}"
      + ".clg button{font:inherit;font-size:14px;display:flex;gap:7px;align-items:center;border:1px solid var(--line);background:var(--card);color:var(--ink);border-radius:10px;padding:0 9px;min-height:40px;cursor:pointer;text-align:left;min-width:0}"
      + ".clg button i{font-style:normal;font-size:12px;color:var(--sub);min-width:16px;text-align:right}.clg button span{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}"
      + ".clg button.none{border-style:dashed;color:var(--sub)}.clg button.on{border-color:var(--accent);background:var(--accent-soft,#e6f0fa);font-weight:700}.clg button.hit{box-shadow:0 0 0 2px var(--accent)}.clg button.out{background:#fff6da;color:#6d4a00}"
      + ".clc{border:1px solid var(--line);border-radius:14px;background:var(--card);padding:12px 14px;overflow:auto;min-height:0;display:flex;flex-direction:column;gap:8px;align-self:start;max-height:100%;box-sizing:border-box}"
      + ".clc h3{margin:0;font-size:17px;display:flex;gap:8px;align-items:center}.clc h3 span{flex:1}.clc .x{display:none}"
      + ".clc .r{display:flex;gap:8px;align-items:baseline;border-top:1px dashed var(--line);padding-top:8px}.clc .r i{font-style:normal;font-size:12.5px;color:var(--sub);min-width:54px}.clc .r b{font-size:18px;font-variant-numeric:tabular-nums}.clc .m{font-size:13px;color:var(--sub);line-height:1.6;margin:0}"
      + ".clc label{display:flex;flex-direction:column;gap:3px;font-size:12.5px;color:var(--sub)}.clc input,.clc select,.cld input[type=password]{font:inherit;font-size:15px;height:38px;border:1px solid var(--line);border-radius:10px;padding:0 10px;background:var(--card);color:var(--ink);min-width:0}"
      + ".clc .two{display:grid;grid-template-columns:78px minmax(0,1fr);gap:6px}.clc .acts{display:flex;gap:6px;flex-wrap:wrap}.er{color:var(--danger,#c0392b);font-size:13px}"
      + ".cld{border:0;border-radius:16px;padding:16px;width:min(720px,94vw);max-height:90dvh;box-sizing:border-box;background:var(--card,#fff);color:var(--ink)}.cld h3{margin:0 0 6px}.cld p{margin:0 0 8px;font-size:13px;color:var(--sub);line-height:1.6}"
      + ".cld textarea{width:100%;box-sizing:border-box;height:130px;font:13px ui-monospace,Consolas,monospace;border:1px solid var(--line);border-radius:10px;padding:8px;white-space:pre;background:var(--card,#fff);color:var(--ink)}"
      + ".cld .tb{max-height:34dvh;overflow:auto;margin-top:8px}.cld table{width:100%;border-collapse:collapse;font-size:12.5px}.cld td,.cld th{padding:4px 5px;border-bottom:1px solid var(--line);text-align:left;vertical-align:top}.cld tr.w{background:#fff3c4;color:#5c3f00}"
      + ".cld .acts{display:flex;gap:8px;justify-content:flex-end;margin-top:10px;flex-wrap:wrap;align-items:center}.cld .acts .sp{flex:1}"
      + "#cln label.note{display:flex;flex-direction:row;gap:8px;align-items:flex-start;text-align:left}#cln input[type=checkbox]{width:18px;height:18px;min-height:0;flex:none;margin:1px 0 0;padding:0}"
      + "@media (max-width:760px){.clh .btn{padding:0 9px;font-size:13px}.clb{grid-template-columns:minmax(0,1fr)}.clg{grid-template-columns:repeat(3,minmax(0,1fr))}.clc{position:fixed;left:0;right:0;bottom:0;z-index:60;border-radius:18px 18px 0 0;max-height:78dvh;box-shadow:0 -8px 30px rgba(0,0,0,.22);padding-bottom:calc(16px + env(safe-area-inset-bottom))}.clc.empty{display:none}.clc .x{display:inline-block}.cld .tb table{font-size:11.5px}}"
      + "@media print{.cl,.cld{display:none!important}}";
    document.head.appendChild(s);
  }
  function render(el){ css(); box = el; draw(); }
  function alive(){ return box && box.isConnected; }
  function draw(){
    if(!alive()) return;
    if(room()){ box.innerHTML = '<div class="msg">교실 기기(공용)에서는 우리 반 연락처를 열 수 없어요.</div>'; return; }
    if(mem) return drawOpen();
    if(raw()) return drawLocked();
    drawNew();
  }
  function drawNew(){
    var H = home();
    box.innerHTML = '<form class="lock" id="cln" autocomplete="off"><b>🦉 우리 반 연락처 만들기</b>'
      + '<span class="note">' + (H && H.students.length ? esc(H.name) + " " + H.students.length + "명" : "우리 반 명렬이 없어도 만들 수 있어요") + " · 학생·보호자 번호를 이 기기에만 잠가 담아요</span>"
      + '<input type="password" id="cp1" placeholder="새 우리 반 연락처 비밀번호 (' + MINPW + '자 이상)" aria-label="새 비밀번호" autocomplete="off">'
      + '<input type="password" id="cp2" placeholder="한 번 더" aria-label="새 비밀번호 확인" autocomplete="off">'
      + '<label class="note"><input type="checkbox" id="cok"> 학교의 수집·이용 동의 범위 안에서 담임 업무에만 쓰며, 개인정보보호 담당의 안내를 따르겠어요</label>'
      + '<span class="er" id="cle"></span><button type="submit" class="btn primary">만들기</button>'
      + '<span class="note">비밀번호는 어디에도 저장하지 않아요. 잊으면 지우고 다시 붙여 넣어야 해요.</span></form>';
    document.getElementById("cln").onsubmit = function(e){
      e.preventDefault(); var a = document.getElementById("cp1").value, b = document.getElementById("cp2").value, E = document.getElementById("cle");
      if(a.length < MINPW){ E.textContent = errText(new Error("SHORT")); return; }
      if(a !== b){ E.textContent = "두 번 넣은 비밀번호가 달라요."; return; }
      if(!document.getElementById("cok").checked){ E.textContent = "아래 확인에 표시해 주세요."; return; }
      E.textContent = "만드는 중…"; sel = ""; editing = false;
      create(a, {cls: H ? H.name : ""}).then(function(){ draw(); paste(); }, function(x){ E.textContent = errText(x); });
    };
  }
  function drawLocked(){
    box.innerHTML = '<form class="lock" id="clk" autocomplete="off"><b>🧑‍🎓 우리 반 연락처</b><input type="password" id="clp" placeholder="우리 반 연락처 비밀번호" aria-label="우리 반 연락처 비밀번호" autocomplete="off"><span class="er" id="cle"></span><button type="submit" class="btn primary">열기</button>'
      + '<span class="note">3분 쓰지 않으면 다시 잠겨요</span><button type="button" class="btn btn-sm" id="clf">비밀번호를 잊었어요</button></form>';
    var i = document.getElementById("clp"); i.focus();
    document.getElementById("clk").onsubmit = function(e){
      e.preventDefault(); var E = document.getElementById("cle"); if(!i.value) return; E.textContent = "여는 중…"; sel = ""; editing = false;
      open(i.value).then(draw, function(x){ E.textContent = errText(x); });
    };
    document.getElementById("clf").onclick = function(){ if(confirm("비밀번호는 되살릴 수 없어요.\n이 기기의 우리 반 연락처를 지우고 새로 만들까요?")){ wipe(); draw(); } };
  }
  /* 명렬 순서대로 + 명렬에 없는 저장 항목 */
  function people(){
    var d = mem.d, H = home(), S = H ? H.students.slice().sort(function(a, b){ return a.no - b.no; }) : [], used = [];
    var L = S.map(function(s){ var e = find(d.list, s.no, s.name); if(e && used.indexOf(e) >= 0) e = null; if(e) used.push(e); return {key: s.no + "|" + nk(s.name), no: s.no, name: s.name, e: e, out: false}; });
    d.list.filter(function(e){ return used.indexOf(e) < 0; }).sort(function(a, b){ return a.no - b.no; }).forEach(function(e){ L.push({key: e.no + "|" + nk(e.name), no: e.no, name: e.name, e: e, out: !!S.length}); });
    return L;
  }
  function has(e){ return !!(e && (e.s || e.g.some(function(g){ return g && g.p; }))); }
  function drawOpen(){
    var L = people(), H = home(), n = L.filter(function(p){ return has(p.e); }).length, nOut = L.filter(function(p){ return p.out; }).length;
    box.innerHTML = '<div class="cl"><div class="clh"><b>' + esc(H ? H.name : mem.d.cls || "우리 반") + '</b><small>' + L.length + "명 · 번호 있음 " + n + (nOut ? " · 명렬에 없음 " + nOut : "") + (flash ? " · " + esc(flash) : "") + '</small><span class="sp"></span>'
      + '<button type="button" class="btn btn-sm" data-c="paste">📋 붙여넣기·파일</button><button type="button" class="btn btn-sm" data-c="add">＋</button><button type="button" class="btn btn-sm" data-c="set" title="비밀번호·지우기">⚙</button><button type="button" class="btn btn-sm" data-c="lock">🔒 잠그기</button></div>'
      + '<div class="clb"><div class="clg">' + (L.map(function(p){ return '<button type="button" data-p="' + esc(p.key) + '" class="' + [p.key === sel ? "on" : "", has(p.e) ? "" : "none", p.out ? "out" : "", q && p.name.indexOf(q) >= 0 ? "hit" : ""].join(" ").trim() + '"' + (p.out ? ' title="지금 우리 반 명렬에 없어요"' : "") + "><i>" + (p.no || "") + "</i><span>" + esc(p.name) + "</span></button>"; }).join("")
        || '<div class="msg" style="grid-column:1/-1">[📋 붙여넣기·파일]로 넣어 주세요. 명렬표에서 <b>우리 반(★)</b>을 정해 두면 이름이 자동으로 맞춰져요.</div>') + "</div>" + card(L) + "</div></div>";
    flash = "";
    box.querySelector(".cl").onclick = onClick;
    var f = box.querySelector("form.clc"); if(f) f.onsubmit = onSave;
  }
  function card(L){
    var p = sel === "+" ? {key: "+", no: "", name: "", e: null} : L.filter(function(x){ return x.key === sel; })[0];
    if(!p) return '<div class="clc empty"><p class="m">🦉 왼쪽에서 한 사람을 고르면 번호가 보여요. 고른 한 사람만 보여 드려요.</p><p class="m">점선은 번호가 아직 없는 학생이에요.</p></div>';
    var e = p.e || {s: "", g: [], first: ""};
    if(editing){
      var g = function(i){ var x = e.g[i] || {r: i ? "부" : "모", p: ""}; return '<label>보호자 ' + (i + 1) + ' (관계 · 번호)<span class="two"><input name="r' + i + '" value="' + esc(x.r) + '" maxlength="6" aria-label="관계"><input type="tel" name="g' + i + '" value="' + esc(x.p) + '" maxlength="20" aria-label="보호자 번호"></span></label>'; };
      return '<form class="clc" autocomplete="off"><h3><span>' + (p.key === "+" ? "한 명 넣기" : p.no + " " + esc(p.name)) + "</span></h3>"
        + (p.key === "+" ? '<span class="two"><input name="no" inputmode="numeric" placeholder="번호" maxlength="2" aria-label="번호"><input name="name" placeholder="이름" maxlength="20" aria-label="이름"></span>' : "")
        + '<label>학생 휴대폰<input type="tel" name="s" value="' + esc(e.s) + '" maxlength="20"></label>' + g(0) + g(1)
        + '<label>⭐ 먼저 연락<select name="first">' + [["", "정하지 않음"], ["s", "학생"], ["g0", "보호자 1"], ["g1", "보호자 2"]].map(function(o){ return '<option value="' + o[0] + '"' + (e.first === o[0] ? " selected" : "") + ">" + o[1] + "</option>"; }).join("") + "</select></label>"
        + '<span class="er" id="cle"></span><span class="acts"><button type="submit" class="btn primary">저장</button><button type="button" class="btn" data-c="cancel">취소</button></span></form>';
    }
    var row = function(lbl, v, k){ return v ? '<div class="r"><i>' + (e.first === k ? "⭐ " : "") + esc(lbl) + "</i><b>" + esc(v) + "</b></div>" : ""; };
    return '<div class="clc"><h3><span>' + p.no + " " + esc(p.name) + '</span><button type="button" class="btn btn-sm x" data-c="shut" aria-label="닫기">✕</button></h3>'
      + (p.out ? '<p class="m">⚠ 지금 우리 반 명렬에 없어요. 전출했다면 바로 지워 주세요.</p>' : "")
      + (has(p.e) ? row("학생", e.s, "s") + e.g.map(function(x, i){ return x ? row(x.r || "보호자", x.p, "g" + i) : ""; }).join("") : '<p class="m">아직 번호가 없어요.</p>')
      + '<span class="acts"><button type="button" class="btn" data-c="edit">✏️ ' + (has(p.e) ? "고치기" : "넣기") + "</button>" + (p.e ? '<button type="button" class="btn" data-c="del" style="color:var(--danger)">지우기</button>' : "") + "</span></div>";
  }
  function onClick(ev){
    touch();
    var p = ev.target.closest("[data-p]"); if(p){ sel = sel === p.dataset.p ? "" : p.dataset.p; editing = false; draw(); return; }
    var b = ev.target.closest("[data-c]"); if(!b) return; var c = b.dataset.c;
    if(c === "lock") close();
    else if(c === "paste") paste();
    else if(c === "set") settings();
    else if(c === "add"){ sel = "+"; editing = true; draw(); }
    else if(c === "edit"){ editing = true; draw(); }
    else if(c === "cancel"){ editing = false; if(sel === "+") sel = ""; draw(); }
    else if(c === "shut"){ sel = ""; draw(); }
    else if(c === "del"){
      var x = people().filter(function(y){ return y.key === sel; })[0]; if(!x || !x.e || !confirm(x.name + " 학생의 연락처를 지울까요?")) return;
      var d = data(), i = mem.d.list.indexOf(x.e); d.list.splice(i, 1); sel = ""; save(d).then(function(){ flash = "지웠어요"; draw(); }, function(e){ toast(errText(e)); });
    }
  }
  function onSave(ev){
    ev.preventDefault(); touch();
    var f = ev.target, E = f.querySelector("#cle"), v = function(n){ return f.elements.namedItem(n) ? f.elements.namedItem(n).value.trim() : ""; };
    var L = people(), p = sel === "+" ? null : L.filter(function(x){ return x.key === sel; })[0];
    var no = p ? p.no : parseInt(v("no"), 10), name = p ? p.name : nk(v("name"));
    if(!p && (!no || !/^[가-힣A-Za-z]{2,20}$/.test(name))){ E.textContent = "번호와 이름을 넣어 주세요."; return; }
    if(!p && L.some(function(x){ return +x.no === no && nk(x.name) === name; })){ E.textContent = "이미 있는 학생이에요. 왼쪽에서 골라 주세요."; return; }
    var bad = false, ph = function(n){ var r = fmtPhone(v(n)); if(r === null) bad = true; return r || ""; };
    var s = ph("s"), G = [0, 1].map(function(i){ var n = ph("g" + i); return n ? {r: relName(v("r" + i)) || "보호자", p: n} : null; });
    if(bad){ E.textContent = "번호 모양을 확인해 주세요. (예: 010-0000-0000)"; return; }
    var first = v("first"); if(first === "s" && !s || first.charAt(0) === "g" && !G[+first.charAt(1)]) first = "";
    if(!G[0] && G[1]){ G = [G[1], null]; if(first === "g1") first = "g0"; }
    var e = {no: no, name: name, s: s, g: G.filter(Boolean), first: first};
    var d = data(), i = p && p.e ? mem.d.list.indexOf(p.e) : -1;
    if(i >= 0) d.list[i] = e; else d.list.push(e);
    if(!has(e)) d.list.splice(i >= 0 ? i : d.list.length - 1, 1);
    save(d).then(function(){ sel = no + "|" + name; editing = false; flash = "저장했어요"; draw(); }, function(x){ E.textContent = errText(x); });
  }
  function dialog(html){
    var d = document.createElement("dialog"); d.className = "cld"; d.innerHTML = html; document.body.appendChild(d); dlgs.push(d); d.showModal();
    d.addEventListener("close", function(){ d.innerHTML = ""; d.remove(); var i = dlgs.indexOf(d); if(i >= 0) dlgs.splice(i, 1); });
    ["input", "pointerdown", "keydown"].forEach(function(t){ d.addEventListener(t, touch); });
    return d;
  }
  function paste(){
    var H = home(), S = H ? H.students : [], res = null;
    var d = dialog('<h3>📋 우리 반 연락처 붙여넣기</h3><p>엑셀에서 <b>제목 줄까지</b> 복사해 붙여 넣거나 파일을 고르세요. 알아보는 제목: <b>번호 · 이름 · 학생휴대폰 · 부 · 모</b> (또는 <b>보호자1 관계 · 보호자1 · 보호자2 관계 · 보호자2</b>) · 먼저연락<br>'
      + (S.length ? esc(H.name) + " 명렬(" + S.length + "명)과 이름을 맞춰요. " : "⚠ 명렬표에 우리 반(★)이 없어 번호·이름을 그대로 받아요. ") + "빈칸은 지금 값을 그대로 둬요. 파일은 이 기기 안에서만 읽어요.</p>"
      + '<textarea spellcheck="false" autocomplete="off" aria-label="연락처 붙여넣기"></textarea><div class="tb"></div>'
      + '<div class="acts"><label class="btn btn-sm">📂 파일<input type="file" accept=".xlsx,.xls,.csv,.txt" hidden></label><span class="sp er"></span><button type="button" class="btn" data-w="x">취소</button><button type="button" class="btn primary" data-w="ok" disabled>저장</button></div>');
    var ta = d.querySelector("textarea"), tb = d.querySelector(".tb"), ok = d.querySelector("[data-w=ok]"), E = d.querySelector(".er");
    function preview(rows){
      var r = parse(rows); res = match(r.list, S);
      var good = res.filter(function(x){ return x.ok; }), g = function(x, i){ return x.g[i] ? esc(x.g[i].r) + " " + esc(x.g[i].p) : ""; };
      var miss = S.filter(function(s){ return !good.some(function(x){ return x.no === +s.no && nk(x.name) === nk(s.name); }) && !find(mem.d.list, s.no, s.name); });
      tb.innerHTML = res.length ? '<table><thead><tr><th>번호</th><th>이름</th><th>학생</th><th>보호자1</th><th>보호자2</th><th>확인</th></tr></thead><tbody>'
        + res.slice().sort(function(a, b){ return (a.ok && !a.bad.length) - (b.ok && !b.bad.length); }).map(function(x){ return '<tr class="' + (x.ok && !x.bad.length ? "" : "w") + '"><td>' + (x.no || "") + "</td><td>" + esc(x.name) + "</td><td>" + esc(x.s) + "</td><td>" + g(x, 0) + "</td><td>" + g(x, 1) + "</td><td>" + esc(x.ok ? x.bad.join(", ") || "✔" : "건너뜀: " + x.why) + "</td></tr>"; }).join("") + "</tbody></table>"
        + (miss.length ? "<p>아직 번호가 없는 학생 " + miss.length + "명: " + esc(miss.map(function(s){ return s.name; }).join(", ")) + "</p>" : "") : "";
      E.textContent = !res.length ? (ta.value.trim() || rows.length ? "학생 줄을 찾지 못했어요." : "") : r.header ? "" : "제목 줄이 없어 '번호·이름·학생·보호자' 순서로 읽었어요. 표를 꼭 확인하세요.";
      ok.disabled = !good.length; ok.textContent = good.length ? good.length + "명 저장" : "저장";
    }
    ta.oninput = function(){ preview(ta.value.split(/\r?\n/).map(function(l){ return l.indexOf("\t") >= 0 ? l.split("\t") : l.indexOf(",") >= 0 ? l.split(",") : [l]; })); };
    d.querySelector("input[type=file]").onchange = function(){
      var f = this.files[0]; this.value = ""; if(!f) return; E.textContent = "읽는 중…";
      TT.file.toRows(f, {firstSheet: true}).then(function(rows){ if(!mem) return; ta.value = ""; preview(rows); }, function(x){ E.textContent = x && x.message || "파일을 읽지 못했어요."; });
    };
    d.onclick = function(ev){
      var w = ev.target.closest("[data-w]"); if(!w) return;
      if(w.dataset.w === "x"){ d.close(); return; }
      if(!mem || !res) return;
      var nd = data(); nd.cls = H ? H.name : nd.cls; var n = 0;
      res.filter(function(x){ return x.ok; }).forEach(function(x){ var e = find(nd.list, x.no, x.name), m = merge(e, x); if(e) nd.list[nd.list.indexOf(e)] = m; else nd.list.push(m); n++; });
      ok.disabled = true;
      save(nd).then(function(){ d.close(); flash = n + "명 저장했어요"; draw(); }, function(x){ ok.disabled = false; E.textContent = errText(x); });
    };
  }
  function settings(){
    var d = dialog('<h3>⚙ 우리 반 연락처</h3><p>이 기기에만 잠긴 글자로 있어요. 전체 백업·보관함에는 아직 들어가지 않아요. 학년이 끝나면 지워 주세요.</p>'
      + '<div style="display:flex;flex-direction:column;gap:6px"><b style="font-size:13.5px">비밀번호 바꾸기</b><input type="password" id="co" placeholder="지금 비밀번호" autocomplete="off"><input type="password" id="c1" placeholder="새 비밀번호 (' + MINPW + '자 이상)" autocomplete="off"><input type="password" id="c2" placeholder="새 비밀번호 한 번 더" autocomplete="off"></div>'
      + '<div class="acts"><button type="button" class="btn" data-w="wipe" style="color:var(--danger)">연락처 모두 지우기</button><span class="sp er"></span><button type="button" class="btn" data-w="x">닫기</button><button type="button" class="btn primary" data-w="pw">바꾸기</button></div>');
    var E = d.querySelector(".er");
    d.onclick = function(ev){
      var w = ev.target.closest("[data-w]"); if(!w) return; var k = w.dataset.w;
      if(k === "x") d.close();
      else if(k === "wipe"){ if(confirm("이 기기의 우리 반 연락처를 모두 지울까요? 되살릴 수 없어요.")){ wipe(); draw(); toast("지웠어요"); } }
      else{
        var o = d.querySelector("#co").value, a = d.querySelector("#c1").value;
        if(a !== d.querySelector("#c2").value){ E.textContent = "새 비밀번호가 서로 달라요."; return; }
        E.textContent = "바꾸는 중…"; repass(o, a).then(function(){ d.close(); flash = "비밀번호를 바꿨어요"; draw(); }, function(x){ E.textContent = errText(x); });
      }
    };
  }
  subs.push(function(){ if(!mem){ sel = ""; q = ""; editing = false; draw(); } });
  document.addEventListener("pointerdown", function(){ touch(); }, true);
  document.addEventListener("keydown", function(){ touch(); }, true);

  window.TT_CLS = {render: render, create: create, open: open, save: save, data: data, close: close, wipe: wipe, repass: repass, room: room,
    exists: function(){ return !!raw(); }, isOpen: function(){ return !!mem; }, parse: parse, match: match, merge: merge, fmtPhone: fmtPhone,
    /* 연락처 칸 안에서만 이름 찾기 (번호는 결과에 내보내지 않음) */
    filter: function(t){ q = nk(t); if(!mem) return null; var n = q ? people().filter(function(p){ return p.name.indexOf(q) >= 0; }) : []; if(n.length === 1){ sel = n[0].key; editing = false; } if(!editing) draw(); return n.length; }};
})();
