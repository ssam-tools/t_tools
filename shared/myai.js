/* 쌤 노트 · 🤖 내 AI 연결 (TTMyAI) — 선생님 개인 Gemini API 키 (PLAN_내AI연결 1차)
   · 키는 비밀번호로 잠가(PBKDF2 31만 번 → AES-GCM 256) 이 기기에만 둡니다. 저장 이름은 ttai_… (tt_ 밖) → 전체 백업·보관함 동기화에 안 들어갑니다.
   · 연 키는 이 화면의 메모리에만 있고, 10분 동안 쓰지 않거나 화면을 옮기면 다시 잠깁니다. 키는 주소(URL)에 넣지 않고 머리글로만 보냅니다.
   · 교실 기기에서는 열지 않습니다. 보내는 글은 생기부 도우미 ✨ AI로 다듬기에서 선생님이 확인한 '보낼 글'뿐입니다(이름 가림). */
(function(){
  "use strict";
  if(window.TTMyAI) return;
  var KK = "ttai_k", KM = "ttai_model", APP = "ssamnote-myai", ITER = 310000, IDLE = 10 * 60000, MINPW = 6;
  var HOST = "https://generativelanguage.googleapis.com/v1beta/";
  var enc = new TextEncoder(), dec = new TextDecoder(), mem = "", timer = 0;
  function LS(k){ try{ return localStorage.getItem(k) || ""; }catch(e){ return ""; } }
  function LSset(k, v){ try{ if(v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); return true; }catch(e){ return false; } }
  function room(){ return !!(window.TT && TT.classroom) || LS("ttv_device") === "classroom"; }
  function has(){ return !room() && !!LS(KK); }
  function unlocked(){ return !room() && !!mem; }
  function lock(){ mem = ""; clearTimeout(timer); }
  function touch(){ clearTimeout(timer); timer = setTimeout(lock, IDLE); }
  function forget(){ lock(); LSset(KK, null); LSset(KM, null); }

  function b64(u8){ var s = ""; for(var i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]); return btoa(s); }
  function unb64(s){ var b = atob(s), u = new Uint8Array(b.length); for(var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
  function keyOf(pass, salt, iter){
    return crypto.subtle.importKey("raw", enc.encode(String(pass).normalize("NFC")), "PBKDF2", false, ["deriveKey"]).then(function(base){
      return crypto.subtle.deriveKey({name: "PBKDF2", hash: "SHA-256", salt: salt, iterations: iter}, base, {name: "AES-GCM", length: 256}, false, ["encrypt", "decrypt"]);
    });
  }
  function store(apiKey, pass){
    var salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
    return keyOf(pass, salt, ITER).then(function(k){ return crypto.subtle.encrypt({name: "AES-GCM", iv: iv, additionalData: enc.encode(APP)}, k, enc.encode(apiKey)); }).then(function(ct){
      if(!LSset(KK, JSON.stringify({salt: b64(salt), iter: ITER, iv: b64(iv), ct: b64(new Uint8Array(ct))}))) throw new Error("이 브라우저에 저장하지 못했어요.");
      mem = apiKey; touch();
    });
  }
  function unlock(pass){
    var f; try{ f = JSON.parse(LS(KK)); }catch(e){}
    if(room() || !f || !f.ct) return Promise.reject(new Error("연결된 키가 없어요."));
    return keyOf(pass, unb64(f.salt), +f.iter || ITER).then(function(k){ return crypto.subtle.decrypt({name: "AES-GCM", iv: unb64(f.iv), additionalData: enc.encode(APP)}, k, unb64(f.ct)); })
      .then(function(pt){ mem = dec.decode(pt); touch(); }, function(){ throw new Error("비밀번호가 맞지 않아요."); });
  }

  function why(status, j){
    var m = String((j && j.error && j.error.message) || "");
    var t = /API key not valid|API_KEY_INVALID/i.test(m) ? "키가 맞지 않아요. 다시 복사해 붙여 넣어 주세요."
      : status === 403 ? "이 키로는 쓸 수 없어요. 키 제한(Gemini API)과 계정 사용 가능 여부를 확인해 주세요."
      : status === 429 ? "사용 횟수 한도를 넘었어요. 잠시 뒤나 내일 다시 해 보세요."
      : status >= 500 ? "구글 서버가 바빠요. 잠시 뒤 다시 해 보세요." : "요청이 거절됐어요 (" + status + ").";
    var e = new Error(t); e.status = status; e.badKey = /맞지 않아요/.test(t); return e;
  }
  function call(apiKey, path, body){
    var ac = new AbortController(), t = setTimeout(function(){ ac.abort(); }, 60000);
    var o = {method: body ? "POST" : "GET", headers: {"x-goog-api-key": apiKey}, credentials: "omit", cache: "no-store", signal: ac.signal};
    if(body){ o.headers["Content-Type"] = "application/json"; o.body = JSON.stringify(body); }
    return fetch(HOST + path, o).then(function(r){ return r.json().catch(function(){ return {}; }).then(function(j){ if(!r.ok || j.ok === false) throw why(r.status, j); return j; }); })
      .catch(function(e){ if(e.status != null) throw e; throw new Error("구글에 닿지 못했어요. 인터넷이나 학교 차단을 확인해 주세요."); })
      .finally(function(){ clearTimeout(t); });
  }
  function ask(apiKey, model, prompt){
    return call(apiKey, "models/" + encodeURIComponent(model) + ":generateContent", {contents: [{role: "user", parts: [{text: prompt}]}]}).then(function(j){
      var p = (((j.candidates || [])[0] || {}).content || {}).parts || [];
      var text = p.filter(function(x){ return x.text && !x.thought; }).map(function(x){ return x.text; }).join("").trim();
      if(!text){ var e = new Error("답이 비어 있어요. 다시 해 보세요."); e.status = 200; throw e; }
      return text;
    });
  }
  /* 쓸 수 있는 모델 고르기: 가벼운(Flash-Lite) 정식판 → Flash 정식판 → 최신 별칭. 새 번호부터 */
  function candidates(list){
    var names = (list || []).filter(function(m){ return (m.supportedGenerationMethods || []).indexOf("generateContent") >= 0; }).map(function(m){ return String(m.name || "").replace(/^models\//, ""); });
    function pick(re){ return names.filter(function(n){ return re.test(n); }).sort(function(a, b){ return parseFloat(b.slice(7)) - parseFloat(a.slice(7)); }); }
    var out = pick(/^gemini-\d+(\.\d+)?-flash-lite$/).slice(0, 2).concat(pick(/^gemini-\d+(\.\d+)?-flash$/).slice(0, 2));
    ["gemini-flash-lite-latest", "gemini-flash-latest"].forEach(function(n){ if(names.indexOf(n) >= 0) out.push(n); });
    return out;
  }
  function test(apiKey){
    return call(apiKey, "models?pageSize=1000").then(function(j){
      var L = candidates(j.models);
      if(!L.length) throw new Error("이 키로 쓸 수 있는 글쓰기 모델을 찾지 못했어요.");
      function go(i){ return ask(apiKey, L[i], "연결 시험입니다. '네'라고만 답해 주세요.").then(function(){ return L[i]; }, function(e){ if(i + 1 < L.length && !e.badKey && e.status != null) return go(i + 1); throw e; }); }
      return go(0);
    });
  }
  function connect(apiKey, pass){ return test(apiKey).then(function(model){ return store(apiKey, pass).then(function(){ LSset(KM, model); return model; }); }); }
  function generate(prompt){
    if(!unlocked()) return Promise.reject(new Error("키가 잠겨 있어요. 비밀번호를 다시 넣어 주세요."));
    touch(); return ask(mem, LS(KM), prompt);
  }

  /* ---------- 연결 창 ---------- */
  var CSS = "dialog.myai{width:min(520px,calc(100vw - 20px));max-height:calc(100dvh - 20px);overflow:auto;border:0;border-radius:16px;padding:16px;margin:auto}"
    + "dialog.myai::backdrop{background:rgba(15,25,40,.45)}.myai form{display:flex;flex-direction:column;gap:8px}.myai h2{font-size:17px}.myai p{font-size:13px;line-height:1.55}"
    + ".myai label{display:block;font-size:12.5px;font-weight:700;color:var(--sub,#5b6673)}.myai input[type=password]{width:100%;box-sizing:border-box;font:inherit;font-size:14px;border:1px solid var(--line,#dde3ea);border-radius:9px;padding:7px 9px;margin-top:3px}"
    + ".myai label.ck{display:flex;gap:7px;align-items:flex-start;font-weight:400;color:inherit;line-height:1.5}.myai .two{display:grid;grid-template-columns:1fr 1fr;gap:8px}"
    + ".myai .msg{font-size:13px;min-height:19px;color:var(--danger,#c0392b)}.myai .msg.ok{color:var(--ok,#1e7d46)}.myai .acts{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap}";
  function settings(done){
    if(room()){ TT.ui.toast("교실 기기에서는 AI 키를 연결하지 않아요."); return; }
    if(!document.getElementById("myaiCss")){ var s = document.createElement("style"); s.id = "myaiCss"; s.textContent = CSS; document.head.appendChild(s); }
    var d = document.createElement("dialog"); d.className = "myai"; document.body.appendChild(d);
    d.addEventListener("close", function(){ d.remove(); if(done) done(); });
    function draw(){
      var on = has();
      d.innerHTML = '<form autocomplete="off"><h2><i class=tti data-ic=robot></i>내 AI 연결</h2>' + (on
        ? '<p><i class=tti data-ic=check></i><b>연결되어 있어요.</b> 쓰는 모델: <b data-m></b><br>생기부 도우미 → <b><i class=tti data-ic=sparkle></i>AI → ✨ 내 AI로 보내기</b>에서 써요.</p><p>키를 바꾸려면 연결을 끊고 다시 연결해 주세요.</p><div class="msg" role="status"></div><div class="acts"><button type="button" class="btn" data-off style="color:var(--danger)">연결 끊기 (이 기기에서 키 지움)</button><button type="button" class="btn primary" data-x>닫기</button></div>'
        : '<p>① <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer"><b>키 만들러 가기 (Google AI Studio) ↗</b></a> — 키는 Gemini API 전용으로 두세요.</p>'
          + '<label>② 키 붙여 넣기<input type="password" data-k autocomplete="off" spellcheck="false"></label>'
          + '<div class="two"><label>③ 잠금 비밀번호 (' + MINPW + '자 이상)<input type="password" data-p1 autocomplete="new-password"></label><label>한 번 더<input type="password" data-p2 autocomplete="new-password"></label></div>'
          + '<p><i class=tti data-ic=lock></i>키는 <b>이 기기에만</b> 잠가 두고 백업·보관함에 넣지 않아요. 보내는 것은 <b>화면에서 확인한 글</b>뿐이에요(낱말·고른 문장, 이름은 가림). 웹에서 키를 직접 쓰는 방식이라 <b>내 개인 기기</b>에서만 쓰고, 새어 나간 것 같으면 AI Studio에서 키를 지우세요. 무료 사용분은 구글이 제품 개선에 쓰고 사람이 볼 수 있어요.</p>'
          + '<label class="ck"><input type="checkbox" data-ok><span>만 18세 이상 교사 본인의 개인 기기이며, 학교에서 AI 사용이 허용되는지 확인했어요. (구글 약관은 18세 미만이 접근할 만한 서비스에서의 사용을 금해요)</span></label>'
          + '<div class="msg" role="status"></div><div class="acts"><button type="button" class="btn" data-x>닫기</button><button type="submit" class="btn primary">④ 연결 시험</button></div>') + "</form>";
      var $ = function(q){ return d.querySelector(q); }, msg = $(".msg");
      $("[data-x]").onclick = function(){ d.close(); };
      if(on){
        $("[data-m]").textContent = LS(KM) || "?";
        $("form").onsubmit = function(e){ e.preventDefault(); d.close(); };
        $("[data-off]").onclick = function(){ if(this.dataset.sure){ forget(); draw(); } else{ this.dataset.sure = 1; this.textContent = "한 번 더 누르면 키를 지워요"; } };
        return;
      }
      $("form").onsubmit = function(e){
        e.preventDefault();
        var k = $("[data-k]").value.trim(), a = $("[data-p1]").value, b = $("[data-p2]").value, btn = $("[type=submit]");
        msg.className = "msg";
        var bad = !/^[\x21-\x7e]{20,}$/.test(k) ? "키를 빈칸 없이 그대로 붙여 넣어 주세요." : a.length < MINPW ? "비밀번호는 " + MINPW + "자 이상이에요." : a !== b ? "두 비밀번호가 달라요." : !$("[data-ok]").checked ? "아래 확인 칸을 눌러 주세요." : "";
        if(bad){ msg.textContent = bad; return; }
        btn.disabled = true; msg.textContent = "연결 시험 중…";
        connect(k, a).then(function(){ draw(); var m = d.querySelector(".msg"); if(m){ m.className = "msg ok"; m.textContent = "🦉 연결에 성공했어요!"; } }, function(err){ btn.disabled = false; msg.textContent = err.message; });
      };
    }
    draw(); d.showModal();
  }
  window.TTMyAI = {room: room, has: has, unlocked: unlocked, unlock: unlock, lock: lock, forget: forget, generate: generate, settings: settings};
})();
