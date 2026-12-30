/* 쌤 노트 v2.116 · 📅 일정 층 (TTLayers) — PLAN_일정층
   · 층: 🏫 학교(학사일정·학교 업무판) / 🙋 내 일정(내 할 일·연간 업무) / 📅 구글(내 구글 캘린더, 읽기 전용)
   · 칩 한 줄 [전체|학교|내 일정|구글] 로 골라 보고, 고른 층은 이 기기에 기억합니다. 교실 기기에서는 학교 층만 씁니다.
   · 쌤 노트 → 구글: [구글 캘린더에 추가] (로그인·키 없이 구글 '일정 만들기' 화면을 엽니다) · 학교 일정 .ics 내려받기
   · 구글 → 쌤 노트 (읽기 전용): ① 구글에서 내보낸 .ics 파일 불러오기  ② 선생님 본인 구글 앱스 스크립트(중계) 주소로 새로 받기
     (구글의 '비공개 주소'는 브라우저가 직접 읽을 수 없어 중계가 필요합니다. 중계는 제목·날짜만 보냅니다.)
   · 개인정보: 가져온 일정은 이 기기(ttgc_… , tt_ 밖)에만 두고 전체 백업·보관함 동기화·교실 화면·텔레그램·AI로 보내지 않습니다.
     중계 주소·비밀 문구는 비밀번호로 잠가(PBKDF2 31만 번 → AES-GCM 256) 저장합니다. 우리 반 학생 이름이 제목에 있으면 [학생]으로 가려 저장합니다. */
(function(root){
  "use strict";
  if(root.TTLayers) return;
  var SEL = "tt_layer_v1", HID = "tt_layer_hide", GE = "ttgc_ev", GU = "ttgc_u", APP = "ssamnote-gcal", ITER = 310000, MINPW = 6;
  var enc = typeof TextEncoder !== "undefined" ? new TextEncoder() : null, dec = typeof TextDecoder !== "undefined" ? new TextDecoder() : null;
  var mem = null, timer = 0;

  function LS(k){ try{ return root.localStorage.getItem(k) || ""; }catch(e){ return ""; } }
  function LSset(k, v){ try{ if(v == null) root.localStorage.removeItem(k); else root.localStorage.setItem(k, v); return true; }catch(e){ return false; } }
  function room(){ return !!(root.TT && root.TT.classroom) || LS("ttv_device") === "classroom"; }
  function fire(){ try{ root.dispatchEvent(new Event("tt-layer-change")); }catch(e){} }
  function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]; }); }
  function pad(n){ return (n < 10 ? "0" : "") + n; }

  /* ── 날짜 계산 (날짜 번호 = 1970-01-01 부터 며칠; 여름시간 영향 없음) ── */
  function dn(y, m, d){ return Math.floor(Date.UTC(y, m - 1, d) / 864e5); }
  function fromDn(n){ var d = new Date(n * 864e5); return d.getUTCFullYear() + "-" + pad(d.getUTCMonth() + 1) + "-" + pad(d.getUTCDate()); }
  function toDn(s){ var a = String(s).split("-"); return dn(+a[0], +a[1], +a[2]); }
  function addDay(s, n){ return fromDn(toDn(s) + n); }
  function dowOf(n){ return new Date(n * 864e5).getUTCDay(); }              // 0=일
  function ymdLocal(d){ return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function today(){ return ymdLocal(new Date()); }

  /* ── 층 ── */
  var NAMES = ["all", "sch", "me", "gg"];
  function kindLayer(k){ return k === "me" ? "me" : k === "gg" ? "gg" : "sch"; }
  function hidden(){ try{ return root.sessionStorage.getItem(HID) === "1"; }catch(e){ return false; } }
  function setHidden(v){ try{ if(v) root.sessionStorage.setItem(HID, "1"); else root.sessionStorage.removeItem(HID); }catch(e){} fire(); }
  function sel(){ var s = LS(SEL); if(NAMES.indexOf(s) < 0) s = "all"; if(s === "gg" && !hasGoogle()) s = "all"; return s; }
  function set(l){ if(NAMES.indexOf(l) < 0) l = "all"; LSset(SEL, l); try{ root.sessionStorage.removeItem(HID); }catch(e){} fire(); }
  /* 이 일정(kind)을 지금 보여 줘도 되나 */
  function show(kind){
    var ly = kindLayer(kind);
    if(room()) return ly === "sch";
    if(hidden()) return ly === "sch";
    var s = sel(); return s === "all" || s === ly;
  }
  function has(ly){ return ly === "gg" ? hasGoogle() : true; }

  /* ── 이름 가리기: 우리 반 학생 이름이 제목에 있으면 [학생] ── */
  var nmK = "", nmRe = null;
  function names(){
    var out = [];
    try{ var d = root.TT && TT.roster && TT.roster.load(); (d && d.classes || []).forEach(function(c){ (c.students || []).forEach(function(s){ var n = String(s.name || "").replace(/\s+/g, ""); if(n.length >= 2) out.push(n); }); }); }catch(e){}
    return out;
  }
  function mask(t){
    t = String(t == null ? "" : t); if(!t) return t;
    var N = names(), k = N.join("|");
    if(k !== nmK){ nmK = k; nmRe = N.length ? new RegExp(N.filter(function(x, i){ return N.indexOf(x) === i; }).sort(function(a, b){ return b.length - a.length; }).map(function(x){ return x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }).join("|"), "g") : null; }
    return nmRe ? t.replace(nmRe, "[학생]") : t;
  }

  /* ── .ics 읽기 (RRULE·EXDATE·RECURRENCE-ID 까지) ── */
  function unesc(s){ return String(s || "").replace(/\\n/gi, " ").replace(/\\([,;\\])/g, "$1").trim(); }
  function parseProp(line){
    var i = -1, q = false;
    for(var x = 0; x < line.length; x++){ var c = line.charAt(x); if(c === '"') q = !q; else if(c === ":" && !q){ i = x; break; } }
    if(i < 0) return null;
    var head = line.slice(0, i), val = line.slice(i + 1), parts = head.split(";"), P = {};
    parts.slice(1).forEach(function(p){ var e = p.indexOf("="); if(e > 0) P[p.slice(0, e).toUpperCase()] = p.slice(e + 1).replace(/"/g, ""); });
    return {n: parts[0].toUpperCase(), p: P, v: val};
  }
  /* "20261207" · "20261207T140000" · "…Z" → {d:"2026-12-07", t:"14:00"|"", n:날짜번호} (Z 는 이 기기 시간대로) */
  function parseDT(v, P){
    var m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/.exec(String(v || "").trim()); if(!m) return null;
    if(P && P.VALUE === "DATE" || m[4] == null){ var d0 = m[1] + "-" + m[2] + "-" + m[3]; return {d: d0, t: "", n: toDn(d0), all: true}; }
    var d, h = m[4], mi = m[5];
    if(m[7]){ var u = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +h, +mi)); d = ymdLocal(u); h = pad(u.getHours()); mi = pad(u.getMinutes()); }
    else d = m[1] + "-" + m[2] + "-" + m[3];
    return {d: d, t: h + ":" + mi, n: toDn(d), all: false};
  }
  function ruleOf(s){ var R = {}; String(s || "").split(";").forEach(function(p){ var e = p.indexOf("="); if(e > 0) R[p.slice(0, e).toUpperCase()] = p.slice(e + 1); }); return R; }
  var WD = {SU: 0, MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6};
  function nthWeekday(y, m, wd, nth){                                         // m: 1~12, nth: 1.. 또는 -1(마지막)
    if(nth > 0){ var f = dowOf(dn(y, m, 1)), day = 1 + ((wd - f + 7) % 7) + (nth - 1) * 7; return day <= new Date(Date.UTC(y, m, 0)).getUTCDate() ? dn(y, m, day) : null; }
    var last = new Date(Date.UTC(y, m, 0)).getUTCDate(), l = dowOf(dn(y, m, last)), dd = last - ((l - wd + 7) % 7) + (nth + 1) * 7; return dd >= 1 ? dn(y, m, dd) : null;
  }
  /* 반복 일정의 시작날짜 번호들 (a~b 안) */
  function expand(st, R, ex, a, b){
    var out = [], iv = Math.max(1, +R.INTERVAL || 1), cnt = +R.COUNT || 0, until = null, f = R.FREQ, n0 = st.n, made = 0, guard = 0;
    if(R.UNTIL){ var u = parseDT(R.UNTIL.replace(/Z$/, "") + (/T/.test(R.UNTIL) ? "Z" : ""), {}); until = u ? u.n : null; }
    function push(n){
      if(n < n0) return true; if(until != null && n > until) return false;
      made++; if(cnt && made > cnt) return false;
      if(n >= a && n <= b && !ex[n]) out.push(n);
      return n <= b;
    }
    var by = R.BYDAY ? R.BYDAY.split(",").map(function(x){ var q = /^([+-]?\d+)?([A-Z]{2})$/.exec(x); return q ? {nth: q[1] ? +q[1] : 0, wd: WD[q[2]]} : null; }).filter(Boolean) : [];
    var sd = new Date(n0 * 864e5), sy = sd.getUTCFullYear(), sm = sd.getUTCMonth() + 1, sdd = sd.getUTCDate(), swd = sd.getUTCDay();
    if(f === "DAILY"){ for(var n = n0; guard++ < 6000; n += iv){ if(!push(n)) break; } }
    else if(f === "WEEKLY"){
      var days = by.length ? by.map(function(x){ return x.wd; }) : [swd], ws = n0 - ((swd + 6) % 7);          // 월요일 시작 주
      for(var w = ws; guard++ < 2500; w += 7 * iv){
        var L = days.map(function(wd){ return w + ((wd + 6) % 7); }).sort(function(p, q){ return p - q; }), go = true;
        for(var i = 0; i < L.length; i++){ if(L[i] < n0) continue; if(!push(L[i])){ go = false; break; } }
        if(!go || w > b) break;
      }
    }
    else if(f === "MONTHLY"){
      var md = R.BYMONTHDAY ? R.BYMONTHDAY.split(",").map(Number) : null;
      for(var k = 0; guard++ < 1500; k += iv){
        var y = sy + Math.floor((sm - 1 + k) / 12), m = (sm - 1 + k) % 12 + 1, dl = new Date(Date.UTC(y, m, 0)).getUTCDate(), L2 = [];
        if(by.length && by[0].nth) by.forEach(function(x){ var q = nthWeekday(y, m, x.wd, x.nth); if(q != null) L2.push(q); });
        else if(by.length){ for(var dd = 1; dd <= dl; dd++){ var nn = dn(y, m, dd); if(by.some(function(x){ return x.wd === dowOf(nn); })) L2.push(nn); } }
        else (md || [sdd]).forEach(function(x){ var d1 = x < 0 ? dl + 1 + x : x; if(d1 >= 1 && d1 <= dl) L2.push(dn(y, m, d1)); });
        L2.sort(function(p, q){ return p - q; });
        var go2 = true; for(var j = 0; j < L2.length; j++){ if(L2[j] < n0) continue; if(!push(L2[j])){ go2 = false; break; } }
        if(!go2 || dn(y, m, 1) > b) break;
      }
    }
    else if(f === "YEARLY"){
      var mon = R.BYMONTH ? +R.BYMONTH.split(",")[0] : sm, day = R.BYMONTHDAY ? +R.BYMONTHDAY.split(",")[0] : sdd;
      for(var yy = sy; guard++ < 200; yy += iv){
        var q2 = by.length && by[0].nth ? nthWeekday(yy, mon, by[0].wd, by[0].nth) : (day <= new Date(Date.UTC(yy, mon, 0)).getUTCDate() ? dn(yy, mon, day) : null);
        if(q2 != null && !push(q2)) break;
        if(dn(yy, 1, 1) > b) break;
      }
    }
    else push(n0);
    return out;
  }
  /* ics 글 → [{d, to, t}] (a~b 날짜 글자와 겹치는 것만, 제목은 이름 가림) */
  function parseICS(text, a, b, opt){
    opt = opt || {}; var A = toDn(a), B = toDn(b), mk = opt.nomask ? function(x){ return x; } : mask;
    var lines = String(text || "").replace(/\r\n?/g, "\n").replace(/\n[ \t]/g, "").split("\n"), E = [], cur = null;
    lines.forEach(function(ln){
      if(/^BEGIN:VEVENT/i.test(ln)){ cur = {ex: []}; return; }
      if(/^END:VEVENT/i.test(ln)){ if(cur) E.push(cur); cur = null; return; }
      if(!cur) return; var p = parseProp(ln); if(!p) return;
      if(p.n === "SUMMARY") cur.t = unesc(p.v);
      else if(p.n === "DTSTART") cur.s = parseDT(p.v, p.p);
      else if(p.n === "DTEND") cur.e = parseDT(p.v, p.p);
      else if(p.n === "RRULE") cur.r = ruleOf(p.v);
      else if(p.n === "EXDATE") p.v.split(",").forEach(function(x){ var q = parseDT(x, p.p); if(q) cur.ex.push(q.n); });
      else if(p.n === "STATUS") cur.cancel = /CANCELLED/i.test(p.v);
      else if(p.n === "UID") cur.uid = p.v;
      else if(p.n === "RECURRENCE-ID"){ var q2 = parseDT(p.v, p.p); if(q2) cur.rid = q2.n; }
    });
    var moved = {}; E.forEach(function(e){ if(e.rid != null && e.uid) moved[e.uid + "|" + e.rid] = 1; });
    var out = [];
    E.forEach(function(e){
      if(!e.s || e.cancel) return;
      var span = 0;
      if(e.e){ span = e.e.n - e.s.n; if(e.s.all) span -= 1; else if(e.e.t === "00:00" && span > 0) span -= 1; if(span < 0) span = 0; }
      var ex = {}; e.ex.forEach(function(n){ ex[n] = 1; });
      var starts = e.r && e.rid == null ? expand(e.s, e.r, ex, A - span, B) : (e.s.n + span >= A && e.s.n <= B ? [e.s.n] : []);
      starts.forEach(function(n){
        if(e.r && e.rid == null && e.uid && moved[e.uid + "|" + n]) return;
        var title = mk((e.s.all ? "" : e.s.t + " ") + (e.t || "(제목 없음)"));
        out.push({d: fromDn(n), to: fromDn(n + span), t: title});
      });
    });
    return out;
  }

  /* ── 구글 일정 저장·읽기 (이 기기만) ── */
  function gEv(){ if(room()) return null; try{ var o = JSON.parse(LS(GE)); return o && Array.isArray(o.items) ? o : null; }catch(e){ return null; } }
  function hasGoogle(){ return !!gEv(); }
  function hasLink(){ return !room() && !!LS(GU); }
  function saveEv(items, how){
    var seen = {}, L = items.filter(function(x){ var k = x.d + "|" + x.to + "|" + x.t; if(seen[k]) return false; seen[k] = 1; return true; })
      .sort(function(p, q){ return p.d < q.d ? -1 : p.d > q.d ? 1 : 0; }).slice(0, 4000);
    if(!LSset(GE, JSON.stringify({at: Date.now(), how: how || "file", items: L}))) throw new Error("이 브라우저에 저장하지 못했어요.");
    fire(); return L.length;
  }
  function clearGoogle(){ LSset(GE, null); LSset(GU, null); lock(); fire(); }
  /* 달력용: 날짜별 [{d, t, k:"gg", rg}] — 며칠짜리는 날마다 한 줄씩, rg 로 기간 표시 (한 일정당 60일까지) */
  function googleItems(){
    var o = gEv(), out = []; if(!o) return out;
    o.items.forEach(function(x){
      var span = Math.min(60, toDn(x.to) - toDn(x.d));
      for(var i = 0; i <= span; i++) out.push({d: addDay(x.d, i), t: x.t, k: "gg", rg: span ? {d: x.d, to: x.to} : null, dim: false});
    });
    return out;
  }
  function lastAt(){ var o = gEv(); return o ? o.at : 0; }

  /* ── 잠금 (중계 주소·비밀 문구) ── */
  function b64(u8){ var s = ""; for(var i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]); return btoa(s); }
  function unb64(s){ var b = atob(s), u = new Uint8Array(b.length); for(var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
  function keyOf(pass, salt, iter){
    return root.crypto.subtle.importKey("raw", enc.encode(String(pass).normalize("NFC")), "PBKDF2", false, ["deriveKey"]).then(function(base){
      return root.crypto.subtle.deriveKey({name: "PBKDF2", hash: "SHA-256", salt: salt, iterations: iter}, base, {name: "AES-GCM", length: 256}, false, ["encrypt", "decrypt"]);
    });
  }
  var SK = "ttgc_s", KEEP = 8 * 3600000;   /* 이 탭(브라우저)을 닫을 때까지 · 최대 8시간 — 한 번 비밀번호를 넣으면 홈을 열 때마다 저절로 새로 받음 */
  function lock(){ mem = null; clearTimeout(timer); try{ root.sessionStorage.removeItem(SK); }catch(e){} }
  function touch(){ clearTimeout(timer); timer = setTimeout(lock, KEEP); try{ root.sessionStorage.setItem(SK, JSON.stringify({l: mem, at: Date.now()})); }catch(e){} }
  (function restore(){ try{ var o = JSON.parse(root.sessionStorage.getItem(SK) || "null"); if(o && o.l && o.l.u && Date.now() - o.at < KEEP && !room() && LS(GU)){ mem = o.l; touch(); } else root.sessionStorage.removeItem(SK); }catch(e){} })();
  function unlocked(){ return !!mem; }
  var URLRE = /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]{10,}\/exec$/;
  function storeLink(link, pass){
    var salt = root.crypto.getRandomValues(new Uint8Array(16)), iv = root.crypto.getRandomValues(new Uint8Array(12));
    return keyOf(pass, salt, ITER).then(function(k){ return root.crypto.subtle.encrypt({name: "AES-GCM", iv: iv, additionalData: enc.encode(APP)}, k, enc.encode(JSON.stringify(link))); }).then(function(ct){
      if(!LSset(GU, JSON.stringify({salt: b64(salt), iter: ITER, iv: b64(iv), ct: b64(new Uint8Array(ct))}))) throw new Error("이 브라우저에 저장하지 못했어요.");
      mem = link; touch();
    });
  }
  function unlock(pass){
    var f; try{ f = JSON.parse(LS(GU)); }catch(e){}
    if(room() || !f || !f.ct) return Promise.reject(new Error("연결된 주소가 없어요."));
    return keyOf(pass, unb64(f.salt), +f.iter || ITER).then(function(k){ return root.crypto.subtle.decrypt({name: "AES-GCM", iv: unb64(f.iv), additionalData: enc.encode(APP)}, k, unb64(f.ct)); })
      .then(function(pt){ mem = JSON.parse(dec.decode(pt)); touch(); }, function(){ throw new Error("비밀번호가 맞지 않아요."); });
  }
  /* 중계(앱스 스크립트)에서 받아 오기: [{t, s, e, all}] → 달력 형식 */
  function fromRelay(list, mk){
    mk = mk || mask; var out = [];
    (list || []).forEach(function(x){
      if(!x || !x.s) return; var s = String(x.s), e = String(x.e || x.s), all = !!x.all, d = s.slice(0, 10), to = e.slice(0, 10), tm = all ? "" : (s.slice(11, 16) || "");
      if(!/^\d{4}-\d{2}-\d{2}$/.test(d) || !/^\d{4}-\d{2}-\d{2}$/.test(to)) return;
      if(all){ to = addDay(to, -1); } else if(/T00:00$/.test(e) && to > d) to = addDay(to, -1);
      if(to < d) to = d;
      out.push({d: d, to: to, t: mk((tm ? tm + " " : "") + String(x.t || "(제목 없음)"))});
    });
    return out;
  }
  function fetchRelay(link){
    var a = addDay(today(), -14), b = addDay(today(), 365), ac = new AbortController(), t = setTimeout(function(){ ac.abort(); }, 30000);
    var url = link.u + "?k=" + encodeURIComponent(link.k) + "&a=" + a + "&b=" + b;
    return fetch(url, {method: "GET", redirect: "follow", credentials: "omit", cache: "no-store", signal: ac.signal})
      .then(function(r){ if(!r.ok) throw new Error("HTTP " + r.status); return r.text(); })
      .then(function(tx){ var j; try{ j = JSON.parse(tx); }catch(e){ throw new Error("중계 응답이 달라요. 배포 설정(액세스: 모든 사용자)을 확인해 주세요."); } if(!j.ok) throw new Error("비밀 문구가 맞지 않아요."); return fromRelay(j.ev); })
      .catch(function(e){ if(e && e.name === "AbortError") throw new Error("시간이 너무 걸려요. 다시 해 보세요."); if(e instanceof TypeError) throw new Error("구글에 닿지 못했어요. 인터넷이나 학교 차단을 확인해 주세요."); throw e; })
      .finally(function(){ clearTimeout(t); });
  }
  function refresh(){
    if(!mem) return Promise.reject(new Error("잠겨 있어요. 비밀번호를 넣어 주세요."));
    touch(); return fetchRelay(mem).then(function(L){ return saveEv(L, "relay"); });
  }
  /* 열려 있으면 5분마다 · 홈을 열 때 저절로 새로 받기 */
  function auto(min){ if(mem && Date.now() - lastAt() > min * 60000 && root.document && root.document.visibilityState === "visible") refresh().catch(function(){}); }
  setInterval(function(){ auto(5); }, 60000);
  if(root.document){ root.document.addEventListener("visibilitychange", function(){ auto(2); }); setTimeout(function(){ auto(2); }, 1500); }   /* 홈을 열 때·다시 돌아올 때 */

  /* ── 쌤 노트 → 구글 ── */
  function addUrl(it){
    var d = String(it.d).replace(/-/g, ""), e = addDay(it.to || it.d, 1).replace(/-/g, "");
    if(it.tm && /^\d{2}:\d{2}$/.test(it.tm)){                                   // v2.123 시간이 있으면 한 시간짜리 일정 (이 기기 시간대)
      var h = +it.tm.slice(0, 2), mi = +it.tm.slice(3), a = new Date(+it.d.slice(0, 4), +it.d.slice(5, 7) - 1, +it.d.slice(8, 10), h, mi), b = new Date(a.getTime() + 36e5);
      var f = function(x){ return x.getFullYear() + pad(x.getMonth() + 1) + pad(x.getDate()) + "T" + pad(x.getHours()) + pad(x.getMinutes()) + "00"; };
      d = f(a); e = f(b);
    }
    return "https://calendar.google.com/calendar/render?action=TEMPLATE&text=" + encodeURIComponent(mask(it.t)) + "&dates=" + d + "/" + e + (it.note ? "&details=" + encodeURIComponent(mask(it.note)) : "");
  }
  function addToGoogle(it){ try{ root.open(addUrl(it), "_blank", "noopener"); }catch(e){} }
  function fold(line){
    if(!enc) return line; var out = "", cur = "", bytes = 0, lim = 73;
    Array.from(line).forEach(function(ch){ var n = enc.encode(ch).length; if(bytes + n > lim){ out += cur + "\r\n "; cur = ""; bytes = 1; lim = 72; } cur += ch; bytes += n; });
    return out + cur;
  }
  function icsEsc(s){ return String(s).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n"); }
  function hash(s){ var h = 5381; for(var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }
  function buildICS(items, name){
    var L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//jidangmath//ssamnote//KO", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "X-WR-CALNAME:" + icsEsc(name || "쌤 노트")];
    var stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
    items.forEach(function(x){
      var d = String(x.d).replace(/-/g, ""), e = addDay(x.to || x.d, 1).replace(/-/g, "");
      L.push("BEGIN:VEVENT", "UID:sn-" + hash(x.d + "|" + (x.to || x.d) + "|" + x.t) + "@ssam-tools", "DTSTAMP:" + stamp, "DTSTART;VALUE=DATE:" + d, "DTEND;VALUE=DATE:" + e, "SUMMARY:" + icsEsc(mask(x.t)), "END:VEVENT");
    });
    L.push("END:VCALENDAR");
    return L.map(fold).join("\r\n") + "\r\n";
  }
  function download(name, text, type){
    var b = new Blob([text], {type: type || "text/calendar;charset=utf-8"}), a = root.document.createElement("a");
    a.href = URL.createObjectURL(b); a.download = name; root.document.body.appendChild(a); a.click(); a.remove(); setTimeout(function(){ URL.revokeObjectURL(a.href); }, 4000);
  }
  /* 학교 일정(학사일정) 전체를 .ics 로 — 구글 캘린더 가져오기에 쓰는 파일 */
  function schoolItems(){
    var L = []; try{ L = TT.cal.list().filter(function(g){ return g.k !== "off" || true; }).map(function(g){ return {d: g.d, to: g.to, t: g.t}; }); }catch(e){}
    return L;
  }
  function exportSchool(){
    var L = schoolItems(); if(!L.length){ if(root.TT) TT.ui.toast("내보낼 학교 일정이 없어요. 학사일정을 먼저 받아 주세요."); return 0; }
    download("ssamnote_school_calendar.ics", buildICS(L, "쌤 노트 학교 일정")); return L.length;
  }

  /* ── 칩 한 줄 (홈 달력 · 휴대폰 찾기가 함께 씀) ── */
  /* 쌤 노트 선(線) 아이콘 세트(sbart.js)를 그대로 씀 — 이모지는 쓰지 않음 */
  var IC = {   /* sbart.js 의 같은 이름 아이콘 — 아직 안 받아졌어도 같은 모양이 나오게 */
    school: '<path d="M3 21h18M5 21V8l7-4 7 4v13M9 21v-5h6v5M10 10h4"/>', pencil: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>', cloud: '<path d="M7 18h10a4 4 0 0 0 .5-8A6 6 0 0 0 6 9a4.5 4.5 0 0 0 1 9z"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>'};
  function ic(n, sz){
    if(root.TT_SBART && root.TT_SBART.icon){ var r = root.TT_SBART.icon(n, sz || 14); if(r) return r; }
    return IC[n] ? '<svg viewBox="0 0 24 24" width="' + (sz || 14) + '" height="' + (sz || 14) + '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + IC[n] + "</svg>" : "";
  }
  function chipsHTML(){
    if(room()) return "";
    var cur = hidden() ? "sch" : sel(), L = [["all", "전체"], ["sch", ic("school") + "학교"], ["me", ic("pencil") + "내 일정"]]; if(hasGoogle()) L.push(["gg", ic("cloud") + "구글"]);
    return '<div class="lyChips" role="group" aria-label="일정 층">' + L.map(function(x){ return '<button type="button" data-ly="' + x[0] + '" class="ly-' + x[0] + '" aria-pressed="' + (cur === x[0]) + '">' + x[1] + "</button>"; }).join("")
      + '<button type="button" class="lyHide" data-lyhide aria-pressed="' + hidden() + '" title="화면 공유·공용 PC에서 내 일정·구글을 가려요" aria-label="내 일정 가리기">' + ic("eye", 15) + "</button></div>";
  }
  /* 칩을 눌렀으면 처리하고 true */
  function onClick(el){
    var b = el && el.closest ? el.closest("[data-ly],[data-lyhide]") : null; if(!b) return false;
    if(b.hasAttribute("data-lyhide")){ setHidden(!hidden()); return true; }
    set(b.getAttribute("data-ly")); return true;
  }

  /* ── 📅 일정 연결 창 (설정 → 시작 세팅) ── */
  var CSS = "dialog.lyd{width:min(560px,calc(100vw - 20px));max-height:calc(100dvh - 20px);overflow:auto;border:0;border-radius:16px;padding:16px;margin:auto}"
    + "dialog.lyd::backdrop{background:rgba(15,25,40,.45)}.lyd form,.lyd .bx{display:flex;flex-direction:column;gap:8px}.lyd h2{font-size:17px;margin:0}.lyd h3{font-size:13.5px;margin:6px 0 0}.lyd p{font-size:13px;line-height:1.55;margin:0}"
    + ".lyd label{display:block;font-size:12.5px;font-weight:700;color:var(--sub,#5b6673)}.lyd input[type=password],.lyd input[type=text]{width:100%;box-sizing:border-box;font:inherit;font-size:14px;border:1px solid var(--line,#dde3ea);border-radius:9px;padding:7px 9px;margin-top:3px}"
    + ".lyd .two{display:grid;grid-template-columns:1fr 1fr;gap:8px}.lyd .msg{font-size:13px;min-height:19px;color:var(--danger,#c0392b)}.lyd .msg.ok{color:var(--ok,#1e7d46)}.lyd .acts{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap}"
    + ".lyd textarea{width:100%;box-sizing:border-box;font:12px/1.45 ui-monospace,Consolas,monospace;height:120px;border:1px solid var(--line,#dde3ea);border-radius:9px;padding:7px;resize:vertical}.lyd details{border:1px solid var(--line,#dde3ea);border-radius:10px;padding:6px 10px}.lyd summary{cursor:pointer;font-size:13px;font-weight:700}";
  var SCRIPT = "function doGet(e){\n  var KEY = '여기에-나만의-비밀문구';\n  var p = e.parameter || {};\n  if(p.k !== KEY) return out({ok:false});\n  var tz = Session.getScriptTimeZone(), r = [];\n  CalendarApp.getDefaultCalendar().getEvents(new Date(p.a + 'T00:00:00'), new Date(p.b + 'T23:59:59')).forEach(function(x){\n    var all = x.isAllDayEvent(), f = all ? 'yyyy-MM-dd' : \"yyyy-MM-dd'T'HH:mm\";\n    r.push({t:x.getTitle(), all:all, s:Utilities.formatDate(all ? x.getAllDayStartDate() : x.getStartTime(), tz, f), e:Utilities.formatDate(all ? x.getAllDayEndDate() : x.getEndTime(), tz, f)});\n  });\n  return out({ok:true, ev:r});\n}\nfunction out(o){ return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }";
  function when(t){ if(!t) return ""; var d = new Date(t); return (d.getMonth() + 1) + "/" + d.getDate() + " " + pad(d.getHours()) + ":" + pad(d.getMinutes()); }
  function settings(done){
    if(room()){ if(root.TT) TT.ui.toast("교실 기기에서는 구글 일정을 연결하지 않아요."); return; }
    if(!root.document.getElementById("lydCss")){ var s = root.document.createElement("style"); s.id = "lydCss"; s.textContent = CSS; root.document.head.appendChild(s); }
    var d = root.document.createElement("dialog"); d.className = "lyd"; root.document.body.appendChild(d);
    d.addEventListener("close", function(){ d.remove(); if(done) done(); });
    function draw(){
      var o = gEv(), link = hasLink();
      d.innerHTML = '<div class="bx"><h2><i class=tti data-ic=calendar></i>일정 연결</h2>'
        + '<p>구글 캘린더 일정을 <b>쌤 노트 달력에서 읽기만</b> 해요(쌤 노트가 구글 일정을 고치거나 지우지 않아요). 가져온 일정은 <b>이 기기에만</b> 두고 백업·교실 화면·텔레그램·AI로 보내지 않아요. 제목에 우리 반 학생 이름이 있으면 [학생]으로 가려 저장해요.</p>'
        + '<p class="st">' + (o ? "✅ 지금 <b>" + o.items.length + "개</b> 일정 · 마지막 " + esc(when(o.at)) + (o.how === "relay" ? " (자동)" : " (파일)") : "아직 연결 안 함") + "</p>"
        + '<h3>① 구글 일정 파일(.ics) 불러오기 — 가장 간단해요</h3>'
        + '<p>구글 캘린더 → ⚙️ 설정 → <b>가져오기/내보내기 → 내보내기</b>로 받은 압축 파일을 풀고, 안의 <b>.ics</b> 파일을 고르세요. (바뀐 일정은 다시 불러오면 새로 바뀌어요)</p>'
        + '<input type="file" data-f accept=".ics,text/calendar">'
        + '<details' + (link ? " open" : "") + '><summary>② 저절로 새로 받기 (선생님 본인 구글 앱스 스크립트)</summary><div class="bx" style="margin-top:6px">'
        + (link ? '<p><i class=tti data-ic=lock></i>중계 주소가 이 기기에 잠겨 있어요. ' + (unlocked() ? "지금 열려 있어요 — 이 브라우저를 닫을 때까지(최대 8시간) 홈을 열 때마다 저절로 새로 받아요." : "비밀번호를 한 번 넣으면 이 브라우저를 닫을 때까지 저절로 새로 받아요.") + '</p><label>잠금 비밀번호<input type="password" data-pw autocomplete="current-password"></label><div class="acts"><button type="button" class="btn primary" data-go>↻ 지금 새로 받기</button><button type="button" class="btn" data-off>연결 끊기·일정 지우기</button></div>'
          : '<p>구글의 비공개 주소는 브라우저가 직접 읽을 수 없어서, <b>내 구글 계정의 작은 중계</b>를 한 번 만들어요. 제목·날짜만 보내요.</p>'
            + '<ol style="margin:0 0 0 18px;font-size:13px;line-height:1.6"><li><a href="https://script.google.com/home/projects/create" target="_blank" rel="noopener noreferrer">script.google.com ↗</a> 에서 새 프로젝트를 만들고 아래 글을 붙여 넣어요. <b>\'여기에-나만의-비밀문구\'</b>는 나만 아는 문구로 바꿔요.</li><li>배포 → 새 배포 → 유형 <b>웹 앱</b> → 실행: <b>나</b> / 액세스: <b>모든 사용자</b> → 배포(권한 허용)</li><li>나온 <b>웹 앱 URL</b>과 비밀문구를 아래에 넣어요.</li></ol>'
            + '<textarea readonly data-code></textarea><button type="button" class="btn" data-cp>스크립트 글 복사</button>'
            + '<label>웹 앱 URL (…/exec)<input type="text" data-u autocomplete="off" spellcheck="false" placeholder="https://script.google.com/macros/s/…/exec"></label><label>비밀문구<input type="password" data-k autocomplete="off"></label>'
            + '<div class="two"><label>잠금 비밀번호 (' + MINPW + '자 이상)<input type="password" data-p1 autocomplete="new-password"></label><label>한 번 더<input type="password" data-p2 autocomplete="new-password"></label></div>'
            + '<p><i class=tti data-ic=lock></i>주소와 비밀문구는 비밀번호로 잠가 이 기기에만 둬요. 학교 구글 계정은 관리자가 막았을 수 있어 <b>개인 계정</b>을 권해요.</p><div class="acts"><button type="button" class="btn primary" data-con>연결 시험 · 일정 받기</button></div>')
        + '</div></details>'
        + '<h3>③ 학교 일정을 내 구글 캘린더에 넣기</h3><p>학사일정을 .ics 파일로 내려받아 구글 캘린더 → 설정 → <b>가져오기</b>에서 올려요. 일정 한 줄마다는 달력의 <b><i class=tti data-ic=calendar></i>+</b> 단추로 바로 넣어요.</p>'
        + '<div class="acts"><button type="button" class="btn" data-sch><i class=tti data-ic=school></i>학교 일정 .ics 내려받기</button><button type="button" class="btn" data-x>닫기</button></div>'
        + '<div class="msg" role="status"></div></div>';
      var $ = function(q){ return d.querySelector(q); }, msg = $(".msg");
      function say(t, ok){ msg.className = "msg" + (ok ? " ok" : ""); msg.textContent = t; }
      $("[data-x]").onclick = function(){ d.close(); };
      $("[data-sch]").onclick = function(){ var n = exportSchool(); if(n) say("학교 일정 " + n + "개를 내려받았어요.", true); };
      $("[data-f]").onchange = function(){
        var f = this.files && this.files[0]; if(!f) return;
        if(f.size > 8 * 1048576){ say("파일이 너무 커요(8MB 이하)."); return; }
        f.text().then(function(tx){
          if(!/BEGIN:VCALENDAR/i.test(tx)){ say(".ics 파일이 아니에요. 압축을 풀고 .ics 파일을 골라 주세요."); return; }
          var L = parseICS(tx, addDay(today(), -14), addDay(today(), 365)); saveEv(L, "file"); draw(); var m2 = d.querySelector(".msg"); if(m2){ m2.className = "msg ok"; m2.textContent = "🦉 일정 " + L.length + "개를 가져왔어요. 달력의 [📅 구글] 칩에서 봐요."; }
        }, function(){ say("파일을 읽지 못했어요."); });
      };
      if(link){
        $("[data-go]").onclick = function(){
          var pw = $("[data-pw]").value, btn = this; btn.disabled = true; say("받는 중…");
          (unlocked() ? Promise.resolve() : unlock(pw)).then(refresh).then(function(n){ draw(); var m2 = d.querySelector(".msg"); if(m2){ m2.className = "msg ok"; m2.textContent = "🦉 일정 " + n + "개를 새로 받았어요."; } }, function(e){ btn.disabled = false; say(e.message); });
        };
        $("[data-off]").onclick = function(){ if(this.dataset.sure){ clearGoogle(); draw(); } else{ this.dataset.sure = 1; this.textContent = "한 번 더 누르면 지워요"; } };
      }else{
        $("[data-code]").value = SCRIPT;
        $("[data-cp]").onclick = function(){ try{ navigator.clipboard.writeText(SCRIPT).then(function(){ say("복사했어요.", true); }, function(){ $("[data-code]").select(); say("글을 눌러 선택한 뒤 복사해 주세요."); }); }catch(e){ $("[data-code]").select(); } };
        $("[data-con]").onclick = function(){
          var u = $("[data-u]").value.trim(), k = $("[data-k]").value.trim(), a = $("[data-p1]").value, b = $("[data-p2]").value, btn = this;
          var bad = !URLRE.test(u) ? "웹 앱 URL(https://script.google.com/macros/s/…/exec)을 그대로 붙여 넣어 주세요." : k.length < 4 ? "비밀문구를 넣어 주세요." : a.length < MINPW ? "비밀번호는 " + MINPW + "자 이상이에요." : a !== b ? "두 비밀번호가 달라요." : "";
          if(bad){ say(bad); return; }
          btn.disabled = true; say("연결 시험 중…");
          var link2 = {u: u, k: k};
          fetchRelay(link2).then(function(L){ return storeLink(link2, a).then(function(){ return saveEv(L, "relay"); }); })
            .then(function(n){ draw(); var m2 = d.querySelector(".msg"); if(m2){ m2.className = "msg ok"; m2.textContent = "🦉 연결했어요. 일정 " + n + "개를 가져왔어요."; } }, function(e){ btn.disabled = false; say(e.message); });
        };
      }
    }
    draw(); d.showModal();
  }

  root.TTLayers = {
    layer: sel, set: set, show: show, kindLayer: kindLayer, has: has, hidden: hidden, setHidden: setHidden, chipsHTML: chipsHTML, onClick: onClick,
    hasGoogle: hasGoogle, googleItems: googleItems, lastAt: lastAt, hasLink: hasLink, unlocked: unlocked, unlock: unlock, refresh: refresh, clear: clearGoogle,
    addUrl: addUrl, ic: ic, addToGoogle: addToGoogle, buildICS: buildICS, exportSchool: exportSchool, settings: settings, mask: mask, room: room,
    _t: {storeLink: storeLink, parseICS: parseICS, fromRelay: fromRelay, addDay: addDay, expand: expand, URLRE: URLRE}
  };
})(typeof window !== "undefined" ? window : globalThis);
