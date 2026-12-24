#!/usr/bin/env python3
"""🧩 놀이터 학습지 점검 2/2 — dump_play.js 가 저장한 문제를 앱 코드와 따로, 처음부터 다시 풀어 대조합니다.
 종류: 마방진·수 피라미드·카쿠로·성냥개비·좌표 점 잇기·24 만들기·4개의 4·한붓그리기·복면산·연산 미로·시저 암호·펜토미노·쌓기나무·확률 실험
 확인: ① 정답이 맞는가(문제 글만 읽고 다시 계산) ② 답이 하나뿐인가(퍼즐류) ③ 학년·단계 조건
 쓰는 법: python3 -I tools/verify/check_play.py /tmp/play_dump.json [종류 쉼표목록]   (sympy 필요)"""
import json, sys, re, itertools
from fractions import Fraction as Fr
from math import gcd, comb
import sympy as sp

data = json.load(open(sys.argv[1]))
ONLY = sys.argv[2].split(",") if len(sys.argv) > 2 else None
bad, cnt = [], {}
def fail(it, why): bad.append((it["_k"], it["_g"], it["_lv"], it["_s"], why))
def tick(k): cnt[k] = cnt.get(k, 0) + 1

# ---------------- 식 읽기 ----------------
def tosym(s):
    t = s.replace("−", "-").replace(" ", "")
    t = t.replace(".4\u0307", "Rational(4,9)")
    t = re.sub(r"(?<![\d.])4\.4", "Rational(22,5)", t)
    t = re.sub(r"(?<![\d)])\.4", "Rational(2,5)", t)
    t = re.sub(r"(\d+)/(\d+)", r"Rational(\1,\2)", t)
    t = t.replace("×", "*").replace("÷", "/").replace("²", "**2").replace("⁴", "**4")
    t = t.replace("^(", "**(")
    t = re.sub(r"√(Rational\(\d+,\d+\))", r"sqrt(\1)", t)
    t = re.sub(r"√(\d+)", r"sqrt(\1)", t).replace("√(", "sqrt(")
    t = re.sub(r"(\d|\))(sqrt|x)", r"\1*\2", t)
    t = re.sub(r"\)(\()", r")*\1", t)
    t = re.sub(r"(\d)\(", r"\1*(", t)
    return sp.sympify(t, locals={"x": sp.Symbol("x"), "Rational": sp.Rational, "sqrt": sp.sqrt})
def val(s): return sp.simplify(tosym(s))
def eq0(a, b): return sp.simplify(a - b) == 0

# ================= 마방진 =================
def chk_magic(it):
    sq = it["sq"]; lab = [val(x) for x in it["_lab"]]; ans = [val(x) for x in it["_ans"]]
    if any(not eq0(a, b) for a, b in zip(lab, ans)): return "문제 글자와 정답 글자의 값이 다름"
    if len(set(sp.N(v, 12) for v in lab)) != 9: return "쓰는 수가 서로 다르지 않음"
    g = [[lab[sq[r][c] - 1] for c in range(3)] for r in range(3)]
    S = val(it["sum"])
    lines = [g[r] for r in range(3)] + [[g[r][c] for r in range(3)] for c in range(3)] + [[g[i][i] for i in range(3)], [g[i][2 - i] for i in range(3)]]
    if any(not eq0(sum(l), S) for l in lines): return "마방진이 아님(줄의 합 ≠ 한 줄의 합 %s)" % it["sum"]
    giv = sorted(int(k) for k in it["given"])
    num = [float(sp.N(v, 15)) for v in lab]
    if it["list"]:
        if sorted(val(x) for x in it["list"]) != sorted(lab): return "쓰는 수 목록이 칸의 수와 다름"
        # 목록의 수를 모든 방법으로 놓아 봄: 줄의 합이 모두 S 이고 주어진 칸이 맞는 것의 수
        vals = [float(sp.N(val(x), 15)) for x in it["list"]]; Sf = float(sp.N(S, 15)); n = 0
        given_v = {i: num[sq[i // 3][i % 3] - 1] for i in giv}
        cells = [None] * 9
        def ok_lines(c):
            L = [(0,1,2),(3,4,5),(6,7,8),(0,3,6),(1,4,7),(2,5,8),(0,4,8),(2,4,6)]
            for l in L:
                if all(c[i] is not None for i in l) and abs(sum(c[i] for i in l) - Sf) > 1e-7: return False
            return True
        def go(i, left):
            nonlocal n
            if n > 1: return
            if i == 9: n += 1; return
            for j, v in enumerate(left):
                if i in given_v and abs(v - given_v[i]) > 1e-9: continue
                cells[i] = v
                if ok_lines(cells): go(i + 1, left[:j] + left[j + 1:])
                cells[i] = None
        go(0, vals)
        if n != 1: return "주어진 칸으로 맞추는 방법이 %d가지" % n
    else:
        rows = [(0,1,2),(3,4,5),(6,7,8),(0,3,6),(1,4,7),(2,5,8),(0,4,8),(2,4,6)]
        A = []
        for l in rows[1:]:
            r = [0] * 9
            for i in l: r[i] += 1
            for i in rows[0]: r[i] -= 1
            A.append(r)
        for i in giv:
            r = [0] * 9; r[i] = 1; A.append(r)
        if sp.Matrix(A).rank() != 9: return "목록이 없는데 주어진 칸 %d개로 답이 하나로 정해지지 않음" % len(giv)
    return None

# ================= 수 피라미드 =================
def chk_pyramid(it):
    n = it["n"]; val_ = it["val"]; st = it["_str"]
    if len(val_) != n: return "층 수 불일치"
    for r in range(n - 1):
        for c in range(r + 1):
            for k in (0, 1):
                if val_[r][c][k] != val_[r + 1][c][k] + val_[r + 1][c + 1][k]: return "칸 값이 아래 두 칸의 합이 아님 (%d,%d)" % (r, c)
            a = val(st[r][c]); b = val(st[r + 1][c]) + val(st[r + 1][c + 1])
            if not eq0(a, b): return "글자로 적힌 칸이 아래 두 칸의 합이 아님 (%d,%d): %s" % (r, c, st[r][c])
    # 맨 아래 n칸을 모르는 수로 두고, 주어진 칸이 만드는 식의 계수 행렬 차수
    rows = []
    for key in it["given"]:
        r, c = map(int, key.split("-")); k = n - 1 - r
        v = [0] * n
        for t in range(k + 1): v[c + t] += comb(k, t)
        rows.append(v)
    if sp.Matrix(rows).rank() != n: return "주어진 칸으로 맨 아래가 하나로 정해지지 않음"
    # 주어진 칸의 값이 정답과 같은지(글자로)
    return None

# ================= 카쿠로 =================
def chk_kakuro(it):
    n = it["n"]; sol = it["sol"]; D = it["D"]; rs = it["rs"]; cs = it["cs"]; fix = {int(k): v for k, v in it["fix"].items()}
    for r in range(n):
        if sum(sol[r]) != rs[r] or len(set(sol[r])) != n or any(x not in D for x in sol[r]): return "행 %d 의 합·중복·수 범위 오류" % r
    for c in range(n):
        col = [sol[r][c] for r in range(n)]
        if sum(col) != cs[c] or len(set(col)) != n: return "열 %d 의 합·중복 오류" % c
    for k, v in fix.items():
        if sol[k // n][k % n] != v: return "주어진 칸이 정답과 다름"
    g = [[None] * n for _ in range(n)]; found = 0
    SD = sorted(D); lo = [sum(SD[:k]) for k in range(n + 1)]; hi = [sum(SD[len(SD) - k:]) if k else 0 for k in range(n + 1)]
    def feas(rem, left): return lo[left] <= rem <= hi[left]
    def go(i):
        nonlocal found
        if found > 1: return
        if i == n * n: found += 1; return
        r, c = divmod(i, n)
        for d in ([fix[i]] if i in fix else D):
            if d in g[r][:c] or any(g[k][c] == d for k in range(r)): continue
            g[r][c] = d
            if not feas(rs[r] - sum(g[r][:c + 1]), n - c - 1) or not feas(cs[c] - sum(g[k][c] for k in range(r + 1)), n - r - 1):
                g[r][c] = None; continue
            go(i + 1); g[r][c] = None
    go(0)
    if found != 1: return "풀이가 %d개" % found
    return None

# ================= 성냥개비 =================
SEG = {0: "abcdef", 1: "bc", 2: "abdeg", 3: "abcdg", 4: "bcfg", 5: "acdfg", 6: "acdefg", 7: "abc", 8: "abcdefg", 9: "abcdfg"}
SEGR = {frozenset(v): k for k, v in SEG.items()}
def m_read(T, eq):
    sy = []
    for t in T:
        s = frozenset(t["s"])
        if t["t"] == "o":
            sy.append("+" if s == frozenset("hv") else "-" if s == frozenset("h") else None)
        else: sy.append(SEGR.get(s))
    if any(x is None for x in sy): return None
    oi = [i for i, t in enumerate(T) if t["t"] == "o"]
    if len(oi) != 1: return None
    oi = oi[0]
    def num(a, b):
        d = sy[a:b]
        if not d or (len(d) > 1 and d[0] == 0): return None
        return int("".join(map(str, d)))
    A, B, C = num(0, oi), num(oi + 1, eq), num(eq, len(T))
    if None in (A, B, C): return None
    return (A, sy[oi], B, C, (A + B if sy[oi] == "+" else A - B) == C)
def m_moves(T):
    out = []
    for i, f in enumerate(T):
        for s in f["s"]:
            rem = set(f["s"]) - {s}
            for j, t in enumerate(T):
                base = rem if i == j else set(t["s"])
                pool = "hv" if t["t"] == "o" else "abcdefg"
                for x in pool:
                    if x in base or (i == j and x == s): continue
                    N = [set(q["s"]) for q in T]; N[i] = set(rem) if i != j else None
                    if i == j: N[i] = rem | {x}
                    else: N[i] = rem; N[j] = base | {x}
                    out.append(tuple(frozenset(z) for z in N))
    return out
def chk_match(it):
    T, A, eq = it["T"], it["A"], it["eq"]
    rt = m_read(T, eq)
    if rt is None or rt[4]: return "문제 식이 읽히지 않거나 이미 맞는 식"
    sols = set()
    for N in m_moves(T):
        TT = [{"t": T[i]["t"], "s": "".join(sorted(N[i]))} for i in range(len(T))]
        r = m_read(TT, eq)
        if r and r[4]: sols.add(tuple(sorted("".join(sorted(x)) for x in N)) if False else tuple("".join(sorted(x)) for x in N))
    if len(sols) != 1: return "성냥 하나를 옮겨 맞는 식이 %d가지" % len(sols)
    ra = m_read(A, eq)
    if tuple("".join(sorted(t["s"])) for t in A) not in sols: return "정답 식이 한 번 옮겨 만드는 식이 아님"
    if ra is None or not ra[4]: return "정답 식이 맞는 식이 아님"
    if it["name"].replace(" ", "").replace("−", "-") != "%d%s%d=%d" % (ra[0], ra[1], ra[2], ra[3]): return "정답 글(%s)이 정답 식과 다름" % it["name"]
    return None

# ================= 좌표 점 잇기 =================
def chk_dots(it):
    R = it["R"]; pts = it["pts"]; g = it["_g"]
    flat = [p for st in it["strokes"] for p in st]
    if len(flat) != len(pts): return "점 수와 선분 점 수가 다름"
    x = sp.Symbol("x")
    for p, q in zip(pts, flat):
        if [p["x"], p["y"]] != q: return "번호 %d 점이 그림과 다름" % p["no"]
        if not (R[0] <= p["x"] <= R[1] and R[0] <= p["y"] <= R[1]): return "번호 %d 점이 좌표평면 밖 %s" % (p["no"], q)
        t = p["t"]
        if g <= 1:
            m = re.fullmatch(r"\((−?\d+), (−?\d+)\)", t)
            if not m or int(m[1].replace("−", "-")) != p["x"] or int(m[2].replace("−", "-")) != p["y"]: return "번호 %d 좌표 글자 오류 %s" % (p["no"], t)
        else:
            m = re.fullmatch(r"y=(.+) 위, ([xy])=(−?\d+)", t)
            if not m: return "단서 모양 오류 " + t
            f = tosym(m[1]); v = int(m[3].replace("−", "-"))
            if m[2] == "x":
                if v != p["x"] or f.subs(x, v) != p["y"]: return "번호 %d 단서로 구한 점이 다름: %s" % (p["no"], t)
            else:
                sol = sp.solve(sp.Eq(f, v), x)
                if v != p["y"] or sol != [p["x"]]: return "번호 %d 단서로 구한 점이 다름(또는 해가 하나가 아님): %s" % (p["no"], t)
    return None

# ================= 24 만들기 =================
def sqf(n):
    r = 1; d = 2; m = n
    while d * d <= m:
        while m % (d * d) == 0: m //= d * d
        d += 1
    return m
class Q:  # a + b√R
    __slots__ = ("a", "b", "R")
    def __init__(s, a, b=Fr(0), R=1): s.a, s.b, s.R = Fr(a), Fr(b), R
    def __add__(s, o): return Q(s.a + o.a, s.b + o.b, s.R)
    def __sub__(s, o): return Q(s.a - o.a, s.b - o.b, s.R)
    def __mul__(s, o): return Q(s.a * o.a + s.b * o.b * s.R, s.a * o.b + s.b * o.a, s.R)
    def inv(s):
        n = s.a * s.a - s.b * s.b * s.R
        return None if n == 0 else Q(s.a / n, -s.b / n, s.R)
    def isint(s): return s.b == 0 and s.a.denominator == 1
    def key(s): return (s.a, s.b)
def card_q(lab, R):
    lab = lab.replace("−", "-")
    if lab.startswith("√"):
        n = int(lab[1:]); r = sqf(n); k = int(round((n // r) ** 0.5)); return Q(0, k, r)
    if "/" in lab:
        a, b = lab.split("/"); return Q(Fr(int(a), int(b)), 0, R)
    return Q(int(lab), 0, R)
def search24(cards, target=24):
    """(만들 수 있는가, 중간에 분수·무리수 없이 만들 수 있는가)"""
    any_ = False; easy = False
    def go(L):
        nonlocal any_, easy
        if len(L) == 1:
            v, fr = L[0]
            if v.b == 0 and v.a == target:
                any_ = True
                if not fr: easy = True
            return
        for i in range(len(L)):
            for j in range(i + 1, len(L)):
                (A, fa), (B, fb) = L[i], L[j]; rest = [L[k] for k in range(len(L)) if k not in (i, j)]
                outs = [A + B, A - B, B - A, A * B]
                ib = B.inv(); ia = A.inv()
                if ib: outs.append(A * ib)
                if ia: outs.append(B * ia)
                for v in outs:
                    go(rest + [(v, fa or fb or not v.isint())])
                    if any_ and easy: return
    go([(c, False) for c in cards])
    return any_, easy
def chk_make24(it):
    lab = it["lab"]; g = it["_g"]; lv = it["_lv"]
    if len(lab) != 4: return "카드가 4장이 아님"
    # 풀이 예시: 카드 글자를 한 번씩 쓰고 24가 되는가
    sol = it["sol"]
    toks = re.findall(r"√\d+|\(?-?\d+/\d+\)?|\(?[−-]?\d+\)?", sol.replace("−", "-"))
    nums = [t.strip("()") for t in re.findall(r"√\d+|\d+/\d+|\d+", sol)]
    # 음수 카드는 괄호 안의 −n
    negs = re.findall(r"\(−(\d+)\)", sol)
    use = sorted(nums); want = sorted(l.replace("−", "") for l in lab)
    # 분수 카드 '1/2' 는 한 장 → 분자·분모를 합쳐 읽음
    use_f = []
    for m in re.finditer(r"\d+/\d+|√\d+|\d+", sol): use_f.append(m.group(0))
    if sorted(use_f) != want: return "풀이 예시가 카드를 한 번씩 쓰지 않음: %s / 카드 %s" % (sol, lab)
    if not eq0(val(sol), 24): return "풀이 예시 값이 24가 아님: %s = %s" % (sol, val(sol))
    Rs = {sqf(int(l[1:])) for l in lab if l.startswith("√")}
    R = Rs.pop() if Rs else 1
    if Rs: return "√ 카드의 근호 안 수가 서로 다름"
    cards = [card_q(l, R) for l in lab]
    ok, easy = search24(cards)
    if not ok: return "독립 계산으로 24를 만들 수 없음"
    if g <= 1:
        if lv == 5 and easy: return "★5(분수를 거쳐야)인데 분수 없이 만드는 식이 있음"
        if lv < 5 and not easy: return "★%d 인데 분수 없이 만드는 식이 없음" % lv
    return None

# ================= 4개의 4 =================
def chk_fours(it):
    g = it["_g"]; lv = it["_lv"]; ts, ans = it["ts"], it["ans"]
    band = [(0, 9), (10, 20), (21, 40), (41, 70), (71, 120)][lv - 1]
    if len(ts) != len(set(ts)) or len(ts) != len(ans): return "목표 수 중복·개수 오류"
    for t, e in zip(ts, ans):
        if len(re.findall(r"4|⁴", e)) != 4: return "4가 네 번이 아님: %s" % e
        if g == 0 and re.search(r"[⁴^.√]", e): return "기본 단계에 못 쓰는 기호: %s" % e
        if g == 1 and re.search(r"[.√]", e): return "중1에 못 쓰는 기호: %s" % e
        if g == 2 and "√" in e: return "중2에 못 쓰는 기호: %s" % e
        try: v = val(e)
        except Exception as ex: return "식을 못 읽음: %s (%s)" % (e, ex)
        if not eq0(v, t): return "식 값이 목표와 다름: %s = %s (목표 %d)" % (e, v, t)
        a = abs(t)
        if not (band[0] <= a <= band[1]): return "목표 %d 가 ★%d 범위(%d~%d) 밖" % (t, lv, band[0], band[1])
        if t < 0 and g == 0: return "기본 단계에 음수 목표"
    return None

# ================= 한붓그리기 =================
def chk_euler(it):
    w, h = it["w"], it["h"]; E = [tuple(e) for e in it["edges"]]
    if len(set(frozenset(e) for e in E)) != len(E): return "같은 선이 두 번"
    for a, b in E:
        ax, ay, bx, by = a % w, a // w, b % w, b // w
        if max(abs(ax - bx), abs(ay - by)) != 1: return "이웃하지 않은 점을 잇는 선"
        if ax != bx and ay != by and it["_lv"] <= 2: return "대각선이 없어야 하는 단계에 대각선"
    deg = {}
    for a, b in E: deg[a] = deg.get(a, 0) + 1; deg[b] = deg.get(b, 0) + 1
    if sorted(deg) != sorted(it["vs"]): return "점 목록 오류"
    adj = {v: [] for v in deg}
    for a, b in E: adj[a].append(b); adj[b].append(a)
    seen = {next(iter(deg))}; st = list(seen)
    while st:
        u = st.pop()
        for v in adj[u]:
            if v not in seen: seen.add(v); st.append(v)
    if len(seen) != len(deg): return "하나로 이어진 그림이 아님"
    odd = sorted(v for v in deg if deg[v] % 2)
    if odd != sorted(it["odd"]): return "홀수 점 표시 오류"
    if (len(odd) in (0, 2)) != it["ok"]: return "된다/안 된다 판정 오류"
    if len(set(it["names"].values())) != len(it["vs"]): return "점 이름 중복"
    if it["ok"]:
        P = it["path"]
        if len(P) != len(E) + 1: return "그리는 순서 길이 오류"
        used = set()
        for a, b in zip(P, P[1:]):
            k = frozenset((a, b))
            if k not in set(frozenset(e) for e in E) or k in used: return "그리는 순서가 선을 한 번씩 지나지 않음"
            used.add(k)
        if odd and (P[0] not in odd or P[-1] not in odd or P[0] == P[-1]): return "홀수 점에서 시작·끝나지 않음"
        if not odd and P[0] != P[-1]: return "홀수 점이 없는데 출발점으로 돌아오지 않음"
    elif it["path"] is not None: return "안 되는 그림에 순서가 있음"
    if it["name"] != ("된다" if it["ok"] else "안 된다"): return "정답 글 오류"
    return None

# ================= 복면산 =================
def chk_crypt(it):
    op, ws, res, mp = it["op"], it["ws"], it["res"], it["map"]
    hints = it["hints"]
    letters = sorted(set("".join(ws) + res))
    if sorted(mp) != letters: return "정답표의 글자가 식의 글자와 다름"
    if len(set(mp.values())) != len(mp): return "서로 다른 글자에 같은 수"
    lead = {w[0] for w in ws + [res]}
    if any(mp[c] == 0 for c in lead): return "맨 앞 글자가 0"
    def num(w, m): return int("".join(str(m[c]) for c in w))
    def holds(m):
        a = [num(w, m) for w in ws]; r = num(res, m)
        return sum(a) == r if op == "+" else a[0] - a[1] == r if op == "−" else a[0] * a[1] == r
    if not holds(mp): return "정답표가 식을 맞추지 않음"
    given = {c: mp[c] for c in hints}
    # 모든 풀이 세기: 오른쪽 자리부터 글자를 정하고 낮은 자리끼리 맞는지 확인
    order = []; L = max(len(w) for w in ws + [res])
    for k in range(L):
        for w in ws + [res]:
            if k < len(w) and w[-1 - k] not in order: order.append(w[-1 - k])
    colletters = [set(w[-1 - k] for w in ws + [res] if k < len(w)) for k in range(L)]
    newat = {}; seen = set()
    for k in range(L):
        newat[k] = [c for c in colletters[k] if c not in seen]; seen |= colletters[k]
    def lowmatch(m, k):
        mod = 10 ** (k + 1)
        def low(w): return sum(m[w[-1 - j]] * 10 ** j for j in range(min(len(w), k + 1)))
        a = [low(w) for w in ws]; r = low(res)
        if op == "+": return (sum(a) - r) % mod == 0
        if op == "−": return (a[0] - a[1] - r) % mod == 0
        return (a[0] * a[1] - r) % mod == 0
    n = 0; asg = dict(given); usedd = set(given.values())
    if len(usedd) != len(given): return "힌트 글자의 수가 겹침"
    def col(k):
        nonlocal n
        if n > 1: return
        if k == L:
            if holds(asg): n += 1
            return
        todo = [c for c in newat[k] if c not in asg]
        def place(i):
            nonlocal n
            if n > 1: return
            if i == len(todo):
                if lowmatch(asg, k): col(k + 1)
                return
            c = todo[i]
            for d in range(1 if c in lead else 0, 10):
                if d in usedd: continue
                asg[c] = d; usedd.add(d); place(i + 1); del asg[c]; usedd.discard(d)
        place(0)
    col(0)
    if n != 1: return "풀이가 %d개 (힌트 %s)" % (n, "".join(hints))
    return None

# ================= 연산 미로 =================
def chk_maze(it):
    w, h = it["w"], it["h"]; cells = it["cells"]; g = it["_g"]
    if len(cells) != w * h: return "칸 수 오류"
    lab = val(it["label"]); goal = w * h - 1
    onv = set(i for i, c in enumerate(cells) if eq0(val(c), lab))
    on = set(int(k) for k in it["on"])
    if onv != on:
        return "값이 안내 수인 칸과 앱이 적은 칸이 다름: 식 기준 %s / 앱 %s" % (sorted(onv), sorted(on))
    if 0 not in onv or goal not in onv: return "출발·도착 칸이 안내 수가 아님"
    def nb(c): 
        r, q = divmod(c, w); return [x for x, ok in ((c - w, r > 0), (c + w, r < h - 1), (c - 1, q > 0), (c + 1, q < w - 1)) if ok]
    paths = []
    def go(c, seen, p):
        if len(paths) > 1: return
        if c == goal: paths.append(p[:]); return
        for d in nb(c):
            if d in onv and d not in seen: seen.add(d); p.append(d); go(d, seen, p); p.pop(); seen.discard(d)
    go(0, {0}, [0])
    if len(paths) != 1: return "출발→도착 길이 %d개" % len(paths)
    if paths[0] != it["path"]: return "정답 길이 실제 하나뿐인 길과 다름"
    if g == 0 and re.search(r"[√/]|\(−", "".join(cells)): return "기본 단계에 못 쓰는 식"
    if g == 1 and re.search(r"[√]|\d/\d", "".join(cells)): return "중1에 못 쓰는 식"
    return None

# ================= 시저 암호 =================
def sh(s, k): return "".join(chr(65 + (ord(c) - 65 + k) % 26) if c.isalpha() else c for c in s)
def chk_caesar(it):
    g, plain, rule = it["_g"], it["plain"], it["rule"]
    if g == 0: k = int(re.search(r"(\d+)칸 뒤로", rule)[1]); exp = sh(plain, k)
    elif g == 1:
        ms = re.findall(r"([+−])(\d+)칸", rule); a, b = [(1 if s == "+" else -1) * int(n) for s, n in ms]
        k = a + b; exp = sh(sh(plain, a), b)
        if k % 26 == 0: return "두 번 옮겨 제자리로 돌아옴"
        if it["key"].replace("−", "-").split("=")[-1].strip() != "%d칸" % k: return "키 글자(%s)가 합 %d 와 다름" % (it["key"], k)
    elif g == 2:
        m = re.search(r"y = (\d*)x \+ (\d+)", rule); a = int(m[1] or 1); b = int(m[2])
        if gcd(a, 26) != 1: return "a=%d 가 26과 서로소가 아님(풀이가 여러 개)" % a
        exp = "".join(chr(65 + (a * (ord(c) - 65) + b) % 26) if c.isalpha() else c for c in plain)
    else:
        k = int(re.search(r"k = (.+)$", rule)[1].replace("√", "√") and val(re.search(r"k = (.+)$", rule)[1]))
        if k != it["k"]: return "k 식 값 %s 이 k=%s 와 다름" % (k, it["k"])
        exp = sh(plain, k)
    if g in (0, 3) and k % 26 == 0: return "옮김이 0"
    if it["_lv"] == 5: exp = exp.replace(" ", "")
    if exp != it["cipher"]: return "암호문이 규칙대로가 아님: 기대 %s / 앱 %s" % (exp, it["cipher"])
    return None

# ================= 펜토미노 =================
PENT = {
 "F": [(0,1),(0,2),(1,0),(1,1),(2,1)], "I": [(0,0),(1,0),(2,0),(3,0),(4,0)], "L": [(0,0),(1,0),(2,0),(3,0),(3,1)],
 "N": [(0,1),(1,1),(2,0),(2,1),(3,0)], "P": [(0,0),(0,1),(1,0),(1,1),(2,0)], "T": [(0,0),(0,1),(0,2),(1,1),(2,1)],
 "U": [(0,0),(0,2),(1,0),(1,1),(1,2)], "V": [(0,0),(1,0),(2,0),(2,1),(2,2)], "W": [(0,0),(1,0),(1,1),(2,1),(2,2)],
 "X": [(0,1),(1,0),(1,1),(1,2),(2,1)], "Y": [(0,1),(1,0),(1,1),(2,1),(3,1)], "Z": [(0,0),(0,1),(1,1),(2,1),(2,2)]}
def norm(cs):
    r = min(c[0] for c in cs); q = min(c[1] for c in cs); return tuple(sorted((a - r, b - q) for a, b in cs))
def orients(cs):
    out = set(); cur = list(cs)
    for f in range(2):
        for _ in range(4):
            out.add(norm(cur)); cur = [(b, -a) for a, b in cur]
        cur = [(a, -b) for a, b in cs]
    return out
ORI = {n: orients(c) for n, c in PENT.items()}
def chk_pent(it):
    names = it["names"]; cells = {tuple(map(int, k.split(","))) for k in it["cells"]}
    if len(set(names)) != len(names) or len(cells) != 5 * len(names): return "조각 수와 칸 수가 맞지 않음"
    allp = it["sol"] + it["givens"]; cov = set()
    for n, ks in allp:
        cs = [tuple(map(int, k.split(","))) for k in ks]
        if norm(cs) not in ORI[n]: return "조각 %s 의 모양이 이름과 다름" % n
        if cov & set(cs): return "조각이 겹침"
        cov |= set(cs)
    if cov != cells: return "조각들이 판을 정확히 채우지 않음"
    if sorted(n for n, _ in allp) != sorted(names): return "조각 이름 모음 오류"
    gv = {n for n, _ in it["givens"]}
    if sorted(it["rest"]) != sorted(set(names) - gv): return "남은 조각 오류"
    rem = cells - {tuple(map(int, k.split(","))) for _, ks in it["givens"] for k in ks}
    cl = sorted(rem); n = 0
    def go(filled, left):
        nonlocal n
        if n > 1: return
        free = [c for c in cl if c not in filled]
        if not free: n += 1; return
        r0, c0 = free[0]
        for nm in list(left):
            for o in ORI[nm]:
                dr, dc = r0 - o[0][0], c0 - o[0][1]
                ks = [(a + dr, b + dc) for a, b in o]
                if all(k in rem and k not in filled for k in ks):
                    go(filled | set(ks), left - {nm})
    go(set(), set(it["rest"]))
    if n != 1: return "채우는 방법이 %d가지" % n
    return None

# ================= 쌓기나무 =================
def chk_cube(it):
    if it["t"] == 1:
        H = it["H"]; R, C = len(H), len(H[0])
        f = [max(H[r][c] for r in range(R)) for c in range(C)]
        s = [max(H[r]) for r in range(R - 1, -1, -1)]
        if f != it["f"] or s != it["s"]: return "앞·옆 모양이 위에서 본 수와 다름"
        if sum(map(sum, H)) != it["total"]: return "개수 합계 오류"
        return None
    f, s = it["f"], it["s"]; R, C = len(s), len(f)
    mx = sum(min(a, b) for a in f for b in s)
    # 최소: 줄마다 높이 s_r 인 칸이, 열마다 높이 f_c 인 칸이 필요 — 줄이 고르는 열을 모두 시험
    best = None
    for pick in itertools.product(range(C), repeat=R):
        if any(f[pick[r]] < s[r] for r in range(R)): continue
        cost = sum(s); ok = True
        for c in range(C):
            if any(pick[r] == c and s[r] == f[c] for r in range(R)): continue
            cand = [r for r in range(R) if s[r] >= f[c] and pick[r] != c]
            if not cand: ok = False; break
            cost += f[c]
        if ok and (best is None or cost < best): best = cost
    if mx != it["max"]: return "최대 개수 %s ≠ %s" % (mx, it["max"])
    if best != it["min"]: return "최소 개수 %s ≠ %s" % (best, it["min"])
    for key, tot in (("Hmax", mx), ("Hmin", best)):
        H = it[key]
        ff = [max(H[r][c] for r in range(R)) for c in range(C)]; ss = [max(H[r]) for r in range(R - 1, -1, -1)]
        if ff != f or ss != s: return "%s 그림의 앞·옆 모양이 문제와 다름" % key
        if sum(map(sum, H)) != tot: return "%s 그림의 개수가 %s 가 아님" % (key, tot)
    return None

# ================= 확률 실험 =================
def chk_prob(it):
    sp_, ev = it["sp"], it["ev"]; t = sp_["t"]
    if t == "coin": space = list(itertools.product((0, 1), repeat=sp_["n"]))
    elif t == "dice": space = list(itertools.product(range(1, 7), repeat=sp_["n"]))
    else:
        balls = [0] * sp_["red"] + [1] * sp_["blue"]
        space = [(balls[i], balls[j]) for i in range(len(balls)) for j in range(len(balls)) if sp_["rep"] or i != j]
    k = ev.get("k"); S = sum
    isp = lambda n: n > 1 and all(n % d for d in range(2, int(n ** .5) + 1))
    E = {"even": lambda o: o[0] % 2 == 0, "odd3": lambda o: o[0] % 2 == 1, "mult": lambda o: o[0] % k == 0, "ge": lambda o: o[0] >= k, "le": lambda o: o[0] <= k,
         "prime": lambda o: isp(o[0]), "divof": lambda o: k % o[0] == 0, "multOrEven": lambda o: o[0] % k == 0 or o[0] % 2 == 0, "notMult": lambda o: o[0] % k != 0,
         "allH": lambda o: all(x == 1 for x in o), "allT": lambda o: all(x == 0 for x in o), "diffFace": lambda o: o[0] != o[1], "sameFace": lambda o: o[0] == o[1],
         "atLeastH": lambda o: S(o) >= k, "exactH": lambda o: S(o) == k, "atLeastT": lambda o: len(o) - S(o) >= k, "sumEq": lambda o: S(o) == k, "sumGe": lambda o: S(o) >= k,
         "sumLe": lambda o: S(o) <= k, "sumPrime": lambda o: isp(S(o)), "sumMult": lambda o: S(o) % k == 0, "sumEven": lambda o: S(o) % 2 == 0, "same": lambda o: o[0] == o[1],
         "diffEq": lambda o: abs(o[0] - o[1]) == k, "prodEven": lambda o: o[0] * o[1] % 2 == 0, "prodOdd": lambda o: o[0] * o[1] % 2 == 1, "prodGe": lambda o: o[0] * o[1] >= k,
         "prodEq": lambda o: o[0] * o[1] == k, "atLeast6": lambda o: 6 in o, "allDiff3": lambda o: len(set(o)) == 3, "bothRed": lambda o: o == (0, 0),
         "sameColor": lambda o: o[0] == o[1], "diffColor": lambda o: o[0] != o[1], "atLeastRed": lambda o: 0 in o}[ev["t"]]
    a = sum(1 for o in space if E(o)); b = len(space); p = Fr(a, b)
    if (it["pr"]["a"], it["pr"]["b"]) != (a, b): return "경우의 수 %s/%s ≠ 앱 %s/%s" % (a, b, it["pr"]["a"], it["pr"]["b"])
    if (it["pr"]["num"], it["pr"]["den"]) != (p.numerator, p.denominator): return "기약분수 오류"
    if abs(it["expected"] - float(p) * it["N"]) > 1e-9: return "이론상 횟수 오류"
    if a == 0 or a == b: return "확률이 0 또는 1"
    return None

CH = {"magic": chk_magic, "pyramid": chk_pyramid, "kakuro": chk_kakuro, "match": chk_match, "dots": chk_dots, "make24": chk_make24, "fours": chk_fours,
      "euler": chk_euler, "crypt": chk_crypt, "maze": chk_maze, "caesar": chk_caesar, "pent": chk_pent, "cube": chk_cube, "prob": chk_prob}
import time
t0 = time.time()
for it in data["items"]:
    k = it["_k"]
    if k not in CH or (ONLY and k not in ONLY): continue
    tick(k)
    try: r = CH[k](it)
    except Exception as ex: r = "검사 코드 오류/읽기 실패: %r" % (ex,)
    if r: fail(it, r)
print("앱 오류(만들다 던진 예외):", [e for e in data["errs"] if e["err"] != "null"][:5])
print("종류별 검사 문제 수:", cnt, "(%.0f초)" % (time.time() - t0))
print("실패:", len(bad))
seen = {}
for b in bad:
    seen.setdefault((b[0], b[4][:60]), []).append(b)
for (k, w), l in sorted(seen.items()): print(" ", k, "×%d" % len(l), "예:", l[0][1:4], l[0][4])
sys.exit(1 if bad else 0)
