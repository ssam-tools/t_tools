#!/usr/bin/env python3
"""🧪 수학 실험실 점검 2/2 — dump_lab.js 가 저장한 화면 값(글·그림 좌표)을 파이썬으로 따로 계산해 대조합니다.
 쓰는 법: python3 -I tools/verify/check_lab.py /tmp/lab_dump.json
 확인: 화면에 나온 수·판정·그림의 좌표가 수학적으로 맞는가, 슬라이더 값과 화면 값이 같은가."""
import json, sys, re, math
from fractions import Fraction

d = json.load(open(sys.argv[1])); O = d["obs"]
bad = []
notes = []
def F(exp, why, *ctx): bad.append((exp, why, ctx))
def num(s): return float(s.replace("−", "-"))
NUM = r"(−?\d+(?:\.\d+)?)"
def rnd2(v):  # JS Math.round(v*100)/100 (반올림은 +∞ 쪽)
    return math.floor(v * 100 + 0.5) / 100
def js_fmt(v):  # fmt(Math.round(v*100)/100)
    r = rnd2(v); s = ("%g" % r) if r != int(r) else str(int(r))
    return s.replace("-", "−")

if d["errs"]: F("page", "페이지 오류", d["errs"][:3])

# ---- sieve
for r in O["sieve"]:
    left = r["left"]; m = re.search(r"남은 수 <?b?>?(\d+)개", r["say"].replace("</b>", ""))
    m = re.search(r"남은 수 (\d+)개", r["say"])
    n_left = len([i for i in range(2, 101)])  # 기준
    seq = r["seq"]; gone = set()
    if "1" in seq: gone.add(1)
    for p in seq:
        p = int(p)
        if p >= 2:
            gone |= {k for k in range(2 * p, 101, p)}
    exp = [i for i in range(2, 101) if i not in gone]
    if left != exp: F("sieve", "지워진 수가 다름", seq)
    if not m or int(m[1]) != len(exp): F("sieve", "남은 수 개수 글이 다름", seq, r["say"])
    if seq == ["1", "2", "3", "5", "7"]:
        primes = [i for i in range(2, 101) if all(i % k for k in range(2, int(i ** .5) + 1))]
        if exp != primes or len(primes) != 25 or "25개" not in r["say"]: F("sieve", "2·3·5·7 배수를 지운 뒤 소수 25개가 아님", exp)
    if seq == ["1", "2", "3", "5"] and "모두 소수" in r["say"]: F("sieve", "7을 지우지 않았는데 완성 글이 나옴")

# ---- pyth
for r in O["pyth"]:
    a, b = r["a"], r["b"]; c2 = a * a + b * b - (0 if r["right"] else 2 * a * b * math.cos(math.pi * 0.62))
    lab = {x.split(" = ")[0]: num(x.split(" = ")[1]) for x in r["labs"]}
    if lab["a²"] != a * a or lab["b²"] != b * b: F("pyth", "정사각형 넓이 글자 오류", a, b)
    if abs(lab["c²"] - c2) > 0.051: F("pyth", "c² 값 오류", a, b, r["right"], lab["c²"], c2)
    if r["right"]:
        if f"= {a*a} + {b*b} = {a*a+b*b} = c²" not in r["say"].replace("a² + b² ", "") and str(a * a + b * b) not in r["say"]: F("pyth", "직각 글 오류", a, b, r["say"])
        if lab["c²"] != a * a + b * b: F("pyth", "직각인데 c² ≠ a²+b²", a, b)
    elif not (c2 > a * a + b * b): F("pyth", "둔각인데 c²이 더 크지 않음")

# ---- qe 정사각형 완성
for r in O["qe_sq"]:
    b, k, f, s = r["b"], r["k"], r["f"], r["say"]; h2 = b // 2
    if not f:
        if s.split(" · ")[0] != f"x² + {b}x = {k}": F("qe_sq", "식 글자 오류", b, k, s)
        continue
    big = k + h2 * h2; rt = math.sqrt(big); nice = abs(rt - round(rt)) < 1e-9
    x = (-b + math.sqrt(b * b + 4 * k)) / 2
    if f"넓이 {k} + {h2*h2} = {big}" not in s: F("qe_sq", "넓이 글 오류", b, k, s)
    if f"(x + {h2})² = {big}" not in s: F("qe_sq", "(x+h)²=… 글 오류", b, k, s)
    m = re.search(r"x = " + NUM + r"(?: \(|$)", s)
    if not m: F("qe_sq", "x 값 글 못 읽음", s); continue
    xv = num(m[1])
    if abs(xv - x) > 0.006: F("qe_sq", "x 값 오류", b, k, xv, x)
    if abs(xv * xv + b * xv - k) > 0.1 + 1e-9: F("qe_sq", "x가 방정식을 만족하지 않음", b, k, xv)
    if nice != ("또 하나의 해" in s): F("qe_sq", "또 하나의 해 문구 조건 오류", b, k, s)
    if nice:
        o = re.search(r"또 하나의 해 " + NUM, s)
        if abs(num(o[1]) - (-round(rt) - h2)) > 1e-9: F("qe_sq", "다른 해 오류", b, k, s)
    if (f"한 변 √{big}" in s) == nice: F("qe_sq", "한 변 표기 오류", b, k, s)

# ---- qe 이차함수 그래프
for r in O["qe_gr"]:
    a0, b, c = r["a"], r["b"], r["c"]; a = 0.5 if a0 == 0 else a0; s = r["say"]
    D = b * b - 4 * a * c
    m = re.search(r"판별식 b² − 4ac = " + NUM, s)
    if not m or abs(num(m[1]) - D) > 0.006: F("qe_gr", "판별식 값 오류", a, b, c, s, D)
    if D > 0:
        if "두 점" not in s: F("qe_gr", "D>0 인데 두 점이 아님", a, b, c)
        rs = [num(x) for x in re.findall(r"x = (−?[\d.]+), (−?[\d.]+)", s)[0]]
        for xr in rs:
            if abs(a * xr * xr + b * xr + c) > 0.1 * (1 + abs(a)): F("qe_gr", "표시한 근이 근이 아님", a, b, c, xr)
        if len(set(rs)) != 2 and D > 0.5: F("qe_gr", "두 근이 같게 표시", a, b, c, rs)
    elif D == 0:
        if "접해요" not in s: F("qe_gr", "D=0 인데 접하지 않음", a, b, c)
    else:
        if "만나지 않아요" not in s: F("qe_gr", "D<0 인데 만난다고 함", a, b, c)
    exp_lab = js_fmt(a)
    if r["labs"][0] != exp_lab: F("qe_gr", "a 슬라이더 표시와 사용한 a 가 다름", a0, r["labs"][0])
    head = s.split(" · ")[0]
    if not re.fullmatch(r"y = (?:−|−?\d+(?:\.\d+)?)?x² [+−] \d+x [+−] \d+", head): F("qe_gr", "식 글자 모양", head)
    if D > 0 and rs != sorted(rs): F("qe_gr", "근이 오름차순이 아님", a, b, c, rs)
    if re.match(r"y = −?1x²", head): F("qe_gr", "a=±1 을 '1x²'·'−1x²' 로 적음", head)

# ---- prob
for r in O["prob"]:
    n_say = re.search(r"모두 (\d+)번", r["say"])
    if r["n"] == "0":
        if any(r["bars"]) or n_say: F("prob", "초기화 오류")
        continue
    n = int(n_say[1]); T = r["texts"]; pct = [num(T[i + 1].rstrip("%")) for i in range(0, len(T) - 1, 2)]
    k = len(pct)
    if abs(sum(pct) - 100) > 0.05 * k + 1e-9: F("prob", "비율 합이 100%가 아님", r["kind"], n, pct)
    for p, h in zip(pct, r["bars"]):
        cnt = p * n / 100
        if abs(cnt - round(cnt)) > 0.06 * n / 100 + 0.02: F("prob", "비율이 정수 횟수와 맞지 않음", n, p)
        if abs(min(p / 100, .6) * 300 - h) > 0.35 * 300 / 100: F("prob", "막대 높이와 비율 불일치", n, p, h)
    if r["kind"] == "dice" and k != 6 or r["kind"] == "coin" and k != 2: F("prob", "막대 개수")
    if r["kind"] == "dice" and "1/6 ≈ 16.7%" not in T[-1] or r["kind"] == "coin" and "1/2 = 50%" not in T[-1]: F("prob", "이론 확률 글자")

# ---- scatter
def corr(P):
    n = len(P); mx = sum(p[0] for p in P) / n; my = sum(p[1] for p in P) / n
    sxy = sum((p[0] - mx) * (p[1] - my) for p in P); sxx = sum((p[0] - mx) ** 2 for p in P); syy = sum((p[1] - my) ** 2 for p in P)
    return sxy / math.sqrt(sxx * syy) if sxx and syy else 0
for r in O["scatter"]:
    P = [list(map(float, re.split(r"[\s,]+", l.strip())))[:2] for l in r["data"].split("\n") if len(re.split(r"[\s,]+", l.strip())) >= 2]
    if len(P) < 2:
        if "2개 이상" not in r["say"]: F("scatter", "점이 1개일 때 안내 없음", r["say"])
        continue
    c = corr(P); exp = "양의" if c > .5 else "음의" if c < -.5 else "거의 없"
    if exp not in r["say"] or f"점 {len(P)}개" not in r["say"]: F("scatter", "상관 판정 불일치", r["data"], round(c, 3), r["say"])
    if abs(c) > 0.3 and abs(c) <= .5: notes.append(("scatter", "|r| 0.3~0.5 인 자료(r=%.2f)를 '상관관계가 거의 없어요'로 판정(기준 0.5)" % c))
    if r["s"] in ("1", "2", "3"): notes.append(("scatter", "예시 %s: r=%.3f → %s" % (r["s"], c, r["say"].split(" · ")[1][:12])))

# ---- graph
def ev(e, x):
    try:
        return {"2x + 1": lambda x: 2 * x + 1, "x^2 - 3": lambda x: x * x - 3, "-x^2": lambda x: -x * x, "2^-1": lambda x: .5, "1/x": lambda x: 1 / x,
                "sqrt(x)": lambda x: math.sqrt(x), "abs(x-2)": lambda x: abs(x - 2), "(x+1)(x-1)": lambda x: (x + 1) * (x - 1), "3x^2+2x": lambda x: 3 * x * x + 2 * x,
                "2^3^2": lambda x: 512, "sin(x)": math.sin, "cos(2x)": lambda x: math.cos(2 * x), "tan(x)": math.tan, "x^3": lambda x: x ** 3, "2x(x-1)": lambda x: 2 * x * (x - 1),
                "pi x": lambda x: math.pi * x, "−x² + 3": lambda x: -x * x + 3, "1/(x-1)": lambda x: 1 / (x - 1), "sqrt(16-x^2)": lambda x: math.sqrt(16 - x * x), "x^2+y": None,
                "2*x÷4": lambda x: 2 * x / 4, "(x-2)^2+1": lambda x: (x - 2) ** 2 + 1, "10/x+x": lambda x: 10 / x + x, "x^0.5": lambda x: x ** 0.5 if x >= 0 else float("nan"),
                "5": lambda x: 5, "-x": lambda x: -x, "--x": lambda x: x, "2^x": lambda x: 2 ** x, "x^2+2x+1": lambda x: x * x + 2 * x + 1, "x^2-2x-3": lambda x: x * x - 2 * x - 3,
                "x+x+x": lambda x: 3 * x, "2x+1+3": lambda x: 2 * x + 4, "x*x*x": lambda x: x ** 3, "x^3-x^2+x": lambda x: x ** 3 - x * x + x, "1+x+x^2": lambda x: 1 + x + x * x, "2x*3x": lambda x: 6 * x * x,
                "x-1-1": lambda x: x - 2, "x^2/2+x/2+1": lambda x: x * x / 2 + x / 2 + 1, "1/x^2": lambda x: 1 / x ** 2, "(x-1)(x+2)(x-3)": lambda x: (x - 1) * (x + 2) * (x - 3), "2^2^2": lambda x: 16}[e](x)
    except (ZeroDivisionError, ValueError, OverflowError): return float("nan")
def polys(pts): return [[tuple(map(float, q.split(","))) for q in s.split(" ")] for s in pts]
for r in O["graph"]:
    e = r["e"]
    if e in ("x^2+y",):
        if "⚠️" not in r["say"] or r["pts"]: F("graph", "허용하지 않는 글자인데 경고가 없음", e, r["say"])
        continue
    if "⚠️" in r["say"]: F("graph", "정상 식인데 경고", e, r["say"]); continue
    PL = polys(r["pts"]); got = {}
    for pl in PL:
        for x, ny in pl: got[round(x, 3)] = -ny
    # 기대: -10 .. 10 을 0.05 간격(부동소수 누적) — 값이 있는 점은 모두 있어야 하고, 값이 틀리면 안 됨
    cnt_exp = 0
    for i in range(401):
        x = -10 + i * 0.05; y = ev(e, round(x, 10))
        if isinstance(y, complex) or y != y or abs(y) >= 40 or abs(y) == float("inf"): continue
        if e == "sqrt(16-x^2)" and abs(abs(x) - 4) < 1e-6: continue   # 끝점은 부동소수 누적 오차로 판정이 갈림
        cnt_exp += 1
        k = round(x, 3)
        if k not in got:
            # 누적 오차로 0.001 어긋날 수 있음
            if round(k + 0.001, 3) in got or round(k - 0.001, 3) in got: continue
            F("graph", "있어야 할 점이 없음", e, k, y); break
        if abs(got[k] - y) > 0.0011 + 1e-3 * abs(y) * 0: F("graph", "점 값이 식과 다름", e, k, got[k], y); break
    # 같은 선 안에서 큰 점프(점근선을 건너 잇는 선) 검사
    for pl in PL:
        for (x0, y0), (x1, y1) in zip(pl, pl[1:]):
            if abs(y1 - y0) > 15 and (y0 > 0) != (y1 > 0): F("graph", "큰 점프를 선으로 이음(점근선 근처)", e, round(x0, 2), round(-y0, 1), round(-y1, 1)); break
d_tan = O["graph_tan"]
for key, r in d_tan.items():
    vb = list(map(float, r["vb"].split())); R = vb[2] / 2
    for pl in polys(r["pts"]):
        for (x0, y0), (x1, y1) in zip(pl, pl[1:]):
            if abs(y1 - y0) > R * 1.5 and (y0 > 0) != (y1 > 0): F("graph", "tan(x) 확대·축소(R=%g)에서 점근선을 건너 잇는 선" % R, round(x0, 2), round(-y0, 1), round(-y1, 1)); break

# ---- balance
for r in O["balance"]:
    m = re.match(r"(?:(\d*)x)(?: \+ (\d+))? = (\d+)", r["start"]); a = int(m[1] or 1); b = int(m[2] or 0); c = int(m[3])
    if (c - b) % a: F("balance", "해가 정수가 아님", r["start"]); continue
    X = (c - b) // a
    if not 2 <= X <= 6: F("balance", "해 범위", X)
    for st in r["steps"]:
        mm = re.match(r"(?:(\d*)x)(?: \+ (\d+))? = (\d+)", st["say"]);
        if mm:
            a2 = int(mm[1] or 1); b2 = int(mm[2] or 0); c2 = int(mm[3])
            if a2 * X + b2 != c2: F("balance", "단계 뒤 식의 해가 달라짐", r["start"], st["say"])
    last = r["steps"][-1]["say"]
    if f"x = {X}" not in last or "🎉" not in last: F("balance", "최종 해가 틀림", r["start"], last)

# ---- invprop
for r in O["invprop"]:
    a0, x0 = r["a"], r["x"]; a = 1 if a0 == 0 else a0; x = 0.5 if x0 == 0 else x0
    y = a * x if r["kind"] == "dir" else a / x; s = r["say"]
    m = re.search(r"점 \(" + NUM + ", " + NUM + r"\)", s)
    if abs(num(m[1]) - x) > 1e-9 or abs(num(m[2]) - y) > 0.006: F("invprop", "점 좌표 오류", r["kind"], a, x, s)
    if r["kind"] == "dir":
        if f"y ÷ x = {js_fmt(a)}" not in s: F("invprop", "y÷x 값 오류", a, x, s)
    else:
        if f"= {abs(a)} 늘 일정" not in s: F("invprop", "|xy| 값 오류", a, x, s)
    if r["labs"] != [js_fmt(a), js_fmt(x)]: F("invprop", "슬라이더 옆 표시와 실제 a·x 가 다름", a0, x0, r["labs"])

# ---- polyang
for r in O["polyang"]:
    n = r["n"]; s = r["say"]; tot = 180 * (n - 2)
    if f"삼각형 {n-2}개 → 180° × {n-2} = {tot}°" not in s: F("polyang", "내각의 합 글 오류", n, s)
    m = re.search(r"한 내각 = " + NUM + "°", s)
    if abs(num(m[1]) - tot / n) > 0.006: F("polyang", "정n각형 한 내각 오류", n, m[1], tot / n)
    if r["tri"] != n - 1: F("polyang", "그린 삼각형 수", n, r["tri"])

# ---- tridet
def ssa_roots(a, c, A):
    # 변 b 에 관한 이차식 b² − 2c cosA b + (c² − a²) = 0 의 양수 근
    B = -2 * c * math.cos(A); C = c * c - a * a; D = B * B - 4 * C
    if D < 0: return []
    r = sorted({(-B - math.sqrt(D)) / 2, (-B + math.sqrt(D)) / 2})
    return [x for x in r if x > 1e-9]
for r in O["tridet"]:
    m = r["mode"]; s = r["say"]
    if m == "sss":
        a, b, c = r["a"], r["b"], r["c"]; ok = a + b > c and b + c > a and a + c > b
        if ok != (r["n"] == 1) or ok != ("하나뿐" in s): F("tridet", "SSS 성립 판정 오류", a, b, c, s)
    elif m == "sas":
        if r["n"] != 1: F("tridet", "SAS 는 늘 하나", r)
    else:
        a, c, A = r["a"], r["c"], math.radians(r["A"]); R = ssa_roots(a, c, A)
        # 앱은 0.05 보다 작은 길이와 겹친 근은 버림
        Rv = [x for x in R if x > 0.05]
        if len(Rv) == 2 and abs(Rv[0] - Rv[1]) < 0.05: Rv = Rv[:1]
        n_exp = len(Rv)
        if n_exp != r["n"]: F("tridet", "SSA 삼각형 개수(독립 계산 %d / 앱 %d)" % (n_exp, r["n"]), a, c, r["A"], R)
        want = "두 개" if len(R) == 2 and len(set(round(x, 6) for x in R)) == 2 else None
        if r["n"] == 2 and "두 개" not in s: F("tridet", "두 개인데 글이 다름", r)
        if n_exp == 0 and "안 생겨요" not in s: F("tridet", "0개인데 글이 다름", a, c, r["A"], s)

# ---- hist
D = [12, 15, 18, 22, 25, 25, 27, 28, 30, 31, 32, 33, 34, 35, 35, 36, 38, 39, 40, 41, 42, 44, 45, 47, 48, 52, 55, 58, 62, 68]
for r in O["hist"]:
    w = r["w"]; lo = (10 // w) * w; bins = []; x = lo
    while x <= 70: bins.append(0); x += w
    for v in D: bins[(v - lo) // w] += 1
    while bins and bins[-1] == 0: bins.pop()
    if f"계급 {len(bins)}개" not in r["say"]: F("hist", "계급 개수 오류", w, len(bins), r["say"])
    labels = [int(t) for t in r["svg"]["texts"] if re.fullmatch(r"\d+", t)]
    # 막대 위 도수(0 이 아닌 것) 는 앞에 나오고, 축 눈금이 뒤에 나옴
    cnts = [c for c in bins if c]
    if labels[:len(cnts)] != cnts: F("hist", "막대 위 도수 글자 오류", w, labels[:len(cnts)], cnts)
    mx = max(bins); hs = [rc[2] for rc in r["svg"]["rects"][:len(bins)]]
    for c, h in zip(bins, hs):
        if abs(h - c / mx * 190) > 1e-6: F("hist", "막대 높이 오류", w, c, h)
    if sum(cnts) != 30: F("hist", "도수 합 ≠ 30", w)
    xs = [rc[0] for rc in r["svg"]["rects"][:len(bins)]]; ws_ = [rc[1] for rc in r["svg"]["rects"][:len(bins)]]
    if max(ws_) - min(ws_) > 1e-6: F("hist", "계급 폭이 일정하지 않음", w)

# ---- sys
def eqs(m, k):
    t = ""
    if m: t = ("" if m == 1 else "−" if m == -1 else js_fmt(m)) + "x"
    if k: t += ((" + " + str(k)) if k > 0 else (" − " + str(-k))) if m else js_fmt(k)
    elif not m: t = "0"
    return "y = " + t
for r in O["sys"]:
    m1, k1, m2, k2, s = r["m1"], r["k1"], r["m2"], r["k2"], r["say"]
    if f"① {eqs(m1,k1)}" not in s or f"② {eqs(m2,k2)}" not in s: F("sys", "식 글자 오류", m1, k1, m2, k2, s)
    if m1 == m2:
        if (k1 == k2) != ("겹쳐요" in s) or (k1 != k2) != ("평행" in s): F("sys", "평행·겹침 판정", m1, k1, m2, k2, s)
    else:
        x = (k2 - k1) / (m1 - m2); y = m1 * x + k1
        mm = re.search(r"한 점 \(" + NUM + ", " + NUM + r"\)", s)
        if not mm or abs(num(mm[1]) - x) > 0.006 or abs(num(mm[2]) - y) > 0.006: F("sys", "교점 좌표 오류", m1, k1, m2, k2, s, (x, y))

# ---- trig
for r in O["trig"]:
    A = math.radians(r["A"]); s = r["say"]
    exp = [math.sin(A), math.cos(A), math.tan(A)]
    got = [num(x) for x in re.findall(r"= (\d+\.\d{3})", s)]
    if len(got) != 3 or any(abs(g - e) > 0.0006 for g, e in zip(got, exp)): F("trig", "삼각비 값 오류", r["A"], got, exp)
    hyp, bs, hh = [num(t.split(" ")[1]) for t in r["texts"][3:6]]
    tol = lambda v: 0.005 / hyp * (1 + v) + 1e-6
    if abs(bs / hyp - math.cos(A)) > tol(math.cos(A)) or abs(hh / hyp - math.sin(A)) > tol(math.sin(A)): F("trig", "그림의 변 길이 비가 sin/cos 와 다름", r["A"], r["k"], hyp, bs, hh)
    if (r["A"] in (30, 45, 60)) != ("특별한 각" in s): F("trig", "특별한 각 문구", r["A"])

# ---- vertex
for r in O["vertex"]:
    a0, p, q, s = r["a"], r["p"], r["q"], r["say"]; a = 0.5 if a0 == 0 else a0
    co = "" if a == 1 else "−" if a == -1 else js_fmt(a)
    exp = "y = " + co + (("(x %s)²" % (("+ %d" % -p) if p < 0 else ("− %d" % p))) if p else "x²") + ((" − %d" % -q) if q < 0 else (" + %d" % q) if q else "")
    if not s.startswith(exp): F("vertex", "식 글자 오류", a, p, q, s[:60], exp)
    if f"꼭짓점 ({js_fmt(p)}, {js_fmt(q)})" not in s or f"축 x = {js_fmt(p)}" not in s: F("vertex", "꼭짓점·축 오류", a, p, q, s)
    if (a > 0) != ("아래로 볼록 → 최솟값" in s): F("vertex", "볼록 방향·최솟값/최댓값 오류", a, s)
    if r["lab"] != js_fmt(a): F("vertex", "a 표시와 실제 a 가 다름", a0, r["lab"])
    if "(x − 0)" in s or "+ 0 " in s: F("vertex", "p=0·q=0 을 '(x − 0)²', '+ 0' 으로 적음", s)

# ---- sqrt
V = [[1, 1], [2, 1], [2, 2], [3, 1], [3, 2]]
for r in O["sqrt"]:
    a, b = V[r["i"]]; n = a * a + b * b; s = r["say"]
    if r["btn"] != f"넓이 {n}": F("sqrt", "단추 글자", r)
    if f"큰 정사각형 {(a+b)**2} − 직각삼각형 4개 {2*a*b} = 기운 정사각형 넓이 {n}" not in s or f"√{n} ≈ {math.sqrt(n):.3f}" not in s: F("sqrt", "넓이 계산 글 오류", a, b, s)
    if (math.isqrt(n) ** 2 == n) != ("유리수" in s): F("sqrt", "유리수/무리수 문구", n)

# ---- circle
for r in O["circle"]:
    if (r["n"] >= 16) != ("πr²" in r["say"]): F("circle", "문구 조건", r)

# ---- mean
JSMED = lambda S: S[len(S) // 2] if len(S) % 2 else (S[len(S) // 2 - 1] + S[len(S) // 2]) / 2
for r in O["mean"]:
    cnt = {}; vals = [None] * 9
    for name, cx, cy in r["dr"]: vals[int(name)] = (cx - 30) / 19
    S = sorted(vals); mean = sum(S) / 9; med = JSMED(S); sd = math.sqrt(sum((v - mean) ** 2 for v in S) / 9)
    mm = re.search(r"평균 (\d+\.\d) · 중앙값 " + NUM + r" · 표준편차 (\d+\.\d\d)", r["say"])
    if not mm or abs(num(mm[1]) - mean) > .051 or abs(num(mm[2]) - med) > 0.006 or abs(num(mm[3]) - sd) > .0051: F("mean", "평균·중앙값·표준편차 오류", r["step"], r["say"], mean, med, sd)
    mx = abs(mean - med) > 1.5
    if mx != ("극단값이 있으면" in r["say"]): F("mean", "극단값 문구 조건", r["step"], mean, med)
    if abs(mean - med) > 1.5 or r["step"] in ("drag 8 410", "drag 8 258") : notes.append(("mean", "%s: 평균 %.2f 중앙값 %.1f → %s" % (r["step"], mean, med, "극단값 문구" if mx else "고르게 문구")))

# ---- center
def ang(p, a, b):
    u = (a[0] - p[0], a[1] - p[1]); v = (b[0] - p[0], b[1] - p[1])
    return math.degrees(math.acos(max(-1, min(1, (u[0] * v[0] + u[1] * v[1]) / (math.hypot(*u) * math.hypot(*v))))))
def circum(A, B, C):
    ux = ((A[0]**2 + A[1]**2) * (B[1] - C[1]) + (B[0]**2 + B[1]**2) * (C[1] - A[1]) + (C[0]**2 + C[1]**2) * (A[1] - B[1]))
    uy = ((A[0]**2 + A[1]**2) * (C[0] - B[0]) + (B[0]**2 + B[1]**2) * (A[0] - C[0]) + (C[0]**2 + C[1]**2) * (B[0] - A[0]))
    D = 2 * (A[0] * (B[1] - C[1]) + B[0] * (C[1] - A[1]) + C[0] * (A[1] - B[1])); return (ux / D, uy / D)
def pdist(P, A, B):  # 점 P 에서 직선 AB 까지
    return abs((B[0] - A[0]) * (A[1] - P[1]) - (A[0] - P[0]) * (B[1] - A[1])) / math.hypot(B[0] - A[0], B[1] - A[1])
for r in O["center"]:
    P = {n: (x, y) for n, x, y in r["dr"]}; A, B, C = P["A"], P["B"], P["C"]; s = r["say"]
    if r["mode"] == "out":
        O_ = circum(A, B, C); R = math.hypot(O_[0] - A[0], O_[1] - A[1])
        cx, cy, rr, _ = r["circles"][0]
        if abs(cx - O_[0]) > .01 or abs(cy - O_[1]) > .01 or abs(rr - R) > .01: F("center", "외심·외접원 오류", cx, cy, rr, O_, R)
        if abs(math.hypot(O_[0] - B[0], O_[1] - B[1]) - R) > .01 or abs(math.hypot(O_[0] - C[0], O_[1] - C[1]) - R) > .01: F("center", "외심이 세 꼭짓점에서 같은 거리가 아님")
        want = "%.2f" % (R / 20); got = re.findall(r"O[ABC] = (\d+\.\d+)", s)
        if any(abs(float(g) - R / 20) > .006 for g in got) or len(got) != 3: F("center", "OA·OB·OC 거리 오류", got, R / 20)
        big = max(ang(A, B, C), ang(B, A, C), ang(C, A, B)); kind = "둔각" if big > 90.5 else "직각" if big > 89.5 else "예각"
        if kind + "삼각형" not in s: F("center", "삼각형 종류 문구", big, s)
        # 외심 위치와 문구 확인
        def inside(Pt):
            def cr(a, b, c): return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
            d1, d2, d3 = cr(A, B, Pt), cr(B, C, Pt), cr(C, A, Pt); return (d1 > 0 and d2 > 0 and d3 > 0) or (d1 < 0 and d2 < 0 and d3 < 0)
        pos = "안" if inside(O_) else "밖"
        if kind == "예각" and pos != "안" or kind == "둔각" and pos != "밖": F("center", "외심 위치와 문구 불일치", kind, pos)
        if kind == "직각":
            mid = [((A[i] + B[i]) / 2, (B[i] + C[i]) / 2, (A[i] + C[i]) / 2) for i in (0, 1)]
            if min(math.hypot(O_[0] - mid[0][k], O_[1] - mid[1][k]) for k in range(3)) > 5: F("center", "직각삼각형인데 외심이 빗변 중점이 아님", O_)
    else:
        a_, b_, c_ = math.dist(B, C), math.dist(A, C), math.dist(A, B); p_ = a_ + b_ + c_
        I = ((a_ * A[0] + b_ * B[0] + c_ * C[0]) / p_, (a_ * A[1] + b_ * B[1] + c_ * C[1]) / p_)
        area = abs((B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1])) / 2; rin = 2 * area / p_
        cx, cy, rr, _ = r["circles"][0]
        if abs(cx - I[0]) > .01 or abs(cy - I[1]) > .01 or abs(rr - rin) > .01: F("center", "내심·내접원 오류", cx, cy, rr, I, rin)
        ds = [pdist(I, A, B), pdist(I, B, C), pdist(I, A, C)]
        if max(ds) - min(ds) > .01 or abs(ds[0] - rr) > .01: F("center", "내심에서 세 변까지 거리가 같지 않음", ds)
        mm = re.search(r"거리 = " + r"(\d+\.\d+)", s)
        if abs(float(mm[1]) - rin / 20) > .006: F("center", "내접원 반지름 글 오류", mm[1], rin / 20)

# ---- para
for r in O["para"]:
    P = {n: (x, y) for n, x, y in r["dr"]}; A, B, D = P["A"], P["B"], P["D"]; C = (B[0] + D[0] - A[0], B[1] + D[1] - A[1]); Oc = ((A[0] + C[0]) / 2, (A[1] + C[1]) / 2); s = r["say"]
    ac = math.dist(A, C); bd = math.dist(B, D)
    m = re.search(r"AO = " + NUM + ", OC = " + NUM + r" · BO = " + NUM + ", OD = " + NUM, s)
    if [round(v, 2) for v in (ac / 40, ac / 40, bd / 40, bd / 40)] != [num(m[i]) for i in range(1, 5)] and any(abs(num(m[i + 1]) - v) > .006 for i, v in enumerate((ac / 40, ac / 40, bd / 40, bd / 40))): F("para", "대각선 반 길이 오류", s)
    if math.dist(Oc, ((B[0] + D[0]) / 2, (B[1] + D[1]) / 2)) > 1e-6: F("para", "대각선이 서로 이등분하지 않음")
    angA = ang(A, B, D); m2 = re.search(r"∠A = ∠C = (\d+)°", s)
    angC = ang(C, B, D)
    if abs(angA - angC) > 1e-6 or abs(int(m2[1]) - angA) > .51: F("para", "∠A=∠C 값 오류", angA, angC, s)
    ab, ad = math.dist(A, B), math.dist(A, D)
    kind = "정사각형" if abs(angA - 90) < 2 and abs(ab - ad) < 4 else "직사각형" if abs(angA - 90) < 2 else "마름모" if abs(ab - ad) < 4 else ""
    got = next((k for k in ("정사각형", "직사각형", "마름모") if "<b>" + k in s or k + "!" in s), "")
    if got != kind: F("para", "특수 사각형 판정 문구", kind, got, s)
    if kind in ("직사각형", "정사각형") and abs(ac - bd) > 0.03 * ac: notes.append(("para", "직사각형 판정(각 ±2°)에서 대각선 길이 차 %.1f%%" % (abs(ac - bd) / ac * 100)))
    if kind in ("마름모", "정사각형"):
        dg = ang(Oc, A, B); mm = re.search(r"수직\((\d+)°\)", s)
        if mm and abs(int(mm[1]) - 90) > 4: notes.append(("para", "마름모 판정(변 차 4px 이내)에서 대각선 각 %s°" % mm[1]))

# ---- inscribed
for r in O["inscribed"]:
    P = {n: (x, y) for n, x, y in r["dr"]}; A, B, Pp = P["A"], P["B"], P["P"]; Oc = (220, 150); s = r["say"]
    ip = ang(Pp, A, B); cen = ang(Oc, A, B)
    m = re.search(r"∠APB = " + NUM + "° · 중심각 ∠AOB = " + NUM + "°", s)
    if abs(num(m[1]) - ip) > .51 or abs(num(m[2]) - cen) > .51: F("inscribed", "각 값 오류", s, ip, cen)
    half = abs(ip * 2 - cen) < 1.5
    if half and "½" not in s or (not half and "180° −" not in s): F("inscribed", "문구 조건", s, ip, cen)
    if not half and abs((180 - cen / 2) - ip) > 1: F("inscribed", "반대쪽 호 공식 불일치", ip, cen)
    if (abs(cen - 180) < 2) != ("90°" in s.split("지름 위")[-1] and "지름 위" in s): F("inscribed", "지름 위 90° 문구", cen, s)
    if abs(ip * 2 - cen) >= 1.5 and abs((180 - cen / 2) - ip) > 1: F("inscribed", "원주각 정리 위배", ip, cen)

print("검사한 관찰 수:", {k: (len(v) if isinstance(v, list) else len(v)) for k, v in O.items()})
print("실패:", len(bad))
seen = {}
for e, w, c in bad: seen.setdefault((e, w), []).append(c)
for (e, w), l in sorted(seen.items()): print(" ", e, "×%d" % len(l), w, "예:", str(l[0])[:200])
print("참고(오류는 아니고 표시·품질):")
done = set()
for e, w in notes:
    if (e, w[:20]) in done: continue
    done.add((e, w[:20])); print(" ", e, w)
sys.exit(1 if bad else 0)
