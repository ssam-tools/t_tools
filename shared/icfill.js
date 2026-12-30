/* 쌤 노트 · 선 아이콘 자리 채우기 (v2.238.0)
   화면 글 안에 <i class=tti data-ic=이름></i> 를 적어 두면 TT_SBART 선 그림(굵기 1.8)으로 채웁니다.
   — 따옴표 없이 쓸 수 있어 어느 문자열 안에서도 안전하고, 나중에 그려지는 화면(innerHTML)도 따라갑니다.
   새 화면에서도 이모지 대신 이 자리표를 쓰면 됩니다. 이름은 shared/sbart.js 의 ICONS. */
(function(){
  "use strict";
  var busy = false, need = false;
  function fill(root){
    var A = window.TT_SBART; if(!A || !A.icon) return false;
    var list = (root || document).querySelectorAll("i.tti[data-ic]:empty");
    for(var i = 0; i < list.length; i++){ var n = list[i].getAttribute("data-ic"); list[i].innerHTML = A.icon(n, 18) || ""; if(!list[i].innerHTML) list[i].className += " none"; }
    return true;
  }
  function tick(){ if(busy) return; busy = true; (window.requestAnimationFrame || setTimeout)(function(){ busy = false; fill(); }); }
  function css(){
    if(document.getElementById("ttiCss")) return;
    var s = document.createElement("style"); s.id = "ttiCss";
    s.textContent = "i.tti{display:inline-flex;vertical-align:-.17em;width:1.1em;height:1.1em;margin-right:.28em;font-style:normal;flex:none}i.tti svg{width:100%;height:100%}i.tti.none{display:none}";
    (document.head || document.documentElement).appendChild(s);
  }
  function start(){
    css(); fill();
    if(!window.TT_SBART){
      if(!document.querySelector('script[src*="shared/sbart.js"]')){
        var cur = document.currentScript && document.currentScript.src, base = cur ? cur.replace(/shared\/icfill\.js.*$/, "") : "./";
        var s = document.createElement("script"); s.src = base + "shared/sbart.js"; s.onload = tick; document.head.appendChild(s);
      }
      var t = setInterval(function(){ if(window.TT_SBART){ clearInterval(t); tick(); } }, 200); setTimeout(function(){ clearInterval(t); }, 8000);
    }
    new MutationObserver(tick).observe(document.documentElement, {childList: true, subtree: true});
  }
  window.TT_ICFILL = fill;
  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
