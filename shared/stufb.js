/* 학생 프로그램 공통 · 선생님께 한마디 (v2.240.0)
   고1 수학 노트·중학 개념지도·국어 근육·지당 노트가 같이 쓰는 '보내는 곳'입니다.
   받는 곳 = 공부 Gym 건의함과 같은 구글 시트(apps/gym/feedback.js 의 주소 GYM_FEEDBACK.url). 시트에는 '프로그램' 칸만 더 생깁니다.
   받는 것: 글·어느 화면인지(ctx)·프로그램 이름. 이름·연락처·반·번호는 받지 않고, 글에 있으면 보내기 전에 막습니다.
   쓰는 법: <script src="../gym/feedback.js"></script> 다음에 이 파일. STUFB.open({app:"hmath", kind:"q", ctx:"개념 2. …", key:"…"}) 또는
           STUFB.mount({app:"kread"}) 로 오른쪽 아래 '선생님께' 단추 달기.
   클래스·속성 접두: stufb (다른 화면과 겹치지 않게) */
(function(){
  var KEY = "stufb_v1", FALLBACK_URL = "";
  var KINDS = {q: ["질문", "mail"], idea: ["건의", "bulb"], bug: ["불편·오류", "flag"], flag: ["문제 신고", "flag"]};
  var APPS = {hmath: "고1 수학 노트", mstudy: "중학 개념지도", kread: "국어 근육", jidang: "지당 노트", gym: "공부 Gym"};
  var ICO = {
    mail: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3.5 7.5 12 13l8.5-5.5"/>',
    bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3Z"/>',
    flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>'
  };
  function ic(n, s){ return '<svg viewBox="0 0 24 24" width="' + (s || 18) + '" height="' + (s || 18) + '" style="width:' + (s || 18) + 'px;height:' + (s || 18) + 'px;max-width:none;flex:none;display:inline-block" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + (ICO[n] || "") + "</svg>"; }
  function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]; }); }
  function url(){ return ((window.GYM_FEEDBACK || {}).url) || FALLBACK_URL; }
  function load(){ try{ return JSON.parse(localStorage.getItem(KEY)) || {}; }catch(e){ return {}; } }
  function save(S){ try{ localStorage.setItem(KEY, JSON.stringify(S)); }catch(e){} }
  function today(){ var d = new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  /* 개인정보 막기 (공부 Gym 과 같은 기준) */
  function privacyBad(tx){
    if(/01[016789][\s.\-]?\d{3,4}[\s.\-]?\d{4}/.test(tx) || /\d{2,3}[\s.\-]\d{3,4}[\s.\-]\d{4}/.test(tx)) return "전화번호는 적지 마세요";
    if(/\d\s*학년\s*\d+\s*반|\d+\s*반\s*\d+\s*번|\d{5}\s*번/.test(tx)) return "학년·반·번호는 적지 마세요";
    if(/[\w.\-]+@[\w\-]+\.[\w.]+/.test(tx)) return "이메일 주소는 적지 마세요";
    return "";
  }
  var CSS = ".stufb-ov{position:fixed;inset:0;z-index:99990;background:rgba(30,20,0,.45);display:flex;align-items:flex-end;justify-content:center;font-family:inherit}"
    + ".stufb-bx{background:#fff;color:#2B2111;width:min(520px,100%);max-height:92dvh;overflow:auto;border-radius:18px 18px 0 0;padding:18px 18px 16px;box-sizing:border-box;display:flex;flex-direction:column;gap:10px}"
    + "@media(min-width:640px){.stufb-ov{align-items:center}.stufb-bx{border-radius:18px}}"
    + ".stufb-bx h3{margin:0;font-size:18px;font-weight:900;display:flex;align-items:center;gap:8px}"
    + ".stufb-bx p{margin:0;font-size:13.5px;color:#7A6A45;line-height:1.5}"
    + ".stufb-ctx{font-size:13px;background:#FFF6D6;border-radius:10px;padding:8px 10px;color:#5b4a25;word-break:break-all}"
    + ".stufb-seg{display:flex;gap:6px;flex-wrap:wrap}"
    + ".stufb-seg button,.stufb-b{font:inherit;font-size:14px;min-height:44px;padding:0 14px;border-radius:12px;border:1.5px solid #F0DC9A;background:#FFFBEB;color:#2B2111;display:inline-flex;align-items:center;justify-content:center;gap:6px;cursor:pointer}"
    + ".stufb-seg button[aria-pressed=true]{background:#FFF0D6;border-color:#E07000;font-weight:800}"
    + ".stufb-t{font:inherit;font-size:15px;width:100%;box-sizing:border-box;min-height:96px;border:1.5px solid #F0DC9A;border-radius:12px;padding:10px;background:#FFFBEB;color:#2B2111;resize:vertical}"
    + ".stufb-row{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap}"
    + ".stufb-go{background:#E07000;border-color:#E07000;color:#fff;font-weight:800}"
    + ".stufb-note{display:flex;gap:6px;align-items:flex-start;font-size:12.5px;color:#7A6A45}"
    + ".stufb-note svg{flex:none;margin-top:1px}"
    + ".stufb-rep{border:1.5px solid #F0DC9A;border-radius:12px;padding:8px 10px;font-size:13.5px;background:#fff}"
    + ".stufb-rep em{display:block;font-style:normal;color:#1F9D55;margin-top:4px;font-weight:700}"
    + ".stufb-fab{position:fixed;right:12px;bottom:12px;z-index:9990;min-height:44px;padding:0 14px 0 12px;border-radius:22px;border:1.5px solid #F0DC9A;background:#fff;color:#5b4a25;font:inherit;font-size:14px;font-weight:700;display:inline-flex;align-items:center;gap:6px;box-shadow:0 2px 8px rgba(80,50,0,.15);cursor:pointer}"
    + "@media print{.stufb-fab,.stufb-ov{display:none!important}}";
  var inited = false, ov = null, st = null, busy = false;
  function init(){
    if(inited) return; inited = true;
    var s = document.createElement("style"); s.id = "stufbCss"; s.textContent = CSS; document.head.appendChild(s);
  }
  function close(){ if(ov){ ov.remove(); ov = null; } busy = false; }
  function shell(html){
    init(); close();
    ov = document.createElement("div"); ov.className = "stufb-ov"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true");
    ov.innerHTML = '<div class="stufb-bx">' + html + "</div>";
    ov.addEventListener("click", function(e){ if(e.target === ov) close(); });
    document.body.appendChild(ov);
    return ov;
  }
  var PH = {q: "무엇이 궁금한지 적어 주세요", idea: "이런 기능이 있으면 좋겠어요", bug: "어느 화면에서 무엇을 눌렀을 때 어떻게 됐는지 적어 주세요", flag: "어떤 점이 이상한지 적어 주세요"};
  var QR = ["정답이 틀린 것 같아요", "설명이 이해가 안 돼요", "오타·띄어쓰기", "그림이 이상해요"];
  function open(o){
    o = o || {}; st = {app: o.app || "", kind: KINDS[o.kind] ? o.kind : "q", ctx: String(o.ctx || "").replace(/<[^>]+>/g, "").slice(0, 200), key: String(o.key || "").slice(0, 60), text: String(o.text || ""), why: "", onSent: o.onSent};
    draw(o.fixed);
  }
  function draw(fixed){
    var kinds = fixed ? [st.kind] : ["q", "flag", "idea", "bug"];
    shell('<h3>' + ic(KINDS[st.kind][1], 22) + " 선생님께 한마디</h3>"
      + (st.ctx ? '<div class="stufb-ctx">' + esc(st.ctx) + "</div>" : "")
      + '<div class="stufb-seg" data-stufb-kinds>' + kinds.map(function(k){ return '<button type="button" data-stufb="k" data-v="' + k + '" aria-pressed="' + (k === st.kind) + '">' + ic(KINDS[k][1], 16) + KINDS[k][0] + "</button>"; }).join("") + "</div>"
      + (st.kind === "flag" ? '<div class="stufb-seg">' + QR.map(function(w){ return '<button type="button" data-stufb="why" data-v="' + esc(w) + '" aria-pressed="false">' + esc(w) + "</button>"; }).join("") + "</div>" : "")
      + '<textarea class="stufb-t" id="stufbT" maxlength="500" placeholder="' + esc(PH[st.kind]) + '">' + esc(st.text) + "</textarea>"
      + '<div class="stufb-note">' + ic("lock", 16) + "<span>이름·전화번호·학교·반·번호는 적지 마세요. 적은 글과 어느 화면인지만 선생님께 가요.</span></div>"
      + '<div class="stufb-row"><button type="button" class="stufb-b" data-stufb="rep">답변 확인</button><button type="button" class="stufb-b" data-stufb="x">닫기</button><button type="button" class="stufb-b stufb-go" data-stufb="send">보내기</button></div>');
    ov.__fixed = !!fixed;
  }
  function toast(m){
    var t = document.createElement("div"); t.textContent = m;
    t.style.cssText = "position:fixed;left:50%;bottom:76px;transform:translateX(-50%);z-index:99999;background:#2B2111;color:#fff;padding:10px 16px;border-radius:12px;font-size:14px;max-width:86vw;text-align:center";
    document.body.appendChild(t); setTimeout(function(){ t.remove(); }, 2600);
  }
  function copyDlg(data, why){
    var c = "[" + (APPS[st.app] || "학생 프로그램") + " " + data.type + "] " + data.text + (data.q ? "\n(화면: " + data.q + ")" : "");
    shell("<h3>" + ic("mail", 22) + " 복사해서 선생님께 보여 주세요</h3><p>" + esc(why) + " 아래 글을 복사해 선생님께 보내면 돼요.</p>"
      + '<textarea class="stufb-t" readonly>' + esc(c) + '</textarea><div class="stufb-row"><button type="button" class="stufb-b" data-stufb="x">닫기</button><button type="button" class="stufb-b stufb-go" data-stufb="copy">복사</button></div>');
    ov.__copy = c;
  }
  function send(){
    if(busy) return;
    var tx = ((ov.querySelector("#stufbT") || {}).value || "").trim(), flag = st.kind === "flag";
    if(flag && !st.why && tx.length < 2) return toast("어떤 점이 이상한지 하나 골라 주세요");
    if(!flag && tx.length < 5) return toast("다섯 글자 이상 적어 주세요");
    var bad = privacyBad(tx); if(bad) return toast(bad);
    var S = load(); S.log = S.log || {}; S.mine = S.mine || [];
    if((S.log[today()] || 0) >= 5) return toast("오늘은 5번까지 보낼 수 있어요. 내일 또 보내 주세요");
    var last = S.mine[0]; if(last && last.x === tx.slice(0, 60) && last.d === today()) return toast("같은 글은 한 번만 보내도 돼요");
    var id = Date.now().toString(36).slice(-5) + Math.random().toString(36).slice(2, 6);
    var data = {id: id, type: KINDS[st.kind][0], nick: "익명", stars: "", text: (flag ? "[" + (st.why || "기타") + "] " : "") + tx, pub: "", wk: "",
      qid: (st.app + ":" + st.key).slice(0, 60), q: st.ctx, app: APPS[st.app] || st.app};
    var done = function(){
      busy = false; var n = (S.log[today()] || 0) + 1; S.log = {}; S.log[today()] = n;
      S.mine.unshift({id: id, d: today(), t: data.type, x: tx.slice(0, 60)}); S.mine = S.mine.slice(0, 20); save(S);
      if(typeof st.onSent === "function") try{ st.onSent(id); }catch(e){}
      close(); toast("보냈어요. 선생님이 읽고 답해 줄 거예요");
    };
    if(url()){
      busy = true; toast("보내는 중… 한 번만 눌러도 돼요");
      fetch(url(), {method: "POST", mode: "no-cors", headers: {"Content-Type": "text/plain;charset=utf-8"}, body: JSON.stringify(data)})
        .then(done).catch(function(){ busy = false; copyDlg(data, "인터넷이 연결되지 않아 보내지 못했어요."); });
    } else copyDlg(data, "아직 선생님이 받는 곳을 연결하지 않았어요.");
  }
  function replies(){
    var S = load(), mine = (S.mine || []).map(function(x){ return x.id; });
    if(!url()) return toast("아직 선생님이 받는 곳을 연결하지 않았어요");
    if(!mine.length) return toast("아직 보낸 글이 없어요");
    shell("<h3>" + ic("mail", 22) + " 선생님 답변</h3><div id=\"stufbR\"><p>불러오는 중…</p></div><div class=\"stufb-row\"><button type=\"button\" class=\"stufb-b stufb-go\" data-stufb=\"x\">닫기</button></div>");
    fetch(url() + (url().indexOf("?") < 0 ? "?" : "&") + "list=1&mine=" + encodeURIComponent(mine.join(","))).then(function(r){ return r.json(); }).then(function(j){
      var el = ov && ov.querySelector("#stufbR"); if(!el) return;
      var rep = {}; (j.mine || []).forEach(function(x){ if(x.reply) rep[x.id] = x.reply; });
      var list = (S.mine || []).filter(function(x){ return rep[x.id]; });
      el.innerHTML = list.length ? list.map(function(x){ return '<div class="stufb-rep"><b>' + esc(x.t) + " · " + esc(x.d.slice(5)) + "</b> " + esc(x.x) + "<em>" + ic("check", 16) + " " + esc(rep[x.id]) + "</em></div>"; }).join("") : "<p>아직 온 답변이 없어요. 선생님이 읽으면 여기에 나타나요.</p>";
    }).catch(function(){ var el = ov && ov.querySelector("#stufbR"); if(el) el.innerHTML = "<p>불러오지 못했어요. 인터넷 연결을 확인해 주세요.</p>"; });
  }
  document.addEventListener("click", function(e){
    var b = e.target.closest ? e.target.closest("[data-stufb]") : null; if(!b || !ov && b.dataset.stufb !== "open") return;
    var a = b.dataset.stufb;
    if(a === "x") close();
    else if(a === "k"){ st.text = (ov.querySelector("#stufbT") || {}).value || ""; st.kind = b.dataset.v; st.why = ""; draw(ov.__fixed); }
    else if(a === "why"){ st.why = b.dataset.v; Array.prototype.forEach.call(b.parentNode.children, function(c){ c.setAttribute("aria-pressed", c === b ? "true" : "false"); }); }
    else if(a === "send") send();
    else if(a === "rep") replies();
    else if(a === "copy"){ try{ navigator.clipboard.writeText(ov.__copy).then(function(){ toast("복사했어요"); }); }catch(er){ toast("글을 눌러 직접 복사해 주세요"); } }
  });
  function mount(o){
    init(); o = o || {};
    if(document.querySelector(".stufb-fab")) return;
    var b = document.createElement("button"); b.type = "button"; b.className = "stufb-fab"; b.setAttribute("aria-label", "선생님께 한마디");
    b.innerHTML = ic("mail", 18) + "<span>선생님께</span>";
    b.addEventListener("click", function(){ open({app: o.app, kind: o.kind || "q", ctx: o.ctx && o.ctx(), key: o.key && o.key()}); });
    document.body.appendChild(b);
  }
  window.STUFB = {open: open, mount: mount, replies: replies, privacyBad: privacyBad, ic: ic};
})();
