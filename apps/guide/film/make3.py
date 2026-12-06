#!/usr/bin/env python3
"""쌤 노트 소개 영상 3부작 · 3부 만들기 (가로 1920×1080, 30fps, 138초)

  python3 make3.py            → ../media/part3.mp4
  python3 make3.py 12 30 60   → 그 순간 화면만 그림으로 (/tmp/f3_12.png …) — 확인용
필요한 것: python playwright · 크로미움 · ffmpeg · numpy · scipy   (music.py part3 로 음악도 같이 만듦)
모든 화면은 견본 자료(가짜 학교·가짜 선생님·학생 번호만) — 개인정보 없음.
"""
import os, sys, subprocess, tempfile, pathlib, shutil
from playwright.sync_api import sync_playwright

HERE = pathlib.Path(__file__).resolve().parent
FPS, LEN = 30, 138


def browser(p):
    for exe in (os.environ.get("CHROME"), "/opt/pw-browsers/chromium", "/usr/bin/google-chrome", "/usr/bin/chromium"):
        if exe and os.path.isfile(exe):
            return p.chromium.launch(executable_path=exe, args=["--allow-file-access-from-files", "--force-color-profile=srgb", "--no-sandbox"])
    return p.chromium.launch(args=["--allow-file-access-from-files", "--no-sandbox"])


def open_page(p):
    b = browser(p)
    pg = b.new_page(viewport={"width": 1920, "height": 1080}, device_scale_factor=1)
    pg.on("console", lambda m: print("  [console]", m.text) if m.type == "error" else None)
    pg.on("pageerror", lambda e: print("  [pageerror]", e))
    pg.goto((HERE / "film3.html").as_uri() + "?still=1")
    pg.wait_for_function("window.F3")
    pg.evaluate("F3.ready")
    return b, pg


def stills(ts):
    with sync_playwright() as p:
        b, pg = open_page(p)
        for t in ts:
            pg.evaluate("t => F3.set(t)", float(t))
            out = "/tmp/f3_%s.png" % t
            pg.screenshot(path=out); print(out)
        b.close()


def film():
    tmp = pathlib.Path(tempfile.mkdtemp())
    wav = tmp / "music.wav"
    subprocess.run([sys.executable, str(HERE / "music.py"), "part3", str(wav)], check=True)
    out = HERE.parent / "media" / "part3.mp4"
    out.parent.mkdir(exist_ok=True)
    ff = subprocess.Popen(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
                           "-f", "image2pipe", "-framerate", str(FPS), "-c:v", "mjpeg", "-i", "-", "-i", str(wav),
                           "-c:v", "libx264", "-preset", "veryfast", "-crf", "26", "-pix_fmt", "yuv420p", "-r", str(FPS),
                           "-c:a", "aac", "-b:a", "128k", "-af", "loudnorm=I=-15:TP=-1.5:LRA=11",
                           "-movflags", "+faststart", "-shortest", str(out)], stdin=subprocess.PIPE)
    n = LEN * FPS
    with sync_playwright() as p:
        b, pg = open_page(p)
        for i in range(n):
            pg.evaluate("t => F3.set(t)", i / FPS)
            ff.stdin.write(pg.screenshot(type="jpeg", quality=90))
            if i % 300 == 0: print("  part3 %d/%d" % (i, n), flush=True)
        b.close()
    ff.stdin.close(); ff.wait()
    shutil.rmtree(tmp, ignore_errors=True)
    print("saved", out, round(out.stat().st_size / 1e6, 1), "MB")


if __name__ == "__main__":
    if len(sys.argv) > 1: stills(sys.argv[1:])
    else: film()
