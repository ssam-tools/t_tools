/* 쌤 노트 · 교실 화면 — 교실 전자칠판 쪽 (PLAN_교실화면 1~4단계, v2.82~2.83)
   교실 기기(공용)가 잠겨 있을 때 첫 화면 = '우리 반 화면'. [선생님 들어가기]를 누르면 예전 수업 시작(이름 → 숫자) 화면.
   · 이 기기는 '반 열쇠'(ttv_cboard)만 가짐 — 담임이 칠판에 보낸 묶음(tt_cb_v1)과 긴급 전달(tt_remote_v1)만 읽고, 확인함·마지막 접속(tt_rstate_v1)만 씀.
   · 이 기기에 남기는 것: ttv_cboard(반 열쇠) · ttcb_snap(오늘 묶음, 기한 지난 알림장은 지움) · ttcb_ack(확인한 긴급 전달 id) · ttcb_meal(오늘 급식)
     학생 이름은 오지 않습니다. 알림장은 날짜가 바뀌면 이 기기에서도 지웁니다.
   · 설정 마법사(TT_CROOM.wizard): 학년·반 고르기 → QR·숫자 6자리 → 담임 휴대폰 승인 → 켜면 바로 실행 안내 → 완료
   · 화면 구성은 1920×1080 한 화면(스크롤 없음), 쌤 노트 v2 테마 색을 그대로 씀.
   · v2.83 게시판 [A4 보기 | 목록]: 우리 반 게시물(묶음의 posts) + 학교 공통 게시물(업무판 cplist) — 📌고정이면 그것만, 아니면 지금 시간대 게시물 먼저 20초마다 넘김.
       쪽 그림은 이 기기 캐시(ttcb-post-v1)에만 두고, 게시 목록에서 빠지면 지웁니다. 연결이 해제되면 모두 지움.
     v2.229 링크 게시물(k:"link", url은 https만): 그림 없이 이 기기에서 제목·QR·짧은 주소로 A4 한 장을 그리고, 아래 [열기]로 새 창.
     v2.230 학생 프로그램(목록 shared/stuprogs.js — 저장소의 공개 주소만, 반 열쇠·묶음과 상관없이 늘 보임).
       v2.232 눈부심 때문에 QR 타일 줄을 없애고, 게시판 [목록] 아래쪽 '학생 프로그램' 줄로 바꿈. 줄을 누르면 QR·짧은 주소·[열기]가 A4 자리에 크게 1분, 다시 누르면 목록으로.
   · v2.83 시간 흐름: 등교 · 쉬는 시간(다음 수업·이동 장소) · 수업 5분 전(알림음은 담임이 켰을 때만) · 수업 중 · 점심(급식 강조) · 종례(내일 시간표·종례 후 남기) · 방과 후(어둡게)
       종례 후 남기는 번호만, 종례 30분 전부터 방과 후 1시간까지만 보이고, 날짜가 바뀌면 보이지 않습니다.
   · v2.84 (5~7단계) 관리자 전체 알림(긴급 전달 | 공지 QR, 대상 전체·학년·반 — 빠른 길로 함께 받음) · 원격 해제(관리자) · 10분마다 반·마지막 접속 알림(관리 → 교실 기기 목록)
       오늘의 한 문제(공부 Gym 문제 은행 shared/cq.js, 정답 shared/cqa.js는 공개 시각 뒤에만 받음) · 낼 것 "18/25 냄" · 주번 · 화면 끄기 · 시험 모드
       이 기기에 더 남기는 것: ttcb_cast(지금 전체 알림) · ttcb_md(화면 모드) — 연결이 해제되면 모두 지움 */
(function(){
  "use strict";
  if(window.TT_CROOM) return;
  var BASE = (window.TT && TT.BASE) || "./", DOW = "일월화수목금토", LEN = 45;
  var CK = "ttv_cboard", SK = "ttcb_snap", AK = "ttcb_ack", MK = "ttcb_meal", HK = "ttcb_sch", CACHE = "ttcb-post-v1", RK = "ttcb_cast", DK = "ttcb_md", LK = "ttcb_lg", GK = "ttcb_gn", GX = "ttcb_gnx";
  function J(s){ try{ return JSON.parse(s); }catch(e){ return null; } }
  function LS(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }
  function LSset(k, v){ try{ if(v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); }catch(e){} }
  function pad(n){ return ("0" + n).slice(-2); }
  function ymd(d){ return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function today(){ return ymd(new Date()); }
  function mins(t){ var m = /^(\d{1,2}):(\d{2})/.exec(t || ""); return m ? +m[1] * 60 + +m[2] : null; }
  function hm(m){ var h = Math.floor(m / 60); return (h < 12 ? "오전 " : "오후 ") + ((h % 12) || 12) + ":" + pad(m % 60); }
  function hmT(t){ var d = new Date(t); return hm(d.getHours() * 60 + d.getMinutes()); }
  function monday(d){ d = new Date(d.getFullYear(), d.getMonth(), d.getDate()); var w = d.getDay(); d.setDate(d.getDate() - (w === 0 ? 6 : w - 1)); return ymd(d); }
  function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
  function host(){ return document.querySelector(".ttv-room") || document.body; }   // 잠긴 화면(.ttv-room) 안에 붙여야 보임 (잠긴 동안 다른 것은 감춤)
  function V(){ return window.TT_VAULT ? window.TT_VAULT() : Promise.reject(new Error("보관함 화면이 없어요.")); }
  function owl(o){ try{ return window.TT_SBART ? TT_SBART.svg(Object.assign({size: 120}, o || {})) : ""; }catch(e){ return ""; } }
  function needArt(cb){ if(window.TT_SBART) return cb(); var s = document.createElement("script"); s.src = BASE + "shared/sbart.js"; s.onload = cb; s.onerror = cb; document.head.appendChild(s); }

  /* ---------- 모양 (쌤 노트 v2 테마 변수) ---------- */
  var CSS = ""
    /* v2.85 — 디자인 견본(1920×1080)과 같은 크기: 1920×1080 무대(.k-stg)에 px로 그린 뒤 화면 크기에 맞춰 통째로 줄이고 늘림 */
    + ".crm{position:fixed;inset:0;z-index:2100;background:var(--t-bg,#FBFAF7);color:var(--t-ink,#1F2328);font-family:var(--t-font,'Pretendard','Noto Sans KR','Malgun Gothic',system-ui,sans-serif);overflow:hidden;visibility:visible!important;transition:transform 2s}"
    + ".crm *{box-sizing:border-box}.crm[hidden]{display:none}"
    + ".crm .k-stg{position:absolute;left:50%;top:50%;width:1920px;height:1080px;transform:translate(-50%,-50%) scale(var(--k-sc,1));transform-origin:50% 50%;padding:24px 28px;display:flex;flex-direction:column;gap:18px;font-size:18px}"
    + ".crm .k-top{height:48px;flex:0 0 auto;display:flex;align-items:center;gap:16px;font-size:22px;color:var(--t-sub,#5B6370)}"
    + ".crm .k-top .k-cl{background:var(--t-accent,#2F6FB5);color:#fff;border-radius:12px;padding:6px 16px;font-weight:700}"
    + ".crm .k-top .k-tm{color:var(--t-ink,#1F2328);font-weight:700}"
    + ".crm .k-top .k-sy{font-size:16px;color:#8A919C;min-width:90px;padding:10px 0;user-select:none;-webkit-user-select:none}.crm .k-top .k-sy.k-off{color:#b3261e}"
    + ".crm .k-top .k-sp{flex:1}.crm .k-top .k-in{font:inherit;font-size:18px;border:1px solid var(--t-line,#E6E3DC);background:var(--t-card,#fff);color:var(--t-sub,#5B6370);border-radius:12px;padding:9px 16px;cursor:pointer}"
    + ".crm .k-bd{flex:1;min-height:0;display:grid;grid-template-columns:600px minmax(0,1fr) 440px;gap:22px}"
    + ".crm .k-col{min-height:0;display:flex;flex-direction:column;gap:18px}"
    + ".crm .k-cd{background:var(--t-card,#fff);border:1px solid var(--t-line,#E6E3DC);border-radius:18px;box-shadow:0 2px 10px rgba(31,35,40,.05);padding:18px 22px;min-height:0;display:flex;flex-direction:column;gap:12px;overflow:hidden}"
    + ".crm .k-cd h3{margin:0;font-size:22px;font-weight:700;display:flex;align-items:center;gap:10px;flex:0 0 auto}"
    + ".crm .k-cd h3 .k-sp{flex:1}.crm .k-cd h3 .k-hm{font-size:16px;font-weight:500;color:#8A919C}"
    + ".crm .k-seg{display:inline-flex;background:var(--t-chip,#F2F0EB);border-radius:12px;padding:4px}.crm .k-seg button{font:inherit;font-size:17px;font-weight:500;border:0;border-radius:9px;background:transparent;color:var(--t-sub,#5B6370);padding:7px 16px;cursor:pointer}"
    + ".crm .k-seg button[aria-pressed=true]{background:#fff;color:var(--t-accent,#2F6FB5);font-weight:700;box-shadow:0 1px 4px rgba(31,35,40,.10)}"
    /* 쌤비 + 말풍선 */
    + ".crm .k-bub{flex:0 0 auto;display:flex;align-items:center;gap:18px}"
    + ".crm .k-bub .k-ow{flex:0 0 auto;width:150px;height:150px;display:grid;place-items:center}.crm .k-bub .k-ow svg{width:150px;height:auto;display:block}"
    + ".crm .k-bub .k-tx{flex:1;min-width:0;background:var(--t-card,#fff);border:1px solid var(--t-line,#E6E3DC);border-radius:20px;box-shadow:0 2px 10px rgba(31,35,40,.05);padding:20px 26px;display:flex;flex-direction:column;gap:12px}"
    + ".crm .k-bub .k-lb{font-size:17px;font-weight:700;color:var(--t-accent,#2F6FB5)}"
    + ".crm .k-bub .k-hd{display:flex;align-items:baseline;gap:16px}.crm .k-bub .k-big{font-size:38px;font-weight:900;line-height:1.2;letter-spacing:-.5px;min-width:0}"
    + ".crm .k-bub .k-big small{font-size:22px;font-weight:700;color:var(--t-sub,#5B6370);margin-left:10px;letter-spacing:0}"
    + ".crm .k-bub .k-lf{margin-left:auto;font-size:22px;color:var(--t-sub,#5B6370);white-space:nowrap}.crm .k-bub .k-lf b{font-size:40px;color:var(--t-accent,#2F6FB5)}"
    + ".crm .k-bub .k-pg{height:10px;background:var(--t-accent-soft,#E8F0F9);border-radius:6px;overflow:hidden}.crm .k-bub .k-pg i{display:block;height:100%;background:var(--t-accent,#2F6FB5);border-radius:6px}"
    + ".crm .k-bub .k-sm{display:flex;align-items:center;gap:12px;flex-wrap:wrap;border-top:1px dashed var(--t-line,#E6E3DC);padding-top:12px;font-size:21px;color:var(--t-ink,#1F2328)}"
    + ".crm .k-bub .k-sm .k-g{color:#8A919C}.crm .k-bub .k-sm .k-w{font-size:17px;color:var(--t-sub,#5B6370)}"
    + ".crm .k-chp{font-size:17px;font-weight:700;color:var(--t-accent,#2F6FB5);background:var(--t-accent-soft,#E8F0F9);padding:4px 12px;border-radius:10px;white-space:nowrap}.crm .k-chp.k-mv{color:#2e7d4f;background:#e3f3ea}"
    + ".crm .k-bub.k-soon .k-tx{background:#FFF6D6;border-color:#f0d98a;animation:crmSoon 2s ease-in-out 3}@keyframes crmSoon{50%{background:#fff}}"
    /* 오늘 알림장 */
    + ".crm .k-ab{flex:0 0 auto}.crm .k-ab .k-abc{color:#7a5a00;background:#FFF6D6;border-radius:10px;padding:2px 12px;font-size:24px}.crm .k-ab .k-abn{display:flex;gap:12px;flex-wrap:wrap}.crm .k-ab{gap:10px}.crm .k-ab .k-abn b{min-width:56px;height:56px;border-radius:14px;background:#FFF6D6;border:2px solid #f0d98a;color:#7a5a00;display:grid;place-items:center;font-size:30px;font-weight:900;padding:0 8px}.crm .k-ab .k-abs{font-size:17px;color:var(--t-sub,#5B6370)}"
    + ".crm .k-sg{flex:1;min-height:0;display:grid;gap:8px}.crm .k-sg div{border:2px solid var(--t-line,#E6E3DC);border-radius:12px;background:#fff;display:grid;place-items:center;font-size:30px;font-weight:900;position:relative}.crm .k-sg div.k-sx{background:#F7F5F0;border-style:dashed;color:#b9bec6;text-decoration:line-through}.crm .k-sg div.k-se{border-style:dashed;border-color:#eceae4;background:transparent}.crm .k-sf{background:#2e4a3f;color:#fff;border-radius:10px;text-align:center;font-size:17px;font-weight:700;padding:6px;letter-spacing:6px;flex:0 0 auto}"
    + ".crm .k-nt{flex:0 0 auto}.crm .k-nt ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:10px;min-height:0}"
    /* v2.210.3 알림이 많아도 다 보이게: 1단계 글·간격 줄임 → 2단계 두 줄(열) → 3단계 더 촘촘히+아래 칸 낮춤 → 그래도 넘치면 쪽으로 나눠 12초마다 자동 넘김 (글자 하한 18px) */
    + ".crm .k-nl1 .k-nt ul{gap:7px}.crm .k-nl1 .k-nt li{font-size:20px;padding:9px 14px}"
    + ".crm .k-nl2 .k-nt ul,.crm .k-nl3 .k-nt ul{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px 8px}.crm .k-nl2 .k-nt li,.crm .k-nl3 .k-nt li{font-size:19px;padding:8px 12px;gap:10px;align-items:flex-start}"
    + ".crm .k-nl2 .k-nt li .k-t,.crm .k-nl3 .k-nt li .k-t{overflow-wrap:anywhere}.crm .k-nl2 .k-nt li .k-cs,.crm .k-nl3 .k-nt li .k-cs{flex-wrap:wrap;justify-content:flex-end;max-width:45%}"
    + ".crm .k-nl3 .k-nt li{font-size:18px;padding:6px 10px;line-height:1.25}.crm .k-nl3 .k-nt ul{gap:5px 8px}.crm .k-nl3 .k-r2{flex-basis:180px;min-height:180px}"
    + ".crm .k-nt h3 .k-npg{margin-left:auto;font-size:16px;font-weight:700;color:#7a5a00;background:#FFF6D6;border-radius:10px;padding:3px 12px}"
    + ".crm .k-nt li{display:flex;align-items:center;gap:14px;padding:12px 16px;border-radius:12px;background:#FDFCFA;border:1px solid var(--t-line,#E6E3DC);font-size:22px;font-weight:700;line-height:1.3;flex:0 0 auto}"
    + ".crm .k-nt li .k-ic{flex:0 0 auto;width:26px;text-align:center;font-size:20px}.crm .k-nt li .k-t{min-width:0;flex:1}"
    + ".crm .k-nt li .k-cs{margin-left:auto;display:flex;gap:8px;flex:0 0 auto}.crm .k-nt li .k-c{font-size:15px;font-weight:700;padding:4px 10px;border-radius:9px;background:var(--t-accent-soft,#E8F0F9);color:var(--t-accent,#2F6FB5)}"
    + ".crm .k-nt li .k-c.k-ok{background:#e3f3ea;color:#2e7d4f}.crm .k-nt li .k-c.k-dd{background:#fdeceb;color:#b3261e}"
    + ".crm .k-nt li.k-pin{background:#FFF6D6;border-color:#f0d98a}.crm .k-nt li.k-ug{color:#b3261e;background:#fdeceb;border-color:#f3c4c0}.crm .k-nt li.k-st{background:var(--t-chip,#F2F0EB)}"
    + ".crm .k-nt li small{font-size:15px;color:var(--t-sub,#5B6370);font-weight:500}"
    + ".crm .k-nt .k-none{color:#8A919C;font-size:19px;font-weight:500;padding:4px 2px}"
    + ".crm .k-nt li .k-mq svg{width:64px;height:auto;vertical-align:middle;background:#fff;border-radius:6px}"
    /* 아래 두 칸: 이번 주 행사 · 오늘의 한 문제 */
    + ".crm .k-r2{flex:1 1 230px;min-height:230px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px}.crm .k-r2.k-one{grid-template-columns:1fr}"
    + ".crm .k-ev ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:10px;overflow:hidden}"
    + ".crm .k-ev li{display:flex;align-items:center;gap:12px;font-size:19px;white-space:nowrap;min-width:0}.crm .k-ev li span{overflow:hidden;text-overflow:ellipsis;min-width:0}"
    + ".crm .k-ev li b{flex:0 0 auto;min-width:64px;padding:2px 8px;text-align:center;border-radius:9px;font-size:16px;font-weight:700;background:var(--t-chip,#F2F0EB);color:#4A4F57}"
    + ".crm .k-ev li.k-today b{background:var(--t-accent,#2F6FB5);color:#fff}.crm .k-ev li.k-today span{font-weight:700;color:var(--t-accent,#2F6FB5)}.crm .k-ev li.k-exam b{background:#fdeceb;color:#b3261e}"
    + ".crm .k-ev li em{font-style:normal;font-size:15px;color:#8A919C;margin-left:auto;flex:0 0 auto}"
    + ".crm .k-dq{flex-direction:row;gap:14px;align-items:stretch}.crm .k-dq .k-dqb{flex:1;min-width:0;display:flex;flex-direction:column;gap:10px;overflow:hidden}"
    + ".crm .k-dq h3{white-space:nowrap}.crm .k-dq h3 small{margin-left:auto;font-size:14px;font-weight:500;color:#4A4F57;background:var(--t-chip,#F2F0EB);padding:3px 10px;border-radius:8px}"
    + ".crm .k-dq .k-q{font-size:19px;font-weight:500;line-height:1.5}.crm .k-dq .k-q u{text-decoration-thickness:2px;text-underline-offset:3px}.crm .k-dq .k-ask{font-size:16px;color:#8A919C;font-weight:500}"
    + ".crm .k-dq ol{margin:0;padding:0;list-style:none;display:grid;grid-template-columns:1fr 1fr;gap:4px 12px}.crm .k-dq ol li{font-size:17px;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.crm .k-dq ol li b{color:var(--t-accent,#2F6FB5);margin-right:4px}"
    + ".crm .k-dq ol li.k-ok{color:#1a7f4b;background:#e2f4e9;border-radius:8px;padding:0 4px;font-weight:700}.crm .k-dq .k-ex{font-size:16px;font-weight:700;color:#1a5e3c;background:#eaf6ef;border-radius:10px;padding:6px 10px}"
    + ".crm .k-dq .k-ft{margin-top:auto;white-space:nowrap;font-size:16px;color:#8A919C}.crm .k-dq .k-cnt{color:var(--t-accent,#2F6FB5);font-weight:700;margin-left:6px}"
    + ".crm .k-dq .k-qr{flex:0 0 auto;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;font-size:14px;font-weight:700;color:var(--t-sub,#5B6370);text-align:center}.crm .k-dq .k-qr svg{width:120px;height:auto;display:block;background:#fff;border-radius:8px}"
    /* 시간표 */
    + ".crm .k-tt{flex:0 0 auto}.crm .k-tt .k-rows{display:flex;flex-direction:column;gap:6px}"
    + ".crm .k-tt .k-r{display:flex;align-items:center;gap:12px;padding:8px 14px;border-radius:12px;background:#FDFCFA;border:1px solid var(--t-line,#E6E3DC);min-height:52px}"
    + ".crm .k-tt .k-r .k-n{width:34px;height:34px;border-radius:17px;display:grid;place-items:center;font-size:17px;font-weight:700;flex:0 0 auto;background:var(--t-chip,#F2F0EB);color:var(--t-sub,#5B6370)}"
    + ".crm .k-tt .k-r .k-s{font-size:28px;font-weight:900;line-height:1.1;white-space:nowrap}.crm .k-tt .k-r .k-w{font-size:15px;font-weight:500;color:var(--t-sub,#5B6370);white-space:nowrap}"
    + ".crm .k-tt .k-r .k-tm{margin-left:auto;font-size:16px;color:#8A919C;flex:0 0 auto}"
    + ".crm .k-tt .k-r .k-tg{font-size:14px;font-weight:700;border-radius:8px;padding:3px 9px;background:var(--t-accent-soft,#E8F0F9);color:var(--t-accent,#2F6FB5);white-space:nowrap}.crm .k-tt .k-r .k-tg.k-c{background:#fff6d6;color:#7a5a00}.crm .k-tt .k-r .k-tg.k-m{background:#e3f3ea;color:#2e7d4f}"
    + ".crm .k-tt .k-r.k-now{background:var(--t-accent,#2F6FB5);border-color:var(--t-accent,#2F6FB5);color:#fff}.crm .k-tt .k-r.k-now .k-n{background:#fff;color:var(--t-accent,#2F6FB5)}.crm .k-tt .k-r.k-now .k-w,.crm .k-tt .k-r.k-now .k-tm{color:#E8F0F9}.crm .k-tt .k-r.k-now .k-tg{background:rgba(255,255,255,.22);color:#fff}"
    + ".crm .k-tt .k-r.k-past{color:#8A919C}.crm .k-tt .k-r.k-past .k-s{font-weight:500}"
    + ".crm .k-tt .k-lu{text-align:center;font-size:16px;color:#8A919C;padding:2px 0}"
    + ".crm .k-tt .k-wk{display:grid;grid-template-columns:32px repeat(5,minmax(0,1fr));gap:5px}"
    + ".crm .k-tt .k-wk>div{text-align:center;border-radius:8px;padding:6px 0;min-height:30px;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1.15}"
    + ".crm .k-tt .k-wk .k-h{font-size:17px;font-weight:700;color:var(--t-sub,#5B6370)}.crm .k-tt .k-wk .k-h.k-td{background:var(--t-accent,#2F6FB5);color:#fff}.crm .k-tt .k-wk .k-pn{font-size:16px;font-weight:700;color:#8A919C}"
    + ".crm .k-tt .k-wk .k-x{background:#FDFCFA;min-height:54px}.crm .k-tt .k-wk .k-x.k-td{background:var(--t-accent-soft,#E8F0F9)}.crm .k-tt .k-wk .k-x.k-c{background:#fff6d6}"
    + ".crm .k-tt .k-wk .k-x b{font-size:19px;font-weight:700}.crm .k-tt .k-wk .k-x.k-td b{font-weight:900}.crm .k-tt .k-wk .k-x small{font-size:12px;color:var(--t-sub,#5B6370);margin-top:2px;white-space:nowrap}"
    + ".crm .k-tt .k-wk .k-x.k-mv small{color:#2e7d4f}"
    /* 급식 */
    + ".crm .k-ml{flex:1 1 auto}.crm .k-ml .k-mm{display:flex;flex-direction:column;gap:6px;font-size:22px;overflow:hidden}.crm .k-ml .k-mf{margin-top:auto;font-size:15px;color:#8A919C}"
    /* v2.180 급식 순서(급식 지도): 메뉴 아래 · 우리 반 앞쪽만 */
    + ".crm .k-lg{margin-top:12px;padding-top:12px;border-top:2px dashed var(--t-line,#E3E0D8);display:flex;flex-direction:column;gap:8px}.crm .k-lg .k-lh{font-size:17px;font-weight:700;color:var(--t-sub,#5B6370)}"
    + ".crm .k-lg .k-ll{font-size:26px;font-weight:900;line-height:1.25}.crm .k-lg .k-ll em{font-style:normal;color:var(--t-accent,#2F6FB5)}.crm .k-lg .k-lc{display:flex;gap:6px;flex-wrap:wrap;align-items:center}"
    + ".crm .k-lg .k-lc span{min-width:42px;text-align:center;font-size:20px;font-weight:700;border-radius:999px;padding:3px 10px;background:#F1EFEA;color:#8A919C}.crm .k-lg .k-lc .in{background:#E3F1E8;color:#2E7D4F;text-decoration:line-through}"
    + ".crm .k-lg .k-lc .next{background:#FFF3C9;color:#7A5A00;box-shadow:0 0 0 2px #E8B923}.crm .k-lg .k-lc .me{background:var(--t-accent,#2F6FB5);color:#fff;font-weight:900}.crm .k-lg .k-lc i{font-style:normal;color:#8A919C;font-size:16px}"
    + ".crm .k-lg .k-lm{font-size:18px;font-weight:700;color:#7A5A00;background:#FFF3C9;border-radius:10px;padding:6px 12px}"
    + ".crm .k-ml.k-hasl{flex:0 0 auto}.crm .k-ml.k-hasl .k-mm{font-size:19px;gap:2px;flex:none;overflow:visible}.crm .k-ml.k-hasl h3{margin-bottom:2px}.crm .k-ml.k-hasl .k-mf{display:none}.crm .k-ml.k-hasl .k-lg{margin-top:8px;padding-top:8px;gap:6px}.crm .k-ml.k-hasl .k-ll{font-size:23px}"
    + ".crm .k-ml.k-hl{outline:3px solid var(--t-accent,#2F6FB5);background:var(--t-accent-soft,#E8F0F9)}"
    + ".crm .k-empty{color:#8A919C;font-weight:500;font-size:19px}"
    /* 게시판 [A4 보기 | 목록] */
    + ".crm .k-bdc{flex:1 1 auto}.crm .k-a4{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;padding:12px;cursor:pointer;background:var(--t-chip,#F2F0EB);border-radius:12px;overflow:hidden;position:relative}"
    + ".crm .k-a4 img{max-width:100%;max-height:100%;object-fit:contain;display:block;background:#fff;box-shadow:0 4px 16px rgba(31,35,40,.12);animation:crmIn .6s ease}@keyframes crmIn{from{opacity:.2}}"
    + ".crm .k-a4 .k-ld{color:var(--t-sub,#5B6370);font-weight:700;font-size:19px;text-align:center;padding:20px}"
    + ".crm .k-pg4{height:100%;max-width:100%;aspect-ratio:210/297;background:#fff;box-shadow:0 4px 16px rgba(31,35,40,.12);padding:44px 40px;display:flex;flex-direction:column;gap:18px;color:#1F2328}"
    + ".crm .k-pg4 .k-ph{display:flex;flex-direction:column;gap:6px;align-items:center;border-bottom:2px solid #1F2328;padding-bottom:14px}.crm .k-pg4 .k-ph b{font-size:30px;font-weight:900}.crm .k-pg4 .k-ph span{font-size:16px;color:#5B6370}"
    + ".crm .k-pg4 .k-pr{display:flex;justify-content:space-between;padding:9px 8px;border-bottom:1px solid #E6E3DC;font-size:19px}.crm .k-pg4 .k-pr b{font-weight:700}.crm .k-pg4 .k-pr span{color:#5B6370}"
    + ".crm .k-pg4 .k-pr.k-lu{background:#F2F0EB}.crm .k-pg4 .k-pr.k-on{background:var(--t-accent-soft,#E8F0F9)}.crm .k-pg4 .k-pf{margin-top:auto;text-align:center;font-size:13px;color:#8A919C}"
    + ".crm .k-bf{flex:0 0 auto;font-size:16px;color:#8A919C;display:flex;gap:10px;white-space:nowrap;overflow:hidden}.crm .k-bf b{color:var(--t-ink,#1F2328);font-weight:700;overflow:hidden;text-overflow:ellipsis}.crm .k-bf .k-sp{flex:1}"
    + ".crm .k-pg4.k-lk{align-items:center;text-align:center;gap:14px;padding:40px 34px}.crm .k-pg4.k-lk .k-ph{width:100%}.crm .k-pg4.k-lk .k-ph b{font-size:32px;line-height:1.3;word-break:keep-all}"
    + ".crm .k-lkq{flex:1;min-height:0;width:100%;display:flex;align-items:center;justify-content:center}.crm .k-lkq svg{width:auto;height:100%;max-width:100%;max-height:100%;display:block}"
    + ".crm .k-lku{font-size:22px;font-weight:800;color:var(--t-accent,#2F6FB5);word-break:break-all;line-height:1.35}.crm .k-lkh{font-size:17px;color:#5B6370}"
    /* v2.230 🎒 학생 프로그램 고정 칸 (게시판 맨 위 QR 타일 한 줄) */
    + ".crm .k-bf .k-lko{flex:0 0 auto;font:inherit;font-size:15px;font-weight:800;border:1px solid var(--t-accent,#2F6FB5);color:var(--t-accent,#2F6FB5);background:#fff;border-radius:999px;padding:2px 12px;cursor:pointer}"
    + ".crm .k-pl{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px;overflow:hidden}"
    + ".crm .k-pl li{display:flex;align-items:center;gap:10px;border:1px solid var(--t-line,#E6E3DC);background:#FDFCFA;border-radius:12px;padding:12px 14px;font-size:20px;font-weight:700;cursor:pointer}"
    + ".crm .k-pl li b{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.crm .k-pl li small{font-size:15px;color:var(--t-sub,#5B6370);font-weight:500}.crm .k-pl li em{font-style:normal;font-size:14px;border-radius:8px;padding:3px 9px;background:var(--t-chip,#F2F0EB);color:var(--t-sub,#5B6370)}"
    + ".crm .k-pl li.k-pn{background:#FFF6D6;border-color:#f0d98a}"
    + ".crm.k-dim{filter:brightness(.55)}"
    + ".crm-ug .qr svg{width:clamp(160px,30vh,360px);height:auto;background:#fff;border-radius:14px;padding:8px}.crm-ug .row{display:flex;align-items:center;justify-content:center;gap:4vw}.crm-ug.k-nt2{border-color:#2e9d5b}"
    + ".crm-md{position:fixed;inset:0;z-index:2250;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2vh;visibility:visible!important;font-family:var(--t-font,'Noto Sans KR','Malgun Gothic',sans-serif)}.crm-md[hidden]{display:none}"
    + ".crm-md.off{background:#000;color:#555;font-size:clamp(12px,1.6vh,20px)}.crm-md.exam{background:var(--t-bg,#FBFAF7);color:var(--t-ink,#1d2733)}"
    /* v2.85.1 시험 모드: 1920×1080 무대 한가운데에 제목·시계·남은 시간·막대를 한 덩어리로 (위아래로 흩어지지 않게) */
    + ".crm-md *{box-sizing:border-box;margin:0}.crm-md .k-ex2>*{flex:none!important;min-height:0;overflow:visible;list-style:none}.crm-md .k-ex2{position:absolute;left:50%;top:50%;width:1920px;height:1080px;transform:translate(-50%,-50%) scale(var(--k-sc,1));display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}"
    + ".crm-md .k-xh{position:absolute;left:44px;top:36px;font-size:26px;font-weight:700;color:var(--t-sub,#5B6370)}.crm-md .k-xh b{background:var(--t-accent,#2F6FB5);color:#fff;border-radius:12px;padding:6px 16px;margin-right:12px}"
    + ".crm-md .k-xt{font-size:60px;font-weight:900;line-height:1.25;color:var(--t-ink,#1F2328)}.crm-md .k-xc{font-size:330px;font-weight:900;font-variant-numeric:tabular-nums;letter-spacing:-8px;line-height:1;margin-top:24px}"
    + ".crm-md .k-xl{font-size:58px;font-weight:900;line-height:1.2;color:var(--t-accent,#2F6FB5);margin-top:28px}.crm-md .k-xl small{font-size:34px;font-weight:700;color:var(--t-sub,#5B6370);margin-left:18px}"
    + ".crm-md .k-xb{width:1200px;height:22px;background:rgba(0,0,0,.08);border-radius:99px;overflow:hidden;margin-top:30px}.crm-md .k-xb i{display:block;height:100%;background:var(--t-accent,#2F6FB5);border-radius:99px}.crm-md .k-xs{font-size:32px;font-weight:700;color:var(--t-sub,#5B6370);margin-top:26px}"
    /* 긴급 전달 */
    /* v2.180 급식 큰 알림: 앞 2반 남음(노랑) · 우리 반 차례(주황) · 출발(초록) */
    + ".crm-lg{position:fixed;inset:0;z-index:2260;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2.6vh;text-align:center;padding:4vh 4vw;font-family:var(--t-font,'Noto Sans KR','Malgun Gothic',sans-serif);color:#2b2100;background:#FFE680}"
    + ".crm-gn.crm-gn{position:fixed;inset:0;z-index:2240;visibility:visible!important}.crm-gn.crm-gn[hidden]{display:none}.crm .k-gnb{font:inherit;font-weight:800;border:2px solid var(--t-accent,#2f6fb5);background:var(--t-card,#fff);color:var(--t-accent,#2f6fb5);border-radius:999px;padding:.25em .9em;margin-right:14px;cursor:pointer}"
    + ".crm-lg[hidden]{display:none}.crm-lg.go{background:#FFB45A;color:#3a1c00}.crm-lg.out{background:#7BD59B;color:#06301a}.crm-lg>*{flex:none}"
    + ".crm-lg .lt{font-size:clamp(22px,4.2vh,56px);font-weight:800}.crm-lg .lb{font-size:clamp(60px,15vh,230px);font-weight:900;line-height:1.1;letter-spacing:-3px;word-break:keep-all}"
    + ".crm-lg .ls{font-size:clamp(24px,5vh,70px);font-weight:800}.crm-lg .lc{display:flex;gap:1.6vw;justify-content:center;align-items:center}.crm-lg .lc span{font-size:clamp(28px,6.4vh,90px);font-weight:900;min-width:2.2em;padding:.1em .5em;border-radius:999px;background:rgba(255,255,255,.55)}"
    + ".crm-lg .lc .in{opacity:.45;text-decoration:line-through}.crm-lg .lc .me{background:#2b2100;color:#fff}.crm-lg.go .lc .me{background:#3a1c00}.crm-lg.out .lc .me{background:#06301a}.crm-lg .lf{font-size:clamp(16px,2.8vh,38px);font-weight:700;opacity:.75}"
    + ".crm-ug{position:fixed;inset:0;z-index:2300;background:var(--t-bg,#FBFAF7);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3vh;text-align:center;padding:4vh 4vw;border:1.6vh solid var(--t-accent,#2f6fb5);animation:crmBl 1.6s ease-in-out infinite;visibility:visible!important;font-family:var(--t-font,'Noto Sans KR','Malgun Gothic',sans-serif)}"
    + ".crm-ug>*{flex:none!important;overflow:visible}.crm-ug[hidden]{display:none}@keyframes crmBl{50%{border-color:var(--t-accent-soft,#cfe0f7)}}"
    + ".crm-qd{position:fixed;inset:0;z-index:2200;background:var(--t-bg,#FBFAF7);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2.4vh;text-align:center;padding:3vh 4vw;font-family:var(--t-font,'Noto Sans KR','Malgun Gothic',sans-serif);visibility:visible!important}.crm-qd[hidden]{display:none}.crm-qd>*{flex:none!important}"
    + ".crm-qd .qt{font-size:clamp(34px,7vh,110px);font-weight:900;line-height:1.15;letter-spacing:-1px;color:var(--t-ink,#1d2733);word-break:keep-all;max-width:90vw}"
    + ".crm-qd .qq svg{display:block;width:min(58vh,48vw);height:min(58vh,48vw);background:#fff;border-radius:2vh;padding:1.6vh;box-shadow:0 1vh 4vh rgba(0,0,0,.14)}"
    + ".crm-qd .qu{font-size:clamp(28px,6vh,96px);font-weight:900;color:var(--t-accent,#2f6fb5);word-break:break-all;max-width:92vw}.crm-qd .qs{font-size:clamp(16px,2.8vh,38px);font-weight:700;color:var(--t-sub,#5b6773)}"
    + ".crm-qd .qb{width:min(60vw,900px);height:1vh;border-radius:99px;background:rgba(128,128,128,.25);overflow:hidden}.crm-qd .qb i{display:block;height:100%;background:var(--t-accent,#2f6fb5);transition:width 1s linear}"
    + ".crm-qd .qx{position:fixed;right:1.4vw;top:1.4vh;font:inherit;font-size:13px;border:1px solid rgba(128,128,128,.4);background:transparent;color:inherit;border-radius:999px;padding:.35em 1em;cursor:pointer;opacity:.6}"
    + ".crm-ug .ow{width:clamp(110px,20vh,240px)}.crm-ug .ow svg{width:100%;height:auto}"
    + ".crm-ug .t{font-size:clamp(48px,11.5vh,170px);font-weight:900;line-height:1.15;letter-spacing:-2px;color:var(--t-ink,#1d2733);word-break:keep-all}"
    + ".crm-ug .by{font-size:clamp(16px,3vh,40px);font-weight:700;color:var(--t-sub,#5b6773)}"
    + ".crm-ug .ok{font-size:clamp(16px,2.8vh,36px);font-weight:700;color:var(--t-sub,#5b6773)}.crm-ug .ok button{font:inherit;font-weight:900;border:0;border-radius:999px;background:var(--t-accent,#2f6fb5);color:#fff;padding:.5em 1.4em;margin:0 .3em;cursor:pointer;box-shadow:0 6px 20px rgba(0,0,0,.18)}"
    /* 설정 마법사 */
    + ".crm-wz{position:fixed;inset:0;z-index:2200;background:var(--t-bg,#FBFAF7);display:grid;place-items:center;padding:3vh 3vw;visibility:visible!important;font-family:var(--t-font,'Noto Sans KR','Malgun Gothic',sans-serif);color:var(--t-ink,#1d2733)}"
    + ".crm-wz .bx{background:var(--t-card,#fff);border:1px solid var(--t-line,#e6e2da);border-radius:24px;padding:3.2vh 3vw;width:min(920px,96vw);max-height:94vh;overflow:auto;text-align:center;box-shadow:0 12px 40px rgba(0,0,0,.08)}"
    + ".crm-wz h1{font-size:clamp(22px,3.6vh,40px);margin:.4em 0 .2em}.crm-wz p{color:var(--t-sub,#5b6773);font-size:clamp(14px,2vh,22px);margin:.3em 0}"
    + ".crm-wz .st{font-size:13px;font-weight:800;color:var(--t-accent,#2f6fb5);letter-spacing:.1em}"
    + ".crm-wz .gr{display:flex;flex-wrap:wrap;justify-content:center;gap:12px;margin:2vh 0}"
    + ".crm-wz .gr button,.crm-wz .b{font:inherit;font-size:clamp(17px,2.6vh,30px);font-weight:900;border:2px solid var(--t-line,#dde3ea);background:var(--t-card,#fff);border-radius:16px;padding:.6em 1.1em;min-width:4.4em;cursor:pointer;color:var(--t-ink,#1d2733)}"
    + ".crm-wz .gr button[aria-pressed=true],.crm-wz .b.p{background:var(--t-accent,#2f6fb5);border-color:var(--t-accent,#2f6fb5);color:#fff}"
    + ".crm-wz .b.s{font-size:clamp(14px,2vh,20px);font-weight:700;padding:.5em 1em}"
    + ".crm-wz .pair{display:flex;align-items:center;justify-content:center;gap:4vw;margin:2vh 0;flex-wrap:wrap}.crm-wz .qr svg{width:clamp(170px,30vh,300px);height:auto;display:block}"
    + ".crm-wz .code{font-size:clamp(44px,9vh,96px);font-weight:900;letter-spacing:.12em;font-variant-numeric:tabular-nums;color:var(--t-ink,#1d2733)}"
    + ".crm-wz .tabs{display:flex;justify-content:center;gap:8px;margin:1.6vh 0}.crm-wz ol{text-align:left;margin:1vh auto;max-width:640px;font-size:clamp(14px,2vh,20px);line-height:1.7}"
    + ".crm-wz .err{color:#b3261e;font-weight:700;min-height:1.4em;margin-top:.6em}.crm-wz .acts{display:flex;justify-content:center;gap:10px;margin-top:2vh;flex-wrap:wrap}"
    + ".crm-wz .ow{width:clamp(90px,15vh,170px);margin:0 auto}.crm-wz .ow svg{width:100%;height:auto}"
    /* v2.188.1 연결 도우미: 세 가지 확인(인터넷 · 학교 업무판 · 우리 반 연결) + 해 볼 방법 단추 — 마법사와 같은 상자·단추 */
    + ".crm-wz .ck{list-style:none;margin:1.6vh auto 0;padding:0;max-width:640px;text-align:left;font-size:clamp(15px,2.2vh,22px)}"
    + ".crm-wz .ck li{display:flex;align-items:center;gap:12px;padding:.55em .2em;border-bottom:1px dashed var(--t-line,#e6e2da)}.crm-wz .ck li:last-child{border-bottom:0}"
    + ".crm-wz .ck .ok,.crm-wz .ck .no,.crm-wz .ck .wt{flex:0 0 auto;width:1.6em;height:1.6em;border-radius:50%;display:grid;place-items:center;font-weight:900;font-size:.85em}"
    + ".crm-wz .ck .ok{background:var(--t-accent-soft,#e6f0fa);color:var(--t-accent,#2f6fb5)}.crm-wz .ck .no{background:#fde8e6;color:#b3261e}.crm-wz .ck .wt{background:var(--t-chip,#eef1f4);color:var(--t-sub,#5b6773)}"
    + ".crm-wz .ck b{flex:0 0 7.2em}.crm-wz .ck small{color:var(--t-sub,#5b6773);font-size:.82em;line-height:1.35}"
    + ".crm-wz .acts .b{font-size:clamp(15px,2.2vh,22px)}.crm-wz .tip{font-size:clamp(12px,1.6vh,16px)!important;margin-top:1.4vh!important}"
    + ".crm .k-top .k-sy.k-off{cursor:pointer;text-decoration:underline dotted}"
    + ".crm-back{position:fixed;left:16px;top:14px;z-index:2150;font:700 15px/1 'Malgun Gothic',sans-serif;border:0;border-radius:999px;background:rgba(255,255,255,.95);color:#1d2733;padding:10px 16px;cursor:pointer;box-shadow:0 4px 16px rgba(0,0,0,.18);visibility:visible!important}";
  function css(){ if(document.getElementById("crmCss")) return; var s = document.createElement("style"); s.id = "crmCss"; s.textContent = CSS; document.head.appendChild(s); }

  /* ---------- 저장된 것 ---------- */
  function cred(){ var c = J(LS(CK)); return c && c.id && c.k && c.auth ? c : null; }
  function snap(){
    var s = J(LS(SK)); if(!s || !s.v) return null;
    if((s.notes && s.notes.some(function(n){ return (n.until || "") < today(); })) || (s.stay && s.stay.d !== today())){   // 날짜가 바뀌면 이 기기에서도 지움 (알림장·종례 후 남기 번호)
      s.notes = (s.notes || []).filter(function(n){ return (n.until || "") >= today(); }); if(s.stay && s.stay.d !== today()) s.stay = null; LSset(SK, JSON.stringify(s)); }
    return s;
  }
  function acked(){ var a = J(LS(AK)); return a && Array.isArray(a.ids) ? a : {ids: []}; }

  /* ---------- 반 시간표 ---------- */
  function periods(S){ return (S && S.periods || []).map(function(p){ return {n: p.n, s: mins(p.t), t: p.t}; }).filter(function(p){ return p.s != null; }).sort(function(a, b){ return a.s - b.s; }); }
  function daySlots(S, d){
    d = d || new Date(); var w = d.getDay(); if(w < 1 || w > 5 || !S) return [];
    var W = (S.wk || {})[monday(d)] || {};
    return periods(S).map(function(p){ var x = W[w + "-" + p.n]; return {n: p.n, s: p.s, e: p.s + LEN, t: p.t, subj: x && x.s || "", who: x && x.t || "", chg: !!(x && x.c)}; });
  }
  function nowInfo(S){
    var d = new Date(), m = d.getHours() * 60 + d.getMinutes(), L = daySlots(S, d).filter(function(x){ return x.subj; }), all = daySlots(S, d);
    if(!all.length) return {off: true};
    for(var i = 0; i < all.length; i++){
      var p = all[i];
      if(m >= p.s && m < p.e) return {cur: p, left: p.e - m, next: L.filter(function(x){ return x.s > p.s; })[0] || null, firstS: (L[0] || p).s, lastE: (L[L.length - 1] || p).e};
    }
    var nx = L.filter(function(x){ return x.s > m; })[0] || null, first = L[0], last = L[L.length - 1];
    if(!first) return {off: true};
    if(m < first.s) return {before: true, next: nx, firstS: first.s, lastE: last.e};
    if(last && m >= last.e) return {after: true, firstS: first.s, lastE: last.e};
    var prev = all.filter(function(x){ return x.e <= m; }).pop();
    return {brk: true, next: nx, lunch: !!(prev && nx && nx.s - prev.e >= 30), prev: prev, firstS: first.s, lastE: last.e};
  }
  function teacher(n, full){ n = String(n || ""); return !n ? "" : full ? n + " 선생님" : n.charAt(0); }
  /* v2.83 시간대: morning(등교) · class(수업·쉬는 시간) · lunch(점심) · end(종례 30분 전 ~ 방과 후 1시간) · off */
  function phase(N, m){
    if(N.off) return "off";
    if(N.lastE != null && m >= N.lastE - 30 && m < N.lastE + 60) return "end";
    if(N.before) return "morning";
    if(N.brk && N.lunch) return "lunch";
    if(N.cur || N.brk) return "class";
    return "off";
  }
  function moveOf(S, subj){ var M = S && S.move || {}; return subj && M[subj] ? M[subj] : ""; }
  function ro(w){ var c = String(w || "").charCodeAt(String(w || "").length - 1) - 0xAC00; return c >= 0 && c <= 11171 && c % 28 && c % 28 !== 8 ? "으로" : "로"; }   // 과학실로 · 운동장으로
  function stayNow(S, N, m){ var st = S && S.stay; return st && st.d === today() && st.nos && st.nos.length && N.lastE != null && m >= N.lastE - 30 && m < N.lastE + 60 ? st.nos : null; }
  function nextDaySlots(S){                                              // 내일(주말이면 다음 월요일) 시간표
    var d = new Date(); d.setDate(d.getDate() + 1); while(d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() + 1);
    return {d: d, L: daySlots(S, d).filter(function(x){ return x.subj; })};
  }

  /* ---------- 교실 화면 ---------- */
  var bView = "a4", bIdx = 0, bPick = null, bPh = "", PV = null;   // PV: 선생님 기기 미리 보기(학교 공통 목록·쪽 그림 받는 길)
  var seatAt = 0, root = null, ug = null, opt = {}, view = "day", tick = null, loops = [], offline = false, lastSync = 0, remVer = 0, snapVer = 0, curUrg = null, curQ = null, qEl = null, QX = "ttcb_qx", lgEl = null, lgSeen = "", gnEl = null, gnKey = "", gnPg = 0, gnAt = 0, gnOpen = 0, gnBeep = "";
  function show(o){
    opt = o || {}; css();
    if(!cred()) return false;
    if(root){ root.hidden = false; render(); return true; }
    root = document.createElement("div"); root.className = "crm"; root.setAttribute("role", "main"); root.setAttribute("aria-label", "우리 반 화면");
    host().appendChild(root);
    qEl = document.createElement("div"); qEl.className = "crm-qd"; qEl.hidden = true; host().appendChild(qEl);
    ug = document.createElement("div"); ug.className = "crm-ug"; ug.hidden = true; ug.setAttribute("role", "alertdialog"); host().appendChild(ug);
    lgEl = document.createElement("div"); lgEl.className = "crm-lg"; lgEl.hidden = true; lgEl.setAttribute("role", "alert"); host().appendChild(lgEl);
    gnEl = document.createElement("div"); gnEl.className = "crm-gn"; gnEl.hidden = true; gnEl.setAttribute("role", "region"); gnEl.setAttribute("aria-label", "학년부 전달"); host().appendChild(gnEl);
    root.addEventListener("click", function(e){
      var b = e.target.closest("button");
      if(!b) return;
      if(b.classList.contains("k-gnb")){ gnOpen = Date.now(); gnPg = 0; gnKey = ""; gnPaint(); return; }
      if(b.dataset.v){ view = b.dataset.v; seatAt = Date.now(); render(); }
      if(b.dataset.b){ bView = b.dataset.b; render(); }
      if(b.classList.contains("k-in")) teacherIn();
    });
    /* 담임용 숨은 길: 위쪽 동기화 글자(⟳ 시각)를 5초 길게 누르면 이 칠판의 연결을 지우고 6자리 숫자 화면으로 돌아감
       (서버의 반 열쇠는 그대로 → 담임 폰에서 다시 승인하면 같은 반 열쇠로 바로 이어짐 · 학생은 존재를 모름) */
    /* v2.188.1 전자칠판마다 길게 누르기를 다르게 받아서, 여는 길을 여러 개로: ① 동기화 글자 5초 길게 ② 위쪽 줄 빈 곳 5초 안에 7번 톡톡
       ③ 키보드 Ctrl+Alt+R ④ '연결 끊김' 글자를 한 번 누르기 → 모두 [연결 도우미](다시 시도·새로 고침·새 버전 받기·처음부터 다시 연결) */
    var lpT = null, tapN = 0, tapT = null;
    root.addEventListener("pointerdown", function(e){ if(!e.target.closest(".k-sy")) return; clearTimeout(lpT); lpT = setTimeout(function(){ tapN = 0; helpOpen(); }, 5000); });
    ["pointerup", "pointercancel"].forEach(function(n){ root.addEventListener(n, function(){ clearTimeout(lpT); }, true); });
    root.addEventListener("contextmenu", function(e){ if(e.target.closest(".k-top")) e.preventDefault(); });   // 길게 누르면 오른쪽 단추 메뉴가 뜨는 칠판
    root.addEventListener("click", function(e){
      if(!e.target.closest(".k-top") || e.target.closest("button")) return;
      if(offline && e.target.closest(".k-sy")){ tapN = 0; helpOpen(); return; }
      tapN++; clearTimeout(tapT); tapT = setTimeout(function(){ tapN = 0; }, 5000);
      if(tapN >= 7){ tapN = 0; clearTimeout(tapT); helpOpen(); }
    });
    document.addEventListener("keydown", function(e){ if(root && !root.hidden && e.ctrlKey && e.altKey && (e.code === "KeyR" || /^r$/i.test(e.key))){ e.preventDefault(); helpOpen(); } });
    window.addEventListener("online", function(){ if(root && offline) retryNow(); });   // 인터넷이 돌아오면 바로
    root.addEventListener("click", function(e){                          // 게시판: 그림을 누르면 다음 장 · 목록 줄을 누르면 그 게시물(1분 뒤 원래 흐름)
      var lk = e.target.closest("[data-lk]");                            // v2.229 링크 게시물 [열기]
      if(lk){ var u = lk.getAttribute("data-lk"); if(okLink(u) && !opt.preview) window.open(u, "_blank", "noopener"); return; }
      var sg = e.target.closest("[data-spg]");                          // v2.230 학생 프로그램 타일 → A4 자리에 크게 1분(다시 누르면 닫힘)
      if(sg){ var id = sg.getAttribute("data-spg"); spPick = spPick && spPick.id === id ? null : {id: id, until: Date.now() + 60000}; if(spPick) bView = "a4"; render(); return; }
      if(spPick && e.target.closest(".k-a4")){ spPick = null; bView = "list"; render(); return; }
      var li = e.target.closest("[data-pid]");
      if(li){ bPick = {k: li.dataset.src + "/" + li.dataset.pid, until: Date.now() + 60000}; bView = "a4"; bIdx = 0; render(); return; }
      if(e.target.closest(".k-a4")){ bIdx++; if(bPick) bPick.until = Date.now() + 60000; render(); }
    });
    needArt(render); window.addEventListener("resize", function(){ fit(); mdPaint(); });
    tick = setInterval(function(){ render(); mdPaint(); dqCount(); }, 15000);
    loops.push(setInterval(function(){ if(!document.hidden && bView === "a4"){ bIdx++; render(); } }, 20000));   // 게시판 20초마다
    start(); keepAwake(); nightly();
    return true;
  }
  /* ---------- v2.188.1 연결 도우미 ---------- */
  var hpEl = null;
  function helpOpen(){
    if(!root || opt.preview || document.querySelector(".crm-wz")) return;
    var wz = hpEl = document.createElement("div"); wz.className = "crm-wz crm-hp"; wz.setAttribute("role", "dialog"); wz.setAttribute("aria-label", "연결 도우미"); host().appendChild(wz);
    var idle = null; function bumpIdle(){ clearTimeout(idle); idle = setTimeout(close, 120000); }   // 2분 동안 그대로면 저절로 닫힘(학생 화면 가리지 않게)
    function close(){ clearTimeout(idle); if(wz.parentNode) wz.remove(); if(hpEl === wz) hpEl = null; }
    wz.addEventListener("pointerdown", bumpIdle); bumpIdle();
    function row(st, name, note){ return '<li><span class="' + st + '">' + (st === "ok" ? "✓" : st === "no" ? "!" : "…") + "</span><b>" + name + "</b><small>" + esc(note) + "</small></li>"; }
    function paint(R){
      R = R || {};
      wz.innerHTML = '<div class="bx"><div class="st">연결 도우미</div><h1><i class=tti data-ic=link></i>칠판 연결이 안 될 때</h1>'
        + '<p>' + (offline ? "지금은 오늘 받아 둔 자료로 보여 주고 있어요. 아래 순서대로 해 보세요." : lastSync ? "마지막으로 받은 때: " + hmT(lastSync) + " · 칠판이 늦게 바뀌면 아래를 눌러 보세요." : "아래를 눌러 연결을 확인해 보세요.") + "</p>"
        + '<ul class="ck">' + row(R.net || "wt", "인터넷", R.netT || "확인하는 중…") + row(R.srv || "wt", "학교 업무판", R.srvT || "확인하는 중…") + row(R.key || "wt", "우리 반 연결", R.keyT || "확인하는 중…") + "</ul>"
        + '<div class="acts"><button class="b p" data-h="retry"><i class=tti data-ic=refresh></i>지금 다시 시도</button><button class="b s" data-h="reload"><i class=tti data-ic=refresh></i>화면 새로 고침</button><button class="b s" data-h="fresh"><i class=tti data-ic=broom></i>새 버전 받고 새로 고침</button></div>'
        + '<div class="acts"><button class="b s" data-h="reset"><i class=tti data-ic=link></i>처음부터 다시 연결</button><button class="b s" data-h="close">닫기</button></div>'
        + '<p class="tip">위에서부터 하나씩 해 보세요. 처음부터 다시 연결은 담임 선생님 휴대폰 승인이 필요해요.</p></div>';
      wz.querySelectorAll("[data-h]").forEach(function(b){ b.onclick = function(){
        var h = b.dataset.h;
        if(h === "close") return close();
        if(h === "retry"){ b.disabled = true; b.textContent = "확인하는 중…"; return check().then(function(r){ if(wz.parentNode) paint(r); }); }
        if(h === "reload") return location.reload();
        if(h === "fresh"){ b.disabled = true; b.textContent = "받는 중…"; return freshReload(); }
        if(h === "reset"){ close(); return resetAsk(); }
      }; });
    }
    paint(); check().then(function(r){ if(wz.parentNode) paint(r); });
  }
  /* 세 가지 확인: 인터넷(쌤 노트 사이트의 version.json) → 학교 업무판(보관함 창·주소) → 우리 반 연결(반 열쇠로 묶음 받기). 확인하면서 칠판 자료도 새로 받음
     v2.195.3 예전엔 구글 확인 주소를 물었는데, 화면 보안 규칙(CSP)이 그 주소를 막아 늘 '끊겼어요'로 나왔음 → 우리 사이트로 묻고, 업무판이 답하면 인터넷도 된 것으로 봄 */
  function netOk(){
    if(navigator.onLine === false) return Promise.resolve(false);
    var u; try{ u = new URL("../../version.json?t=" + Date.now(), location.href).href; }catch(e){ return Promise.resolve(true); }
    return fetch(u, {cache: "no-store"}).then(function(r){ return !!r; }, function(){ return false; });
  }
  function check(){
    var R = {};
    return netOk().then(function(on){
      R.net = on ? "ok" : "no"; R.netT = on ? "연결돼 있어요." : "인터넷이 끊겼어요. 와이파이·랜선을 확인해 주세요.";
      return chk2(R);
    }).then(function(R){ if(R.srv === "ok"){ R.net = "ok"; R.netT = "연결돼 있어요."; } return R; });
  }
  function chk2(R){
    return Promise.resolve().then(function(){
      var c = cred();
      if(!c){ R.srv = "wt"; R.srvT = "—"; R.key = "no"; R.keyT = "이 기기에 반 연결이 없어요. 처음부터 다시 연결해 주세요."; return R; }
      return V().then(function(Vt){
        var sv = Vt.server && Vt.server();
        if(sv && (!sv.url || !sv.hasPw)){ R.srv = "no"; R.srvT = "업무판 주소나 학교 비밀번호가 이 브라우저에 없어요. 처음부터 다시 연결해 주세요."; R.key = "wt"; R.keyT = "—"; return R; }
        return Vt.cbPull(c, "tt_cb_v1", 0).then(function(x){
          if(x && x.gone){ R.srv = "ok"; R.srvT = "답을 받았어요."; R.key = "no"; R.keyT = "반 연결이 해제됐어요. 처음부터 다시 연결해 주세요."; return R; }
          if(x && x.error){ R.srv = "no"; R.srvT = x.error; R.key = "wt"; R.keyT = "업무판이 답하면 확인할 수 있어요."; return R; }
          R.srv = "ok"; R.srvT = "답을 받았어요."; R.key = "ok"; R.keyT = "반 열쇠가 맞아요. 칠판 자료를 새로 받았어요.";
          snapVer = 0; return pullSnap().then(function(){ pullFast(); return R; });
        });
      }, function(e){ R.srv = "no"; R.srvT = (e && e.message) || "보관함 창을 열지 못했어요. 화면 새로 고침을 눌러 주세요."; R.key = "wt"; R.keyT = "—"; return R; });
    });
  }
  /* 새 버전 받기: 쌤 노트 파일 저장본(tt-files-…)만 지우고 새로 고침 — 반 연결·게시물 그림·오늘 자료는 그대로 */
  function freshReload(){
    var p = Promise.resolve();
    try{ if(window.caches) p = caches.keys().then(function(ks){ return Promise.all(ks.filter(function(k){ return k.indexOf("tt-files-") === 0; }).map(function(k){ return caches.delete(k); })); }); }catch(e){}
    p.then(function(){ try{ return navigator.serviceWorker && navigator.serviceWorker.getRegistration ? navigator.serviceWorker.getRegistration().then(function(r){ return r && r.update(); }) : null; }catch(e){} }).catch(function(){}).then(function(){ location.reload(); });
  }
  function resetAsk(){
    if(!root || opt.preview || document.querySelector(".crm-wz")) return;
    var wz = document.createElement("div"); wz.className = "crm-wz"; host().appendChild(wz);
    wz.innerHTML = '<div class="bx"><h1><i class=tti data-ic=refresh></i>이 칠판 연결을 처음부터 다시 할까요?</h1><p>이 기기의 반 연결만 지우고 6자리 숫자 화면으로 돌아가요.<br>담임 선생님 휴대폰에서 다시 승인하면 이어져요. (담임 선생님만 누르세요)</p><div class="acts"><button class="b p" data-a="ok">처음부터 다시 연결</button><button class="b s" data-a="no">취소</button></div></div>';
    wz.querySelector("[data-a=no]").onclick = function(){ wz.remove(); };
    wz.querySelector("[data-a=ok]").onclick = function(){ wz.remove(); unlinked("reset"); };
  }
  function teacherIn(){
    if(!opt.onTeacher) return;
    root.hidden = true; opt.onTeacher();
    var back = document.createElement("button"); back.className = "crm-back"; back.type = "button"; back.textContent = "← 우리 반 화면"; host().appendChild(back);
    var last = Date.now(), iv = null;
    function home(){ clearInterval(iv); back.remove(); document.removeEventListener("pointerdown", bump, true); root.hidden = false; render(); mdPaint(); }
    function bump(){ last = Date.now(); }
    back.onclick = home; document.addEventListener("pointerdown", bump, true);
    iv = setInterval(function(){ if(Date.now() - last > 60000) home(); }, 5000);   // 1분 동안 아무것도 안 하면 우리 반 화면으로
  }
  function full(){ try{ if(!document.fullscreenElement && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(function(){}); }catch(e){} }

  function fit(){                                                        // v2.85 1920×1080 무대를 화면 크기에 맞춰 통째로 줄이고 늘림 (전자칠판 4K·작은 모니터·미리 보기 모두 같은 모양)
    if(!root) return; var st = root.querySelector(".k-stg"); if(!st) return;
    var w = root.clientWidth || window.innerWidth, h = root.clientHeight || window.innerHeight;
    st.style.setProperty("--k-sc", String(Math.min(w / 1920, h / 1080) || 1));
  }
  function render(){
    if(!root || root.hidden) return;
    if(view === "seat" && Date.now() - seatAt > 10 * 60000) view = "day";   // 자리 화면은 10분 뒤 오늘로
    var S = snap(), d = new Date(), m = d.getHours() * 60 + d.getMinutes(), c = cred() || {};
    var lab = (S && S.label) || c.label || "우리 반", N = nowInfo(S), ph = phase(N, m), B = postsNow(S, ph);
    var top = '<div class="k-top"><span class="k-cl">' + esc(lab) + '</span><span>' + (S && S.school ? esc(S.school) + " · " : "") + (d.getMonth() + 1) + "월 " + d.getDate() + "일 " + DOW[d.getDay()] + '요일 · <b class="k-tm">' + hm(m) + '</b></span>'
      + '<span class="k-sy' + (offline ? " k-off" : "") + '">' + (offline ? "연결 끊김 — 오늘 자료로 보여 주는 중 · 다시 연결하는 중" + (failN > 1 ? " (" + failN + "번째)" : "") + " · 눌러서 도우미" : lastSync ? "⟳ " + hmT(lastSync) : "") + '</span><span class="k-sp"></span>' + gnBtn() + '<button type="button" class="k-in"><i class=tti data-ic=lock></i>선생님 들어가기</button></div>';
    root.innerHTML = '<div class="k-stg">' + top + '<div class="k-bd"><div class="k-col">' + board(B, S, N) + "</div>"
      + '<div class="k-col">' + bubble(S, N, m) + absCard(S, N) + notes(S, N, m) + row2(events(S), dqCard(S, N, m)) + '</div><div class="k-col">' + table(S, N) + meal(S, ph) + "</div></div></div>";
    fit(); fitNotes(); paintQR();
    if(B.all.length) paintA4();
    root.classList.toggle("k-dim", d.getDay() > 0 && d.getDay() < 6 ? m >= 17 * 60 + 30 || m < 7 * 60 || !!(N.after && m >= N.lastE + 90) : true);
    root.style.transform = root.classList.contains("k-dim") ? "translate(" + ((d.getMinutes() % 5) - 2) + "px," + ((d.getMinutes() % 3) - 1) + "px)" : "";   // 번인 방지: 쉬는 동안 살짝 옮김
  }
  /* v2.210.3 오늘 알림 자동 맞춤: 줄여 보고(1~3단계) 그래도 안 되면 쪽으로 나눔 */
  var nPg = 0, nPgs = 1;
  function fitNotes(){
    var card = root && root.querySelector(".k-nt"), ul = card && card.querySelector("ul"); nPgs = 1; if(!ul) return;
    var col = card.parentNode, li = [].slice.call(ul.children);
    function fits(){ return col.scrollHeight <= col.clientHeight + 1; }
    function lv(n){ col.className = col.className.replace(/\s*k-nl\d/g, "") + (n ? " k-nl" + n : ""); }
    for(var n = 0; n <= 3; n++){ lv(n); if(fits()) return; }
    var pages = [], i = 0;                                                  // 3단계로도 넘침: 들어가는 만큼씩 쪽으로
    while(i < li.length){
      li.forEach(function(x, k){ x.style.display = k < i ? "none" : ""; });
      var j = i; li.forEach(function(x, k){ if(k > i) x.style.display = "none"; });
      for(j = i; j < li.length; j++){ li[j].style.display = ""; if(!fits() && j > i){ li[j].style.display = "none"; break; } }
      pages.push([i, j]); i = j;
    }
    nPgs = pages.length; if(nPg >= nPgs) nPg = 0; var pg = pages[nPg];
    li.forEach(function(x, k){ x.style.display = k >= pg[0] && k < pg[1] ? "" : "none"; });
    var h = card.querySelector("h3"); if(h){ var b = document.createElement("span"); b.className = "k-npg"; b.textContent = (nPg + 1) + "/" + nPgs + "쪽 · 저절로 넘어가요"; h.appendChild(b); }
  }
  var soonBeep = "";
  function bubble(S, N, m){
    var item = "", lb = "", big = "", lf = "", sm = "", pg = -1, soon = false;
    function sub(p){ return p && p.who ? "<small>" + esc(teacher(p.who, true)) + "</small>" : ""; }
    function who(p){ return p.who ? '<span class="k-w">' + esc(teacher(p.who, true)) + "</span>" : ""; }
    function mvc(p){ var w = p && moveOf(S, p.subj); return w ? '<span class="k-chp k-mv"><i class=tti data-ic=walk></i>' + esc(w) + ro(w) + " 이동</span>" : ""; }
    function nxt(p, g){ return '<span class="k-g">' + (g || "다음") + "</span><b>" + p.n + "교시 " + esc(p.subj || "수업") + "</b>" + who(p) + mvc(p); }
    function list(L){ return L.map(function(x){ return x.n + " " + esc(x.subj); }).join(" · "); }
    if(!S){ lb = "우리 반 화면"; big = "선생님이 곧 채워 줄 거예요"; sm = '<span class="k-g">담임 선생님 쌤 노트에서 [교실 칠판]을 열면 시간표·알림장이 와요</span>'; }
    else if(N.off){ var d = new Date(); lb = "오늘"; big = d.getDay() === 0 || d.getDay() === 6 ? "즐거운 주말 보내요!" : "오늘은 수업이 없어요"; sm = '<span class="k-g">다음 수업일에 만나요</span>'; item = "night"; }
    else if(N.cur){ lb = "지금 · " + N.cur.n + "교시"; big = esc(N.cur.subj || "수업") + " 시간이에요" + sub(N.cur); lf = "<b>" + N.left + "</b>분 남았어요"; pg = Math.max(0, Math.min(100, Math.round((LEN - N.left) / LEN * 100)));
      sm = N.next ? nxt(N.next) : '<span class="k-g">오늘 마지막 수업이에요</span>'; item = "book"; }
    else if(N.before){ var nN = (S.notes || []).length; lb = "등교 · 아침"; big = "좋은 아침이에요!"; sm = (N.next ? nxt(N.next, "첫 수업") : "") + (nN ? '<span class="k-chp">오늘 알림 ' + nN + "개</span>" : ""); item = "coffee"; }
    else if(N.after){
      if(m < N.lastE + 60){ var T = nextDaySlots(S); lb = "종례"; big = "종례 시간이에요"; sm = T.L.length ? '<span class="k-g">' + (T.d.getDay() === new Date().getDay() + 1 ? "내일" : DOW[T.d.getDay()] + "요일") + "</span><b>" + list(T.L) + "</b>" : '<span class="k-g">알림장을 한 번 더 확인해요</span>'; item = "paper"; }
      else { lb = "방과 후"; big = "오늘 수업 끝! 수고했어요"; sm = '<span class="k-g">알림장을 한 번 더 확인해요</span>'; item = "stamp"; }
    }
    else if(N.brk){
      var nx = N.next, left = nx ? nx.s - m : 99;
      if(nx && left <= 5){ soon = true; lb = (N.lunch ? "점심시간" : "쉬는 시간") + " · 곧 수업"; big = "곧 " + nx.n + "교시 " + esc(nx.subj) + sub(nx); lf = "<b>" + left + "</b>분 뒤"; sm = moveOf(S, nx.subj) ? mvc(nx) : '<span class="k-g">자리에 앉아 교과서를 꺼내요</span>'; item = "alarm";
        var bk = today() + "-" + nx.n; if(S.bell && soonBeep !== bk && root && !opt.preview){ soonBeep = bk; beep(true); } }
      else if(N.lunch){ var aft = daySlots(S).filter(function(x){ return x.subj && x.s > m; }); lb = "점심시간"; big = "맛있게 먹어요"; sm = aft.length ? '<span class="k-g">오후</span><b>' + list(aft) + "</b>" : ""; item = "spoon"; }
      else if(nx && moveOf(S, nx.subj)){ var w = moveOf(S, nx.subj); lb = "쉬는 시간"; big = "" + esc(w) + ro(w) + " 이동해요"; lf = nx ? "<b>" + left + "</b>분 뒤" : ""; sm = nxt(nx); item = "alarm"; }
      else { lb = "쉬는 시간"; big = "다음 수업 준비해요"; lf = nx ? "<b>" + left + "</b>분 뒤" : ""; sm = nx ? nxt(nx) + '<span class="k-w" style="margin-left:auto">교과서 미리 꺼내요</span>' : ""; item = "alarm"; }
    }
    return '<div class="k-bub' + (soon ? " k-soon" : "") + '"><div class="k-ow">' + owl({item: item, open: !!(N && N.cur)}) + '</div><div class="k-tx">' + (lb ? '<span class="k-lb">' + lb + "</span>" : "")
      + '<div class="k-hd"><span class="k-big">' + big + "</span>" + (lf ? '<span class="k-lf">' + lf + "</span>" : "") + "</div>"
      + (pg >= 0 ? '<div class="k-pg"><i style="width:' + pg + '%"></i></div>' : "") + (sm ? '<div class="k-sm">' + sm + "</div>" : "") + "</div></div>";
  }
  function md(s){ return (+s.slice(5, 7)) + "/" + (+s.slice(8)); }
  function dday(s){ var p = s.split("-"), t0 = new Date(); t0.setHours(0, 0, 0, 0); return Math.round((new Date(+p[0], p[1] - 1, +p[2]) - t0) / 864e5); }
  function notes(S, N, m){
    var L = (S && S.notes || []).slice(), A = acked(), u = curUrg || (S && S.last), h = "", st = N ? stayNow(S, N, m) : null;
    function li(cls, ic, t, chips){ return '<li class="' + cls + '"><span class="k-ic">' + ic + '</span><span class="k-t">' + t + "</span>" + (chips ? '<span class="k-cs">' + chips + "</span>" : "") + "</li>"; }
    if(st) h += li("k-st", "🕒", "종례 후 남기: " + st.map(function(n){ return +n + "번"; }).join(", "));   // 번호만 · 종례 30분 전 ~ 방과 후 1시간
    if(u && Date.now() - u.at < 30 * 60000 && A.ids.indexOf(u.id) >= 0) h += li("k-ug", "📢", esc(u.t), '<span class="k-c k-dd">' + hmT(u.at) + "</span>");   // 닫은 뒤 30분 남김(못 본 학생 대비)
    var C2 = castNow(); if(C2 && A.ids.indexOf(C2.id) >= 0 && (C2.k === "note" || Date.now() - C2.at < 30 * 60000)) h += li("k-cast", "📣", esc(C2.t) + " <small>" + esc(C2.by || "학교") + "</small>", C2.url ? '<span class="k-mq" data-qr="' + esc(C2.url) + '"></span>' : "");   // v2.84 관리자 전체 알림(닫은 뒤)
    L.forEach(function(n){
      var ch = (n.col && n.col.n ? '<span class="k-c k-ok">' + n.col.k + "/" + n.col.n + " 냄</span>" : "");
      if(n.until && n.until > today()){ var dd = dday(n.until); ch += '<span class="k-c' + (dd <= 2 ? " k-dd" : "") + '">' + (dd === 1 ? "내일까지" : "~" + md(n.until) + " · D-" + dd) + "</span>"; }
      h += li(n.pin ? "k-pin" : "", n.pin ? "📌" : '<span style="color:var(--t-accent,#2F6FB5)"><i class=tti data-ic=check></i></span>', esc(n.t), ch);
    });
    if(S && S.duty && S.duty.w === monday(new Date()) && S.duty.nos && S.duty.nos.length) h += li("k-dt", "🙋", "이번 주 주번: " + S.duty.nos.map(function(n){ return +n + "번"; }).join(", "));   // v2.84 번호만
    return '<div class="k-cd k-nt"><h3><i class=tti data-ic=list></i>오늘 알림</h3>' + (h ? "<ul>" + h + "</ul>" : '<div class="k-none">오늘 알림이 아직 없어요</div>') + "</div>";
  }
  /* v2.182 학급 정보: 지금 교시 번호 (조회 0 · 1~7교시 · 종례 8). 쉬는 시간은 다음 교시 기준 */
  function periodNow(N){ return N.cur ? N.cur.n : N.before ? 0 : N.after ? 8 : N.brk && N.next ? N.next.n : -1; }
  function absNow(S, N){
    var A = S && S.abs; if(!A || A.d !== today() || !A.l) return null; var p = periodNow(N); if(p < 0) return [];
    return A.l.filter(function(x){ return x.all || (x.p && x.p.indexOf(p) >= 0); }).map(function(x){ return +x.n; });
  }
  function absCard(S, N){
    var L = absNow(S, N); if(L === null || N.off) return "";
    var lab = N.cur ? N.cur.n + "교시" : N.before ? "조회" : N.after ? "종례" : N.lunch ? "점심시간" : "쉬는 시간";
    var tot = +(S.abs && S.abs.n) || (S.seat && S.seat.s ? S.seat.s.filter(Boolean).length : 0);
    return '<div class="k-cd k-ab"><h3><i class=tti data-ic=group></i>지금 자리에 없는 번호 <b class="k-abc">' + L.length + '명</b><span class="k-sp"></span><span class="k-hm">' + (tot ? "현원 " + (tot - L.length) + " / " + tot + "명 · " : "") + lab + '</span></h3>'
      + (L.length ? '<div class="k-abn">' + L.map(function(n){ return "<b>" + n + "</b>"; }).join("") + "</div>" : '<div class="k-abs">지금은 모두 자리에 있어요</div>')
      + "</div>";
  }
  function seatView(S, N){
    var Z = S && S.seat; if(!Z || !Z.s) return '<div class="k-empty">자리표가 아직 없어요</div>';
    var ab = absNow(S, N) || [];
    return '<div class="k-sf">교탁 · 칠판</div><div class="k-sg" style="grid-template-columns:repeat(' + Z.c + ',1fr);grid-template-rows:repeat(' + Z.r + ',1fr)">'
      + Z.s.map(function(n){ return n ? "<div" + (ab.indexOf(+n) >= 0 ? ' class="k-sx"' : "") + ">" + (+n) + "</div>" : '<div class="k-se"></div>'; }).join("") + "</div>";
  }
  function row2(a, b){ if(!a && !b) return ""; return '<div class="k-r2' + (a && b ? "" : " k-one") + '">' + (a || "") + (b || "") + "</div>"; }
  function events(S){
    var G = [];                                                         // v2.193 같은 행사가 여러 날(기말고사 3일)이면 한 줄로 묶기
    (S && S.ev || []).filter(function(e){ return e.d >= today(); }).forEach(function(e){ var g = G[G.length - 1]; if(g && g.t === e.t && g.k === e.k) g.to = e.d; else G.push({d: e.d, to: e.d, t: e.t, k: e.k}); });
    var L = G.slice(0, 6);
    if(!L.length) return "";
    function dw(s){ var p = s.split("-"); return DOW[new Date(+p[0], p[1] - 1, +p[2]).getDay()]; }
    return '<div class="k-cd k-ev"><h3><i class=tti data-ic=calendar></i>이번 주 행사</h3><ul>' + L.map(function(e){
      var dd = dday(e.d), span = e.to !== e.d ? "~" + (e.to.slice(0, 7) === e.d.slice(0, 7) ? +e.to.slice(8) : md(e.to)) + "(" + dw(e.to) + ")" : "";
      return '<li class="k-' + e.k + (dd === 0 ? " k-today" : "") + '"><b>' + md(e.d) + "(" + dw(e.d) + ")" + span + "</b><span>" + esc(e.t) + "</span><em>" + (dd === 0 ? "오늘" : dd < 0 ? "진행 중" : "D-" + dd) + "</em></li>";
    }).join("") + "</ul></div>";
  }
  function t24(m){ return pad(Math.floor(m / 60)) + ":" + pad(m % 60); }
  function table(S, N){
    var seg = '<span class="k-sp"></span><span class="k-seg"><button type="button" data-v="day" aria-pressed="' + (view === "day") + '">오늘</button><button type="button" data-v="wk" aria-pressed="' + (view === "wk") + '">이번 주</button>' + (S && S.seat ? '<button type="button" data-v="seat" aria-pressed="' + (view === "seat") + '">자리</button>' : "") + '</span>';
    if(view === "seat" && S && S.seat) return '<div class="k-cd k-tt"><h3><i class=tti data-ic=seats></i>자리' + seg + "</h3>" + seatView(S, N) + "</div>";
    if(!S) return '<div class="k-cd k-tt"><h3><i class=tti data-ic=clock></i>시간표' + seg + '</h3><div class="k-empty">아직 시간표가 없어요</div></div>';
    if(view === "wk"){                                                   // 이번 주: 칸마다 과목(크게) + 담당 선생님 이름 전체(작게, 과목 밑)
      var P = periods(S), d = new Date(), W = (S.wk || {})[monday(d)] || {}, w0 = d.getDay();
      var h = '<div class="k-wk"><div></div>' + [1, 2, 3, 4, 5].map(function(i){ return '<div class="k-h' + (i === w0 ? " k-td" : "") + '">' + DOW[i] + "</div>"; }).join("");
      P.forEach(function(p){ h += '<div class="k-pn">' + p.n + "</div>" + [1, 2, 3, 4, 5].map(function(i){ var x = W[i + "-" + p.n];
        return '<div class="k-x' + (i === w0 ? " k-td" : "") + (x && x.c ? " k-c" : "") + (x && moveOf(S, x.s) ? " k-mv" : "") + '">' + (x ? "<b>" + esc(x.s) + "</b>" + (x.t ? "<small>" + esc(x.t) + "</small>" : "") : "") + "</div>"; }).join(""); });
      return '<div class="k-cd k-tt"><h3><i class=tti data-ic=clock></i>시간표' + seg + "</h3>" + h + "</div></div>";
    }
    var L = daySlots(S), m = new Date().getHours() * 60 + new Date().getMinutes(), rows = "", prevE = null;
    if(!L.length) return '<div class="k-cd k-tt"><h3><i class=tti data-ic=clock></i>시간표' + seg + '</h3><div class="k-empty">오늘은 수업이 없어요</div></div>';
    L.forEach(function(p){
      if(prevE != null && p.s - prevE >= 30) rows += '<div class="k-lu"><i class=tti data-ic=meal></i>점심시간 ' + t24(prevE) + " – " + t24(p.s) + "</div>";
      prevE = p.e;
      var now = N.cur && N.cur.n === p.n;
      rows += '<div class="k-r' + (now ? " k-now" : m >= p.e ? " k-past" : "") + '"><span class="k-n">' + p.n + '</span><span class="k-s">' + (p.subj ? esc(p.subj) : "—") + "</span>" + (p.who ? '<span class="k-w">' + esc(teacher(p.who, true)) + "</span>" : "")
        + (p.chg ? '<span class="k-tg k-c">교체</span>' : moveOf(S, p.subj) && m < p.e ? '<span class="k-tg k-m">' + esc(moveOf(S, p.subj)) + "</span>" : "") + '<span class="k-tm">' + esc(p.t) + "</span></div>";
    });
    return '<div class="k-cd k-tt"><h3><i class=tti data-ic=clock></i>시간표' + seg + '</h3><div class="k-rows">' + rows + "</div></div>";
  }
  var mealBusy = false;
  function meal(S, ph){
    var M = J(LS(MK)), t = today();
    if(S && S.neis && (!M || M.d !== t) && !mealBusy && !offline) loadMeal(S.neis, t);
    var L = M && M.d === t ? M.L : null;
    var lgb = lgBlock();
    return '<div class="k-cd k-ml' + (ph === "lunch" ? " k-hl" : "") + (lgb ? " k-hasl" : "") + '"><h3><i class=tti data-ic=meal></i>오늘 급식</h3><div class="k-mm">' + (L ? (L.length ? L.map(function(x){ return "<span>" + esc(x) + "</span>"; }).join("") : '<span class="k-empty">오늘은 급식이 없어요</span>') : '<span class="k-empty">' + (S && S.neis ? "불러오는 중…" : "급식 정보가 없어요") + "</span>") + '</div>' + lgb + '<div class="k-mf">나이스 급식 정보 · 매일 아침 저절로</div></div>';
  }
  /* ---------- v2.180 🍚 급식 순서·급식소 상황 (급식 지도) — 메뉴는 위, 순서는 아래 · 우리 반 앞쪽만 ---------- */
  var lgLoad = false, lgVer = (function(){ var R = J(LS(LK)); return R && +R.ver || 0; })();
  function lgState(){
    var R = PV ? PV.lg : J(LS(LK)); if(!R || !R.cfg || !R.day || !R.cfg.on) return null;
    var c = cred() || {}, g = Math.floor((+c.cls || 0) / 100), cl = (+c.cls || 0) % 100;
    if(!window.TT_LUNCH){ if(!lgLoad){ lgLoad = true; needJs("shared/lunch.js", function(){ return !!window.TT_LUNCH; }, function(){ if(root) render(); }); } return null; }
    if(!g || !cl) return null;
    var day = R.day.d === today() ? R.day : {d: today(), en: {}, out: {}, t: 0};
    return TT_LUNCH.where(R.cfg, day, g, cl, new Date(), Date.now());
  }
  function lgChips(w, n){ return '<div class="k-lc">' + w.near.slice(-n).map(function(x){ return "<span class=\"" + x.st + "\">" + (x.st === "me" ? "우리 " : "") + x.c + "반</span>"; }).join("") + "</div>"; }
  function lgBlock(){
    var w = lgState(); if(!w || !w.on) return "";
    var mm = new Date(); mm = mm.getHours() * 60 + mm.getMinutes();
    var head = "급식 순서 · " + w.g + "학년" + (w.at ? " · 우리 반 " + w.at + "쯤" : ""), t;
    if(w.ph === "wait") t = (w.prevG ? "<em>" + w.prevG.g + "학년</em>이 급식 중이에요 (" + w.prevG.en + "/" + w.prevG.n + "반)" : "앞 학년 급식 중") + "<br>우리 반은 <em>" + w.pos + "번째</em>";
    else if(w.ph === "in") t = "우리 반은 <em>급식소에 들어갔어요</em>";
    else if(w.ph === "out") t = "<em>내려갔어요</em> · 급식소로 출발!";
    else if(w.ph === "go") t = "<em>우리 반 차례예요!</em> 줄 서서 내려가요";
    else t = "우리 반은 <em>" + w.pos + "번째</em> · 앞에 <em>" + w.left + "반</em> 남았어요";
    return '<div class="k-lg"><div class="k-lh">' + head + '</div><div class="k-ll">' + t + "</div>" + (w.ph === "in" || w.ph === "out" ? "" : lgChips(w, 5)) + (w.msg ? '<div class="k-lm"><i class=tti data-ic=megaphone></i>' + esc(w.msg) + "</div>" : "") + "</div>";
  }
  /* 큰 알림: 앞 2반 남음(노랑) → 우리 반 차례(주황) → 내려보냄(초록 45초). 선생님 긴급 전달·시험·끄기·QR이 있으면 양보 */
  function lgPaint(){
    if(!lgEl) return;
    var w = lgState(), hide = !w || !w.on || !w.big || root.hidden || mdNow() || (ug && !ug.hidden) || (qEl && !qEl.hidden);
    if(hide){ if(!lgEl.hidden) lgEl.hidden = true; if(!w || w.ph === "in" || w.ph === "ready" || w.ph === "wait") lgSeen = ""; return; }
    var key = today() + w.ph + (w.ph === "soon" ? w.left : "");
    if(lgEl.dataset.k !== key){
      lgEl.dataset.k = key; lgEl.className = "crm-lg" + (w.ph === "go" ? " go" : w.ph === "out" ? " out" : "");
      var front = w.near.filter(function(x){ return x.st !== "in"; }), who = w.g + "학년 " + w.c + "반";
      lgEl.innerHTML = w.ph === "soon" ? '<div class="lt"><i class=tti data-ic=meal></i>급식 순서 · ' + who + " · " + w.pos + '번째</div><div class="lb">앞에 ' + w.left + '반 남았어요</div><div class="ls">줄 설 준비를 해요!</div><div class="lc">' + front.map(function(x){ return "<span class=\"" + (x.st === "me" ? "me" : "") + "\">" + (x.st === "me" ? "우리 " : "") + x.c + "반</span>"; }).join("") + '</div>'
        : w.ph === "go" ? '<div class="lt"><i class=tti data-ic=meal></i>' + who + '</div><div class="lb">우리 반 차례예요!</div><div class="ls">조용히 줄을 서요 · 선생님 신호를 기다려요</div>'
        : '<div class="lt"><i class=tti data-ic=meal></i>' + who + '</div><div class="lb">출발! 🚶</div><div class="ls">줄 맞춰 조용히 급식소로 가요</div>';
      if(lgSeen !== key){ lgSeen = key; if(!(snap() && snap().mute) && !opt.preview) beep(w.ph === "soon"); }
    }
    if(lgEl.hidden) lgEl.hidden = false;
  }
  function gotLg(x){ if(!x) return; LSset(LK, JSON.stringify({ver: x.ver, cfg: x.cfg || null, day: x.day || null})); lgVer = x.ver; render(); lgPaint(); }
  /* ---------- v2.253 학년부 전달 (PLAN_학년부전달) ----------
     조회(첫 수업 30분 전 ~ 첫 수업)·종례(마지막 수업 뒤 30분)에만 전용 한 장으로 앞에 뜸. 담임이 쌤 노트에서 [전했어요]를 모두 누르거나 [작게 접기]를 누르면 접힘.
     '급함'은 보낸 뒤 20분 동안 바로 뜸. 그 밖의 시간에는 위쪽 '학년부 전달' 단추로만 다시 봄(1분 뒤 저절로 접힘). '담임에게만' 글은 서버가 여기로 보내지 않음 */
  var gnLoad = false, gnTick = 0, gnFixed = null;
  function gnData(){ if(gnFixed) return gnFixed; var R = J(LS(GK)); return R && R.d === today() ? R : null; }
  function gnG(){ return Math.floor((+(cred() || {}).cls || 0) / 100); }
  function gnArg(){ var R = gnData(); return gnG() ? {ver: R && +R.ver || 0, d: R && R.d || "", g: gnG()} : null; }
  function gnNeed(){ if(window.TT_GNOTE) return true; if(!gnLoad){ gnLoad = true; needJs("shared/gnote.js", function(){ return !!window.TT_GNOTE; }, function(){ gnKey = ""; if(root){ render(); gnPaint(); } }); } return false; }
  function gnList(w){ var R = gnData(), c = +(cred() || {}).cls || 0; return R && R.items && R.items.length && c && gnNeed() ? TT_GNOTE.pick(R, {cls: c, day: today(), w: w}).filter(function(x){ return x.to !== "t"; }) : []; }
  function gnDone(x){ return !!TT_GNOTE.ackOf(gnData(), today(), x.id, +(cred() || {}).cls || 0)[0]; }
  function gnSlot(){ var N = nowInfo(snap()), d = new Date(), m = d.getHours() * 60 + d.getMinutes(); if(N.off) return ""; return N.before && m >= N.firstS - 30 ? "hr" : N.after && m < N.lastE + 30 ? "end" : ""; }
  function gnBtn(){ var L = gnList(""); return L.length ? '<button type="button" class="k-gnb"><i class=tti data-ic=megaphone></i>학년부 전달 ' + L.length + "</button>" : ""; }
  function gnSig(L){ return today() + "|" + L.map(function(x){ return x.id + (x.ed || ""); }).join(","); }
  function gnFolded(sig){ return (J(LS(GX)) || []).indexOf(sig) >= 0; }
  function gnFold(sig){ LSset(GX, JSON.stringify((J(LS(GX)) || []).concat([sig]).slice(-12))); gnOpen = 0; gnPaint(); }
  function gnHide(){ if(gnEl && !gnEl.hidden){ gnEl.hidden = true; gnEl.innerHTML = ""; } gnKey = ""; }
  function gnPaint(){
    if(!gnEl || !root) return;
    if(root.hidden || mdNow() || (ug && !ug.hidden) || (qEl && !qEl.hidden) || (lgEl && !lgEl.hidden) || !gnList("").length) return gnHide();
    var all = gnList(""), hot = all.filter(function(x){ return x.hot && !gnDone(x) && Date.now() - (x.ed || x.at) < 20 * 60000; }), slot = gnSlot(), L = [], w = slot, isHot = false, sig;
    if(hot.length && !gnFolded("hot|" + gnSig(hot))){ L = hot; isHot = true; sig = "hot|" + gnSig(hot); }
    else if(gnOpen && Date.now() - gnOpen < 60000){ var d = new Date(); w = slot || (nowInfo(snap()).before || d.getHours() < 12 ? "hr" : "end"); L = gnList(w); if(!L.length){ w = w === "hr" ? "end" : "hr"; L = gnList(w); } sig = "open"; }
    else if(slot){ L = gnList(slot); sig = slot + "|" + gnSig(L); if(!L.length || L.every(gnDone) || gnFolded(sig)) L = []; }
    if(!L.length) return gnHide();
    var key = sig + w + L.map(function(x){ return gnDone(x) ? 1 : 0; }).join("") + window.innerWidth + "x" + window.innerHeight;
    var auto = gnPgs > 1 && Date.now() - gnAt > 20000;                  // 여러 쪽이면 20초마다 저절로 넘김
    if(auto && gnKey === key){ gnPg = (gnPg + 1) % gnPgs; gnKey = ""; }
    if(gnKey === key) return;
    if(gnKey && gnKey.split("|")[0] !== key.split("|")[0] || gnEl.hidden) gnPg = 0;
    gnKey = key; gnAt = Date.now(); gnEl.hidden = false;
    gnPgs = TT_GNOTE.paint(gnEl, {L: L, slot: w, day: today(), lab: (cred() || {}).label || "", hot: isHot, page: gnPg, done: gnDone, onPage: function(n){ gnPg = n; gnKey = ""; if(gnOpen) gnOpen = Date.now(); gnPaint(); }, onFold: function(){ if(sig === "open"){ gnOpen = 0; if(slot){ return gnFold(slot + "|" + gnSig(gnList(slot))); } return gnPaint(); } gnFold(sig); }});
    if(gnBeep !== sig && sig !== "open"){ gnBeep = sig; if(!(snap() && snap().mute) && !opt.preview) beep(!isHot); }
  }
  var gnPgs = 0;
  function gotGn(x){ if(!x || !x.items) return; LSset(GK, JSON.stringify({ver: x.ver, d: x.d, items: x.items, ack: x.ack || {}})); render(); gnPaint(); }
  function lgWindow(){ var d = new Date(), m = d.getHours() * 60 + d.getMinutes(); return d.getDay() > 0 && d.getDay() < 6 && m >= 11 * 60 && m < 14 * 60 + 30; }
  function loadMeal(N, t){
    mealBusy = true;
    var u = "https://open.neis.go.kr/hub/mealServiceDietInfo?Type=json&pIndex=1&pSize=5" + (N.key ? "&KEY=" + encodeURIComponent(N.key) : "") + "&ATPT_OFCDC_SC_CODE=" + encodeURIComponent(N.a) + "&SD_SCHUL_CODE=" + encodeURIComponent(N.s) + "&MLSV_YMD=" + t.replace(/-/g, "");
    fetch(u).then(function(r){ return r.json(); }).then(function(j){
      var a = j && j.mealServiceDietInfo, row = a && a[1] && a[1].row || [], x = row.filter(function(r){ return r.MMEAL_SC_NM === "중식"; })[0] || row[0];
      var L = x ? String(x.DDISH_NM || "").split(/<br\s*\/?>/i).map(function(s){ return s.replace(/\s*\([\d.\s]+\)/g, "").replace(/[\d.]+$/, "").trim(); }).filter(Boolean) : [];
      LSset(MK, JSON.stringify({d: t, L: L})); mealBusy = false; render();
    }).catch(function(){ setTimeout(function(){ mealBusy = false; }, 10 * 60000); });
  }

  /* ---------- v2.83 게시판 [A4 보기 | 목록] ---------- */
  function schPosts(){
    if(PV) return PV.sch || [];
    var H = J(LS(HK)), c = cred() || {}, g = Math.floor((+c.cls || 0) / 100);
    return (H && Array.isArray(H.list) ? H.list : []).filter(function(p){ return !p.g || !g || +p.g === g; });
  }
  function postsNow(S, ph){
    var t = today(), L = [];
    (S && S.posts || []).forEach(function(p){ if(p.k === "link" && !okLink(p.url)) return; var lk = p.k === "link"; L.push({src: "cb", id: p.id, t: p.t, n: lk ? 1 : +p.n || 1, pin: !!p.pin, until: p.until, slot: p.slot || "always", url: lk ? p.url : ""}); });
    schPosts().forEach(function(p){ L.push({src: "sch", id: p.id, t: p.t, n: +p.n || 1, pin: false, until: p.until, from: p.from, slot: p.slot || "always"}); });
    L = L.filter(function(p){ return p.id && (p.until || "9999") >= t && (!p.from || p.from <= t); });
    var pin = L.filter(function(p){ return p.pin; })[0];
    function rank(p){ return p.slot === ph ? 0 : p.slot === "always" ? 1 : 2; }
    var seq = pin ? [pin] : L.slice().sort(function(a, b){ return rank(a) - rank(b) || (a.src === b.src ? 0 : a.src === "cb" ? -1 : 1); });
    if(bPick && bPick.until > Date.now()){ var pk = L.filter(function(p){ return p.src + "/" + p.id === bPick.k; })[0]; if(pk) seq = [pk]; else bPick = null; }
    else if(bPick){ bPick = null; bIdx = 0; }
    if(ph !== bPh){ bPh = ph; if(!bPick) bIdx = 0; }                    // 시간대가 바뀌면 그 시간대 게시물부터
    var pages = []; seq.forEach(function(p){ for(var i = 0; i < Math.min(p.n, 10); i++) pages.push({p: p, pg: i}); });
    return {all: L, seq: seq, pages: pages, pin: !!pin};
  }
  var curA4 = null, curP = null;
  /* v2.229 🔗 링크 게시물: 쪽 그림 없이 제목·QR·짧은 주소로 A4 한 장 (https 주소만) */
  function okLink(u){ return typeof u === "string" && u.length <= 500 && /^https:\/\/[^\s"'<>\\]+$/i.test(u); }
  function shortLink(u){ var x = String(u).replace(/^https:\/\//i, "").replace(/\/index\.html?(?=$|[?#])/i, "/").replace(/\/(?=$|[?#])/, ""); return x.length > 52 ? x.slice(0, 50) + "…" : x; }
  function linkPage(p){ return '<div class="k-pg4 k-lk"><div class="k-ph"><b>' + esc(p.t) + '</b><span>휴대폰 카메라로 QR을 찍어 열어요</span></div><div class="k-lkq" data-qr="' + esc(p.url) + '"></div><div class="k-lku">' + esc(shortLink(p.url)) + '</div><div class="k-lkh"><i class=tti data-ic=link></i>칠판에서는 아래 [열기]를 눌러요</div></div>'; }
  /* v2.85 게시물이 하나도 없을 때: 교시 시각(학기초 세팅)으로 '일과 운영 시간표' A4 한 장을 저절로 — 게시판 칸은 늘 보임 */
  function autoPage(S, N){
    var P = S ? periods(S) : [], rows = "", prevE = null;
    if(!P.length) return '<div class="k-a4" style="cursor:default"><div class="k-ld"><i class=tti data-ic=pin></i>게시물이 아직 없어요<br><small style="font-weight:500">담임 선생님이 쌤 노트에서 PDF를 올리면<br>여기에 A4 한 장으로 크게 보여요</small></div></div>';
    P.forEach(function(p){
      var e = p.s + LEN;
      if(prevE != null && p.s - prevE >= 30) rows += '<div class="k-pr k-lu"><b>점심시간</b><span>' + t24(prevE) + " – " + t24(p.s) + "</span></div>";
      rows += '<div class="k-pr' + (N && N.cur && N.cur.n === p.n ? " k-on" : "") + '"><b>' + p.n + "교시</b><span>" + t24(p.s) + " – " + t24(e) + "</span></div>";
      prevE = e;
    });
    return '<div class="k-a4" style="cursor:default"><div class="k-pg4"><div class="k-ph"><b>일과 운영 시간표</b><span>' + esc(S && S.school || "") + " · 수업 " + LEN + "분</span></div>" + rows + '<div class="k-pf">쌤 노트 교시 시각으로 저절로 만든 쪽</div></div></div>';
  }
  /* ---------- v2.230 🎒 학생 프로그램 (v2.232부터 게시판 목록의 줄) ----------
     목록은 shared/stuprogs.js(쌤 노트 저장소의 공개 주소만) — 학생 프로그램 화면·같은 목록이라, 거기에 한 줄 더하면 칠판 목록에도 저절로.
     반 열쇠·묶음과 상관없이 그리므로 게시물이 없어도 늘 보임. 학생 정보는 들어가지 않음. */
  var spPick = null, spTry = 0;
  function spList(){
    if(!window.TT_STUPROGS){ if(Date.now() - spTry > 60000){ spTry = Date.now(); needJs("shared/stuprogs.js", function(){ return !!window.TT_STUPROGS; }, function(){ if(window.TT_STUPROGS) render(); }); } return []; }
    return TT_STUPROGS.filter(function(x){ return x && x.p && x.board !== false; });
  }
  function spUrl(x){ try{ var u = new URL(BASE + x.p, location.href).href; return okLink(u) ? u : ""; }catch(e){ return ""; } }
  function spNow(){
    if(spPick && spPick.until <= Date.now()){ spPick = null; bView = "list"; }
    var x = spPick && spList().filter(function(y){ return y.id === spPick.id; })[0];
    if(spPick && !(x && spUrl(x))) spPick = null;
    return spPick ? x : null;
  }
  /* 게시판 [목록]의 학생 프로그램 줄 — QR 그림은 누르기 전에는 띄우지 않음(눈부심 방지) */
  function spItems(){
    var L = spList().filter(spUrl); if(!L.length) return "";
    return '<li style="cursor:default;background:none;border:0;padding:6px 4px 0;font-size:15px;color:var(--t-sub,#5B6370)"><i class=tti data-ic=suitcase></i>학생 프로그램 · 누르면 QR이 크게 떠요</li>' + L.map(function(x){
      return '<li data-spg="' + esc(x.id) + '"><b>' + esc(x.ic + " " + x.n) + '</b><small>휴대폰 QR</small><em>학생 프로그램</em></li>';
    }).join("");
  }
  function spBig(x, seg){
    var u = spUrl(x); curA4 = null; curP = null;
    return '<div class="k-cd k-bdc"><h3><i class=tti data-ic=pin></i>게시판' + seg + '</h3><div class="k-a4" title="누르면 목록으로">' + linkPage({t: x.ic + " " + x.n, url: u}) + "</div>"
      + '<div class="k-bf"><button type="button" class="k-lko" data-lk="' + esc(u) + '"><i class=tti data-ic=link></i>열기</button><b><i class=tti data-ic=suitcase></i>' + esc(x.n) + '</b><span class="k-sp"></span><span>학생 프로그램 · 1분 뒤 목록으로</span></div></div>';
  }
  function board(B, S, N){
    var sp = spNow();
    if(sp) return spBig(sp, '<span class="k-sp"></span><span class="k-hm">학생 프로그램</span>');
    var seg = '<span class="k-sp"></span><span class="k-seg"><button type="button" data-b="a4" aria-pressed="' + (bView === "a4") + '">A4 보기</button><button type="button" data-b="list" aria-pressed="' + (bView === "list") + '">목록</button></span>';
    if(!B.all.length){
      if(bView === "list") return '<div class="k-cd k-bdc"><h3><i class=tti data-ic=pin></i>게시판' + seg + '</h3><ul class="k-pl">' + spItems() + '</ul></div>';
      return '<div class="k-cd k-bdc"><h3><i class=tti data-ic=pin></i>게시판' + seg + '</h3>' + autoPage(S, N) + '<div class="k-bf"><span>게시물이 없을 때 보여 주는 쪽</span><span class="k-sp"></span><span>학생 프로그램은 [목록]에서</span></div></div>';
    }
    if(bView === "list"){
      return '<div class="k-cd k-bdc"><h3><i class=tti data-ic=pin></i>게시판' + seg + '</h3><ul class="k-pl">' + B.all.map(function(p){
        return '<li data-pid="' + esc(p.id) + '" data-src="' + p.src + '" class="' + (p.pin ? "k-pn" : "") + '">' + (p.pin ? "📌" : p.url ? "🔗" : "📄") + "<b>" + esc(p.t) + "</b><small>" + (p.n > 1 ? p.n + "쪽 · " : "") + (p.until ? "~" + md(p.until) : "") + "</small><em>" + (p.src === "sch" ? "학교 공통" : "우리 반") + "</em></li>";
      }).join("") + spItems() + "</ul></div>";
    }
    var P = B.pages, n = P.length, k = n ? ((bIdx % n) + n) % n : 0, cur = P[k], nxt = n > 1 ? P[(k + 1) % n] : null;
    curA4 = cur ? cur.p.src + "/" + cur.p.id + "/" + cur.pg : null; curP = cur ? cur.p : null;
    var foot = cur ? (cur.p.url ? '<button type="button" class="k-lko" data-lk="' + esc(cur.p.url) + '"><i class=tti data-ic=link></i>열기</button>' : "") + "<b>" + (cur.p.pin ? "" : "") + esc(cur.p.t) + "</b>" + (cur.p.n > 1 ? "<span>" + (cur.pg + 1) + "/" + cur.p.n + "쪽</span>" : "") + '<span class="k-sp"></span>'
      + (B.pin ? "<span>고정</span>" : B.seq.length > 1 ? "<span>" + (B.seq.indexOf(cur.p) + 1) + "/" + B.seq.length + (nxt && nxt.p !== cur.p ? " · 다음: " + esc(nxt.p.t) : "") + " · 20초마다</span>" : "") : "";
    return '<div class="k-cd k-bdc"><h3><i class=tti data-ic=pin></i>게시판' + seg + '</h3><div class="k-a4" title="누르면 다음 장"><div class="k-ld">게시물을 불러오는 중…</div></div><div class="k-bf">' + foot + "</div></div>";
  }
  /* 쪽 그림: 메모리(그림 요소) → 이 기기 캐시 → 업무판 순서로. 그림 요소를 다시 붙여 깜빡임 없이 */
  var IMGEL = {}, wantQ = [], wanting = false, failAt = {}, inFlight = "";
  function paintA4(){
    var a = root && root.querySelector(".k-a4"); if(!a || !curA4) return;
    if(curP && curP.url){                                                  // 링크 게시물: 이 기기에서 바로 그림
      a.innerHTML = linkPage(curP); var q = a.querySelector("[data-qr]");
      if(window.TTQR) q.innerHTML = qrMemo[curP.url] || (qrMemo[curP.url] = TTQR.svg(curP.url, {size: 200})); else paintQR();
    }
    var im = curP && curP.url ? null : IMGEL[curA4];
    if(im){ a.textContent = ""; a.appendChild(im); }
    else if(!(curP && curP.url)) want(curA4, true);
    var B = postsNow(snap(), bPh); B.pages.forEach(function(x){ if(!x.p.url) want(x.p.src + "/" + x.p.id + "/" + x.pg); });   // 나머지 쪽도 미리
  }
  function cacheOpen(){ try{ return window.caches ? caches.open(CACHE) : Promise.reject(); }catch(e){ return Promise.reject(e); } }
  function cacheUrl(k){ return new URL(BASE + "__ttcb/" + k, location.href).href; }
  function want(k, first){
    if(IMGEL[k] || k === inFlight || wantQ.indexOf(k) >= 0 || (failAt[k] && Date.now() - failAt[k] < 5 * 60000)) return;
    if(first) wantQ.unshift(k); else wantQ.push(k);
    pump();
  }
  function pump(){
    if(wanting || !wantQ.length) return; wanting = true;
    var k = inFlight = wantQ.shift(), p = k.split("/");
    function got(text){
      wanting = false; inFlight = "";
      if(text && /^data:image\//.test(text)){ var im = new Image(); im.alt = "게시물"; im.decoding = "async"; im.src = text; IMGEL[k] = im; if(k === curA4) render(); }
      else failAt[k] = Date.now();
      pump();
    }
    if(PV){ (PV.getImg ? Promise.resolve(PV.getImg(p[0], p[1], +p[2])) : Promise.resolve("")).then(function(t){ wanting = false; if(t){ var im = new Image(); im.src = t; IMGEL[k] = im; if(k === curA4) PV.redraw(); } else failAt[k] = Date.now(); inFlight = ""; pump(); }, function(){ wanting = false; inFlight = ""; pump(); }); return; }
    cacheOpen().then(function(c){ return c.match(cacheUrl(k)).then(function(r){ return r ? r.text() : null; }); }).catch(function(){ return null; }).then(function(t){
      if(t) return got(t);
      var c = cred(); if(!c){ wanting = false; inFlight = ""; return; }
      V().then(function(Vt){ return p[0] === "sch" ? Vt.schFileGet(p[1], +p[2]) : Vt.cbFileGet(c, p[1], +p[2]); }).then(function(x){
        if(x && x.text){ cacheOpen().then(function(cc){ cc.put(cacheUrl(k), new Response(x.text)); }).catch(function(){}); }
        got(x && x.text);
      }).catch(function(){ got(""); });
    });
  }
  function tidyPosts(){                                                  // 게시 목록에서 빠진 쪽 그림은 이 기기에서도 지움
    var B = postsNow(snap(), bPh), keep = {};
    B.all.forEach(function(p){ for(var i = 0; i < p.n; i++) keep[p.src + "/" + p.id + "/" + i] = 1; });
    Object.keys(IMGEL).forEach(function(k){ if(!keep[k]) delete IMGEL[k]; });
    cacheOpen().then(function(c){ return c.keys().then(function(ks){ ks.forEach(function(r){ var k = decodeURIComponent(r.url.split("/__ttcb/")[1] || ""); if(!keep[k]) c.delete(r); }); }); }).catch(function(){});
  }
  function pullSch(){
    return V().then(function(Vt){ return Vt.schList(); }).then(function(x){
      if(!x || x.error) return;                                          // 업무판에 게시판 기능이 없으면 조용히
      var t = today(), L = (x.list || []).filter(function(p){ return p && p.id && (p.until || "9999") >= t; }).slice(0, 20)
        .map(function(p){ return {id: String(p.id), t: String(p.t || "").slice(0, 30), n: +p.n || 1, until: p.until || "", from: p.from || "", slot: p.slot || "always", g: +p.g || 0}; });
      var old = LS(HK), nw = JSON.stringify({at: Date.now(), list: L});
      LSset(HK, nw); if(!old || JSON.parse(old).list.length !== L.length || old.slice(old.indexOf("list")) !== nw.slice(nw.indexOf("list"))) render();
    }).catch(function(){});
  }

  /* ---------- v2.84 🧩 오늘의 한 문제 (공부 Gym 문제 은행) ----------
     요일마다 영역 돌림: 월 국어 · 화 수학 · 수 영어 · 목 과학 · 금 사회/한국사(주마다 번갈아). 같은 영역 안에서는 주마다 다음 문제.
     문제·보기만 shared/cq.js 에서, 정답·해설(shared/cqa.js)은 마지막 수업이 끝난 뒤(또는 담임이 [정답 공개]를 누른 뒤)에만 받습니다.
     QR → 학생 휴대폰 공부 Gym에서 그 문제로 · 참여 수만 '우리 반 오늘 n명 도전!' (이름·점수 없음) */
  var DQR = {kor: "국어", math: "수학", eng: "영어", sci: "과학", soc: "사회", his: "한국사"}, cqWait = false, cqaWait = false, dqCode = "", dqCnt = {d: "", n: -1, at: 0}, rvDay = "";
  function needJs(src, ok, cb){ if(ok()) return cb && cb(); var x = document.createElement("script"); x.src = BASE + src + "?v=" + ((window.TT && TT.VERSION) || ""); x.onload = function(){ if(cb) cb(); }; x.onerror = function(){}; document.head.appendChild(x); }
  function dqPick(S){
    var d = new Date(), w = d.getDay(); if(w < 1 || w > 5) return null;
    var D = S && S.dq || {}; if(D.off) return null;
    if(D.own && D.own.d === today() && D.own.q) return {own: true, room: "", q: D.own.q, ask: D.own.ask || "", c: D.own.c || [], a: D.own.a, e: D.own.e || ""};
    if(!window.TT_CQ){ if(!cqWait){ cqWait = true; needJs("shared/cq.js", function(){ return !!window.TT_CQ; }, function(){ if(root) render(); }); } return {wait: true}; }
    var wk = Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5 + 3) / 7);
    var room = ["", "kor", "math", "eng", "sci", wk % 2 ? "his" : "soc"][w], L = TT_CQ[room] || TT_CQ.soc || []; if(!L.length) return null;
    var x = L[((wk + (+D.skip || 0)) % L.length + L.length) % L.length];
    return {room: room, id: x[0], q: x[1], ask: x[2], c: x[3]};
  }
  function revealed(S, N, m){ return rvDay === today() || (N && N.lastE != null && m >= N.lastE) || !!(S && S.dq && S.dq.rv === today()); }
  function uline(t){ return esc(t).replace(/\[([^\]]{1,40})\]/g, "<u>$1</u>"); }
  function dqCard(S, N, m){
    if(!S || N.off) return "";
    var P = dqPick(S); if(!P) return "";
    if(P.wait) return '<div class="k-cd k-dq"><div class="k-dqb"><h3><i class=tti data-ic=game></i>오늘의 한 문제</h3><div class="k-empty">불러오는 중…</div></div></div>';
    var rv = revealed(S, N, m), ans = null;
    if(rv){ if(P.own) ans = {a: +P.a, e: P.e}; else if(window.TT_CQA){ var z = TT_CQA[P.id]; if(z) ans = {a: z[0], e: z[1]}; } else if(!cqaWait){ cqaWait = true; needJs("shared/cqa.js", function(){ return !!window.TT_CQA; }, function(){ if(root) render(); }); } }
    var cnt = dqCnt.d === today() && dqCnt.n > 0 ? '<span class="k-cnt">우리 반 오늘 ' + dqCnt.n + "명 도전!</span>" : "";
    var url = P.own || !dqCode ? "" : new URL(BASE + "apps/gym/?dq=" + encodeURIComponent(P.id) + "&dc=" + dqCode, location.href).href;
    return '<div class="k-cd k-dq"><div class="k-dqb"><h3><i class=tti data-ic=game></i>오늘의 한 문제</h3>'
      + '<div class="k-q">' + uline(P.q) + (P.ask ? ' <span class="k-ask">' + esc(P.ask) + "</span>" : "") + "</div>"
      + (P.c.length ? "<ol>" + P.c.map(function(c, i){ return '<li class="' + (ans && ans.a === i ? "k-ok" : "") + '"><b>' + "①②③④⑤⑥"[i] + "</b>" + esc(c) + "</li>"; }).join("") + "</ol>" : "")
      + (ans ? '<div class="k-ex"><i class=tti data-ic=check></i>' + (ans.a >= 0 ? "정답 " + "①②③④⑤⑥"[ans.a] + (ans.e ? " · " : "") : "") + (ans.e ? esc(ans.e) : ans.a >= 0 ? "" : "함께 풀어 봐요") + "</div>" : '<div class="k-ft">' + (P.own ? "선생님 문제" : DQR[P.room]) + " · 종례 때 정답 공개" + cnt + "</div>") + "</div>"
      + (url && !rv ? '<div class="k-qr"><span data-qr="' + esc(url) + '"></span>휴대폰으로 풀기<br>(공부 Gym)</div>' : rv && cnt ? '<div class="k-qr">' + cnt + "</div>" : "") + "</div>";
  }
  /* QR 그리기 (data-qr 자리) — shared/qr.js 는 처음 한 번만 */
  var qrMemo = {};
  function paintQR(){
    var els = root ? root.querySelectorAll("[data-qr]") : []; if(!els.length) return;
    if(!window.TTQR){ needJs("shared/qr.js", function(){ return !!window.TTQR; }, function(){ if(window.TTQR) paintQR(); }); return; }
    Array.prototype.forEach.call(els, function(el){ var u = el.getAttribute("data-qr"); el.innerHTML = qrMemo[u] || (qrMemo[u] = TTQR.svg(u, {size: 200})); });
  }
  /* 반 도전 수: 공부 Gym '반 함께 운동'과 같은 길(반 코드 = 반 칠판 칸 ID의 해시, 이름 없음) */
  function dqCodeMake(){
    var c = cred(); if(!c || dqCode || !window.crypto || !crypto.subtle) return;
    crypto.subtle.digest("SHA-256", new TextEncoder().encode("ttdq|" + c.id)).then(function(b){ dqCode = "dq-" + Array.prototype.map.call(new Uint8Array(b).slice(0, 5), function(x){ return ("0" + x.toString(16)).slice(-2); }).join(""); if(root) render(); }).catch(function(){});
  }
  function dqCount(){
    if(!dqCode || opt.preview || offline || (dqCnt.d === today() && Date.now() - dqCnt.at < 10 * 60000)) return;
    dqCnt = {d: today(), n: dqCnt.d === today() ? dqCnt.n : -1, at: Date.now()};
    needJs("apps/gym/feedback.js", function(){ return !!window.GYM_FEEDBACK; }, function(){
      var u = window.GYM_FEEDBACK && GYM_FEEDBACK.url; if(!u) return;
      fetch(u + (u.indexOf("?") < 0 ? "?" : "&") + "cls=" + encodeURIComponent(dqCode) + "&d=" + today()).then(function(r){ return r.json(); }).then(function(j){ if(j && j.cls === dqCode && typeof j.n === "number" && j.n !== dqCnt.n){ dqCnt.n = j.n; render(); } }).catch(function(){});
    });
  }

  /* ---------- v2.84 📢 관리자 전체 알림 (긴급 전달 | 공지 QR) ---------- */
  function castNow(){
    var R = J(LS(RK)), o = R && R.obj, c = cred() || {}, cls = +c.cls || 0, g = Math.floor(cls / 100);
    if(!o || !o.id || !o.t) return null;
    if((o.until || 0) < Date.now() || (o.d && o.d !== today() && o.k !== "note")) return null;
    var T = o.tgt || {}; if(!(T.all || (T.g && T.g.indexOf(g) >= 0) || (T.cls && T.cls.indexOf(cls) >= 0))) return null;
    return o;
  }
  function gotCast(x){ if(!x) return; LSset(RK, JSON.stringify({ver: x.ver, obj: x.obj || null})); castVer = x.ver; bigNext(); render(); }
  var castVer = (function(){ var R = J(LS(RK)); return R && +R.ver || 0; })();

  /* ---------- v2.84 🌙 화면 끄기 · ⏱️ 시험 모드 (담임 리모컨 · 교실 칠판) ---------- */
  var mdEl = null;
  function mdNow(){ var M = J(LS(DK)); return M && M.k && M.until > Date.now() ? M : null; }
  function mdPaint(){
    var M = mdNow(); if(!root) return;
    if(!mdEl){ mdEl = document.createElement("div"); mdEl.className = "crm-md"; mdEl.hidden = true; host().appendChild(mdEl);
      mdEl.addEventListener("click", function(e){ if(e.target.closest(".in")){ mdEl.hidden = true; teacherIn(); } }); }
    if(root.hidden){ mdEl.hidden = true; return; }                     // 선생님 수업 화면이 열려 있을 때는 덮지 않음
    if(!M){ mdEl.hidden = true; return; }
    mdEl.hidden = false; mdEl.className = "crm-md " + M.k;
    var inB = '<button type="button" class="in" style="position:fixed;right:1.4vw;top:1.4vh;font:inherit;font-size:13px;border:1px solid rgba(128,128,128,.4);background:transparent;color:inherit;border-radius:999px;padding:.35em 1em;cursor:pointer;opacity:.6"><i class=tti data-ic=lock></i>선생님</button>';
    if(M.k === "off"){ mdEl.innerHTML = '<div><i class=tti data-ic=moon></i>화면이 잠시 꺼져 있어요 · 선생님이 켜면 다시 보여요</div>' + inB; return; }
    var d = new Date(), left = Math.max(0, Math.ceil((M.until - Date.now()) / 60000)), all = Math.max(1, (M.until - M.at) / 60000);
    var lab = (cred() || {}).label || "", end = new Date(M.until);
    mdEl.innerHTML = '<div class="k-ex2">' + (lab ? '<div class="k-xh"><b>' + esc(lab) + "</b>" + (d.getMonth() + 1) + "월 " + d.getDate() + "일 " + DOW[d.getDay()] + "요일</div>" : "")
      + '<div class="k-xt"><i class=tti data-ic=clock></i>' + esc(M.t || "시험 중") + '</div><div class="k-xc">' + pad(d.getHours()) + ":" + pad(d.getMinutes()) + '</div><div class="k-xl">남은 시간 ' + left + "분<small>" + pad(end.getHours()) + ":" + pad(end.getMinutes()) + "에 끝나요</small></div>"
      + '<div class="k-xb"><i style="width:' + Math.max(0, Math.min(100, Math.round(left / all * 100))) + '%"></i></div><div class="k-xs">조용히 · 끝까지 집중해요</div></div>' + inB;
    var st = mdEl.querySelector(".k-ex2"); if(st) st.style.setProperty("--k-sc", String(Math.min(window.innerWidth / 1920, window.innerHeight / 1080) || 1));
  }
  function gotMode(md){ LSset(DK, md && md.k ? JSON.stringify(md) : null); mdPaint(); qPaint(); }

  /* ---------- v2.159 📱 QR 안내 (담임이 띄움 · 확인 단추 없음 · 끝나는 시각이 되면 저절로 내려감) ----------
     긴급 전달(전체 화면)보다 아래, 시험 모드·화면 끄기 중에는 가려 두었다가 끝나면 남은 시간만큼 보임. 닫으면 이 기기에서만 내림(다른 QR은 새 id라 다시 뜸). */
  function qGot(q){ curQ = q && q.id && q.url && q.until > Date.now() ? q : null; qPaint(); }
  function qPaint(){
    if(!qEl || !root) return;
    var q = curQ, hide = !q || q.until <= Date.now() || LS(QX) === q.id || root.hidden || mdNow();
    if(hide){ if(!qEl.hidden){ qEl.hidden = true; qEl.dataset.id = ""; qEl.innerHTML = ""; } if(q && q.until <= Date.now()) curQ = null; return; }
    if(qEl.dataset.id !== q.id){
      qEl.dataset.id = q.id;
      qEl.innerHTML = '<button type="button" class="qx" title="이 칠판에서만 닫아요">닫기 ✕</button>' + (q.t ? '<div class="qt">' + esc(q.t) + "</div>" : "") + '<div class="qq" data-qr="' + esc(q.url) + '"></div>'
        + '<div class="qu">' + esc(q.url.replace(/^https:\/\//, "").replace(/^ssam-tools\.github\.io\/t_tools\//, "…/")) + '</div><div class="qs">휴대폰 카메라로 QR을 찍거나, 위 주소를 직접 입력해요 · <span class="qm"></span></div><div class="qb"><i></i></div>';
      qEl.querySelector(".qx").onclick = function(){ LSset(QX, q.id); qEl.hidden = true; };
      var el = qEl.querySelector("[data-qr]");
      var fill = function(){ if(window.TTQR && el) el.innerHTML = TTQR.svg(q.url, {size: 600}); };
      if(window.TTQR) fill(); else needJs("shared/qr.js", function(){ return !!window.TTQR; }, fill);
    }
    var left = Math.max(0, q.until - Date.now()), all = Math.max(1, q.until - q.at), m = qEl.querySelector(".qm"), b = qEl.querySelector(".qb i");
    if(m) m.textContent = "남은 시간 " + (left > 60000 ? Math.ceil(left / 60000) + "분" : Math.ceil(left / 1000) + "초");
    if(b) b.style.width = Math.max(0, Math.min(100, left / all * 100)) + "%";
    qEl.hidden = false;
  }

  /* ---------- 긴급 전달 ---------- */
  /* 큰 화면 하나에 차례로: 담임 긴급 전달 → 관리자 전체 알림(긴급 | 공지 QR) */
  function urgShow(u){ if(!u || !ug) return; curUrg = u; bigNext(); }
  function bigNext(){
    if(!ug) return;
    var A = acked(), u = curUrg, it = null, kind = "";
    if(u && A.ids.indexOf(u.id) < 0 && Date.now() - u.at <= 30 * 60000){ it = u; kind = "urg"; }
    else { var c = castNow(); if(c && A.ids.indexOf(c.id) < 0){ it = c; kind = c.k === "note" ? "note" : "urg"; } }
    if(!it){ if(!ug.hidden){ ug.hidden = true; } return; }
    if(!ug.hidden && ug.dataset.id === it.id) return;
    var isCast = it !== u, by = isCast ? (it.by || "학교") : (it.by || "담임 선생님"), ic = kind === "note" ? "📣 " : "📢 ";
    ug.dataset.id = it.id; ug.classList.toggle("k-nt2", kind === "note");
    ug.innerHTML = '<div class="ow">' + owl({item: kind === "note" ? "paper" : "alarm", open: true}) + "</div>"
      + (it.url ? '<div class="row"><div class="t">' + ic + esc(it.t) + '</div><div class="qr" data-qr="' + esc(it.url) + '"></div></div>' : '<div class="t">' + ic + esc(it.t) + "</div>")
      + '<div class="by">' + esc(by) + " · " + hmT(it.at) + '</div><div class="ok">' + (it.url ? "휴대폰으로 QR을 찍고, " : "") + '전달사항을 확인했으면 <button type="button">확인했어요 · 닫기</button> 를 눌러 주세요</div>';
    ug.hidden = false; beep();
    if(it.url){ var fill = function(){ var q = ug.querySelector("[data-qr]"); if(q && window.TTQR) q.innerHTML = TTQR.svg(it.url, {size: 300}); }; if(window.TTQR) fill(); else needJs("shared/qr.js", function(){ return !!window.TTQR; }, fill); }
    ug.querySelector("button").onclick = function(){
      var a = acked(); a.ids = a.ids.concat([it.id]).slice(-20); LSset(AK, JSON.stringify(a));
      ug.hidden = true; render();
      if(isCast) devRep({id: it.id, at: Date.now()}); else report({id: it.id, at: Date.now()});
      bigNext();
    };
  }
  function beep(soft){
    try{ var S = snap(); if(!soft && S && S.mute) return;
      var C = new (window.AudioContext || window.webkitAudioContext)(), o = C.createOscillator(), g = C.createGain();
      o.type = "sine"; o.frequency.value = 880; o.connect(g); g.connect(C.destination); g.gain.setValueAtTime(0.0001, C.currentTime);
      g.gain.exponentialRampToValueAtTime(0.3, C.currentTime + 0.03); o.frequency.setValueAtTime(660, C.currentTime + 0.25); g.gain.exponentialRampToValueAtTime(0.0001, C.currentTime + 0.6);
      o.start(); o.stop(C.currentTime + 0.65); setTimeout(function(){ try{ C.close(); }catch(e){} }, 1000);
    }catch(e){}
  }

  /* ---------- 받기·알리기 ---------- */
  function report(ack){
    var c = cred(); if(!c) return;
    var s = J(LS("ttcb_state")) || {}; s.seen = Date.now(); s.v = (window.TT && TT.VERSION) || ""; if(ack) s.ack = ack;
    LSset("ttcb_state", JSON.stringify(s));
    V().then(function(Vt){ return Vt.cbPush(c, "tt_rstate_v1", s); }).then(function(x){ if(x && x.gone) unlinked(); }).catch(function(){});
    if(!ack) devRep(null);
  }
  /* v2.84 관리 → 교실 기기 목록에 반·마지막 접속·확인한 전체 알림만 (반 열쇠로 인증 · 업무판 RoomCast.gs) */
  function devRep(ack){
    var c = cred(); if(!c || opt.preview) return;
    V().then(function(Vt){ if(!Vt.devReport) return; return Vt.devReport(c, {cls: +c.cls || 0, label: c.label || "", v: (window.TT && TT.VERSION) || "", ack: ack || undefined}).then(function(x){ if(x && x.off) revoked(Vt, c); }); }).catch(function(){});
  }
  function revoked(Vt, c){ var done = function(){ unlinked("admin"); }; Vt.cbWipe(c).then(done, done); }
  /* v2.188.1 끊겼을 때 저절로 다시: 10초 → 20초 → 40초 → 1분마다. 인터넷은 되는데 20분 넘게 안 되면 화면을 한 번 새로 고침(1시간에 한 번까지) */
  var failN = 0, failAt = 0, healT = null;
  function failed(){
    if(!offline){ offline = true; failAt = Date.now(); }
    failN++; render();
    clearTimeout(healT); healT = setTimeout(retryNow, Math.min(60000, 10000 * Math.pow(2, Math.max(0, failN - 1))));
    if(Date.now() - failAt > 20 * 60000 && navigator.onLine !== false && !document.querySelector(".crm-wz")){
      var last = +LS("ttcb_heal") || 0;
      if(Date.now() - last > 60 * 60000){ LSset("ttcb_heal", String(Date.now())); location.reload(); }
    }
  }
  function healed(){ clearTimeout(healT); healT = null; var was = offline; offline = false; failN = 0; failAt = 0; if(was) render(); }
  function retryNow(){ clearTimeout(healT); healT = null; return pullSnap().then(function(){ if(!offline) pullFast(); }); }
  function pullSnap(){
    var c = cred(); if(!c) return Promise.resolve();
    return V().then(function(Vt){ return Vt.cbPull(c, "tt_cb_v1", snapVer); }).then(function(x){
      if(x.gone) return unlinked();
      if(x.error){ failed(); return; }
      healed(); lastSync = Date.now();
      if(x.obj && x.obj.v){ snapVer = x.ver; x.obj.notes = (x.obj.notes || []).filter(function(n){ return (n.until || "") >= today(); }); LSset(SK, JSON.stringify(x.obj)); if(x.obj.last) urgShow(x.obj.last); }
      render();
      return pullSch().then(tidyPosts);
    }).catch(function(){ failed(); });
  }
  var lastN = 0, castTick = 0;
  function pullFast(){
    var c = cred(); if(!c) return Promise.resolve();
    return V().then(function(Vt){ return (Vt.cbPullFast ? Vt.cbPullFast(c, remVer, castVer, lgVer, gnArg()) : Vt.cbPull(c, "tt_remote_v1", remVer)).then(function(x){
      if(x.gone) return unlinked();
      if(x.off) return revoked(Vt, c);                                  // v2.84 관리자가 원격 해제
      if(x.error){ if(!offline){ offline = true; failAt = Date.now(); render(); if(!healT) healT = setTimeout(retryNow, 10000); } return; }
      if(offline) healed();
      if(x.lg) gotLg(x.lg);
      else if(!x.lgOk && lgWindow() && Vt.lgGet) Vt.lgGet(lgVer).then(function(y){ if(y && y.ok && y.lg) gotLg(y.lg); });   // 빠른 길에 급식 판이 없는 업무판: 점심때만 따로
      if(x.gn) gotGn(x.gn);
      else if(!x.gnOk && gnG() && gnSlot() && Vt.gnGet && gnTick++ % 4 === 0) Vt.gnGet(gnG()).then(function(y){ if(y && y.ok) gotGn(y); });   // 빠른 길에 학년부 전달이 없는 업무판: 조회·종례 때만 1분마다
      if(x.cast) gotCast(x.cast);
      else if(!x.castOk && Vt.castGet && ++castTick % 4 === 1) Vt.castGet(castVer).then(function(y){ if(y && y.ok && y.ver > castVer) gotCast(y); });   // 빠른 길에 전체 알림이 없는 업무판: 1분마다
      if(!x.obj) return;
      remVer = x.ver;
      gotMode(x.obj.md || null);                                        // 화면 끄기 · 시험 모드
      if(x.obj.rv && rvDay !== x.obj.rv){ rvDay = x.obj.rv; render(); }   // 💡 정답 공개
      qGot(x.obj.q || null);
      if(x.obj.u) urgShow(x.obj.u);
      else if(curUrg){ curUrg = null; bigNext(); render(); }           // 담임이 긴급 전달을 내림
      if(x.obj.n && x.obj.n !== lastN){ var first = !lastN; lastN = x.obj.n; if(!first) pullSnap(); }
    }); }).catch(function(){});
  }
  function start(){
    dqCodeMake(); bigNext(); mdPaint();
    pullSnap().then(pullFast); report();
    loops.push(setInterval(function(){ if(nPgs > 1 && !document.hidden){ nPg = (nPg + 1) % nPgs; render(); } }, 12000));   // v2.210.3 알림이 많아 쪽으로 나뉜 때만 12초마다 넘김
    loops.push(setInterval(qPaint, 1000));
    loops.push(setInterval(lgPaint, 1000));                      // 급식 큰 알림(v2.180)                       // QR 안내: 남은 시간·저절로 내림
    loops.push(setInterval(gnPaint, 1000));                      // 학년부 전달(v2.253)
    loops.push(setInterval(pullFast, 15000));                    // 긴급 전달·새로 받기 신호: 15초
    loops.push(setInterval(pullSnap, 5 * 60000));                // 묶음: 5분 (신호가 오면 바로)
    loops.push(setInterval(function(){ report(); }, 10 * 60000)); // 마지막 접속
  }
  function unlinked(why){
    loops.forEach(clearInterval); loops = []; clearInterval(tick); clearTimeout(healT); healT = null; offline = false; failN = 0;
    if(hpEl){ hpEl.remove(); hpEl = null; }
    [CK, SK, AK, MK, HK, RK, DK, "ttcb_state", LK, GK, GX].forEach(function(k){ LSset(k, null); });
    IMGEL = {}; try{ if(window.caches) caches.delete(CACHE); }catch(e){}
    if(root) root.remove(); if(ug) ug.remove(); if(mdEl) mdEl.remove(); if(qEl) qEl.remove(); if(lgEl) lgEl.remove(); if(gnEl) gnEl.remove(); root = ug = mdEl = qEl = lgEl = gnEl = null; gnKey = ""; curQ = null; LSset(QX, null); dqCode = "";
    wizard({gone: why !== "reset", admin: why === "admin", done: opt.onDone});
  }
  function keepAwake(){
    var lock = null;
    function req(){ try{ if(navigator.wakeLock && !document.hidden) navigator.wakeLock.request("screen").then(function(l){ lock = l; }).catch(function(){}); }catch(e){} }
    req(); document.addEventListener("visibilitychange", function(){ if(!document.hidden) req(); });
  }
  function nightly(){                                             // 매일 새벽 5시에 새로 고침(새 버전 반영)
    var d = new Date(), t = new Date(d.getFullYear(), d.getMonth(), d.getDate() + (d.getHours() >= 5 ? 1 : 0), 5, 0, 0);
    setTimeout(function(){ location.reload(); }, Math.min(t - d, 2147483000));
  }

  /* ---------- 설정 마법사 ---------- */
  function wizard(o){
    o = o || {}; css();
    var wz = document.createElement("div"); wz.className = "crm-wz"; host().appendChild(wz);
    var g = 0, c = 0, code = "", waitT = null, alive = true;
    function close(){ alive = false; clearTimeout(waitT); if(code) V().then(function(Vt){ Vt.pairStop({code: code}); }); wz.remove(); }
    function box(h){ wz.innerHTML = '<div class="bx">' + h + "</div>"; var x = wz.querySelector("[data-a=cancel]"); if(x) x.onclick = function(){ close(); if(o.cancel) o.cancel(); }; return wz.querySelector(".bx"); }
    function intro(){
      var b = box('<div class="ow">' + owl({item: "homeroom", open: true}) + '</div><h1><i class=tti data-ic=board></i>이 기기를 우리 반 화면으로</h1>'
        + (o.gone ? '<p style="color:#b3261e;font-weight:800">' + (o.admin ? "관리자" : "담임 선생님") + '이 이 기기의 연결을 해제했어요. 다시 연결하려면 아래를 눌러 주세요.</p>' : "")
        + '<p>교실 전자칠판에 우리 반 시간표·알림장·급식·행사가 늘 보이고,<br>담임 선생님이 휴대폰에서 적으면 바로 바뀌어요.</p>'
        + '<p style="font-size:.85em"><i class=tti data-ic=globe></i>반 연결은 <b>지금 이 브라우저</b>에만 저장돼요. 엣지에서 연결했다면 늘 엣지로 열어 주세요(크롬·웨일은 따로).</p>'
        + '<p style="font-size:.85em"><i class=tti data-ic=lock></i>이 기기는 교실 칠판에 보낸 것만 읽는 ‘반 열쇠’만 가져요. 선생님 기록·학생 정보는 이 기기로 오지 않아요.</p>'
        + '<div class="acts"><button class="b p" data-a="go">시작하기</button>' + (o.cancel ? '<button class="b s" data-a="cancel">나중에</button>' : "") + "</div>");
      b.querySelector("[data-a=go]").onclick = pick;
      needArt(function(){ var w = wz.querySelector(".ow"); if(w && !w.innerHTML) w.innerHTML = owl({item: "homeroom", open: true}); });
    }
    function pick(){
      var b = box('<div class="st">1 / 3 · 반 고르기</div><h1>어느 반 교실인가요?</h1><p>학년을 고른 뒤 반을 누르세요.</p>'
        + '<div class="gr gG">' + [1, 2, 3].map(function(x){ return '<button type="button" data-g="' + x + '" aria-pressed="' + (g === x) + '">' + x + "학년</button>"; }).join("") + "</div>"
        + '<div class="gr gC">' + (g ? Array.apply(null, Array(12)).map(function(_, i){ return '<button type="button" data-c="' + (i + 1) + '">' + (i + 1) + "반</button>"; }).join("") : '<p>먼저 학년을 골라 주세요</p>') + "</div>"
        + '<div class="acts"><button class="b s" data-a="cancel">취소</button></div>');
      b.querySelectorAll("[data-g]").forEach(function(x){ x.onclick = function(){ g = +x.dataset.g; pick(); }; });
      b.querySelectorAll("[data-c]").forEach(function(x){ x.onclick = function(){ c = +x.dataset.c; pair(); }; });
      if(!o.cancel){ var cc = b.querySelector("[data-a=cancel]"); cc.textContent = "← 처음으로"; cc.onclick = intro; }
    }
    function pair(){
      var lab = g + "학년 " + c + "반";
      var b = box('<div class="st">2 / 3 · 담임 선생님 승인</div><h1>' + lab + ' 담임 선생님, 휴대폰으로 찍어 주세요</h1>'
        + '<div class="pair"><div class="qr">QR 만드는 중…</div><div><p>또는 쌤 노트 <b>교실 칠판</b>에서 숫자 입력</p><div class="code">······</div><p style="font-size:.8em">학생이 마음대로 다른 반으로 바꿀 수 없게, 담임 선생님이 승인해야 연결돼요.</p></div></div>'
        + '<div class="err"></div><div class="acts"><button class="b s" data-a="back">← 반 다시 고르기</button><button class="b s" data-a="new"><i class=tti data-ic=numbers></i>새 숫자 받기</button><button class="b s" data-a="reload"><i class=tti data-ic=refresh></i>새로 고침</button></div>'
        + '<p class="tip">숫자를 넣어도 안 되면 [새 숫자 받기]를, 숫자가 안 나오면 [새로 고침]을 눌러 보세요.</p>');
      function stopOld(){ clearTimeout(waitT); if(code){ var old = code; V().then(function(Vt){ Vt.pairStop({code: old}); }).catch(function(){}); } code = ""; }
      b.querySelector("[data-a=back]").onclick = function(){ stopOld(); pick(); };
      b.querySelector("[data-a=new]").onclick = function(){ stopOld(); pair(); };
      b.querySelector("[data-a=reload]").onclick = function(){ stopOld(); location.reload(); };
      var err = b.querySelector(".err"), tries = 0;
      /* v2.188.1 숫자 만들기가 실패하면 저절로 2번 더(3초·6초 뒤) — 그래도 안 되면 단추로 */
      function soft(t){ err.style.color = "var(--t-sub,#5b6773)"; err.textContent = t; }
      function hard(t){ err.style.color = ""; err.textContent = t; }
      V().then(function Go(Vt){
        return Vt.pairStart({g: g, c: c, room: lab + " 교실"}).then(function(r){
          if(!alive || !wz.contains(b)) return;
          if(r.error){
            if(++tries < 3){ soft("숫자를 만들지 못해 다시 해 보는 중… (" + tries + "/2)"); setTimeout(function(){ if(alive && wz.contains(b)) Go(Vt); }, 3000 * tries); return; }
            hard(r.error + " [새 숫자 받기]나 [새로 고침]을 눌러 보세요."); return;
          }
          err.textContent = "";
          code = r.code;
          var cd = b.querySelector(".code"); if(cd) cd.textContent = code.slice(0, 3) + " " + code.slice(3);
          var url = new URL(BASE + "apps/room/?pair=" + code, location.href).href, q = b.querySelector(".qr");
          (window.TTQR ? Promise.resolve() : new Promise(function(res){ var s = document.createElement("script"); s.src = BASE + "shared/qr.js"; s.onload = res; s.onerror = res; document.head.appendChild(s); })).then(function(){ if(q) q.innerHTML = window.TTQR ? TTQR.svg(url, {size: 260}) : ""; });
          var t0 = Date.now(), bad = 0, mine = code;
          (function poll(){
            if(!alive || !wz.contains(b) || code !== mine) return;
            if(Date.now() - t0 > 14 * 60000){ stopOld(); pair(); return; }   // v2.188.1 시간이 지나면 저절로 새 숫자
            Vt.pairWait({code: code}).then(function(x){
              if(!alive || code !== mine) return;
              if(x.ok){ var cr = x.cred; LSset(CK, JSON.stringify({id: cr.id, k: cr.k, auth: cr.auth, cls: cr.cls || g * 100 + c, label: cr.label || lab, by: cr.by || "", at: Date.now()})); LSset("ttv_room", (cr.label || lab) + " 교실 화면"); code = ""; auto(); return; }
              if(x.error){
                /* v2.188.1 인터넷이 잠깐 끊긴 것이면 멈추지 않고 계속 기다림(점점 천천히). 거절·열쇠 오류만 멈추고 새 숫자를 권함 */
                if(/거절|열쇠|깨져|요청이 없어요/.test(x.error)){ hard(x.error + " [새 숫자 받기]를 눌러 다시 해 주세요."); code = ""; return; }
                bad++; soft("연결이 불안해 다시 확인하는 중… (" + x.error + ")");
                waitT = setTimeout(poll, Math.min(15000, 3000 * (bad + 1))); return;
              }
              if(bad){ bad = 0; err.textContent = ""; }
              waitT = setTimeout(poll, 3000);
            }, function(){ bad++; soft("연결이 불안해 다시 확인하는 중…"); waitT = setTimeout(poll, Math.min(15000, 3000 * (bad + 1))); });
          })();
        });
      }).catch(function(e){ hard((e && e.message || "연결하지 못했어요.") + " [새로 고침]을 눌러 보세요."); });
    }
    function auto(tab){
      tab = tab || (/Android/i.test(navigator.userAgent) ? "and" : "win");
      var url = new URL(BASE, location.href).href;
      var b = box((o.step === "auto" ? '<div class="st">교실 기기 · 켜면 바로 실행</div><h1><i class=tti data-ic=bolt></i>이 기기를 켜면 우리 반 화면이 바로 뜨게</h1>' : '<div class="st">3 / 3 · 켜면 바로 실행</div><h1><i class=tti data-ic=check></i>연결됐어요! 켜면 바로 뜨게 할까요?</h1>')
        + '<div class="tabs"><button class="b s' + (tab === "win" ? " p" : "") + '" data-t="win">🪟 Windows 전자칠판</button><button class="b s' + (tab === "and" ? " p" : "") + '" data-t="and"><i class=tti data-ic=robot></i>안드로이드 전자칠판</button></div>'
        + (tab === "win" ? '<ol><li>아래 <b>[⬇ 자동 실행 설치 파일]</b>을 누르세요.</li><li>내려받은 파일을 <b>더블클릭</b>하면 끝! 폴더를 찾아 옮길 필요가 없어요.<br><small>파란 ‘Windows의 PC 보호’ 창이 뜨면 <b>추가 정보 → 실행</b>을 누르세요.</small></li><li>다음에 켜면 우리 반 화면이 <b>최대화된 창</b>으로 바로 열려요. 같은 파일을 다시 실행하면 <b>U</b>(새 설정으로 바꾸기) · <b>R</b>(해제)을 고를 수 있어요.</li></ol>'
          + '<p style="font-size:.85em">파일을 받을 수 없는 기기라면: 엣지 ⋯ → <b>앱 → 이 사이트를 앱으로 설치</b> → 주소창에 <b>edge://apps</b> → 쌤 노트 ⋯ → <b>장치 로그인 시 자동 시작</b> 켜기</p>'
          : '<ol><li>브라우저(크롬) 메뉴 ⋮ → <b>홈 화면에 추가</b>(앱 설치)를 누르세요.</li><li>전자칠판 <b>설정 → 부팅 시 앱 실행</b>(제조사마다 이름이 달라요: 시작 앱·자동 실행)에서 <b>쌤 노트</b>를 고르세요.</li><li>설정 메뉴가 없으면 켤 때 홈 화면의 쌤 노트 아이콘을 한 번 눌러 주세요.</li></ol>')
        + '<div class="acts">' + (tab === "win" ? '<button class="b p" data-a="dl">⬇ 자동 실행 설치 파일</button>' : "") + '<button class="b' + (tab === "win" ? " s" : " p") + '" data-a="fin">다 했어요 / 나중에 할게요</button></div>');
      b.querySelectorAll("[data-t]").forEach(function(x){ x.onclick = function(){ auto(x.dataset.t); }; });
      var dl = b.querySelector("[data-a=dl]");
      if(dl) dl.onclick = function(){
        /* v2.85 한 번 더블클릭으로 끝: 이 파일이 스스로 시작 프로그램 폴더에 실행 파일을 만듦 (다시 실행하면 해제). 글자는 영어만(어느 Windows에서나 깨지지 않게) */
        /* v2.85.1 최대화된 창으로 시작(--start-maximized). 이미 설치된 기기에서 다시 실행하면 [U] 새 설정으로 바꾸기 · [R] 해제 */
        var ua = navigator.userAgent, exe = /Edg\//.test(ua) ? "msedge" : /Whale\//.test(ua) ? "whale" : "chrome";   // v2.85.2 반 연결(반 열쇠)은 브라우저마다 따로 저장 → 연결한 바로 그 브라우저로만 열기
        var L1 = 'start "" ' + exe + ' --app="' + url + '" --start-maximized', L2 = 'if errorlevel 1 start "" ' + (exe === "msedge" ? "chrome" : "msedge") + ' --app="' + url + '" --start-maximized';
        var bat = ["@echo off", "rem ssam note classroom screen - auto start setup (jidangmath with Claude)",
          'set "F=%APPDATA%\\Microsoft\\Windows\\Start Menu\\Programs\\Startup\\ssamnote_classroom.cmd"',
          'if not exist "%F%" goto install',
          "choice /c UR /m \" Auto start is already on. [U] Update  [R] Remove\"", "if errorlevel 2 goto remove",
          ":install",
          '> "%F%" echo @echo off', '>> "%F%" echo ' + L1, '>> "%F%" echo ' + L2,
          "echo.", "echo  [OK] Ssam Note classroom screen will open (maximized) when this PC starts.", "echo  (Run this file again to update or remove.)", "echo.",
          L1, L2, "timeout /t 6 >nul", "exit /b",
          ":remove", 'del "%F%"', "echo  [OK] Auto start is now OFF.", "timeout /t 4 >nul", ""].join("\r\n");
        var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([bat], {type: "application/octet-stream"})); a.download = "ssamnote_autostart.cmd"; document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); }, 800);
      };
      b.querySelector("[data-a=fin]").onclick = finish;
    }
    function finish(){
      var cr = cred() || {};
      var b = box('<div class="ow">' + owl({item: "stamp", open: true}) + '</div><h1>' + esc(cr.label || "") + ' 교실 화면 준비 완료!</h1><p>이제 이 기기를 켜 두기만 하면 돼요. 선생님 수업 화면은 위쪽 [선생님 들어가기]로 열어요.</p><div class="acts"><button class="b p" data-a="ok">우리 반 화면 보기</button></div>');
      b.querySelector("[data-a=ok]").onclick = function(){ close(); if(o.done) o.done(); };
    }
    needArt(o.step === "auto" ? function(){ auto(); } : intro);   // v2.85 이미 연결된 교실 기기: 켜면 바로 실행만 다시
    return {close: close};
  }

  window.TT_CROOM = {show: show, wizard: wizard, has: function(){ return !!cred(); }, render: render,
    /* 선생님 기기에서 미리 보기: 같은 그림을 작은 상자 안에 (긴급 전달·받기 없이) */
    preview: function(el, S, o){
      o = o || {};
      css(); needArt(function draw(){
        var keep = {root: root, opt: opt}; root = el; root.hidden = false; opt = {preview: true}; PV = {sch: S && S.sch || [], lg: o.lg, getImg: o.getImg, redraw: function(){ setTimeout(draw, 0); }};
        var real = snap; snap = function(){ return S; };
        try{ el.classList.add("crm"); el.style.cssText = "position:absolute;inset:0;z-index:auto"; render(); }finally{ snap = real; root = keep.root; opt = keep.opt; }
      });
    }};
})();
