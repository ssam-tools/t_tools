/* 📐 고1 수학 미리 보기 · 만지는 그림 — study.html 의 개념 카드가 fig: ["이름"] 으로 부릅니다.
   HMFIG.이름(칸) 을 부르면 그 칸 안에 그림을 그리고 누르기까지 스스로 처리합니다. 바깥 파일·통신 없음.
   sort 차수 순서 세우기 · grid 곱셈표 전개 · cube (a+b)³ 정육면체 자르기 · sq3 (a+b+c)² 넓이 · cut a²+b² 만들기 · div 세로 나눗셈 한 줄씩
   jidangmath가 Claude와 함께 제작 */
(function(){
  "use strict";
  var X2 = "x<sup>2</sup>", X3 = "x<sup>3</sup>", INK = "#2B2111";
  var COL = {a3: ["#F39A3D", "#E07F1C", "#C96A0C"], a2b: ["#FFDB7A", "#F7C64B", "#E3AE2C"], ab2: ["#A9DDB8", "#86CB9A", "#66B37D"], b3: ["#F5AFA0", "#EB8E7B", "#D9725D"]};
  function on(el, fn){ el.onclick = function(e){ var b = e.target.closest("[data-hmf]"); if(b && el.contains(b)) fn(b.getAttribute("data-hmf"), b); }; }
  function msg(t, ok){ return '<p class="hmfMsg' + (ok ? " ok" : "") + '" aria-live="polite">' + t + "</p>"; }
  function again(){ return '<button class="hmfBtn" data-hmf="again">↺ 다시 해 보기</button>'; }

  function sort(el){
    var T = [{h: "+ 3x", d: 1}, {h: "− 2", d: 0}, {h: X3, d: 3}, {h: "− 4" + X2, d: 2}], got = [], bad = -1, m = "차수가 <b>가장 높은 항</b>부터 차례로 눌러 보세요.";
    function draw(){
      var done = got.length === T.length;
      el.innerHTML = '<div class="hmfRow">' + T.map(function(t, i){ return '<button class="hmfChip' + (i === bad ? " no" : "") + '" data-hmf="' + i + '"' + (got.indexOf(i) >= 0 ? " disabled" : "") + ">" + t.h + "</button>"; }).join("") + "</div>"
        + '<div class="hmfLine">' + (got.length ? got.map(function(i){ return "<span>" + T[i].h + "</span>"; }).join(" ") : '<i>여기에 줄을 세워요</i>') + "</div>" + msg(m, done) + (done ? again() : "");
    }
    on(el, function(a){
      if(a === "again"){ got = []; bad = -1; m = "차수가 <b>가장 높은 항</b>부터 차례로 눌러 보세요."; return draw(); }
      var i = +a, top = Math.max.apply(null, T.filter(function(t, j){ return got.indexOf(j) < 0; }).map(function(t){ return t.d; }));
      if(T[i].d === top){ got.push(i); bad = -1; m = got.length === T.length ? "내림차순 완성! 차수가 3 → 2 → 1 → 0 으로 내려가요." : "좋아요. 남은 것 중 가장 높은 차수는?"; }
      else { bad = i; m = "아직이에요. 이 항은 " + T[i].d + "차인데, 더 높은 차수의 항이 남아 있어요."; }
      draw();
    });
    draw();
  }

  function grid(el){
    var top = [X2, "− 2x", "+ 4"], left = ["x", "+ 3"], P = [[X3, "− 2" + X2, "+ 4x"], ["+ 3" + X2, "− 6x", "+ 12"]], K = [["", "s", "t"], ["s", "t", ""]], seen = {};
    function draw(){
      var n = Object.keys(seen).length, all = n === 6;
      el.innerHTML = '<table class="hmfGrid"><tr><th>×</th>' + top.map(function(t){ return "<th>" + t + "</th>"; }).join("") + "</tr>" + P.map(function(r, i){ return "<tr><th>" + left[i] + "</th>" + r.map(function(c, j){ var k = i + "" + j; return '<td><button data-hmf="' + k + '" class="' + (seen[k] ? "on " + (all ? K[i][j] : "") : "") + '" aria-label="' + (seen[k] ? "" : "눌러서 곱하기") + '">' + (seen[k] ? c : "?") + "</button></td>"; }).join("") + "</tr>"; }).join("") + "</table>"
        + msg(all ? "같은 색이 동류항이에요. − 2" + X2 + " + 3" + X2 + " = " + X2 + ", 4x − 6x = − 2x<br><b>" + X3 + " + " + X2 + " − 2x + 12</b>" : "빈칸을 눌러 (x + 3)(" + X2 + " − 2x + 4) 를 하나씩 곱해 보세요. " + n + " / 6", all) + (all ? again() : "");
    }
    on(el, function(a){ if(a === "again") seen = {}; else seen[a] = 1; draw(); });
    draw();
  }

  /* 정육면체 8조각: 축마다 a(긴 쪽)·b(짧은 쪽) */
  function cubeSvg(g, pick){
    var A = 74, B = 40, L = [A, B], out = "", box = [], c = Math.cos(Math.PI / 6), s = .5;
    for(var i = 0; i < 2; i++) for(var j = 0; j < 2; j++) for(var k = 0; k < 2; k++) box.push([i, j, k]);
    box.sort(function(p, q){ return (p[0] + p[1] + p[2]) - (q[0] + q[1] + q[2]); });
    function pt(x, y, z){ return (150 + (x - y) * c).toFixed(1) + "," + (150 + (x + y) * s - z).toFixed(1); }
    box.forEach(function(q){
      var o = q.map(function(v){ return v ? A + g : 0; }), w = q.map(function(v){ return L[v]; }), x = o[0] - g / 2, y = o[1] - g / 2, z = o[2] - g / 2, X = x + w[0], Y = y + w[1], Z = z + w[2];
      var key = ["a3", "a2b", "ab2", "b3"][q[0] + q[1] + q[2]], C = COL[key], op = pick && pick !== key ? .16 : 1;
      out += '<g opacity="' + op + '" stroke="' + INK + '" stroke-width="1.2" stroke-linejoin="round">'
        + '<polygon fill="' + C[0] + '" points="' + [pt(x, y, Z), pt(X, y, Z), pt(X, Y, Z), pt(x, Y, Z)].join(" ") + '"/>'
        + '<polygon fill="' + C[1] + '" points="' + [pt(x, Y, z), pt(X, Y, z), pt(X, Y, Z), pt(x, Y, Z)].join(" ") + '"/>'
        + '<polygon fill="' + C[2] + '" points="' + [pt(X, y, z), pt(X, Y, z), pt(X, Y, Z), pt(X, y, Z)].join(" ") + '"/></g>';
    });
    return '<svg viewBox="0 -25 300 345" role="img" aria-label="한 모서리가 a+b인 정육면체를 여덟 조각으로 나눈 그림">' + out + "</svg>";
  }
  function cube(el){
    var pick = "", N = {a3: ["a<sup>3</sup>", 1, "a × a × a 큰 정육면체"], a2b: ["a<sup>2</sup>b", 3, "a × a × b 납작한 판"], ab2: ["ab<sup>2</sup>", 3, "a × b × b 긴 막대"], b3: ["b<sup>3</sup>", 1, "b × b × b 작은 정육면체"]}, g = 0;
    el.innerHTML = '<div class="hmfCube"></div><label class="hmfSl">붙이기 <input type="range" min="0" max="44" value="0" aria-label="조각 벌리기"> 벌리기</label><div class="hmfRow"></div><div class="hmfOut"></div>';
    var box = el.querySelector(".hmfCube"), row = el.querySelector(".hmfRow"), out = el.querySelector(".hmfOut"), r = el.querySelector("input");
    function draw(){
      box.innerHTML = cubeSvg(g, pick);
      row.innerHTML = Object.keys(N).map(function(k){ return '<button class="hmfChip" data-hmf="' + k + '" aria-pressed="' + (pick === k) + '" style="background:' + COL[k][0] + '">' + N[k][0] + "</button>"; }).join("");
      out.innerHTML = msg(pick ? "<b>" + N[pick][0] + " 조각은 " + N[pick][1] + "개</b> · " + N[pick][2] : g > 20 ? "이제 색깔 단추를 눌러 같은 조각이 몇 개인지 세어 보세요." : "한 모서리가 a + b 인 정육면체예요. 막대를 밀어 벌려 보세요.", !!pick);
    }
    r.oninput = function(){ g = +r.value; draw(); };
    on(el, function(a){ pick = pick === a ? "" : a; if(pick && g < 20){ g = 44; r.value = 44; } draw(); });
    draw();
  }

  function sqSvg(names, w, off, tap){
    var c = {ab: COL.a2b[0], bc: COL.ab2[0], ac: COL.b3[0]}, at = [30], h = "", i, j;
    for(i = 1; i < w.length; i++) at.push(at[i - 1] + w[i - 1]);
    for(i = 0; i < w.length; i++){
      h += '<text x="' + (at[i] + w[i] / 2) + '" y="20" text-anchor="middle" font-weight="700">' + names[i] + '</text><text x="16" y="' + (at[i] + w[i] / 2 + 5) + '" text-anchor="middle" font-weight="700">' + names[i] + "</text>";
      for(j = 0; j < w.length; j++){
        var k = names[Math.min(i, j)] + names[Math.max(i, j)], gone = off && off[i + "" + j];
        h += "<g" + (tap && i !== j ? ' data-hmf="' + i + j + '" style="cursor:pointer" tabindex="0" role="button" aria-label="ab 조각 ' + (gone ? "되돌리기" : "떼어 내기") + '"' : "") + '><rect x="' + at[j] + '" y="' + at[i] + '" width="' + w[j] + '" height="' + w[i] + '" fill="' + (gone ? "transparent" : c[k] || "#fff") + '" stroke="' + INK + '" stroke-width="1.5"' + (gone ? ' stroke-dasharray="5 5" opacity=".45"' : "") + '/><text x="' + (at[j] + w[j] / 2) + '" y="' + (at[i] + w[i] / 2 + 5) + '" text-anchor="middle"' + (gone ? ' opacity=".35"' : "") + ">" + (i === j ? names[i] + '<tspan dy="-6" font-size="11">2</tspan>' : k) + "</text></g>";
      }
    }
    var W = at[w.length - 1] + w[w.length - 1] + 6;
    return '<svg viewBox="0 0 ' + W + " " + W + '" font-size="16" fill="' + INK + '" role="group" aria-label="정사각형 넓이 그림">' + h + "</svg>";
  }
  function sq3(el){ el.innerHTML = '<div class="hmfSq">' + sqSvg(["a", "b", "c"], [110, 80, 50]) + "</div>" + msg("한 변이 a + b + c 인 정사각형이에요. 같은 색 칸이 <b>2개씩</b> 있어서 2ab, 2bc, 2ca 가 돼요."); }
  function cut(el){
    var off = {};
    function draw(){
      var n = Object.keys(off).length;
      el.innerHTML = '<div class="hmfSq">' + sqSvg(["a", "b"], [150, 80], off, true) + "</div>"
        + msg(n === 0 ? "전체 넓이는 (a + b)<sup>2</sup>. a<sup>2</sup> + b<sup>2</sup> 만 남기려면? 노란 칸을 눌러 떼어 보세요." : n === 1 ? "(a + b)<sup>2</sup> − ab … 하나 더!" : "<b>(a + b)<sup>2</sup> − 2ab = a<sup>2</sup> + b<sup>2</sup></b> 공식을 그림으로 만들었어요!", n === 2) + (n === 2 ? again() : "");
    }
    on(el, function(a){ if(a === "again") off = {}; else if(off[a]) delete off[a]; else off[a] = 1; draw(); });
    el.onkeydown = function(e){ if((e.key === "Enter" || e.key === " ") && e.target.closest("g[data-hmf]")){ e.preventDefault(); e.target.closest("g[data-hmf]").dispatchEvent(new MouseEvent("click", {bubbles: true})); } };
    draw();
  }

  function div(el){
    var at = 0, Q = ["2" + X2, "+ x", "− 2"];
    /* 줄: [보이는 때, 모양, x³, x², x, 상수] */
    var R = [[0, "", "2" + X3, "+ 3" + X2, "− x", "+ 5"], [1, "bt", "2" + X3, "+ 2" + X2, "", ""], [2, "", "", X2, "− x", "+ 5"], [3, "bt", "", X2, "+ x", ""], [4, "", "", "", "− 2x", "+ 5"], [5, "bt", "", "", "− 2x", "− 2"], [6, "r", "", "", "", "7"]];
    var M = ["맨 앞 항끼리 나눠요. 2" + X3 + " ÷ x = ?", "몫은 2" + X2 + ". (x + 1) × 2" + X2 + " = 2" + X3 + " + 2" + X2 + " 를 아래에 써요.", "빼면 " + X2 + " − x + 5. 다시 맨 앞끼리: " + X2 + " ÷ x = ?", "몫은 x. (x + 1) × x = " + X2 + " + x 를 써요.", "빼면 − 2x + 5. 한 번 더: − 2x ÷ x = ?", "몫은 − 2. (x + 1) × (− 2) = − 2x − 2 를 써요.", "빼면 7. 나누는 식(일차)보다 차수가 낮으니 멈춰요! <b>몫 2" + X2 + " + x − 2, 나머지 7</b>"];
    function draw(){
      var q = at >= 5 ? 3 : at >= 3 ? 2 : at >= 1 ? 1 : 0;
      el.innerHTML = '<table class="hmfDiv"><tr class="q bt"><td></td><td></td>' + Q.map(function(c, i){ return "<td>" + (i < q ? c : "&nbsp;") + "</td>"; }).join("") + "</tr>"
        + R.map(function(r, i){ var hid = r[0] > at; return '<tr class="' + r[1] + (i ? "" : " dv") + (hid ? " hid" : r[0] === at && at ? " new" : "") + '"><td>' + (i ? "" : "x + 1") + "</td>" + r.slice(2).map(function(c){ return "<td>" + (c || "&nbsp;") + "</td>"; }).join("") + "</tr>"; }).join("") + "</table>"
        + msg(M[at], at === 6) + '<div class="hmfRow"><button class="hmfBtn" data-hmf="-1"' + (at ? "" : " disabled") + '>◀ 한 줄 전</button><button class="hmfBtn go" data-hmf="1"' + (at < 6 ? "" : " disabled") + ">다음 한 줄 ▶</button></div>";
    }
    on(el, function(a){ at = Math.max(0, Math.min(6, at + +a)); draw(); });
    draw();
  }
  window.HMFIG = {sort: sort, grid: grid, cube: cube, sq3: sq3, cut: cut, div: div, cubeSvg: cubeSvg};
})();
