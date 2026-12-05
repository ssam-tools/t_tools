"""업무 길잡이 원본 목록 갱신 (주 1회)
경상남도교육청 학교업무 도움자료 누리집(hryoon0/helppage)의 data.js·data-files.js를 읽어
apps/year/guide.json(중·고 업무 목록·원본 링크·파일 이름)을 만듭니다.
· 받은 파일은 절대 실행하지 않고, 글자로만 읽어 형식을 검사합니다.
· 읽기 실패·형식 이상·업무 수 급감이면 아무것도 바꾸지 않고 실패로 끝냅니다(마지막 정상본 유지)."""
import json, re, sys, datetime, pathlib, urllib.request

BASE = "https://raw.githubusercontent.com/hryoon0/helppage/main/"
SITE = "https://hryoon0.github.io/helppage/"
OUT = pathlib.Path(__file__).resolve().parents[2] / "apps" / "year" / "guide.json"
MIN_ITEMS, MAX_BYTES = 60, 3_000_000


class Lit:
    """JS 객체 글자(문자열·숫자·배열·객체)만 읽는 작은 해석기. 코드는 해석하지 않고 거절합니다."""
    TOK = re.compile(r'\s+|//[^\n]*|/\*.*?\*/', re.S)

    def __init__(self, s, i):
        self.s, self.i, self.depth = s, i, 0

    def skip(self):
        while True:
            m = self.TOK.match(self.s, self.i)
            if not m:
                return
            self.i = m.end()

    def peek(self):
        self.skip()
        return self.s[self.i] if self.i < len(self.s) else ""

    def eat(self, c):
        if self.peek() != c:
            raise ValueError(f"형식 오류: {self.i}번째 글자에서 {c!r} 필요")
        self.i += 1

    def string(self):
        q = self.peek()
        j, out = self.i + 1, []
        while j < len(self.s):
            c = self.s[j]
            if c == q:
                self.i = j + 1
                return "".join(out)
            if c == "\\":
                n = self.s[j + 1]
                if n == "u":
                    out.append(chr(int(self.s[j + 2:j + 6], 16)))
                    j += 6
                    continue
                out.append({"n": "\n", "t": "\t", "r": ""}.get(n, n))
                j += 2
                continue
            out.append(c)
            j += 1
        raise ValueError("끝나지 않은 문자열")

    def value(self):
        c = self.peek()
        if c in "\"'":
            return self.string()
        if c in "{[":
            self.depth += 1
            if self.depth > 12:
                raise ValueError("너무 깊은 구조")
            end = "}" if c == "{" else "]"
            self.i += 1
            obj = {} if c == "{" else []
            while self.peek() != end:
                if c == "{":
                    if self.peek() in "\"'":
                        k = self.string()
                    else:
                        m = re.compile(r"[A-Za-z_]\w*").match(self.s, self.i)
                        if not m:
                            raise ValueError("이름 형식 오류")
                        k, self.i = m.group(), m.end()
                    self.eat(":")
                    obj[k] = self.value()
                else:
                    obj.append(self.value())
                if self.peek() == ",":
                    self.i += 1
                elif self.peek() != end:
                    raise ValueError("쉼표 필요")
            self.i += 1
            self.depth -= 1
            return obj
        m = re.compile(r"-?\d+(\.\d+)?|true|false|null").match(self.s, self.i)
        if not m:
            raise ValueError(f"허용하지 않는 내용: {self.s[self.i:self.i + 20]!r}")
        self.i = m.end()
        return json.loads(m.group())


def const(text, name):
    m = re.search(r"\bconst\s+" + name + r"\s*=", text)
    if not m:
        raise ValueError(name + " 를 찾지 못함")
    return Lit(text, m.end()).value()


def fetch(name):
    with urllib.request.urlopen(BASE + name, timeout=30) as r:
        b = r.read(MAX_BYTES + 1)
    if len(b) > MAX_BYTES:
        raise ValueError(name + " 가 너무 큼")
    return b.decode("utf-8")


def clean(s, n):
    s = re.sub(r"[\x00-\x1f\x7f<>]", " ", str(s))
    return re.sub(r"\s+", " ", s).strip()[:n]


def build(data_js, files_js):
    sec, files = const(data_js, "secondaryData"), const(files_js, "filesData")
    areas, extra, seen = [], [], set()
    for key, val in sec.items():
        m = re.match(r"\s*(\d+)\.\s*(.+)", key)
        if not m:
            raise ValueError("영역 이름 형식: " + key)
        items = []
        for it in val["items"]:
            i, url = str(it["id"]), str(it["url"])
            if not re.fullmatch(r"s-\d{1,2}-\d{1,3}", i) or i in seen:
                raise ValueError("업무 번호 형식: " + i)
            if not re.fullmatch(r"https://works\.do/[A-Za-z0-9]{4,20}", url):
                raise ValueError("링크 형식: " + url[:80])
            seen.add(i)
            title = clean(it["title"], 80)
            num = re.match(r"(\d+-\d+)\.\s*(.+)", title)
            fl = [clean(f, 160) for f in files.get(i, []) if isinstance(f, str)][:900]
            flow = next((f for f in fl if "흐름도" in f), "")
            items.append({"id": i, "no": num.group(1) if num else "", "t": num.group(2) if num else title,
                          "url": url, "flow": flow, "files": [f for f in fl if f != flow]})
        no = int(m.group(1))
        if 1 <= no <= 7:
            areas.append({"no": no, "name": clean(m.group(2), 30), "items": items})
        else:                       # 일러두기·교감 자료: 목록에는 링크만
            extra += [{"t": re.sub(r"^\d+\.\s*", "", x["no"] + " " + x["t"]).strip(), "url": x["url"]} for x in items]
    n = sum(len(a["items"]) for a in areas)
    if len(areas) < 6 or n < MIN_ITEMS:
        raise ValueError(f"업무 수가 너무 적음: 영역 {len(areas)} · 업무 {n}")
    return {"v": 1, "site": SITE, "areas": areas, "extra": extra}


def main():
    if len(sys.argv) == 3:          # 시험용: 내려받은 파일로 만들기
        data_js, files_js = (pathlib.Path(p).read_text(encoding="utf-8") for p in sys.argv[1:])
    else:
        data_js, files_js = fetch("data.js"), fetch("data-files.js")
    new = build(data_js, files_js)
    old = json.loads(OUT.read_text(encoding="utf-8")) if OUT.exists() else None
    if old:
        a = sum(len(x["items"]) for x in old["areas"])
        b = sum(len(x["items"]) for x in new["areas"])
        fa = sum(len(i["files"]) for x in old["areas"] for i in x["items"])
        fb = sum(len(i["files"]) for x in new["areas"] for i in x["items"])
        if b < a * 0.8 or fb < fa * 0.7:
            sys.exit(f"급감: 업무 {a}→{b}, 파일 {fa}→{fb}. 마지막 정상본을 유지합니다.")
        if {k: v for k, v in old.items() if k != "checked"} == new:
            # 내용이 같으면 확인 날짜만 한 달에 한 번 갱신
            if (datetime.date.today() - datetime.date.fromisoformat(old["checked"])).days < 28:
                print("바뀐 것 없음")
                return
    new["checked"] = datetime.date.today().isoformat()
    OUT.write_text(json.dumps(new, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print("갱신:", sum(len(x["items"]) for x in new["areas"]), "개 업무")


if __name__ == "__main__":
    main()
