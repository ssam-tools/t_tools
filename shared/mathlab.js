/* 🧪 수학 실험실 (PLAN_수업길 5단계) — window.TT_LAB
   인터넷 없이 전자칠판에서 바로 움직이는 작은 실험 20개(v2.79 학년별 · 끌기·슬라이더). 수업 길 ④ 해 보기 · apps/mlab/ 에서 씁니다.
   TT_LAB.list → [{id, ic, n, d}] · TT_LAB.mount(엘리먼트, id) → 그 안에 실험을 그림
   · sieve 에라토스테네스의 체 · pyth 피타고라스 넓이 · qe 정사각형 완성·이차함수 그래프 · prob 동전·주사위 · scatter 산점도
   학생 이름 등 개인정보를 받지 않습니다(산점도는 숫자만).
   jidangmath가 Claude와 함께 제작 */
(function(){
  "use strict";
  if(window.TT_LAB) return;
  var LIST = [   // v2.79 학년 순서 (g: 1~3 · 0 = 공통) · u: 이 실험이 맞는 단원 코드 (교과서 ④ 해 보기에 저절로)
    {id: "sieve", ic: "🧮", n: "에라토스테네스의 체", d: "1~100에서 배수를 지우면 소수만 남아요", g: 1, u: "PRIME"},
    {id: "balance", ic: "⚖️", n: "등식 저울", d: "양쪽에 똑같이 하면 기울지 않아요 → 방정식 풀기", g: 1, u: "LE"},
    {id: "invprop", ic: "📏", n: "정비례·반비례", d: "y ÷ x가 일정 · x × y가 일정", g: 1, u: "INV"},
    {id: "tridet", ic: "🔺", n: "삼각형이 하나로 정해질까?", d: "SSS·SAS는 하나 · 끼인각이 아니면 둘이 될 수도", g: 1, u: "BASIC"},
    {id: "polyang", ic: "🔷", n: "다각형 내각의 합", d: "삼각형 (n − 2)개로 나눠 180° × (n − 2)", g: 1, u: "PLANE"},
    {id: "circle", ic: "🍕", n: "원의 넓이 재배열", d: "잘게 잘라 엇갈려 붙이면 직사각형 → πr²", g: 1, u: "PLANE"},
    {id: "hist", ic: "📊", n: "히스토그램 · 계급의 크기", d: "계급을 바꾸면 모양이 달라져요", g: 1, u: "STAT1"},
    {id: "sys", ic: "✖️", n: "연립방정식 = 두 직선", d: "만나면 해 하나 · 평행이면 없음 · 겹치면 무수히", g: 2, u: "SYS"},
    {id: "center", ic: "⭕", n: "외심·내심", d: "꼭짓점을 끌어도 거리는 늘 같아요", g: 2, u: "TRI"},
    {id: "para", ic: "▱", n: "평행사변형", d: "모양을 바꿔도 대각선은 서로를 이등분", g: 2, u: "QUAD"},
    {id: "pyth", ic: "🟦", n: "피타고라스 넓이", d: "두 변을 바꾸며 세 정사각형 넓이 비교", g: 2, u: "PYTH"},
    {id: "prob", ic: "🎲", n: "동전·주사위 던지기", d: "많이 던질수록 확률에 가까워져요", g: 2, u: "PROB"},
    {id: "sqrt", ic: "√", n: "제곱근을 수직선에", d: "기운 정사각형의 한 변 → √2, √5 …", g: 3, u: "ROOT"},
    {id: "qe", ic: "🟨", n: "정사각형 완성·이차함수", d: "x² + bx를 정사각형으로 · 그래프와 x축", g: 3, u: "QE"},
    {id: "vertex", ic: "🎢", n: "이차함수 평행이동", d: "a·p·q를 움직이면 꼭짓점 (p, q)", g: 3, u: "QF"},
    {id: "trig", ic: "📐", n: "삼각비", d: "크기를 바꿔도 각이 같으면 비는 그대로", g: 3, u: "TRIG"},
    {id: "inscribed", ic: "◔", n: "원주각", d: "P가 움직여도 원주각은 그대로 · 중심각의 ½", g: 3, u: "CIRCLE"},
    {id: "mean", ic: "📏", n: "대푯값 · 극단값", d: "한 점을 끌면 평균은 흔들리고 중앙값은 덜", g: 3, u: "STAT2"},
    {id: "scatter", ic: "📈", n: "산점도", d: "두 자료를 점으로 · 상관관계 보기", g: 3, u: "STAT2"},
    {id: "graph", ic: "📉", n: "빈 그래프판", d: "식을 넣으면 바로 그래프 (인터넷 없이)", g: 0}
  ];
  var CSS = ".tlab{display:flex;flex-direction:column;gap:10px;height:100%;min-height:0;font-size:16px}"
    + ".tlab .tb{display:flex;flex-wrap:wrap;gap:6px;align-items:center}"
    + ".tlab button.b{font:inherit;font-weight:800;border:2px solid #222;background:#fff;border-radius:12px;padding:6px 14px;cursor:pointer;color:#111}"
    + ".tlab button.b.on{background:#ffe066;border-color:#c99a00}"
    + ".tlab .say{font-size:clamp(16px,1.6vw,22px);font-weight:800;line-height:1.45}"
    + ".tlab .say b{color:#c2432a}"
    + ".tlab .grid{display:grid;grid-template-columns:repeat(10,1fr);gap:4px;flex:1;min-height:0}"
    + ".tlab .grid button{font:inherit;font-weight:900;font-size:clamp(13px,1.5vw,22px);border:2px solid #ccd;border-radius:8px;background:#fff;cursor:pointer;color:#111;padding:0;min-height:30px}"
    + ".tlab .grid button.x{background:#eee;color:#bbb;border-color:#eee;text-decoration:line-through}"
    + ".tlab .grid button.p{background:#fff3c4;border-color:#e0a526}"
    + ".tlab .grid button.h{background:#c2432a;color:#fff;border-color:#c2432a}"
    + ".tlab label.r{display:flex;align-items:center;gap:8px;font-weight:800}"
    + ".tlab label.r input{flex:1;min-width:120px}"
    + ".tlab svg{width:100%;flex:1;min-height:200px;background:#fff;border:1px solid #e3e3e3;border-radius:12px}"
    + ".tlab textarea{font:inherit;font-size:15px;border:1.5px solid #ccd;border-radius:10px;padding:8px;min-height:70px}"
    + ".tlab .two{display:grid;grid-template-columns:1fr 1fr;gap:10px;flex:1;min-height:0}"
    + "@media (max-width:800px){.tlab .two{grid-template-columns:1fr}}";
  function css(){ if(document.getElementById("tlabCss")) return; var s = document.createElement("style"); s.id = "tlabCss"; s.textContent = CSS; document.head.appendChild(s); }
  function el(h){ var d = document.createElement("div"); d.className = "tlab"; d.innerHTML = h; return d; }
  function fmt(n){ return String(n).replace("-", "−"); }

  /* 🧮 에라토스테네스의 체 */
  function sieve(root){
    var gone = {}, prime = {}, hl = 0;
    root.appendChild(el('<div class="tb"><span class="say" id="lsSay">1에 ×, 그다음 2부터 배수를 지워 보세요</span></div>'
      + '<div class="tb"><button class="b" data-p="1">1 지우기</button><button class="b" data-p="2">2의 배수</button><button class="b" data-p="3">3의 배수</button><button class="b" data-p="5">5의 배수</button><button class="b" data-p="7">7의 배수</button><button class="b" data-p="0">↺ 처음부터</button></div><div class="grid" id="lsG"></div>'));
    function draw(){
      var g = root.querySelector("#lsG"), h = "", left = 0;
      for(var i = 1; i <= 100; i++){ var c = gone[i] ? "x" : prime[i] ? "p" : ""; if(hl && i % hl === 0 && i !== hl && gone[i] === hl) c += " h"; if(!gone[i] && i > 1) left++; h += '<button class="' + c + '" data-n="' + i + '">' + i + "</button>"; }
      g.innerHTML = h;
      var done = gone[1] && [2, 3, 5, 7].every(function(p){ return prime[p]; });
      root.querySelector("#lsSay").innerHTML = done ? "남은 수 <b>" + left + "개</b>가 모두 소수예요! 100 안의 소수는 25개 · 왜 7까지만 지우면 될까요? (7 × 7 = 49, 11 × 11 = 121 > 100)" : "남은 수 " + left + "개 · 다음으로 남은 가장 작은 수의 배수를 지워 보세요";
    }
    root.addEventListener("click", function(e){
      var b = e.target.closest("button"); if(!b) return;
      if(b.dataset.p != null){ var p = +b.dataset.p;
        if(p === 0){ gone = {}; prime = {}; hl = 0; }
        else if(p === 1){ gone[1] = 1; }
        else { prime[p] = 1; hl = p; for(var k = p * 2; k <= 100; k += p) if(!gone[k]) gone[k] = p; }
        draw(); return; }
      if(b.dataset.n){ var n = +b.dataset.n; if(gone[n]) delete gone[n]; else gone[n] = -1; draw(); }
    });
    draw();
  }

  /* 🟦 피타고라스 넓이 */
  function pyth(root){
    root.appendChild(el('<div class="tb"><label class="r">a <input type="range" min="1" max="9" value="3" id="lpa"><b id="lpav">3</b></label><label class="r">b <input type="range" min="1" max="9" value="4" id="lpb"><b id="lpbv">4</b></label><label class="r" style="flex:0 0 auto"><input type="checkbox" id="lpr" checked> 직각</label></div>'
      + '<svg id="lpS" viewBox="0 0 400 300"></svg><div class="say" id="lpSay"></div>'));
    function draw(){
      var a = +root.querySelector("#lpa").value, b = +root.querySelector("#lpb").value, right = root.querySelector("#lpr").checked;
      root.querySelector("#lpav").textContent = a; root.querySelector("#lpbv").textContent = b;
      var ang = right ? Math.PI / 2 : Math.PI * 0.62, s = 200 / Math.max(a + b + 4, 12);
      var C = [150, 190], A = [C[0] + b * s, C[1]], B = [C[0] + a * s * Math.cos(ang), C[1] - a * s * Math.sin(ang)];  /* C: 직각(또는 둔각) 꼭짓점, CA = b, CB = a */
      var c2 = a * a + b * b - 2 * a * b * Math.cos(ang);
      function sq(P, Q, out, col, lab){ var dx = Q[0] - P[0], dy = Q[1] - P[1], nx = -dy, ny = dx; if(out < 0){ nx = dy; ny = -dx; }
        var R = [Q[0] + nx, Q[1] + ny], S2 = [P[0] + nx, P[1] + ny], cx = (P[0] + Q[0] + R[0] + S2[0]) / 4, cy = (P[1] + Q[1] + R[1] + S2[1]) / 4;
        return '<polygon points="' + [P, Q, R, S2].map(function(p){ return p.join(","); }).join(" ") + '" fill="' + col + '" fill-opacity=".35" stroke="' + col + '" stroke-width="2"/><text x="' + cx + '" y="' + (cy + 6) + '" text-anchor="middle" font-size="18" font-weight="900" fill="#222">' + lab + "</text>"; }
      var h = '<g transform="translate(0,0)">' + sq(C, A, 1, "#2f6fb5", "b² = " + b * b) + sq(B, C, 1, "#2d8a5b", "a² = " + a * a) + sq(A, B, 1, "#c2432a", "c² = " + (Math.round(c2 * 10) / 10)) + "</g>"
        + '<polygon points="' + [C, A, B].map(function(p){ return p.join(","); }).join(" ") + '" fill="#fff" stroke="#222" stroke-width="2.5"/>'
        + (right ? '<rect x="' + C[0] + '" y="' + (C[1] - 12) + '" width="12" height="12" fill="none" stroke="#222"/>' : "");
      var svg = root.querySelector("#lpS"); svg.innerHTML = h;
      var bb = svg.getBBox(); svg.setAttribute("viewBox", (bb.x - 10) + " " + (bb.y - 10) + " " + (bb.width + 20) + " " + (bb.height + 20));
      root.querySelector("#lpSay").innerHTML = right ? "a² + b² = " + a * a + " + " + b * b + " = <b>" + (a * a + b * b) + "</b> = c² · 직각이면 언제나 같아요" : "직각이 아니면? a² + b² = " + (a * a + b * b) + " ≠ c² = " + (Math.round(c2 * 10) / 10) + " · 둔각이면 c²이 더 커져요";
    }
    root.addEventListener("input", draw);
    draw();
  }

  /* 🟨 정사각형 완성 · 이차함수 */
  function qe(root){
    root.appendChild(el('<div class="tb"><button class="b on" data-t="sq">정사각형 완성</button><button class="b" data-t="gr">이차함수 그래프</button></div><div id="lqB" style="display:flex;flex-direction:column;gap:8px;flex:1;min-height:0"></div>'));
    var tab = "sq";
    function sq(){
      var B = root.querySelector("#lqB");
      B.innerHTML = '<div class="tb"><label class="r">x² + <input type="range" min="2" max="12" step="2" value="10" id="lqb"> <b id="lqbv">10</b>x = <input type="range" min="0" max="60" value="39" id="lqk"> <b id="lqkv">39</b></label><label class="r" style="flex:0 0 auto"><input type="checkbox" id="lqf"> 모서리 채우기</label></div><svg id="lqS" viewBox="0 0 400 300"></svg><div class="say" id="lqSay"></div>';
      function d(){
        var b = +B.querySelector("#lqb").value, k = +B.querySelector("#lqk").value, f = B.querySelector("#lqf").checked, h2 = b / 2;
        B.querySelector("#lqbv").textContent = b; B.querySelector("#lqkv").textContent = k;
        var x = (-b + Math.sqrt(b * b + 4 * k)) / 2, U = 240 / (x + h2 || 1), X = x * U, H = h2 * U, o = 30;
        var s = '<rect x="' + o + '" y="' + o + '" width="' + X + '" height="' + X + '" fill="#2f6fb5" fill-opacity=".3" stroke="#2f6fb5" stroke-width="2"/><text x="' + (o + X / 2) + '" y="' + (o + X / 2 + 6) + '" text-anchor="middle" font-size="20" font-weight="900">x²</text>'
          + '<rect x="' + (o + X) + '" y="' + o + '" width="' + H + '" height="' + X + '" fill="#2d8a5b" fill-opacity=".3" stroke="#2d8a5b" stroke-width="2"/><text x="' + (o + X + H / 2) + '" y="' + (o + X / 2 + 6) + '" text-anchor="middle" font-size="16" font-weight="900">' + h2 + "x</text>"
          + '<rect x="' + o + '" y="' + (o + X) + '" width="' + X + '" height="' + H + '" fill="#2d8a5b" fill-opacity=".3" stroke="#2d8a5b" stroke-width="2"/><text x="' + (o + X / 2) + '" y="' + (o + X + H / 2 + 6) + '" text-anchor="middle" font-size="16" font-weight="900">' + h2 + "x</text>"
          + '<rect x="' + (o + X) + '" y="' + (o + X) + '" width="' + H + '" height="' + H + '" fill="' + (f ? "#e0a526" : "#fff") + '" fill-opacity="' + (f ? ".55" : "1") + '" stroke="#e0a526" stroke-width="2" stroke-dasharray="' + (f ? "0" : "6 4") + '"/><text x="' + (o + X + H / 2) + '" y="' + (o + X + H / 2 + 6) + '" text-anchor="middle" font-size="14" font-weight="900">' + (f ? h2 * h2 : "?") + "</text>"
          + '<text x="' + (o + X / 2) + '" y="' + (o - 8) + '" text-anchor="middle" font-size="14">x</text><text x="' + (o + X + H / 2) + '" y="' + (o - 8) + '" text-anchor="middle" font-size="14">' + h2 + "</text>";
        B.querySelector("#lqS").innerHTML = s;
        var r = Math.round(x * 100) / 100, big = k + h2 * h2, rt = Math.sqrt(big), nice = Math.abs(rt - Math.round(rt)) < 1e-9;
        B.querySelector("#lqSay").innerHTML = f ? "넓이 " + k + " + " + h2 * h2 + " = <b>" + big + "</b> → 큰 정사각형 한 변 " + (nice ? Math.round(rt) : "√" + big) + " → (x + " + h2 + ")² = " + big + " → x = <b>" + (nice ? Math.round(rt) - h2 : r) + "</b>" + (nice ? " (또 하나의 해 " + fmt(-Math.round(rt) - h2) + "은 길이가 될 수 없어 그림에는 없어요)" : "")
          : "x² + " + b + "x = " + k + " · 빈 모서리를 채우면 큰 정사각형이 돼요. 넓이는 얼마일까요?";
      }
      B.oninput = d; d();
    }
    function gr(){
      var B = root.querySelector("#lqB");
      B.innerHTML = '<div class="tb"><label class="r">a <input type="range" min="-3" max="3" step="0.5" value="1" id="lga"><b id="lgav">1</b></label><label class="r">b <input type="range" min="-10" max="10" value="-2" id="lgb"><b id="lgbv">−2</b></label><label class="r">c <input type="range" min="-10" max="10" value="-3" id="lgc"><b id="lgcv">−3</b></label></div><svg id="lgS" viewBox="-10 -10 20 20" preserveAspectRatio="xMidYMid meet"></svg><div class="say" id="lgSay"></div>';
      function d(){
        var a = +B.querySelector("#lga").value || 0.5, b = +B.querySelector("#lgb").value, c = +B.querySelector("#lgc").value;
        if(+B.querySelector("#lga").value === 0) a = 0.5;
        B.querySelector("#lgav").textContent = fmt(a); B.querySelector("#lgbv").textContent = fmt(b); B.querySelector("#lgcv").textContent = fmt(c);
        var pts = [], D = b * b - 4 * a * c;
        for(var x = -10; x <= 10.001; x += 0.1){ var y = a * x * x + b * x + c; if(Math.abs(y) < 30) pts.push(x.toFixed(2) + "," + (-y).toFixed(2)); }
        var s = "";
        for(var i = -10; i <= 10; i += 2) s += '<line x1="' + i + '" y1="-10" x2="' + i + '" y2="10" stroke="#eee" stroke-width=".05"/><line x1="-10" y1="' + i + '" x2="10" y2="' + i + '" stroke="#eee" stroke-width=".05"/>';
        s += '<line x1="-10" y1="0" x2="10" y2="0" stroke="#333" stroke-width=".08"/><line x1="0" y1="-10" x2="0" y2="10" stroke="#333" stroke-width=".08"/>';
        s += '<polyline points="' + pts.join(" ") + '" fill="none" stroke="#c2432a" stroke-width=".18"/>';
        var roots = D > 0 ? [(-b - Math.sqrt(D)) / (2 * a), (-b + Math.sqrt(D)) / (2 * a)].sort(function(u, v){ return u - v; }) : D === 0 ? [-b / (2 * a)] : [];
        roots.forEach(function(r){ s += '<circle cx="' + r + '" cy="0" r=".3" fill="#2f6fb5"/>'; });
        B.querySelector("#lgS").innerHTML = s;
        var R = function(v){ return fmt(Math.round(v * 100) / 100); };
        B.querySelector("#lgSay").innerHTML = "y = " + (a === 1 ? "" : a === -1 ? "−" : fmt(a)) + "x² " + (b < 0 ? "− " + -b : "+ " + b) + "x " + (c < 0 ? "− " + -c : "+ " + c) + " · 판별식 b² − 4ac = <b>" + R(D) + "</b> → "
          + (D > 0 ? "x축과 <b>두 점</b>에서 만나요 (x = " + roots.map(R).join(", ") + ")" : D === 0 ? "x축에 <b>접해요</b> (x = " + R(roots[0]) + ")" : "x축과 <b>만나지 않아요</b>");
      }
      B.oninput = d; d();
    }
    root.addEventListener("click", function(e){ var b = e.target.closest("[data-t]"); if(!b) return; tab = b.dataset.t; [].forEach.call(root.querySelectorAll("[data-t]"), function(x){ x.classList.toggle("on", x.dataset.t === tab); }); (tab === "sq" ? sq : gr)(); });
    sq();
  }

  /* 🎲 동전·주사위 */
  function prob(root){
    var kind = "dice", cnt = [];
    root.appendChild(el('<div class="tb"><button class="b on" data-k="dice">🎲 주사위</button><button class="b" data-k="coin">🪙 동전</button><span style="flex:1"></span><button class="b" data-n="1">1번</button><button class="b" data-n="10">10번</button><button class="b" data-n="100">100번</button><button class="b" data-n="1000">1000번</button><button class="b" data-n="0">↺</button></div><svg id="lrS" viewBox="0 0 400 220"></svg><div class="say" id="lrSay"></div>'));
    function reset(){ cnt = kind === "dice" ? [0, 0, 0, 0, 0, 0] : [0, 0]; }
    function draw(){
      var n = cnt.reduce(function(s, v){ return s + v; }, 0), k = cnt.length, p = 1 / k, w = 360 / k, s = "", lab = kind === "dice" ? ["1", "2", "3", "4", "5", "6"] : ["앞", "뒤"];
      var py = 190 - p * 300;
      cnt.forEach(function(v, i){ var r = n ? v / n : 0, h = Math.min(r, 0.6) * 300; s += '<rect x="' + (25 + i * w + w * 0.15) + '" y="' + (190 - h) + '" width="' + (w * 0.7) + '" height="' + h + '" fill="#2f6fb5" fill-opacity=".75" rx="4"/><text x="' + (25 + i * w + w / 2) + '" y="208" text-anchor="middle" font-size="14" font-weight="900">' + lab[i] + '</text><text x="' + (25 + i * w + w / 2) + '" y="' + (184 - h) + '" text-anchor="middle" font-size="12">' + (n ? (Math.round(r * 1000) / 10) + "%" : "") + "</text>"; });
      s += '<line x1="20" y1="' + py + '" x2="390" y2="' + py + '" stroke="#c2432a" stroke-width="2" stroke-dasharray="6 4"/><text x="388" y="' + (py - 6) + '" text-anchor="end" font-size="12" fill="#c2432a">확률 ' + (kind === "dice" ? "1/6 ≈ 16.7%" : "1/2 = 50%") + "</text>";
      root.querySelector("#lrS").innerHTML = s;
      root.querySelector("#lrSay").innerHTML = n ? "모두 <b>" + n + "번</b> 던졌어요 · 많이 던질수록 막대가 빨간 선(확률)에 가까워질까요?" : "먼저 예상해 보세요: 주사위를 6번 던지면 1이 꼭 한 번 나올까요?";
    }
    root.addEventListener("click", function(e){
      var b = e.target.closest("button"); if(!b) return;
      if(b.dataset.k){ kind = b.dataset.k; [].forEach.call(root.querySelectorAll("[data-k]"), function(x){ x.classList.toggle("on", x.dataset.k === kind); }); reset(); draw(); return; }
      if(b.dataset.n != null){ var n = +b.dataset.n; if(!n) reset(); else for(var i = 0; i < n; i++) cnt[Math.floor(Math.random() * cnt.length)]++; draw(); }
    });
    reset(); draw();
  }

  /* 📈 산점도 */
  function scatter(root){
    var SAMPLE = "150 42\n155 47\n160 50\n162 55\n165 53\n168 60\n170 58\n172 65\n175 63\n178 70";
    root.appendChild(el('<div class="two"><div style="display:flex;flex-direction:column;gap:8px"><div class="say" style="font-size:16px">한 줄에 두 수씩 (예: 키 몸무게) · 이름은 쓰지 않아요</div><textarea id="lcT">' + SAMPLE + '</textarea><div class="tb"><button class="b" data-s="1">예시 자료</button><button class="b" data-s="2">반대 경향 예시</button><button class="b" data-s="3">관계없음 예시</button></div><div class="say" id="lcSay"></div></div><svg id="lcS" viewBox="0 0 300 300"></svg></div>'));
    function draw(){
      var P = []; root.querySelector("#lcT").value.split("\n").forEach(function(l){ var m = l.trim().split(/[\s,\t]+/).map(Number); if(m.length >= 2 && isFinite(m[0]) && isFinite(m[1])) P.push(m); });
      var svg = root.querySelector("#lcS");
      if(P.length < 2){ svg.innerHTML = ""; root.querySelector("#lcSay").textContent = "두 수가 있는 줄이 2개 이상 필요해요"; return; }
      var xs = P.map(function(p){ return p[0]; }), ys = P.map(function(p){ return p[1]; }), x0 = Math.min.apply(0, xs), x1 = Math.max.apply(0, xs), y0 = Math.min.apply(0, ys), y1 = Math.max.apply(0, ys);
      var X = function(v){ return 30 + (x1 === x0 ? 120 : (v - x0) / (x1 - x0) * 250); }, Y = function(v){ return 270 - (y1 === y0 ? 120 : (v - y0) / (y1 - y0) * 250); };
      var s = '<line x1="25" y1="275" x2="290" y2="275" stroke="#333"/><line x1="25" y1="275" x2="25" y2="10" stroke="#333"/>';
      P.forEach(function(p){ s += '<circle cx="' + X(p[0]) + '" cy="' + Y(p[1]) + '" r="6" fill="#2f6fb5" fill-opacity=".8"/>'; });
      svg.innerHTML = s;
      var n = P.length, mx = xs.reduce(function(a, b){ return a + b; }, 0) / n, my = ys.reduce(function(a, b){ return a + b; }, 0) / n, sxy = 0, sxx = 0, syy = 0;
      P.forEach(function(p){ sxy += (p[0] - mx) * (p[1] - my); sxx += (p[0] - mx) * (p[0] - mx); syy += (p[1] - my) * (p[1] - my); });
      var r = sxx && syy ? sxy / Math.sqrt(sxx * syy) : 0;
      root.querySelector("#lcSay").innerHTML = "점 " + n + "개 · " + (r > 0.5 ? "<b>양의 상관관계</b> (한쪽이 커지면 다른 쪽도 커지는 경향)" : r < -0.5 ? "<b>음의 상관관계</b> (한쪽이 커지면 다른 쪽은 작아지는 경향)" : "<b>상관관계가 거의 없어요</b>");
    }
    root.addEventListener("input", draw);
    root.addEventListener("click", function(e){ var b = e.target.closest("[data-s]"); if(!b) return; var t = {1: SAMPLE, 2: "1 95\n2 90\n3 86\n4 80\n5 77\n6 70\n7 66\n8 60", 3: "3 70\n8 72\n1 50\n6 90\n4 60\n9 55\n2 85\n7 65"}[b.dataset.s]; root.querySelector("#lcT").value = t; draw(); });
    draw();
  }

  /* 📉 빈 그래프판 — 식 3개까지. 쓸 수 있는 것: 숫자 x + − × ÷ ^ ( ) sqrt abs sin cos tan pi (그 밖의 글자는 받지 않음) */
  function graph(root){
    root.appendChild(el('<div class="tb"><label class="r" style="flex:1 1 200px">y = <input id="lg0" value="2x + 1" style="font:inherit;flex:1;border:1.5px solid #ccd;border-radius:8px;padding:4px 8px"></label><label class="r" style="flex:1 1 200px">y = <input id="lg1" value="x^2 - 3" style="font:inherit;flex:1;border:1.5px solid #ccd;border-radius:8px;padding:4px 8px"></label><label class="r" style="flex:1 1 200px">y = <input id="lg2" value="" placeholder="(비워도 돼요)" style="font:inherit;flex:1;border:1.5px solid #ccd;border-radius:8px;padding:4px 8px"></label></div>'
      + '<div class="tb"><button class="b" data-z="0.5">＋ 확대</button><button class="b" data-z="2">－ 축소</button><span class="say" id="lgSay" style="font-size:14px"></span></div><svg id="lgP" viewBox="-10 -10 20 20" preserveAspectRatio="xMidYMid meet"></svg>'));
    var R = 10, COL = ["#c2432a", "#2f6fb5", "#2d8a5b"];
    function comp(s){                      /* 작은 수식 해석기 (eval 없이) → x를 넣으면 값이 나오는 함수 */
      s = String(s || "").replace(/\s+/g, "").replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-").replace(/π/g, "pi").replace(/²/g, "^2").replace(/³/g, "^3").toLowerCase();
      if(!s) return null;
      if(!/^([0-9x.+\-*/^()]|sqrt|abs|sin|cos|tan|pi)+$/.test(s)) throw new Error("x와 숫자, + − × ÷ ^ ( ), sqrt abs sin cos tan pi만 쓸 수 있어요");
      s = s.replace(/(\d|x|\)|pi)(?=(x|\(|sqrt|abs|sin|cos|tan|pi|\d))/g, function(m0, a1, a2, off, str){ return /\d/.test(a1) && /\d/.test(str.charAt(off + a1.length)) ? a1 : a1 + "*"; });
      var i = 0;
      function peek(){ return s.charAt(i); }
      function eat(c){ if(s.charAt(i) === c){ i++; return true; } return false; }
      function bin(op, a, b){ return function(x){ var u = a(x), v = b(x); return op === "+" ? u + v : op === "-" ? u - v : op === "*" ? u * v : u / v; }; }   // 연산마다 새 함수(앞 식을 덮어쓰지 않게)
      function expr(){ var f = term(); for(;;){ if(eat("+")) f = bin("+", f, term()); else if(eat("-")) f = bin("-", f, term()); else return f; } }
      function term(){ var f = unary(); for(;;){ if(eat("*")) f = bin("*", f, unary()); else if(eat("/")) f = bin("/", f, unary()); else return f; } }
      function unary(){ if(eat("-")){ var f = unary(); return function(x){ return -f(x); }; } if(eat("+")) return unary(); return power(); }
      function power(){ var f = atom(); if(eat("^")){ var g = unary(); return function(x){ return Math.pow(f(x), g(x)); }; } return f; }
      function atom(){
        var m = s.slice(i).match(/^(\d+\.?\d*|\.\d+)/); if(m){ i += m[0].length; var v = +m[0]; return function(){ return v; }; }
        if(eat("x")) return function(x){ return x; };
        if(s.substr(i, 2) === "pi"){ i += 2; return function(){ return Math.PI; }; }
        var fn = s.slice(i).match(/^(sqrt|abs|sin|cos|tan)/); if(fn){ i += fn[0].length; var F2 = Math[fn[0]]; if(!eat("(")) throw new Error(fn[0] + " 뒤에는 ( )가 필요해요"); var g = expr(); if(!eat(")")) throw new Error("괄호를 닫아 주세요"); return function(x){ return F2(g(x)); }; }
        if(eat("(")){ var e = expr(); if(!eat(")")) throw new Error("괄호를 닫아 주세요"); return e; }
        throw new Error("식을 읽을 수 없어요 (" + (peek() || "끝") + ")");
      }
      var out = expr(); if(i < s.length) throw new Error("식을 읽을 수 없어요 (" + s.charAt(i) + ")");
      return out;
    }
    function draw(){
      var s = "", msg = [], g = R / 5;
      for(var i = -R; i <= R; i += g) s += '<line x1="' + i + '" y1="' + -R + '" x2="' + i + '" y2="' + R + '" stroke="#eee" stroke-width="' + R / 200 + '"/><line x1="' + -R + '" y1="' + i + '" x2="' + R + '" y2="' + i + '" stroke="#eee" stroke-width="' + R / 200 + '"/>';
      s += '<line x1="' + -R + '" y1="0" x2="' + R + '" y2="0" stroke="#333" stroke-width="' + R / 120 + '"/><line x1="0" y1="' + -R + '" x2="0" y2="' + R + '" stroke="#333" stroke-width="' + R / 120 + '"/>';
      for(var k = 0; k < 3; k++){
        var f; try{ f = comp(root.querySelector("#lg" + k).value); }catch(e){ msg.push(e.message); continue; }
        if(!f) continue;
        var seg = [], pts = [], py = null;
        for(var x = -R; x <= R + 1e-9; x += R / 200){ var y; try{ y = f(x); }catch(e2){ y = NaN; }
          if(isFinite(y) && Math.abs(y) < R * 4){ if(pts.length && (py > 0) !== (y > 0) && Math.abs(y - py) > R * 1.5){ seg.push(pts); pts = []; } pts.push(x.toFixed(3) + "," + (-y).toFixed(3)); py = y; }   // 부호가 바뀌며 크게 뛰면 점근선: 선을 잇지 않음
          else if(pts.length){ seg.push(pts); pts = []; } }
        if(pts.length) seg.push(pts);
        seg.forEach(function(p){ if(p.length > 1) s += '<polyline points="' + p.join(" ") + '" fill="none" stroke="' + COL[k] + '" stroke-width="' + R / 60 + '"/>'; });
      }
      var svg = root.querySelector("#lgP"); svg.setAttribute("viewBox", -R + " " + -R + " " + 2 * R + " " + 2 * R); svg.innerHTML = s;
      root.querySelector("#lgSay").textContent = msg.length ? "⚠️ " + msg[0] : "보이는 범위 −" + R + " ~ " + R + " · 빨강·파랑·초록 순서";
    }
    root.addEventListener("input", draw);
    root.addEventListener("click", function(e){ var b = e.target.closest("[data-z]"); if(!b) return; R = Math.max(1, Math.min(100, R * +b.dataset.z)); draw(); });
    draw();
  }

  /* ───────── v2.79 새 실험 13개 (PLAN_수업정비 6·7단계) — 모두 인터넷 없이, 학생 정보 없이 ───────── */
  var C1 = "#2f6fb5", C2 = "#c2432a", C3 = "#2d8a5b", C4 = "#e0a526", C5 = "#8a4fb0";
  function R2(v){ return fmt(Math.round(v * 100) / 100); }
  function slider(id, lab, min, max, step, val){ return '<label class="r">' + lab + ' <input type="range" id="' + id + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + val + '"><b id="' + id + 'v">' + fmt(val) + "</b></label>"; }
  function sv(root, id){ var e = root.querySelector("#" + id), v = +e.value; root.querySelector("#" + id + "v").textContent = fmt(v); return v; }
  function grid(R, step){ var s = "", g = step || 1; for(var i = -R; i <= R + 1e-9; i += g) s += '<line x1="' + i + '" y1="' + -R + '" x2="' + i + '" y2="' + R + '" stroke="#eee" stroke-width="' + R / 220 + '"/><line x1="' + -R + '" y1="' + i + '" x2="' + R + '" y2="' + i + '" stroke="#eee" stroke-width="' + R / 220 + '"/>';
    return s + '<line x1="' + -R + '" y1="0" x2="' + R + '" y2="0" stroke="#333" stroke-width="' + R / 130 + '"/><line x1="0" y1="' + -R + '" x2="0" y2="' + R + '" stroke="#333" stroke-width="' + R / 130 + '"/>'; }
  function curve(f, R, col, w, dash){ var seg = [], pts = [], py = null; for(var x = -R; x <= R + 1e-9; x += R / 240){ var y = f(x); if(isFinite(y) && Math.abs(y) < R * 3){ if(pts.length && (py > 0) !== (y > 0) && Math.abs(y - py) > R * 1.5){ seg.push(pts); pts = []; } pts.push(x.toFixed(3) + "," + (-y).toFixed(3)); py = y; } else if(pts.length){ seg.push(pts); pts = []; } } if(pts.length) seg.push(pts);
    return seg.map(function(p){ return p.length > 1 ? '<polyline points="' + p.join(" ") + '" fill="none" stroke="' + col + '" stroke-width="' + (w || R / 70) + '"' + (dash ? ' stroke-dasharray="' + R / 30 + " " + R / 40 + '"' : "") + "/>" : ""; }).join(""); }
  /* 끌기: svg 안 [data-dr] 점을 손가락·마우스로 옮김 → onMove(이름, x, y) */
  function drag(svg, onMove){
    var cur = null;
    function pt(e){ var p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); }
    svg.addEventListener("pointerdown", function(e){ var t = e.target.closest("[data-dr]"); if(!t) return; cur = t.getAttribute("data-dr"); try{ svg.setPointerCapture(e.pointerId); }catch(x){} e.preventDefault(); });
    svg.addEventListener("pointermove", function(e){ if(!cur) return; var p = pt(e); onMove(cur, p.x, p.y); });
    ["pointerup", "pointercancel", "lostpointercapture"].forEach(function(t){ svg.addEventListener(t, function(){ cur = null; }); });
    svg.style.touchAction = "none";
  }
  function dot(p, name, col, r){ return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + (r || 9) + '" fill="' + col + '" stroke="#fff" stroke-width="2.5" data-dr="' + name + '" style="cursor:grab"/>'; }
  function lbl(p, t, dx, dy, col){ return '<text x="' + (p[0] + (dx || 0)) + '" y="' + (p[1] + (dy || 0)) + '" font-size="17" font-weight="900" fill="' + (col || "#222") + '" text-anchor="middle">' + t + "</text>"; }
  function fit(svg, mw, mh){ try{ var bb = svg.getBBox(), w = Math.max(bb.width + 50, mw), h = Math.max(bb.height + 40, mh); svg.setAttribute("viewBox", (bb.x + bb.width / 2 - w / 2) + " " + (bb.y + bb.height / 2 - h / 2) + " " + w + " " + h); }catch(e){} }   // 글자가 너무 커지지 않게 최소 크기
  function dist(a, b){ return Math.hypot(a[0] - b[0], a[1] - b[1]); }
  function angAt(p, a, b){ var u = [a[0] - p[0], a[1] - p[1]], v = [b[0] - p[0], b[1] - p[1]]; return Math.acos(Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1]) / (Math.hypot(u[0], u[1]) * Math.hypot(v[0], v[1]) || 1)))) * 180 / Math.PI; }
  function poly(P, fill, stroke, op){ return '<polygon points="' + P.map(function(p){ return p[0].toFixed(1) + "," + p[1].toFixed(1); }).join(" ") + '" fill="' + (fill || "none") + '" fill-opacity="' + (op == null ? .25 : op) + '" stroke="' + (stroke || "#222") + '" stroke-width="2.5"/>'; }
  function seg(a, b, col, w, dash){ return '<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '" stroke="' + (col || "#222") + '" stroke-width="' + (w || 2) + '"' + (dash ? ' stroke-dasharray="6 5"' : "") + "/>"; }

  /* ⚖️ 등식 저울 (중1 일차방정식) */
  function balance(root){
    var L, Rt, x, a, msg = "";
    root.appendChild(el('<div class="tb"><span class="say" id="lbSay"></span></div>'
      + '<div class="tb"><button class="b" data-a="m1">양쪽에서 ⚫ 1개 빼기</button><button class="b" data-a="div">양쪽을 똑같이 나누기 ÷</button><button class="b" data-a="one">왼쪽에서만 ⚫ 빼 보기</button><button class="b" data-a="new">🎲 새 문제</button></div>'
      + '<svg id="lbS" viewBox="0 0 600 330"></svg>'));
    function fresh(){ x = 2 + Math.floor(Math.random() * 5); a = 1 + Math.floor(Math.random() * 3); var b = 1 + Math.floor(Math.random() * 5); L = {x: a, n: b}; Rt = {x: 0, n: a * x + b}; msg = "먼저 예상: 상자 하나(x)에는 ⚫ 몇 개가 들어 있을까요? 저울이 기울지 않게 양쪽에 똑같이 해 봐요."; }
    function side(S, cx, y){
      var items = [], s = ""; for(var i = 0; i < S.x; i++) items.push("x"); for(var j = 0; j < S.n; j++) items.push("o");
      var per = 6, w = 34;
      items.forEach(function(t, k){ var r = Math.floor(k / per), c = k % per, X = cx - (Math.min(items.length, per) * w) / 2 + c * w + 2, Y = y - 34 - r * 32;
        s += t === "x" ? '<rect x="' + X + '" y="' + Y + '" width="30" height="30" rx="5" fill="' + C1 + '"/><text x="' + (X + 15) + '" y="' + (Y + 21) + '" text-anchor="middle" font-size="17" font-weight="900" fill="#fff">x</text>' : '<circle cx="' + (X + 15) + '" cy="' + (Y + 15) + '" r="13" fill="#333"/>'; });
      return s;
    }
    function draw(){
      var wl = L.x * x + L.n, wr = Rt.x * x + Rt.n, tilt = Math.max(-12, Math.min(12, (wr - wl) * 3)), ok = wl === wr;
      var s = '<polygon points="300,300 270,330 330,330" fill="#888"/><line x1="300" y1="300" x2="300" y2="150" stroke="#888" stroke-width="8"/>'
        + '<g transform="rotate(' + tilt + ' 300 150)"><line x1="70" y1="150" x2="530" y2="150" stroke="#555" stroke-width="8" stroke-linecap="round"/>'
        + '<rect x="70" y="146" width="160" height="10" fill="#bbb"/><rect x="370" y="146" width="160" height="10" fill="#bbb"/>' + side(L, 150, 146) + side(Rt, 450, 146) + "</g>";
      root.querySelector("#lbS").innerHTML = s;
      var eq = (L.x ? (L.x > 1 ? L.x : "") + "x" : "") + (L.n ? (L.x ? " + " : "") + L.n : "") + " = " + (Rt.x ? (Rt.x > 1 ? Rt.x : "") + "x" + (Rt.n ? " + " : "") : "") + (Rt.n || (Rt.x ? "" : "0"));
      var done = L.x === 1 && !L.n && !Rt.x;
      root.querySelector("#lbSay").innerHTML = "<b>" + eq + "</b> · " + (done ? "🎉 x = <b>" + Rt.n + "</b>! 양쪽에 똑같이 하면 저울(등식)은 그대로예요 — 이것이 <b>등식의 성질</b>" : ok ? msg : "⚠️ 기울었어요! 한쪽만 바꾸면 등식이 깨져요 · [새 문제]로 다시");
    }
    root.addEventListener("click", function(e){
      var b = e.target.closest("[data-a]"); if(!b) return; var t = b.dataset.a;
      if(t === "new") fresh();
      else if(t === "m1"){ if(L.n && Rt.n){ L.n--; Rt.n--; msg = "양쪽에서 같은 만큼 뺐더니 그대로예요. 계속!"; } else msg = "빼려면 양쪽에 ⚫이 있어야 해요"; }
      else if(t === "div"){ if(L.x > 1 && !L.n && !Rt.x && Rt.n % L.x === 0){ Rt.n /= L.x; L.x = 1; msg = "양쪽을 똑같이 나눠도 그대로!"; } else msg = L.n ? "먼저 왼쪽의 ⚫을 모두 없애 봐요" : "이미 상자가 하나예요"; }
      else if(t === "one"){ if(L.n){ L.n--; } }
      draw();
    });
    fresh(); draw();
  }

  /* 🍕 원의 넓이 재배열 (중1 평면도형) */
  function circleArea(root){
    root.appendChild(el('<div class="tb">' + slider("lcn", "조각 수", 4, 48, 2, 8) + '</div><svg id="lcS" viewBox="0 0 620 300"></svg><div class="say" id="lcSay"></div>'));
    function draw(){
      var n = sv(root, "lcn"), r = 90, th = 2 * Math.PI / n, s = "", cx = 110, cy = 150;
      for(var k = 0; k < n; k++){ var a0 = k * th - Math.PI / 2, a1 = a0 + th, col = k % 2 ? C2 : C1;
        s += '<path d="M' + cx + "," + cy + " L" + (cx + r * Math.cos(a0)).toFixed(1) + "," + (cy + r * Math.sin(a0)).toFixed(1) + " A" + r + "," + r + " 0 0,1 " + (cx + r * Math.cos(a1)).toFixed(1) + "," + (cy + r * Math.sin(a1)).toFixed(1) + ' Z" fill="' + col + '" fill-opacity=".55" stroke="#fff" stroke-width="1.5"/>'; }
      var c = 2 * r * Math.sin(th / 2), x0 = 250, top = 150 - r / 2 - 4, sc = Math.min(1, 340 / ((n + 1) * c / 2)), R0 = r * sc, c0 = c * sc;
      for(var j = 0; j < n; j++){
        var up = j % 2 === 0, ax = x0 + c0 / 2 + j * c0 / 2, ay = up ? top : top + R0 * Math.cos(th / 2) + 0, pts = [];
        for(var q = 0; q <= 8; q++){ var ph = -th / 2 + th * q / 8, px = R0 * Math.sin(ph), py = R0 * Math.cos(ph); pts.push(up ? [ax + px, ay + py] : [ax - px, ay - py]); }
        s += '<path d="M' + ax.toFixed(1) + "," + ay.toFixed(1) + " " + pts.map(function(p){ return "L" + p[0].toFixed(1) + "," + p[1].toFixed(1); }).join(" ") + ' Z" fill="' + (up ? C1 : C2) + '" fill-opacity=".55" stroke="#fff" stroke-width="1"/>';
      }
      var W = (n + 1) * c0 / 2, H = R0 * Math.cos(th / 2);
      s += '<line x1="' + x0 + '" y1="' + (top + H + 26) + '" x2="' + (x0 + W) + '" y2="' + (top + H + 26) + '" stroke="#333" marker-end=""/><text x="' + (x0 + W / 2) + '" y="' + (top + H + 46) + '" text-anchor="middle" font-size="16" font-weight="900">가로 ≈ 원둘레의 반 = πr · 세로 ≈ r</text>';
      root.querySelector("#lcS").innerHTML = s;
      root.querySelector("#lcSay").innerHTML = n < 16 ? "예상: 조각을 엇갈려 붙이면 어떤 모양이 될까요? 조각 수를 늘려 보세요" : "조각이 많을수록 <b>직사각형</b>에 가까워져요 → 넓이 = πr × r = <b>πr²</b>";
    }
    root.addEventListener("input", draw); draw();
  }

  /* 📏 정비례·반비례 (중1 좌표평면과 그래프) */
  function invprop(root){
    var kind = "dir";
    root.appendChild(el('<div class="tb"><button class="b on" data-k="dir">정비례 y = ax</button><button class="b" data-k="inv">반비례 y = a/x</button>' + slider("lia", "a", -6, 6, 1, 2) + slider("lix", "점의 x", -8, 8, 0.5, 2) + '</div><svg id="liS" viewBox="-10 -10 20 20"></svg><div class="say" id="liSay"></div>'));
    function draw(){
      var a = sv(root, "lia") || 1, x = sv(root, "lix") || 0.5, R = 10, s = grid(R, 1);
      root.querySelector("#liav").textContent = fmt(a); root.querySelector("#lixv").textContent = fmt(x);   // 0은 쓸 수 없어 바꾼 값을 그대로 보여 줌
      var f = kind === "dir" ? function(t){ return a * t; } : function(t){ return Math.abs(t) < 0.05 ? NaN : a / t; }, y = f(x);
      if(kind === "inv" && isFinite(y)) s += '<rect x="' + Math.min(0, x) + '" y="' + Math.min(0, -y) + '" width="' + Math.abs(x) + '" height="' + Math.abs(y) + '" fill="' + C4 + '" fill-opacity=".35" stroke="' + C4 + '" stroke-width=".08"/>';
      if(kind === "dir" && isFinite(y)) s += '<line x1="' + x + '" y1="0" x2="' + x + '" y2="' + -y + '" stroke="' + C3 + '" stroke-width=".12" stroke-dasharray=".4 .3"/><line x1="0" y1="0" x2="' + x + '" y2="0" stroke="' + C3 + '" stroke-width=".12"/>';
      s += curve(f, R, C2, .15);
      if(isFinite(y) && Math.abs(y) < R) s += '<circle cx="' + x + '" cy="' + -y + '" r=".35" fill="' + C1 + '"/>';
      root.querySelector("#liS").innerHTML = s;
      root.querySelector("#liSay").innerHTML = !isFinite(y) ? "x = 0일 때는? 반비례에서는 0으로 나눌 수 없어요" : kind === "dir"
        ? "점 (" + fmt(x) + ", " + R2(y) + ") · y ÷ x = <b>" + fmt(a) + "</b> 늘 일정 · 그래프는 <b>원점을 지나는 직선</b> · x가 2배 → y도 2배"
        : "점 (" + fmt(x) + ", " + R2(y) + ") · 노란 직사각형 넓이 = |x × y| = <b>" + Math.abs(a) + "</b> 늘 일정 · x가 2배 → y는 ½배";
    }
    root.addEventListener("input", draw);
    root.addEventListener("click", function(e){ var b = e.target.closest("[data-k]"); if(!b) return; kind = b.dataset.k; [].forEach.call(root.querySelectorAll("[data-k]"), function(z){ z.classList.toggle("on", z.dataset.k === kind); }); draw(); });
    draw();
  }

  /* 🔷 다각형 내각의 합 (중1 평면도형) */
  function polyAngle(root){
    root.appendChild(el('<div class="tb">' + slider("lpn", "변의 수 n", 3, 12, 1, 5) + '</div><svg id="lpgS" viewBox="0 0 400 300"></svg><div class="say" id="lpgSay"></div>'));
    function draw(){
      var n = sv(root, "lpn"), cx = 200, cy = 155, r = 125, P = [], s = "", cols = [C1, C2, C3, C4, C5];
      for(var i = 0; i < n; i++){ var t = -Math.PI / 2 + i * 2 * Math.PI / n; P.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]); }
      for(var k = 1; k < n - 1; k++) s += poly([P[0], P[k], P[k + 1]], cols[(k - 1) % 5], "#fff", .45);
      s += poly(P, "none", "#222", 0);
      for(var j = 2; j < n - 1; j++) s += seg(P[0], P[j], "#222", 1.5, true);
      s += '<circle cx="' + P[0][0] + '" cy="' + P[0][1] + '" r="6" fill="#222"/>';
      root.querySelector("#lpgS").innerHTML = s;
      var tot = 180 * (n - 2);
      root.querySelector("#lpgSay").innerHTML = "예상: " + n + "각형의 내각의 합은? · 한 꼭짓점에서 대각선을 그으면 삼각형 <b>" + (n - 2) + "개</b> → 180° × " + (n - 2) + " = <b>" + tot + "°</b> · 정" + n + "각형 한 내각 = " + R2(tot / n) + "° · 외각의 합은 언제나 <b>360°</b>";
    }
    root.addEventListener("input", draw); draw();
  }

  /* 🔺 삼각형이 하나로 정해질까? (중1 작도와 합동) */
  function triDet(root){
    var mode = "sss";
    root.appendChild(el('<div class="tb"><button class="b on" data-m="sss">세 변 (SSS)</button><button class="b" data-m="sas">두 변 + 끼인각 (SAS)</button><button class="b" data-m="ssa">두 변 + 끼이지 않은 각</button></div><div class="tb" id="ltC"></div><svg id="ltS" viewBox="0 0 440 280"></svg><div class="say" id="ltSay"></div>'));
    function ctrls(){
      root.querySelector("#ltC").innerHTML = mode === "sss" ? slider("lta", "a", 1, 12, .5, 6) + slider("ltb", "b", 1, 12, .5, 5) + slider("ltc", "c", 1, 12, .5, 8)
        : mode === "sas" ? slider("ltb", "b(AC)", 1, 12, .5, 6) + slider("ltc", "c(AB)", 1, 12, .5, 8) + slider("ltA", "∠A", 10, 170, 5, 50)
        : slider("lta", "a(BC)", 1, 12, .5, 5) + slider("ltc", "c(AB)", 1, 12, .5, 8) + slider("ltA", "∠A", 10, 80, 5, 35);
    }
    function draw(){
      var g = function(id){ return root.querySelector("#" + id) ? sv(root, id) : 0; }, a = g("lta"), b = g("ltb"), c = g("ltc"), A = g("ltA") * Math.PI / 180;
      var k = 20, O = [60, 230], B = [O[0] + c * k, O[1]], Cs = [], msg;
      if(mode === "sss"){ if(a + b > c && b + c > a && a + c > b){ var ca = (b * b + c * c - a * a) / (2 * b * c), sa = Math.sqrt(1 - ca * ca); Cs.push([O[0] + b * ca * k, O[1] - b * sa * k]); msg = "세 변이 정해지면 삼각형은 <b>하나뿐</b> (SSS 합동)"; } else msg = "⚠️ 삼각형이 안 만들어져요 — <b>가장 긴 변 < 나머지 두 변의 합</b>이어야 해요"; }
      else if(mode === "sas"){ Cs.push([O[0] + b * Math.cos(A) * k, O[1] - b * Math.sin(A) * k]); msg = "두 변과 그 <b>끼인각</b>이 정해지면 하나뿐 (SAS 합동)"; }
      else { var D = a * a - c * c * Math.sin(A) * Math.sin(A);
        if(D < 0) msg = "a가 너무 짧아 삼각형이 안 생겨요";
        else { var r0 = Math.sqrt(D), t1 = c * Math.cos(A) + r0, t2 = c * Math.cos(A) - r0; [t1, t2].forEach(function(t){ if(t > 0.05) Cs.push([O[0] + t * Math.cos(A) * k, O[1] - t * Math.sin(A) * k]); }); if(Cs.length === 2 && Math.abs(t1 - t2) < 0.05) Cs.pop();
          msg = Cs.length === 2 ? "😮 조건이 같은데 삼각형이 <b>두 개</b>! 끼인각이 아니면 하나로 정해지지 않아요" : "이번엔 하나지만… a를 바꿔 보세요. 두 개가 되는 때가 있어요"; } }
      var s = "";
      if(mode === "ssa"){ var far = [O[0] + 14 * Math.cos(A) * k, O[1] - 14 * Math.sin(A) * k]; s += seg(O, far, "#999", 1.5, true); s += '<circle cx="' + B[0] + '" cy="' + B[1] + '" r="' + a * k + '" fill="none" stroke="#bbb" stroke-dasharray="5 4"/>'; }
      Cs.forEach(function(C, i){ s += poly([O, B, C], i ? C2 : C1, i ? C2 : C1, .2) + lbl(C, "C" + (Cs.length > 1 ? (i ? "₂" : "₁") : ""), 0, -10); });
      s += seg(O, B, "#222", 3) + lbl(O, "A", -12, 16) + lbl(B, "B", 10, 16);
      var svg = root.querySelector("#ltS"); svg.innerHTML = s; fit(svg, 440, 280);
      root.querySelector("#ltSay").innerHTML = msg;
    }
    root.addEventListener("input", draw);
    root.addEventListener("click", function(e){ var b = e.target.closest("[data-m]"); if(!b) return; mode = b.dataset.m; [].forEach.call(root.querySelectorAll("[data-m]"), function(z){ z.classList.toggle("on", z.dataset.m === mode); }); ctrls(); draw(); });
    ctrls(); draw();
  }

  /* 📊 히스토그램 — 계급의 크기 (중1 자료의 정리와 해석) */
  function hist(root){
    var D = [12, 15, 18, 22, 25, 25, 27, 28, 30, 31, 32, 33, 34, 35, 35, 36, 38, 39, 40, 41, 42, 44, 45, 47, 48, 52, 55, 58, 62, 68];
    root.appendChild(el('<div class="tb">' + slider("lhw", "계급의 크기", 2, 20, 1, 10) + '<label class="r" style="flex:0 0 auto"><input type="checkbox" id="lhp"> 도수분포다각형</label></div><svg id="lhS" viewBox="0 0 420 260"></svg><div class="say" id="lhSay">예시: 우리 반 30명의 통학 시간(분) · 계급의 크기를 바꾸면 모양이 어떻게 될까요?</div>'));
    function draw(){
      var w = sv(root, "lhw"), lo = Math.floor(10 / w) * w, bins = [], s = "";
      for(var x = lo; x <= 70; x += w) bins.push({a: x, n: 0}); D.forEach(function(v){ var i = Math.floor((v - lo) / w); if(bins[i]) bins[i].n++; });
      while(bins.length && !bins[bins.length - 1].n) bins.pop();
      var mx = Math.max.apply(null, bins.map(function(b){ return b.n; })), X = function(v){ return 30 + (v - lo) / (bins.length * w) * 370; }, Y = function(n){ return 225 - n / mx * 190; };
      bins.forEach(function(b){ s += '<rect x="' + X(b.a) + '" y="' + Y(b.n) + '" width="' + (X(b.a + w) - X(b.a)) + '" height="' + (225 - Y(b.n)) + '" fill="' + C1 + '" fill-opacity=".6" stroke="#fff"/>'; if(b.n) s += '<text x="' + (X(b.a) + X(b.a + w)) / 2 + '" y="' + (Y(b.n) - 4) + '" text-anchor="middle" font-size="12" font-weight="800">' + b.n + "</text>"; });
      bins.forEach(function(b, i){ if(i % Math.ceil(bins.length / 8) === 0) s += '<text x="' + X(b.a) + '" y="242" text-anchor="middle" font-size="11">' + b.a + "</text>"; });
      if(root.querySelector("#lhp").checked){ var pts = [[X(lo - w / 2), 225]].concat(bins.map(function(b){ return [X(b.a + w / 2), Y(b.n)]; })).concat([[X(lo + bins.length * w + w / 2), 225]]); s += '<polyline points="' + pts.map(function(p){ return p.join(","); }).join(" ") + '" fill="none" stroke="' + C2 + '" stroke-width="2.5"/>'; }
      s += '<line x1="25" y1="225" x2="405" y2="225" stroke="#333"/>';
      root.querySelector("#lhS").innerHTML = s;
      root.querySelector("#lhSay").innerHTML = "계급 " + bins.length + "개 · " + (w <= 4 ? "너무 잘게 나누면 들쭉날쭉해 경향이 안 보여요" : w >= 16 ? "너무 크게 나누면 자세한 모양이 사라져요" : "알맞은 크기면 <b>가운데가 높은 모양</b>이 잘 보여요") + " · 막대 넓이의 합 = 계급의 크기 × 도수의 합";
    }
    root.addEventListener("input", draw); draw();
  }

  /* ✖️ 연립방정식 = 두 직선 (중2) */
  function sysLines(root){
    root.appendChild(el('<div class="tb">' + slider("ls1", "①기울기", -4, 4, .5, 1) + slider("lk1", "①y절편", -8, 8, 1, 1) + slider("ls2", "②기울기", -4, 4, .5, -1) + slider("lk2", "②y절편", -8, 8, 1, 5) + '</div><svg id="lsS" viewBox="-10 -10 20 20"></svg><div class="say" id="lsSay2"></div>'));
    function eqs(m, k){ return "y = " + (m ? (m === 1 ? "" : m === -1 ? "−" : fmt(m)) + "x" : "") + (k ? (m ? (k > 0 ? " + " + k : " − " + -k) : fmt(k)) : (m ? "" : "0")); }
    function draw(){
      var m1 = sv(root, "ls1"), k1 = sv(root, "lk1"), m2 = sv(root, "ls2"), k2 = sv(root, "lk2"), R = 10, s = grid(R, 1);
      s += curve(function(x){ return m1 * x + k1; }, R, C1, .16) + curve(function(x){ return m2 * x + k2; }, R, C2, .16, m1 === m2 && k1 === k2);
      var msg;
      if(m1 === m2){ msg = k1 === k2 ? "두 직선이 <b>겹쳐요</b> → 해가 <b>무수히 많아요</b>" : "두 직선이 <b>평행</b> → 만나지 않으니 <b>해가 없어요</b>"; }
      else { var x = (k2 - k1) / (m1 - m2), y = m1 * x + k1; s += '<circle cx="' + x + '" cy="' + -y + '" r=".38" fill="#222"/>'; msg = "두 직선이 한 점 (" + R2(x) + ", " + R2(y) + ")에서 만나요 → 그 점이 <b>연립방정식의 해</b>"; }
      root.querySelector("#lsS").innerHTML = s;
      root.querySelector("#lsSay2").innerHTML = '<span style="color:' + C1 + '">① ' + eqs(m1, k1) + '</span> · <span style="color:' + C2 + '">② ' + eqs(m2, k2) + "</span> — " + msg;
    }
    root.addEventListener("input", draw); draw();
  }

  /* ⭕ 외심·내심 (중2 삼각형의 성질) — 꼭짓점을 끌어 봐요 */
  function centers(root){
    var P = {A: [90, 230], B: [350, 240], C: [200, 60]}, mode = "out";
    root.appendChild(el('<div class="tb"><button class="b on" data-m="out">외심 (세 꼭짓점까지 같은 거리)</button><button class="b" data-m="in">내심 (세 변까지 같은 거리)</button></div><svg id="lxS" viewBox="0 0 440 300"></svg><div class="say" id="lxSay"></div>'));
    function draw(){
      var A = P.A, B = P.B, C = P.C, s = poly([A, B, C], "#fff", "#222", 1), msg;
      if(mode === "out"){
        var d = 2 * (A[0] * (B[1] - C[1]) + B[0] * (C[1] - A[1]) + C[0] * (A[1] - B[1])) || 1e-9, sq = function(p){ return p[0] * p[0] + p[1] * p[1]; };
        var O = [(sq(A) * (B[1] - C[1]) + sq(B) * (C[1] - A[1]) + sq(C) * (A[1] - B[1])) / d, (sq(A) * (C[0] - B[0]) + sq(B) * (A[0] - C[0]) + sq(C) * (B[0] - A[0])) / d], r = dist(O, A);
        s += '<circle cx="' + O[0] + '" cy="' + O[1] + '" r="' + r + '" fill="' + C1 + '" fill-opacity=".06" stroke="' + C1 + '" stroke-width="2"/>' + [A, B, C].map(function(p){ return seg(O, p, C1, 2, true); }).join("") + '<circle cx="' + O[0] + '" cy="' + O[1] + '" r="6" fill="' + C1 + '"/>';
        var big = Math.max(angAt(A, B, C), angAt(B, A, C), angAt(C, A, B));
        msg = "OA = " + R2(dist(O, A) / 20) + " · OB = " + R2(dist(O, B) / 20) + " · OC = " + R2(dist(O, C) / 20) + " → 늘 같아요 · " + (big > 90.5 ? "둔각삼각형: 외심이 <b>밖</b>에" : big > 89.5 ? "직각삼각형: 외심이 <b>빗변의 중점</b>에" : "예각삼각형: 외심이 <b>안</b>에");
      } else {
        var a = dist(B, C), b = dist(A, C), c = dist(A, B), p = a + b + c, I = [(a * A[0] + b * B[0] + c * C[0]) / p, (a * A[1] + b * B[1] + c * C[1]) / p];
        var area = Math.abs((B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1])) / 2, r2 = 2 * area / p;
        s += '<circle cx="' + I[0] + '" cy="' + I[1] + '" r="' + r2 + '" fill="' + C3 + '" fill-opacity=".1" stroke="' + C3 + '" stroke-width="2"/>' + [A, B, C].map(function(q){ return seg(I, q, C3, 1.5, true); }).join("") + '<circle cx="' + I[0] + '" cy="' + I[1] + '" r="6" fill="' + C3 + '"/>';
        msg = "내심에서 세 변까지 거리 = <b>" + R2(r2 / 20) + "</b>로 모두 같아요 · 세 내각의 이등분선이 한 점에서 만나요 · 내심은 언제나 <b>안</b>에";
      }
      s += dot(A, "A", C2) + dot(B, "B", C2) + dot(C, "C", C2) + lbl(A, "A", -16, 18) + lbl(B, "B", 16, 18) + lbl(C, "C", 0, -14);
      root.querySelector("#lxS").innerHTML = s; root.querySelector("#lxSay").innerHTML = "꼭짓점을 끌어 봐요 · " + msg;
    }
    drag(root.querySelector("#lxS"), function(n, x, y){ P[n] = [Math.max(10, Math.min(430, x)), Math.max(10, Math.min(290, y))]; draw(); });
    root.addEventListener("click", function(e){ var b = e.target.closest("[data-m]"); if(!b) return; mode = b.dataset.m; [].forEach.call(root.querySelectorAll("[data-m]"), function(z){ z.classList.toggle("on", z.dataset.m === mode); }); draw(); });
    draw();
  }

  /* ▱ 평행사변형 (중2 사각형의 성질) */
  function paraLab(root){
    var P = {A: [80, 220], B: [300, 220], D: [150, 90]};
    root.appendChild(el('<svg id="lqpS" viewBox="0 0 440 290"></svg><div class="say" id="lqpSay"></div>'));
    function draw(){
      var A = P.A, B = P.B, D = P.D, C = [B[0] + D[0] - A[0], B[1] + D[1] - A[1]], O = [(A[0] + C[0]) / 2, (A[1] + C[1]) / 2], s = poly([A, B, C, D], C5, C5, .15);
      s += seg(A, C, C1, 2) + seg(B, D, C2, 2) + '<circle cx="' + O[0] + '" cy="' + O[1] + '" r="5" fill="#222"/>' + lbl(O, "O", 14, -6);
      s += dot(A, "A", "#222") + dot(B, "B", "#222") + dot(D, "D", "#222") + '<circle cx="' + C[0] + '" cy="' + C[1] + '" r="7" fill="#999"/>' + lbl(A, "A", -14, 18) + lbl(B, "B", 14, 18) + lbl(C, "C", 14, -6) + lbl(D, "D", -14, -6);
      var u = 20, ab = dist(A, B), ad = dist(A, D), ac = dist(A, C), bd = dist(B, D), ang = angAt(A, B, D), dg = angAt(O, A, B);
      var kind = Math.abs(ang - 90) < 2 && Math.abs(ab - ad) < 4 ? "정사각형" : Math.abs(ang - 90) < 2 ? "직사각형" : Math.abs(ab - ad) < 4 ? "마름모" : "";
      root.querySelector("#lqpS").innerHTML = s;
      root.querySelector("#lqpSay").innerHTML = "A·B·D를 끌어 봐요 · 대각선: AO = " + R2(ac / 2 / u) + ", OC = " + R2(ac / 2 / u) + " · BO = " + R2(bd / 2 / u) + ", OD = " + R2(bd / 2 / u) + " → <b>서로를 이등분</b> · ∠A = ∠C = " + Math.round(ang) + "°"
        + (kind ? " · 🎉 <b>" + kind + "</b>! " + (kind === "직사각형" ? "대각선 길이가 같아요" : kind === "마름모" ? "대각선이 수직(" + Math.round(dg) + "°)" : "대각선 길이 같고 수직") : "");
    }
    drag(root.querySelector("#lqpS"), function(n, x, y){ P[n] = [Math.max(10, Math.min(430, x)), Math.max(10, Math.min(280, y))]; draw(); });
    draw();
  }

  /* ◔ 원주각 (중3 원의 성질) */
  function inscribed(root){
    var cx = 220, cy = 150, r = 115, t = {A: 200, B: 340, P: 95};
    root.appendChild(el('<svg id="lnS" viewBox="0 0 440 300"></svg><div class="say" id="lnSay"></div>'));
    function at(d){ var a = d * Math.PI / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; }
    function draw(){
      var A = at(t.A), B = at(t.B), P = at(t.P), O = [cx, cy], s = '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="#333" stroke-width="2"/>';
      s += poly([A, O, B], C1, C1, .12) + seg(P, A, C2, 2.5) + seg(P, B, C2, 2.5) + '<circle cx="' + cx + '" cy="' + cy + '" r="4" fill="#222"/>' + lbl(O, "O", 0, -10);
      s += dot(A, "A", "#222") + dot(B, "B", "#222") + dot(P, "P", C2) + lbl(A, "A", (A[0] - cx) / 6, (A[1] - cy) / 6 + 6) + lbl(B, "B", (B[0] - cx) / 6, (B[1] - cy) / 6 + 6) + lbl(P, "P", (P[0] - cx) / 6, (P[1] - cy) / 6 + 6, C2);
      var ip = angAt(P, A, B), cen = angAt(O, A, B);
      root.querySelector("#lnS").innerHTML = s;
      root.querySelector("#lnSay").innerHTML = "점 P를 원 위로 움직여 봐요 · 원주각 ∠APB = <b>" + Math.round(ip) + "°</b> · 중심각 ∠AOB = " + Math.round(cen) + "°"
        + (Math.abs(ip * 2 - cen) < 1.5 ? " → 원주각은 중심각의 <b>½</b>, P가 어디 있어도 그대로!" : " → P가 반대쪽 호에 오면 180° − " + Math.round(cen / 2) + "° = " + Math.round(180 - cen / 2) + "°") + (Math.abs(cen - 180) < 2 ? " · 지름 위 원주각은 <b>90°</b>" : "");
    }
    drag(root.querySelector("#lnS"), function(n, x, y){ var d = Math.atan2(y - cy, x - cx) * 180 / Math.PI; t[n] = d; draw(); });
    draw();
  }

  /* 📐 삼각비 (중3) */
  function trig(root){
    root.appendChild(el('<div class="tb">' + slider("lgA", "∠A", 5, 85, 1, 35) + slider("lgk", "크기", 1, 3, .25, 2) + '</div><div class="two"><svg id="ltrS" viewBox="0 0 330 250"></svg><div class="say" id="ltrSay" style="align-self:center"></div></div>'));
    function draw(){
      var A = sv(root, "lgA"), k = sv(root, "lgk"), a = A * Math.PI / 180, h = 1, base = Math.cos(a) * h, ht = Math.sin(a) * h, sc = 70 * k / Math.max(1, (k * base * 70 > 300 ? k * base * 70 / 300 : 1));
      var P0 = [20, 230], P1 = [20 + base * sc * 1.6, 230], P2 = [20 + base * sc * 1.6, 230 - ht * sc * 1.6];
      var s = poly([P0, P1, P2], C4, "#222", .25) + '<rect x="' + (P1[0] - 12) + '" y="' + (P1[1] - 12) + '" width="12" height="12" fill="none" stroke="#222"/>' + lbl(P0, "A", -8, 18) + lbl(P1, "C", 8, 18) + lbl(P2, "B", 10, -6);
      var hyp = dist(P0, P2) / 40, bs = dist(P0, P1) / 40, hh = dist(P1, P2) / 40;
      s += '<text x="' + (P0[0] + P2[0]) / 2 + '" y="' + ((P0[1] + P2[1]) / 2 - 8) + '" font-size="13" fill="' + C2 + '" font-weight="800">빗변 ' + R2(hyp) + '</text><text x="' + (P0[0] + P1[0]) / 2 + '" y="248" font-size="13" fill="' + C1 + '" font-weight="800">밑변 ' + R2(bs) + '</text><text x="' + (P1[0] + 4) + '" y="' + (P1[1] + P2[1]) / 2 + '" font-size="13" fill="' + C3 + '" font-weight="800">높이 ' + R2(hh) + "</text>";
      var svg = root.querySelector("#ltrS"); svg.innerHTML = s; fit(svg, 330, 250);
      root.querySelector("#ltrSay").innerHTML = "예상: 삼각형을 크게 하면 비율도 커질까요?<br><br>sin A = 높이/빗변 = <b>" + Math.sin(a).toFixed(3) + "</b><br>cos A = 밑변/빗변 = <b>" + Math.cos(a).toFixed(3) + "</b><br>tan A = 높이/밑변 = <b>" + Math.tan(a).toFixed(3) + "</b><br><br>크기를 바꿔도 <b>각이 같으면 비는 그대로</b> (닮음)" + (A === 30 || A === 45 || A === 60 ? " · " + A + "°는 외워 둘 특별한 각!" : "");
    }
    root.addEventListener("input", draw); draw();
  }

  /* 🎢 이차함수 평행이동 (중3) */
  function vertexLab(root){
    root.appendChild(el('<div class="tb">' + slider("lva", "a", -3, 3, .5, 1) + slider("lvp", "p", -6, 6, 1, 2) + slider("lvq", "q", -6, 6, 1, -3) + '</div><svg id="lvS" viewBox="-10 -10 20 20"></svg><div class="say" id="lvSay"></div>'));
    function draw(){
      var a = sv(root, "lva") || .5, p = sv(root, "lvp"), q = sv(root, "lvq"), R = 10, s = grid(R, 1);
      root.querySelector("#lvav").textContent = fmt(a);   // a=0은 포물선이 아니라 0.5로 그리므로 표시도 맞춤
      s += curve(function(x){ return a * x * x; }, R, "#999", .1, true) + curve(function(x){ return a * (x - p) * (x - p) + q; }, R, C2, .17);
      s += '<line x1="' + p + '" y1="-10" x2="' + p + '" y2="10" stroke="' + C1 + '" stroke-width=".08" stroke-dasharray=".4 .3"/><circle cx="' + p + '" cy="' + -q + '" r=".35" fill="' + C1 + '"/>';
      s += '<line x1="0" y1="0" x2="' + p + '" y2="' + -q + '" stroke="' + C3 + '" stroke-width=".12" marker-end=""/>';
      root.querySelector("#lvS").innerHTML = s;
      root.querySelector("#lvSay").innerHTML = "y = " + (a === 1 ? "" : a === -1 ? "−" : fmt(a)) + (p ? "(x " + (p < 0 ? "+ " + -p : "− " + p) + ")²" : "x²") + (q ? (q < 0 ? " − " + -q : " + " + q) : "") + " · 회색 y = " + fmt(a) + "x²을 x축으로 <b>" + fmt(p) + "</b>, y축으로 <b>" + fmt(q) + "</b>만큼 옮긴 것 · 꼭짓점 <b>(" + fmt(p) + ", " + fmt(q) + ")</b> · 축 x = " + fmt(p) + " · " + (a > 0 ? "아래로 볼록 → 최솟값 " + fmt(q) : "위로 볼록 → 최댓값 " + fmt(q));
    }
    root.addEventListener("input", draw); draw();
  }

  /* √ 제곱근을 수직선에 (중3 제곱근과 실수) */
  function sqrtLab(root){
    var V = [[1, 1], [2, 1], [2, 2], [3, 1], [3, 2]];
    root.appendChild(el('<div class="tb">' + V.map(function(v, i){ return '<button class="b' + (i ? "" : " on") + '" data-v="' + i + '">넓이 ' + (v[0] * v[0] + v[1] * v[1]) + "</button>"; }).join("") + '</div><svg id="lrtS" viewBox="0 0 440 300"></svg><div class="say" id="lrtSay"></div>'));
    var cur = 0;
    function draw(){
      var a = V[cur][0], b = V[cur][1], n = a * a + b * b, u = 36, ox = 60, oy = 250, s = "";
      for(var i = 0; i <= 10; i++){ s += '<line x1="' + (ox + i * u) + '" y1="' + (oy - 6 * u) + '" x2="' + (ox + i * u) + '" y2="' + oy + '" stroke="#eee"/>'; } for(var j = 0; j <= 6; j++) s += '<line x1="' + ox + '" y1="' + (oy - j * u) + '" x2="' + (ox + 10 * u) + '" y2="' + (oy - j * u) + '" stroke="#eee"/>';
      var p0 = [ox, oy], p1 = [ox + a * u, oy - b * u], p2 = [ox + (a - b) * u, oy - (a + b) * u], p3 = [ox - b * u, oy - a * u];
      var sh = b * u; p0 = [p0[0] + sh, p0[1]]; p1 = [p1[0] + sh, p1[1]]; p2 = [p2[0] + sh, p2[1]]; p3 = [p3[0] + sh, p3[1]];
      s += poly([[ox, oy], [ox + (a + b) * u, oy], [ox + (a + b) * u, oy - (a + b) * u], [ox, oy - (a + b) * u]], "none", "#bbb", 0) + poly([p0, p1, p2, p3], C1, C1, .3);
      s += '<text x="' + (p0[0] + p2[0]) / 2 + '" y="' + ((p0[1] + p2[1]) / 2 + 6) + '" text-anchor="middle" font-size="16" font-weight="900">넓이 ' + n + "</text>";
      var L = Math.sqrt(n), arcEnd = [p0[0] + L * u, oy];
      s += '<line x1="' + (ox - 10) + '" y1="' + oy + '" x2="' + (ox + 10.5 * u) + '" y2="' + oy + '" stroke="#333" stroke-width="2"/>';
      for(var t = 0; t <= 9; t++) s += '<text x="' + (p0[0] + t * u) + '" y="' + (oy + 20) + '" text-anchor="middle" font-size="12">' + t + "</text>";
      s += '<path d="M' + p1[0] + "," + p1[1] + " A" + L * u + "," + L * u + " 0 0,1 " + arcEnd[0] + "," + arcEnd[1] + '" fill="none" stroke="' + C2 + '" stroke-width="2" stroke-dasharray="6 4"/><circle cx="' + arcEnd[0] + '" cy="' + oy + '" r="6" fill="' + C2 + '"/>' + lbl(arcEnd, "√" + n, 0, -12, C2);
      root.querySelector("#lrtS").innerHTML = s;
      root.querySelector("#lrtSay").innerHTML = "큰 정사각형 " + (a + b) * (a + b) + " − 직각삼각형 4개 " + 2 * a * b + " = 기운 정사각형 넓이 <b>" + n + "</b> → 한 변 = <b>√" + n + "</b> ≈ " + L.toFixed(3) + " · 컴퍼스로 옮기면 수직선 위의 점! " + (Math.round(L) === L ? "(이건 유리수)" : "(순환하지 않는 무한소수 = <b>무리수</b>)");
    }
    root.addEventListener("click", function(e){ var b = e.target.closest("[data-v]"); if(!b) return; cur = +b.dataset.v; [].forEach.call(root.querySelectorAll("[data-v]"), function(z){ z.classList.toggle("on", +z.dataset.v === cur); }); draw(); });
    draw();
  }

  /* 📏 대푯값 — 평균·중앙값과 극단값 (중3 대푯값과 산포도) */
  function meanLab(root){
    var V = [4, 5, 5, 6, 7, 7, 7, 8, 9];
    root.appendChild(el('<div class="tb"><span class="say" style="font-size:15px">점(학생 9명의 한 달 독서 권수, 예시)을 좌우로 끌어 봐요 · 한 명이 아주 많이 읽으면?</span><button class="b" data-r="1">↺ 처음</button></div><svg id="lmS" viewBox="0 0 440 230"></svg><div class="say" id="lmSay"></div>'));
    var X = function(v){ return 30 + v * 19; };
    function draw(){
      var s = '<line x1="25" y1="160" x2="420" y2="160" stroke="#333" stroke-width="2"/>', cnt = {};
      for(var t = 0; t <= 20; t += 2) s += '<text x="' + X(t) + '" y="180" text-anchor="middle" font-size="12">' + t + "</text>";
      V.forEach(function(v, i){ var k = Math.round(v * 2) / 2; cnt[k] = (cnt[k] || 0) + 1; s += '<circle cx="' + X(v) + '" cy="' + (160 - cnt[k] * 20) + '" r="9" fill="' + C1 + '" stroke="#fff" stroke-width="2" data-dr="' + i + '" style="cursor:grab"/>'; });
      var S = V.slice().sort(function(a, b){ return a - b; }), n = S.length, mean = S.reduce(function(a, b){ return a + b; }, 0) / n, med = n % 2 ? S[(n - 1) / 2] : (S[n / 2 - 1] + S[n / 2]) / 2;
      var sd = Math.sqrt(S.reduce(function(a, b){ return a + (b - mean) * (b - mean); }, 0) / n);
      s += '<line x1="' + X(mean) + '" y1="20" x2="' + X(mean) + '" y2="160" stroke="' + C2 + '" stroke-width="3"/><text x="' + X(mean) + '" y="16" text-anchor="middle" font-size="13" font-weight="900" fill="' + C2 + '">평균 ' + mean.toFixed(1) + "</text>";
      s += '<line x1="' + X(med) + '" y1="40" x2="' + X(med) + '" y2="160" stroke="' + C3 + '" stroke-width="3" stroke-dasharray="6 4"/><text x="' + X(med) + '" y="205" text-anchor="middle" font-size="13" font-weight="900" fill="' + C3 + '">중앙값 ' + fmt(med) + "</text>";
      var svg = root.querySelector("#lmS"); svg.innerHTML = s;
      root.querySelector("#lmSay").innerHTML = "평균 <b>" + mean.toFixed(1) + "</b> · 중앙값 <b>" + fmt(med) + "</b> · 표준편차 " + sd.toFixed(2) + " → " + (Math.abs(mean - med) > 1.5 ? "극단값이 있으면 평균은 크게 끌려가고 <b>중앙값은 덜 흔들려요</b>" : "자료가 고르게 퍼지면 평균과 중앙값이 비슷해요");
    }
    drag(root.querySelector("#lmS"), function(i, x){ V[+i] = Math.max(0, Math.min(20, Math.round((x - 30) / 19 * 2) / 2)); draw(); });
    root.addEventListener("click", function(e){ if(e.target.closest("[data-r]")){ V = [4, 5, 5, 6, 7, 7, 7, 8, 9]; draw(); } });
    draw();
  }

  var F = {sieve: sieve, pyth: pyth, qe: qe, prob: prob, scatter: scatter, graph: graph,
    balance: balance, circle: circleArea, invprop: invprop, polyang: polyAngle, tridet: triDet, hist: hist,
    sys: sysLines, center: centers, para: paraLab, inscribed: inscribed, trig: trig, vertex: vertexLab, sqrt: sqrtLab, mean: meanLab};
  window.TT_LAB = {
    list: LIST,
    mount: function(host, id){ css(); host.innerHTML = ""; if(!F[id]){ host.textContent = "이 실험은 아직 없어요"; return; } var w = document.createElement("div"); w.style.cssText = "height:100%;display:flex;flex-direction:column;min-height:0"; host.appendChild(w); F[id](w); }
  };
})();
