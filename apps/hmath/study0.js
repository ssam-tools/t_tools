/* 📐 고1 수학 미리 보기 · 자료를 쉽게 적는 표기 → 화면 글로 바꾸기. study1.js 뒤의 자료 파일이 HMT({...}) 로 씁니다.
   x^2 · x^{10} 지수 · a_{ij} 아래첨자 · √{12} 근호 · {{1|x}} 분수 · [[1 2;3 4]] 행렬 · **굵게** · 부등호는 앞뒤를 띄워 < 그대로
   at·z·ck 는 검사용이라 바꾸지 않습니다. jidangmath가 Claude와 함께 제작 */
window.HMSTUDY = window.HMSTUDY || {};
(function(){
  "use strict";
  var KEEP = {at: 1, z: 1, ck: 1, id: 1, find: 1, by: 1, min: 1, fix: 1, hookFig: 1};
  function T(s){
    return s.replace(/ < /g, " &lt; ").replace(/ > /g, " &gt; ")
      .replace(/\^\{([^{}]*)\}/g, "<sup>$1</sup>").replace(/\^([\wα-ω])/g, "<sup>$1</sup>")
      .replace(/_\{([^{}]*)\}/g, "<sub>$1</sub>")
      .replace(/√(?:\{([^{}]*)\}|\(([^()]*)\)|(\d+|[a-z]))/g, function(m, a, p, b){ return '<span class="hmsRt">' + (a || p || b) + "</span>"; })
      .replace(/\{\{([^{}|]*)\|([^{}|]*)\}\}/g, '<span class="hmsFr"><i>$1</i><i>$2</i></span>')
      .replace(/\[\[([^\[\]]*)\]\]/g, function(m, b){ return '<span class="hmsMx">' + b.split(";").map(function(r){ return "<span>" + r.trim().split(/\s+/).map(function(c){ return "<i>" + c + "</i>"; }).join("") + "</span>"; }).join("") + "</span>"; })
      .replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
  }
  window.HMT = function go(o, k){
    if(KEEP[k]) return o;
    if(typeof o === "string") return T(o);
    if(Array.isArray(o)) return o.map(function(v){ return go(v); });
    if(o && typeof o === "object"){ var r = {}; Object.keys(o).forEach(function(n){ r[n] = go(o[n], n); }); return r; }
    return o;
  };
})();
