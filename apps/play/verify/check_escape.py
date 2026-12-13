#!/usr/bin/env python3
"""🔐 방탈출 점검 2/2 — dump_escape.js 가 저장한 퍼즐을 앱 코드와 따로, 처음부터 다시 풀어 봅니다.
 확인: ① 풀이가 하나뿐인가 ② 앱이 적은 정답과 같은가 ③ 열쇠 숫자가 정답에서 읽은 값과 같은가 ④ 자물쇠 번호가 열쇠들과 같은가
 쓰는 법: python3 -I apps/play/verify/check_escape.py /tmp/escape_dump.json [crypt 최대 개수]"""
import json, sys, itertools
from fractions import Fraction as F

data = json.load(open(sys.argv[1]))
CRYPT_MAX = int(sys.argv[2]) if len(sys.argv) > 2 else 40
bad, cnt = [], {}

def fail(o, why): bad.append((o["kind"], o["grade"], o["ramp"], o["seed"], o["slot"], why))

# ---------- 스도쿠 / 계산 스도쿠 ----------
def solve_grid(n, box, cages, tab, limit=2):
    """box=(행,열) 또는 None. cages: [(cells, check(values)->bool)] . 해 개수(limit 까지)와 첫 해."""
    g = [[0]*n for _ in range(n)]
    cage_of = {}
    for ci, (cells, _) in enumerate(cages or []):
        for c in cells: cage_of[tuple(c)] = ci
    sols = []
    def ok(r, c, v):
        for k in range(n):
            if g[r][k] == v or g[k][c] == v: return False
        if box:
            br, bc = r - r % box[0], c - c % box[1]
            for i in range(box[0]):
                for j in range(box[1]):
                    if g[br+i][bc+j] == v: return False
        return True
    def cage_ok(r, c):
        ci = cage_of.get((r, c))
        if ci is None: return True
        cells, chk = cages[ci]
        vals = [g[x][y] for x, y in cells]
        if 0 in vals: return True
        return chk(vals)
    def rec(pos):
        if len(sols) >= limit: return
        if pos == n*n: sols.append([row[:] for row in g]); return
        r, c = divmod(pos, n)
        if tab[r][c]:
            if ok(r, c, tab[r][c]):
                g[r][c] = tab[r][c]
                if cage_ok(r, c): rec(pos+1)
                g[r][c] = 0
            return
        for v in range(1, n+1):
            if ok(r, c, v):
                g[r][c] = v
                if cage_ok(r, c): rec(pos+1)
                g[r][c] = 0
    rec(0)
    return sols


def solve_sudoku(n, box, tab, limit=2):
    """스도쿠 전용: 후보가 가장 적은 칸부터(MRV) 채우는 빠른 풀이. 해 개수(limit 까지)와 해들."""
    full = (1 << n) - 1
    g = [row[:] for row in tab]
    rowm, colm, boxm = [0]*n, [0]*n, [0]*n
    bid = lambda r, c: (r // box[0]) * (n // box[1]) + c // box[1]
    for r in range(n):
        for c in range(n):
            v = g[r][c]
            if v:
                b = 1 << (v-1)
                if rowm[r] & b or colm[c] & b or boxm[bid(r, c)] & b: return []
                rowm[r] |= b; colm[c] |= b; boxm[bid(r, c)] |= b
    sols = []
    def rec():
        if len(sols) >= limit: return
        best, bm, bc = None, 0, 99
        for r in range(n):
            for c in range(n):
                if not g[r][c]:
                    m = full & ~(rowm[r] | colm[c] | boxm[bid(r, c)]); k = bin(m).count("1")
                    if k < bc: best, bm, bc = (r, c), m, k
                    if k == 0: return
        if best is None: sols.append([row[:] for row in g]); return
        r, c = best
        for v in range(n):
            b = 1 << v
            if bm & b:
                g[r][c] = v+1; rowm[r] |= b; colm[c] |= b; boxm[bid(r, c)] |= b
                rec()
                g[r][c] = 0; rowm[r] &= ~b; colm[c] &= ~b; boxm[bid(r, c)] &= ~b
    rec()
    return sols

# ken 값 체계 (g=1 정수, 2 유리수, 3 a+b√2)
VALS = {1: {3: [-1, 1, 2], 4: [-2, -1, 1, 2], 5: [-2, -1, 1, 2, 3], 6: [-3, -2, -1, 1, 2, 3]},
        2: [(1, 2), (1, 1), (3, 2), (2, 1), (5, 2), (3, 1)], 3: [(1, 0), (0, 1), (2, 0), (0, 2), (3, 0), (0, 3)]}
def sysval(g, n):
    if g == 1: return VALS[1][n]
    if g == 2: return [F(a, b) for a, b in VALS[2][:n]]
    return VALS[3][:n]
def s_add(g, a, b): return (a[0]+b[0], a[1]+b[1]) if g == 3 else a+b
def s_mul(g, a, b): return (a[0]*b[0]+2*a[1]*b[1], a[0]*b[1]+a[1]*b[0]) if g == 3 else a*b
def s_cmp(g, a, b):
    if g == 3:
        d = (a[0]-b[0]) + (a[1]-b[1])*2**0.5
        return 0 if abs(d) < 1e-9 else (1 if d > 0 else -1)
    return (a > b) - (a < b)
def s_target(g, t): return tuple(t) if g == 3 else (F(t[0], t[1]) if g == 2 else t)

def cage_checker(o, cg):
    g, n, op = o["g"], o["n"], cg["op"]
    if not g:
        t = cg["t"]
        def chk(v):
            if op == "": return v[0] == t
            if op == "+": return sum(v) == t
            if op == "×":
                x = 1
                for q in v: x *= q
                return x == t
            if op == "−": return abs(v[0]-v[1]) == t
            return max(v) == t*min(v)
        return chk
    tab = [None] + sysval(g, n); tv = s_target(g, cg["tv"])
    def chk(idx):
        v = [tab[i] for i in idx]
        if op == "": r = v[0]
        elif op == "+":
            r = v[0]
            for q in v[1:]: r = s_add(g, r, q)
        elif op == "×":
            r = v[0]
            for q in v[1:]: r = s_mul(g, r, q)
        else:
            hi, lo = (v[0], v[1]) if s_cmp(g, v[0], v[1]) >= 0 else (v[1], v[0])
            if op == "−": r = s_add(g, hi, s_mul(g, lo, (-1, 0) if g == 3 else -1))
            else: r = hi / lo
        return r == tv
    return chk

def check_grid(o):
    n = o["n"]
    cages = None
    if o["cages"]:
        cages = [(cg["cells"], cage_checker(o, cg)) for cg in o["cages"]]
    sols = solve_grid(n, None, cages, o["puz"]) if o["cages"] else solve_sudoku(n, tuple(o["box"]), o["puz"])
    if len(sols) != 1: fail(o, f"풀이 {len(sols)}개"); return
    if sols[0] != o["sol"]: fail(o, "정답이 앱과 다름"); return
    r, c = o["at"]
    if o["puz"][r][c]: fail(o, "열쇠 칸이 처음부터 채워져 있음"); return
    if sols[0][r][c] != o["d"]: fail(o, "열쇠 숫자 불일치")

# ---------- 마방진 ----------
def magic_squares():
    out = []
    for p in itertools.permutations(range(1, 10)):
        if p[0]+p[1]+p[2] == 15 and p[3]+p[4]+p[5] == 15 and p[6]+p[7]+p[8] == 15 and p[0]+p[3]+p[6] == 15 and p[1]+p[4]+p[7] == 15 and p[2]+p[5]+p[8] == 15 and p[0]+p[4]+p[8] == 15 and p[2]+p[4]+p[6] == 15:
            out.append(p)
    return out
MS = None
def solve_lin(rows, ncol):
    """F 위의 연립일차방정식 rows=[[계수..., 상수]] → 유일해면 해, 아니면 None"""
    M = [[F(x) for x in r] for r in rows]; piv = []; r0 = 0
    for c in range(ncol):
        p = next((i for i in range(r0, len(M)) if M[i][c] != 0), None)
        if p is None: continue
        M[r0], M[p] = M[p], M[r0]
        M[r0] = [x / M[r0][c] for x in M[r0]]
        for i in range(len(M)):
            if i != r0 and M[i][c] != 0: M[i] = [a - M[i][c]*b for a, b in zip(M[i], M[r0])]
        piv.append(c); r0 += 1
    if any(all(x == 0 for x in r[:-1]) and r[-1] != 0 for r in M): return None
    if len(piv) != ncol: return None
    return [M[i][-1] for i in range(ncol)]
def check_magic(o):
    global MS
    if MS is None:
        MS = magic_squares()
        if len(MS) != 8: raise SystemExit("마방진 전수 점검 이상: %d" % len(MS))
    gv = {int(i): 1 for i in o["given"]} if isinstance(o["given"], dict) else {i: 1 for i in o["given"]}
    flat = [x for r in o["sq"] for x in r]
    if o["list"]:
        m = [s for s in MS if all(s[i] == flat[i] for i in gv)]
        if len(m) != 1 or list(m[0]) != flat: fail(o, f"목록 있는 마방진 해 {len(m)}개"); return
    else:
        rows = []
        lines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]]
        for ln in lines:
            row = [0]*11
            for i in ln: row[i] = 1
            row[9] = -1; rows.append(row)
        for i in gv:
            row = [0]*11; row[i] = 1; row[10] = flat[i]; rows.append(row)
        sol = solve_lin(rows, 10)
        if sol is None or [int(x) for x in sol[:9]] != flat: fail(o, "목록 없는 마방진 해가 하나가 아님"); return
    r, c = o["at"]
    if gv.get(r*3+c): fail(o, "열쇠 칸이 처음부터 주어짐"); return
    exp = (flat[r*3+c] % 10) if o["g"] else int(o["labels"][flat[r*3+c]-1]) % 10
    if exp != o["d"]: fail(o, "열쇠 숫자 불일치")

# ---------- 수 피라미드 ----------
def check_pyr(o):
    n = o["n"]; given = o["given"]
    if len(given) < n: fail(o, "단서 부족"); return
    # 칸 = 맨 아래 n개의 이항계수 합. 성분(2개)마다 따로 풀어 유일성·값 확인
    from math import comb
    for comp in (0, 1):
        rows = []
        for key in given:
            r, c = map(int, key.split("-")); k = n-1-r; row = [0]*(n+1)
            for t in range(k+1): row[c+t] += comb(k, t)
            row[n] = o["val"][r][c][comp]; rows.append(row)
        sol = solve_lin(rows, n)
        if sol is None: fail(o, "피라미드 해가 하나가 아님"); return
        if [int(x) for x in sol] != [o["val"][n-1][c][comp] for c in range(n)]: fail(o, "피라미드 정답이 앱과 다름"); return
    r, c = o["at"]
    if f"{r}-{c}" in given: fail(o, "열쇠 칸이 처음부터 주어짐"); return
    v = o["val"][r][c]
    g = o["g"]
    exp = abs(v[1]) % 10 if g == 2 else abs(v[0]) % 10 if g else v[0] % 10
    if exp != o["d"]: fail(o, "열쇠 숫자 불일치")

# ---------- 복면산 ----------
def check_crypt(o):
    ws, res, op, hints = o["ws"], o["res"], o["op"], o["hints_given"]
    letters = sorted(set("".join(ws) + res))
    lead = {w[0] for w in ws + [res] if len(w) > 1}
    # 일의 자리 글자를 앞에 두어 가지치기
    units = []
    for w in ws + [res]:
        if w[-1] not in units: units.append(w[-1])
    order = units + [L for L in letters if L not in units]
    fixed = {L: o["map"][L] for L in hints}
    free = [L for L in order if L not in fixed]
    nsol = 0; first = None
    def val(w, a): 
        x = 0
        for ch in w: x = x*10 + a[ch]
        return x
    def rec(i, a, used):
        nonlocal nsol, first
        if nsol > 1: return
        if i == len(free):
            vs = [val(w, a) for w in ws]; r = val(res, a)
            good = (sum(vs) == r) if op == "+" else (vs[0]-vs[1] == r) if op == "−" else (vs[0]*vs[1] == r)
            if good: nsol += 1; first = dict(a)
            return
        L = free[i]
        for d in range(10):
            if d in used or (d == 0 and L in lead): continue
            a[L] = d; used.add(d); rec(i+1, a, used); used.discard(d); del a[L]
    a0 = dict(fixed); rec(0, a0, set(fixed.values()))
    if nsol != 1: fail(o, f"복면산 해 {nsol}개"); return
    if first != o["map"]: fail(o, "복면산 정답이 앱과 다름"); return
    if o["at"] in hints: fail(o, "열쇠 글자가 힌트로 주어짐"); return
    if o["map"][o["at"]] != o["d"]: fail(o, "열쇠 숫자 불일치")


# ---------- 카쿠로 ----------
def check_kakuro(o):
    n, D, rs, cs = o["n"], o["D"], o["rs"], o["cs"]
    fix = {int(k): v for k, v in o["fix"].items()}
    g = [[None]*n for _ in range(n)]
    sols = []
    def rec(i):
        if len(sols) > 1: return
        if i == n*n: sols.append([r[:] for r in g]); return
        r, c = divmod(i, n)
        for d in ([fix[i]] if i in fix else D):
            if d in g[r][:c] or any(g[k][c] == d for k in range(r)): continue
            g[r][c] = d
            if c == n-1 and sum(g[r]) != rs[r]: g[r][c] = None; continue
            if r == n-1 and sum(g[k][c] for k in range(n)) != cs[c]: g[r][c] = None; continue
            rec(i+1); g[r][c] = None
    rec(0)
    if len(sols) != 1: fail(o, f"카쿠로 해 {len(sols)}개"); return
    if sols[0] != o["sol"]: fail(o, "카쿠로 정답이 앱과 다름"); return
    r, c = o["at"]
    if (r*n+c) in fix: fail(o, "열쇠 칸이 처음부터 주어짐"); return
    if abs(sols[0][r][c]) != o["d"]: fail(o, "열쇠 숫자 불일치")

# ---------- 연산 미로: 밟을 칸(on)만으로 가는 길이 하나뿐이고 길이가 열쇠와 같은가 (칸 식 계산은 이전 점검에서 확인) ----------
def check_maze(o):
    w, h, on = o["w"], o["h"], set(o["on"]); last = w*h-1
    paths = []
    def rec(c, seen, path):
        if len(paths) > 1: return
        if c == last: paths.append(path[:]); return
        x, y = c % w, c // w
        for nb in ((c-1) if x else None, (c+1) if x < w-1 else None, (c-w) if y else None, (c+w) if y < h-1 else None):
            if nb is not None and nb in on and nb not in seen:
                seen.add(nb); path.append(nb); rec(nb, seen, path); path.pop(); seen.discard(nb)
    if 0 not in on or last not in on: fail(o, "출발·도착이 길 위에 없음"); return
    rec(0, {0}, [0])
    if len(paths) != 1: fail(o, f"미로 길 {len(paths)}개"); return
    if paths[0] != o["path"]: fail(o, "미로 길이 앱과 다름"); return
    if len(paths[0]) % 10 != o["d"]: fail(o, "열쇠 숫자 불일치")

# ---------- 네모네모로직: 줄 풀이(독립)로 그림이 하나로 정해지는가 ----------
def line_options(clue, n):
    if clue == [0]: return [[0]*n]
    out = []
    def rec(i, k, cur):
        if k == len(clue):
            out.append(cur + [0]*(n-len(cur))); return
        rest = sum(clue[k:]) + len(clue[k:]) - 1
        for s in range(i, n - rest + 1):
            row = cur + [0]*(s-len(cur)) + [1]*clue[k]
            if k < len(clue)-1: row.append(0)
            rec(len(row), k+1, row)
    rec(0, 0, [])
    return [o[:n] for o in out if len(o[:n]) == n]
def check_nono(o):
    n = o["n"]; rows, cols = o["rows"], o["cols"]
    g = [[-1]*n for _ in range(n)]
    ch = True
    while ch:
        ch = False
        for axis in (0, 1):
            for i in range(n):
                line = g[i][:] if axis == 0 else [g[j][i] for j in range(n)]
                opts = [x for x in line_options(rows[i] if axis == 0 else cols[i], n) if all(a == -1 or a == b for a, b in zip(line, x))]
                if not opts: fail(o, "네모로직 모순"); return
                for j in range(n):
                    if line[j] == -1 and all(x[j] == opts[0][j] for x in opts):
                        if axis == 0: g[i][j] = opts[0][j]
                        else: g[j][i] = opts[0][j]
                        ch = True
    if any(v == -1 for r in g for v in r): fail(o, "줄 풀이만으로 정해지지 않음"); return
    if g != o["sol"]: fail(o, "네모로직 정답이 앱과 다름"); return
    r, c = o["at"]
    if g[r].index(1) != c or (c+1) % 10 != o["d"]: fail(o, "열쇠 숫자 불일치")


# ---------- 힌트 카드·마지막 문 ----------
def check_hints(o):
    for h in o.get("hints") or []:
        k = o["kind"]
        if k in ("sudoku", "ken", "kakuro"):
            if o["sol"][h["r"]][h["c"]] != h["v"]: fail(o, "힌트가 정답과 다름"); return
            if o["at"] == [h["r"], h["c"]]: fail(o, "힌트가 열쇠 칸을 알려 줌"); return
        elif k == "magic":
            if o["sq"][h["r"]][h["c"]] != h["v"] or o["at"] == [h["r"], h["c"]]: fail(o, "마방진 힌트 이상"); return
        elif k == "pyramid":
            if o["val"][h["r"]][h["c"]] != h["v"] or o["at"] == [h["r"], h["c"]]: fail(o, "피라미드 힌트 이상"); return
        elif k == "crypt":
            if o["map"][h["L"]] != h["v"] or h["L"] == o["at"] or h["L"] in o["hints_given"]: fail(o, "복면산 힌트 이상"); return
        elif k == "nono":
            if o["sol"][h["r"]].index(1) != h["v"] or o["at"][0] == h["r"]: fail(o, "네모로직 힌트 이상"); return
        elif k == "maze":
            if h["v"] not in (o["path"][1], o["path"][-2]): fail(o, "미로 힌트 이상"); return
def apply_rules(rules, keys):
    out = []
    for r in rules:
        if r["t"] == "id": out.append(keys[r["a"]])
        elif r["t"] == "sum": out.append((keys[r["a"]] + keys[r["b"]]) % 10)
        elif r["t"] == "diff": out.append(abs(keys[r["a"]] - keys[r["b"]]))
        else: out.append((keys[r["a"]] * keys[r["b"]]) % 10)
    return "".join(map(str, out))

crypt_seen = 0
for o in data:
    if o.get('hints'): check_hints(o)
    cnt[o["kind"]] = cnt.get(o["kind"], 0) + 1
    if o["kind"] in ("sudoku", "ken"): check_grid(o)
    elif o["kind"] == "magic": check_magic(o)
    elif o["kind"] == "pyramid": check_pyr(o)
    elif o["kind"] == "kakuro": check_kakuro(o)
    elif o["kind"] == "maze": check_maze(o)
    elif o["kind"] == "nono": check_nono(o)
    elif o["kind"] == "crypt":
        if crypt_seen < CRYPT_MAX: check_crypt(o)
        crypt_seen += 1

# ---------- 자물쇠 번호 ----------
bycode = {}
for o in data: bycode.setdefault((o["grade"], o["ramp"], o["setId"]), []).append(o)
for k, lst in bycode.items():
    lst.sort(key=lambda x: x["slot"])
    keys = [x["d"] for x in lst]
    if lst[0].get("rules"):
        if apply_rules(lst[0]["rules"], keys) != lst[0]["code"] or keys != lst[0]["keys"]: bad.append(("lock", *k, "마지막 문 번호 불일치"))
    elif "".join(str(d) for d in keys) != lst[0]["code"]: bad.append(("lock", *k, "자물쇠 번호 불일치"))

print("점검한 퍼즐:", cnt, "(복면산은 앞의 %d개만 전수 풀이)" % CRYPT_MAX)
print("세트 수:", len(bycode))
if bad:
    print("❌ 문제", len(bad), "건"); [print("  ", b) for b in bad[:30]]; sys.exit(1)
print("✅ 모두 이상 없음 — 풀이 하나·정답 일치·열쇠 숫자·자물쇠 번호")
