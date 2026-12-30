#!/usr/bin/env python3
"""화면 글 속 `>이모지` 를 `<i class=tti data-ic=이름></i>` 선 아이콘 자리표로 바꿉니다(shared/icfill.js 가 채움).
사용: python3 emoji_to_icon.py 파일...   (>바로 뒤에 오는 이모지만 — 따옴표·주석·toast 글은 건드리지 않음)
"""
import re, sys
MAP = {"📌":"pin","🔗":"link","📋":"list","🖥":"board","📱":"phone","📥":"inbox","📢":"megaphone","📣":"megaphone","🧩":"game","📄":"doc","🌙":"moon","🏫":"school","🗑":"trash","💡":"bulb","🎒":"suitcase","👩‍🏫":"teacher","📚":"class","🙋":"hand","👥":"group","👀":"eye","🕒":"clock","🕘":"clock","⏰":"alarm","🚶":"walk","🔔":"bell","🔒":"lock","⚠":"warn","🔄":"refresh","🔁":"refresh","🍚":"meal","📅":"calendar","🪑":"seats","🌐":"globe","🌏":"globe","⚡":"bolt","✅":"check","✨":"sparkle","✏":"pencil","📖":"open","📜":"doc","🔢":"numbers","🧮":"numbers","🔬":"flask","🖨":"print","📨":"mail","✉":"mail","📞":"phone","🗣":"chat","💬":"chat","📝":"pencil","📦":"box","🧭":"compass","🌟":"star","⭐":"star","👍":"thumb","⚙":"settings","🔎":"search","🧰":"toolbox","🏠":"home","🗳":"ballot","📊":"chart","🎓":"cap","🎯":"target","🤖":"robot","🔍":"search","📷":"camera","🕐":"clock","⏳":"hourglass","🧾":"doc","🗂":"lib","📂":"lib","💾":"save","🌱":"sprout","❓":"help","➕":"plus", "☀":"sun", "🎙":"mic", "👜":"suitcase", "🙌":"check", "💽":"save", "📮":"mail", "🏛":"school", "🌙":"moon", "⏱":"clock", "✔":"check", "🏷":"idcard", "🎈":"medal", "🍎":"sprout", "🧷":"pin", "🛤":"map", "📐":"numbers", "🕰":"clock", "⚖":"scale", "📈":"chart", "📉":"chart", "🗂":"lib", "🏢":"school", "🐞":"warn", "🚩":"flag", "👑":"medal", "🚨":"warn", "🛠":"wrench", "🧑‍🎓":"student", "👩‍🏫":"teacher", "🦉":"owl", "☁":"cloud", "🎲":"dice", "🧹":"broom", "🔥":"flame", "📘":"open", "📒":"notebook", "📑":"doc", "📂":"lib", "📤":"upload", "📎":"clip", "🏅":"medal", "📊":"chart", "👤":"user", "🗺":"map", "🧪":"flask", "🔑":"key", "📆":"calendar", "🔐":"lock", "🏁":"flag", "🤝":"group", "📲":"phone", "🎤":"mic", "🛡":"shield", "🧳":"suitcase", "👁":"eye", "📍":"pin", "🗄":"files", "🧺":"box", "🔊":"volume", "🗳":"ballot", "🧑‍🏫":"teacher", "🧑‍🎓":"student", "👨‍🏫":"teacher", "👩‍🎓":"student", "🔖":"pin", "📇":"idcard", "🪪":"idcard", "🔓":"unlock", "🎬":"game", "🎮":"game", "🏆":"medal", "🥇":"medal", "🔧":"wrench", "🛠":"wrench", "🕹":"game", "💻":"board", "🔌":"link", "📃":"doc", "📰":"doc", "🔤":"doc", "🧠":"bulb", "❗":"warn"}
KEYS = sorted(MAP, key=len, reverse=True)
rx = re.compile(r"(>)(" + "|".join(re.escape(k) for k in KEYS) + r")\uFE0F?[ \u00a0]?")
QUOTED = "--quoted" in sys.argv   # 따옴표로 시작하는 글('🔒 …') · 따옴표만 있는 칸('🏫')도 바꿈 — innerHTML 로 그리는 화면에서만 쓰기
SKIP = ("toast(", "textContent", ".title", "alert(", "placeholder", "msg(", ".value", "confirm(", "prompt(", "innerText", "aria-label", "document.title", "TT.ui.")
rq = re.compile(r"([\"'`])(" + "|".join(re.escape(k) for k in KEYS) + r")\uFE0F?(?=[ \u00a0]|\1)[ \u00a0]?")
tot = 0
for p in [a for a in sys.argv[1:] if not a.startswith("--")]:
    s = open(p, encoding="utf8").read()
    s2, n = rx.subn(lambda m: m.group(1) + "<i class=tti data-ic=" + MAP[m.group(2)] + "></i>", s)
    if QUOTED:
        out = []
        for line in s2.split("\n"):
            if any(k in line for k in SKIP) or line.strip().startswith(("//", "/*", "*")): out.append(line); continue
            line, m = rq.subn(lambda m: m.group(1) + "<i class=tti data-ic=" + MAP[m.group(2)] + "></i>", line); n += m; out.append(line)
        s2 = "\n".join(out)
    if n: open(p, "w", encoding="utf8").write(s2); print(p, n); tot += n
print("합계", tot)
