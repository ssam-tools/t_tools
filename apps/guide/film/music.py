#!/usr/bin/env python3
"""쌤 노트 소개 영상 배경음악 — 코드로 직접 작곡 (외부 음원·샘플 0개, 저작권 걱정 없음)

  python3 music.py teacher out.wav   → 45초 · 120 BPM · 밝은 팝 (C–G–Am–F)
  python3 music.py student out.wav   → 25초 · 120 BPM · 8비트 게임 느낌 (F–G–Em–Am → 레벨 업 팡파르)

박자는 영상 장면과 맞물립니다: 1박 = 0.5초, 1마디 = 2초.
  선생님: 0~1초 시작음 · 1~3초 시계 째깍 · 3초 '쿵' 시작 · 3~37초 마디마다 장면 1개(17개) · 37초 퇴근 도장 쾅 · 45초 끝
  학생:   0~1초 파워업 · 1~3초 끌어올리기 · 3~21초 마디마다 장면 1개(9개) · 21초 레벨 업 팡파르 · 25초 끝
필요한 것: numpy, scipy (python 기본 wave 로 저장)
"""
import sys, wave
import numpy as np
from scipy.signal import lfilter, butter

SR = 44100
BEAT = 0.5
rng = np.random.default_rng(7)


def hz(m):
    return 440.0 * 2 ** ((m - 69) / 12)


NOTE = {"C": 60, "D": 62, "E": 64, "F": 65, "G": 67, "A": 69, "B": 71}
CH = {  # 코드 구성음 (MIDI, 가운데 옥타브)
    "C": [60, 64, 67], "G": [55, 59, 62], "Am": [57, 60, 64], "F": [53, 57, 60], "Em": [52, 55, 59], "Dm": [50, 53, 57],
}
ROOT = {"C": 48, "G": 43, "Am": 45, "F": 41, "Em": 40, "Dm": 38}


class Mix:
    def __init__(self, sec):
        self.n = int(sec * SR)
        self.L = np.zeros(self.n)
        self.R = np.zeros(self.n)

    def add(self, t, sig, gain=1.0, pan=0.0):
        i = int(t * SR)
        if i >= self.n or i + len(sig) <= 0:
            return
        if i < 0:
            sig = sig[-i:]; i = 0
        sig = sig[: self.n - i]
        l = gain * np.cos((pan + 1) * np.pi / 4) * 1.414
        r = gain * np.sin((pan + 1) * np.pi / 4) * 1.414
        self.L[i:i + len(sig)] += sig * l
        self.R[i:i + len(sig)] += sig * r

    def out(self, fade_in=0.02, fade_out=1.2):
        x = np.vstack([self.L, self.R])
        fi = int(fade_in * SR); fo = int(fade_out * SR)
        x[:, :fi] *= np.linspace(0, 1, fi)
        x[:, -fo:] *= np.linspace(1, 0, fo) ** 1.5
        x = x / (np.max(np.abs(x)) + 1e-9) * 1.25
        x = np.tanh(x) * 0.89          # 부드러운 리미터
        return x


def env(n, a=0.005, d=0.3, s=0.0, sus_t=0.0, r=0.05):
    t = np.arange(n) / SR
    e = np.where(t < a, t / max(a, 1e-6), 1.0)
    dec = np.exp(-(t - a) / max(d, 1e-6))
    e = np.where(t >= a, s + (1 - s) * dec, e)
    if sus_t:
        tail = t > sus_t
        e[tail] *= np.exp(-(t[tail] - sus_t) / max(r, 1e-6))
    return e


def lp(x, fc, order=2):
    b, a = butter(order, min(fc / (SR / 2), 0.99), "low"); return lfilter(b, a, x)


def hp(x, fc, order=2):
    b, a = butter(order, min(fc / (SR / 2), 0.99), "high"); return lfilter(b, a, x)


def bp(x, lo, hi):
    b, a = butter(2, [lo / (SR / 2), min(hi / (SR / 2), 0.99)], "band"); return lfilter(b, a, x)


# ───────── 악기 (모두 수식으로 만든 소리) ─────────
def kick(dur=0.35, hard=1.0):
    n = int(dur * SR); t = np.arange(n) / SR
    f = 45 + 110 * np.exp(-t / 0.035)
    ph = 2 * np.pi * np.cumsum(f) / SR
    s = np.sin(ph) * np.exp(-t / 0.16)
    click = rng.standard_normal(n) * np.exp(-t / 0.004) * 0.3
    return (s + click) * hard


def clap(dur=0.25):
    n = int(dur * SR); t = np.arange(n) / SR
    nz = bp(rng.standard_normal(n), 900, 5000)
    e = np.exp(-t / 0.06)
    for k in (0.0, 0.011, 0.022):          # 손뼉 여러 번 겹친 느낌
        e += 0.6 * np.exp(-np.clip(t - k, 0, None) / 0.008) * (t >= k)
    tone = np.sin(2 * np.pi * 190 * t) * np.exp(-t / 0.05) * 0.4
    return nz * e * 0.5 + tone


def hat(dur=0.05, open_=False):
    if open_: dur = 0.22
    n = int(dur * SR); t = np.arange(n) / SR
    return hp(rng.standard_normal(n), 7000) * np.exp(-t / (0.07 if open_ else 0.012))


def crash(dur=2.2):
    n = int(dur * SR); t = np.arange(n) / SR
    return hp(rng.standard_normal(n), 3500) * np.exp(-t / 0.7) * 0.6


def tick(hi=True):
    n = int(0.06 * SR); t = np.arange(n) / SR
    f = 2600 if hi else 1900
    return (np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 1.5 * t)) * np.exp(-t / 0.012)


def epiano(m, dur):
    n = int(dur * SR); t = np.arange(n) / SR; f = hz(m)
    s = np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t / 0.15) + 0.12 * np.sin(2 * np.pi * 4 * f * t) * np.exp(-t / 0.05)
    return s * env(n, 0.003, 0.5, 0.15, dur * 0.8, 0.05)


def pad(ms, dur):
    n = int(dur * SR); t = np.arange(n) / SR; s = np.zeros(n)
    for m in ms:
        for det in (-0.12, 0.0, 0.12):
            f = hz(m + det)
            s += (2 * ((f * t) % 1) - 1) * 0.33        # 톱니파 3겹
    s = lp(s, 1400)
    a = np.minimum(t / 0.4, 1) * np.minimum((dur - t) / 0.4, 1)
    return s * np.clip(a, 0, 1) / len(ms)


def bass(m, dur):
    n = int(dur * SR); t = np.arange(n) / SR; f = hz(m)
    s = np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * 2 * f * t) + 0.25 * np.sin(2 * np.pi * 3 * f * t)
    return np.tanh(1.5 * s) * env(n, 0.004, 0.25, 0.5, dur * 0.85, 0.03)


def pluck(m, dur):
    """카플러스-스트롱 현 소리 (뜯는 기타·하프 느낌)"""
    n = int(dur * SR); f = hz(m); p = max(2, int(SR / f))
    buf = rng.uniform(-1, 1, p); out = np.zeros(n)
    for i in range(n):
        j = i % p
        out[i] = buf[j]
        buf[j] = 0.5 * (buf[j] + buf[(j + 1) % p]) * 0.996
    return out * env(n, 0.001, 0.6, 0.0)


def glock(m, dur=0.8):
    n = int(dur * SR); t = np.arange(n) / SR; f = hz(m)
    return (np.sin(2 * np.pi * f * t) + 0.4 * np.sin(2 * np.pi * 2.76 * f * t) * np.exp(-t / 0.08)) * np.exp(-t / 0.35)


def square(m, dur, duty=0.5, a=0.003, d=0.12, s=0.6):
    n = int(dur * SR); t = np.arange(n) / SR; f = hz(m)
    w = np.where((f * t) % 1 < duty, 1.0, -1.0)
    return w * env(n, a, d, s, dur * 0.9, 0.02)


def tri(m, dur):
    n = int(dur * SR); t = np.arange(n) / SR; f = hz(m)
    w = 2 * np.abs(2 * ((f * t) % 1) - 1) - 1
    return w * env(n, 0.002, 0.3, 0.8, dur * 0.9, 0.02)


def noise8(dur, tau):
    n = int(dur * SR); t = np.arange(n) / SR
    step = 6                                   # 8비트 잡음(샘플을 묶어 거칠게)
    nz = np.repeat(rng.uniform(-1, 1, n // step + 1), step)[:n]
    return nz * np.exp(-t / tau)


def riser(dur, f0=300, f1=3000):
    n = int(dur * SR); t = np.arange(n) / SR
    nz = rng.standard_normal(n); out = np.zeros(n); seg = 2048
    for i in range(0, n, seg):
        fc = f0 * (f1 / f0) ** (i / n)
        out[i:i + seg] = bp(nz[i:i + seg], fc * 0.7, fc * 1.4)
    return out * (t / dur) ** 2


def boom(dur=1.6):
    n = int(dur * SR); t = np.arange(n) / SR
    f = 38 + 80 * np.exp(-t / 0.06)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.5)
    thud = lp(rng.standard_normal(n), 600) * np.exp(-t / 0.05) * 1.2
    return s * 1.4 + thud


# ───────── 선생님 45초 ─────────
def teacher():
    M = Mix(45)
    bar_t = lambda b: 1 + 2 * b                 # 마디 b 의 시작 시각 (b=0 → 1초)
    prog = ["C", "G", "Am", "F"]
    # 0~1초: 반짝 시작음
    for i, m in enumerate([72, 76, 79, 84]):
        M.add(0.05 + i * 0.12, glock(m, 0.9), 0.35, pan=-0.3 + i * 0.2)
    # 1~3초: 시계 째깍 + 패드 + 끌어올림
    for k in range(4):
        M.add(1 + k * BEAT, tick(k % 2 == 0), 0.5)
    M.add(1, pad(CH["C"], 2.1), 0.35)
    M.add(1.6, riser(1.4), 0.25)
    M.add(2.5, kick(0.3, 0.6), 0.5); M.add(2.75, kick(0.3, 0.6), 0.5)

    melody_a = [[76, None, 74, 76, None, 79, 76, None], [74, None, 71, 74, None, 79, 74, None],
                [72, None, 76, 72, None, 69, 72, 74], [72, None, 69, 72, None, 77, 76, 74]]
    melody_b = [[79, 79, 76, 79, None, 84, 79, 76], [79, None, 74, 79, None, 83, 81, 79],
                [76, 79, 81, 76, None, 72, 76, 79], [77, None, 81, 77, 76, None, 74, 72]]
    for b in range(1, 18):                     # 3~37초: 장면 17개
        t0 = bar_t(b); ch = prog[(b - 1) % 4]; big = b >= 9
        # 드럼
        for k in range(4):
            M.add(t0 + k * BEAT, kick(0.35, 1.0), 0.9)
            if k in (1, 3): M.add(t0 + k * BEAT, clap(), 0.55, pan=0.05)
            M.add(t0 + k * BEAT, hat(), 0.18, pan=0.3)
            M.add(t0 + k * BEAT + 0.25, hat(open_=(k % 2 == 1)), 0.22, pan=0.3)
            if big:
                M.add(t0 + k * BEAT + 0.125, hat(), 0.1, pan=0.35); M.add(t0 + k * BEAT + 0.375, hat(), 0.1, pan=0.35)
        if b in (1, 9): M.add(t0, crash(), 0.5, pan=-0.2)
        if b == 17:                            # 마지막 마디 끝: 스네어 몰아치기 → 도장
            for k in range(8): M.add(t0 + 1.0 + k * 0.125, clap(0.12), 0.25 + k * 0.05)
        # 베이스 8분음표
        r = ROOT[ch]
        for k in range(8):
            M.add(t0 + k * 0.25, bass(r + (12 if k % 4 == 3 else 0), 0.24), 0.55)
        # 전자 피아노: 엇박 찌르기
        for k in range(4):
            for m in CH[ch]:
                M.add(t0 + k * BEAT + 0.25, epiano(m + 12, 0.22), 0.11, pan=-0.25)
        # 멜로디(뜯는 소리)
        mel = (melody_b if big else melody_a)[(b - 1) % 4]
        for k, m in enumerate(mel):
            if m: M.add(t0 + k * 0.25, pluck(m, 0.5), 0.42, pan=0.2)
        if big: M.add(t0, pad(CH[ch], 2.05), 0.12)
    # 37초: 퇴근 도장 쾅
    M.add(37, boom(), 0.9); M.add(37, crash(3.0), 0.6); M.add(37, kick(0.5, 1.3), 0.8)
    outro = ["F", "G", "C", "C"]
    for i, ch in enumerate(outro):              # 37~45초: 마무리
        t0 = 37 + 2 * i
        M.add(t0, pad(CH[ch], 2.2 if i < 3 else 2.6), 0.28)
        if i < 3:
            for k in range(4):
                if k == 0: M.add(t0, kick(0.4, 0.8), 0.6)
                M.add(t0 + k * BEAT + 0.25, hat(), 0.12, pan=0.3)
            for k in range(4):
                M.add(t0 + k * 0.5, bass(ROOT[ch], 0.45), 0.4)
        for k, m in enumerate(sorted(CH[ch])):
            M.add(t0 + 0.08 * k + (0.0 if i < 3 else 0.0), glock(m + 12, 1.4), 0.2, pan=-0.3 + 0.3 * k)
    M.add(41.0, pluck(72, 1.5), 0.4); M.add(41.25, pluck(76, 1.5), 0.4); M.add(41.5, pluck(79, 1.5), 0.4); M.add(41.75, pluck(84, 2.5), 0.5)
    return M.out(fade_out=1.6)


# ───────── 학생 25초 ─────────
def student():
    M = Mix(25)
    bar_t = lambda b: 1 + 2 * b
    prog = ["F", "G", "Em", "Am"]
    # 0~1초: 파워업 소리
    n = int(0.9 * SR); t = np.arange(n) / SR
    f = 200 * (8 ** (t / 0.9)); w = np.where((np.cumsum(f) / SR) % 1 < 0.5, 1.0, -1.0)
    M.add(0, w * (1 - t / 0.9) * 0.6, 0.35)
    # 1~3초: 아르페지오 빨라지기 + 잡음 스네어 몰아치기
    for k in range(16):
        m = [60, 64, 67, 72][k % 4] + (12 if k >= 8 else 0)
        M.add(1 + k * 0.125, square(m, 0.11, 0.125, d=0.05, s=0.3), 0.16, pan=-0.2)
    for k in range(12):
        M.add(2.0 + k / 12, noise8(0.08, 0.03), 0.18 + k * 0.02)   # 2~3초 몰아치기
    lead = [[69, None, 72, None, 77, 76, 72, None], [71, None, 74, None, 79, 77, 74, None],
            [71, 72, 74, None, 76, None, 79, None], [76, None, 74, 72, None, 71, 72, None]]
    for b in range(1, 10):                     # 3~21초: 장면 9개
        t0 = bar_t(b); ch = prog[(b - 1) % 4]
        for k in range(4):
            M.add(t0 + k * BEAT, kick(0.25, 0.9), 0.75)
            if k in (1, 3): M.add(t0 + k * BEAT, noise8(0.16, 0.05), 0.32)
            M.add(t0 + k * BEAT + 0.25, noise8(0.04, 0.008), 0.15, pan=0.3)
        # 16분음표 아르페지오 (8비트)
        tones = sorted(CH[ch]) + [sorted(CH[ch])[0] + 12]
        for k in range(16):
            M.add(t0 + k * 0.125, square(tones[k % 4] + 12, 0.11, 0.125, d=0.06, s=0.25), 0.09, pan=-0.35)
        # 삼각파 베이스
        for k in range(8):
            M.add(t0 + k * 0.25, tri(ROOT[ch] + 12 + (12 if k % 2 else 0), 0.22), 0.4)
        # 주 멜로디 (사각파)
        for k, m in enumerate(lead[(b - 1) % 4]):
            if m: M.add(t0 + k * 0.25, square(m + (12 if b >= 5 else 0), 0.24, 0.25, d=0.15, s=0.5), 0.13, pan=0.25)
        # 장면이 바뀔 때 동전 소리
        M.add(t0, square(83, 0.06, 0.5, d=0.05, s=0.6), 0.12); M.add(t0 + 0.06, square(88, 0.25, 0.5, d=0.12, s=0.3), 0.12)
    # 21초~: 레벨 업 팡파르
    fan = [(21.0, 72, 0.12), (21.125, 76, 0.12), (21.25, 79, 0.12), (21.375, 84, 0.5), (22.0, 82, 0.25), (22.25, 84, 0.25),
           (22.5, 86, 0.25), (22.75, 88, 1.8)]
    M.add(21, kick(0.4, 1.2), 0.8); M.add(21, crash(2.5), 0.4)
    for tt, m, d in fan:
        M.add(tt, square(m, d, 0.25, d=0.2, s=0.6), 0.17, pan=0.1)
        M.add(tt, square(m - 12, d, 0.5, d=0.2, s=0.5), 0.07, pan=-0.1)
    for tt, ch in ((21.0, "F"), (22.0, "G"), (22.75, "C")):
        for m in CH[ch]:
            M.add(tt, tri(m, 2.2 if ch == "C" else 0.95), 0.12)
        M.add(tt, tri(ROOT[ch] + 12, 2.2 if ch == "C" else 0.95), 0.3)
    for k in range(6):
        M.add(22.75 + k * 0.125, noise8(0.05, 0.01), 0.1)
    return M.out(fade_out=1.3)


# ───────── 3부작 1부 106초 (가로) ─────────
def part1():
    M = Mix(106)
    prog = ["C", "G", "Am", "F"]
    melody_a = [[76, None, 74, 76, None, 79, 76, None], [74, None, 71, 74, None, 79, 74, None],
                [72, None, 76, 72, None, 69, 72, 74], [72, None, 69, 72, None, 77, 76, 74]]
    melody_b = [[79, 79, 76, 79, None, 84, 79, 76], [79, None, 74, 79, None, 83, 81, 79],
                [76, 79, 81, 76, None, 72, 76, 79], [77, None, 81, 77, 76, None, 74, 72]]
    def bell(t, g=0.5):                       # 학교 종: 높은 종소리 여러 번
        for k, m in enumerate([84, 79, 84, 79]):
            M.add(t + k * 0.45, glock(m + 12, 1.1), g, pan=0.0)
    def ding(t, hi=True, g=0.5):
        M.add(t, glock(88 if hi else 83, 0.8), g); M.add(t + 0.12, glock(91 if hi else 86, 0.9), g)
    # 0~4 제목: 반짝 + 패드
    for i, m in enumerate([72, 76, 79, 84, 88]):
        M.add(0.1 + i * 0.18, glock(m, 1.0), 0.32, pan=-0.4 + i * 0.2)
    M.add(0.2, pad(CH["C"], 3.8), 0.3)
    # 4~19 판서 장면: 잔잔
    for b in range(2, 10):
        t0 = 2 * b; ch = prog[b % 4]
        M.add(t0, pad(CH[ch], 2.05), 0.22)
        for k in range(4): M.add(t0 + k * BEAT, tick(k % 2 == 0), 0.18)
        for k, m in enumerate(melody_a[b % 4]):
            if m and k % 2 == 0: M.add(t0 + k * 0.25, pluck(m - 12, 0.5), 0.22, pan=0.2)
        M.add(t0, bass(ROOT[ch], 0.9), 0.3)
    bell(11.0, 0.55)
    M.add(14.0, riser(2.0, 200, 1200), 0.12)
    # 18.8: 칠판이 켜짐 — 쿵
    M.add(18.8, kick(0.4, 1.0), 0.8); M.add(18.8, crash(), 0.35)
    # 19~82 본 박자
    for b in range(10, 41):
        t0 = 2 * b; ch = prog[b % 4]; big = t0 >= 52
        for k in range(4):
            M.add(t0 + k * BEAT, kick(0.35, 1.0), 0.75)
            if k in (1, 3): M.add(t0 + k * BEAT, clap(), 0.4, pan=0.05)
            M.add(t0 + k * BEAT, hat(), 0.14, pan=0.3); M.add(t0 + k * BEAT + 0.25, hat(open_=(k % 2 == 1)), 0.17, pan=0.3)
        for k in range(8): M.add(t0 + k * 0.25, bass(ROOT[ch] + (12 if k % 4 == 3 else 0), 0.24), 0.5)
        for k in range(4):
            for m in CH[ch]: M.add(t0 + k * BEAT + 0.25, epiano(m + 12, 0.22), 0.1, pan=-0.25)
        mel = (melody_b if big else melody_a)[b % 4]
        for k, m in enumerate(mel):
            if m: M.add(t0 + k * 0.25, pluck(m, 0.5), 0.36, pan=0.2)
        if big: M.add(t0, pad(CH[ch], 2.05), 0.12)
    # 장면 효과음
    M.add(52.0, boom(), 0.3)
    M.add(58.4, glock(91, 0.4), 0.4); ding(59.2, True, 0.4)        # 칠판에 보냄
    M.add(70.0, glock(91, 0.4), 0.4); ding(71.0, False, 0.6); ding(71.5, False, 0.6)   # 긴급
    M.add(76.4, glock(91, 0.4), 0.4); ding(77.0, True, 0.5)        # 확인
    # 82~: 1교시 종 · 긴장
    bell(83.2, 0.6)
    for b in range(41, 49):
        t0 = 2 * b
        M.add(t0, pad(CH[prog[b % 4]], 2.05), 0.22)
        for k in range(4): M.add(t0 + k * BEAT, tick(k % 2 == 0), 0.16 if t0 > 86 else 0.0)
        M.add(t0, bass(ROOT[prog[b % 4]], 0.9), 0.3)
    M.add(90.0, riser(7.8, 200, 4000), 0.3)
    for k in range(8): M.add(94 + k * 0.5, tick(True), 0.2 + k * 0.03)
    for k in range(8): M.add(97.0 + k * 0.125, clap(0.1), 0.15 + k * 0.05)
    # 98: 다음 편 예고 — 쾅 + 밝은 마무리
    M.add(98.0, boom(), 0.9); M.add(98.0, crash(3.0), 0.5); M.add(98.0, pad(CH["F"], 4.0), 0.3)
    for i, m in enumerate([72, 77, 81, 84]): M.add(98.1 + i * 0.12, glock(m, 1.4), 0.35, pan=-0.3 + i * 0.2)
    M.add(102.0, pad(CH["C"], 4.2), 0.28)
    for i, m in enumerate([72, 76, 79, 84]): M.add(102.1 + i * 0.1, glock(m, 2.0), 0.3)
    return M.out(fade_out=2.2)


# ───────── 3부작 2부 135초 (가로) ─────────
def part2():
    M = Mix(135)
    prog = ["C", "G", "Am", "F"]
    melody_a = [[76, None, 74, 76, None, 79, 76, None], [74, None, 71, 74, None, 79, 74, None],
                [72, None, 76, 72, None, 69, 72, 74], [72, None, 69, 72, None, 77, 76, 74]]
    melody_b = [[79, 79, 76, 79, None, 84, 79, 76], [79, None, 74, 79, None, 83, 81, 79],
                [76, 79, 81, 76, None, 72, 76, 79], [77, None, 81, 77, 76, None, 74, 72]]
    def ding(t, hi=True, g=0.5):
        M.add(t, glock(88 if hi else 83, 0.8), g); M.add(t + 0.12, glock(91 if hi else 86, 0.9), g)
    CLICKS = [8.0, 10.7, 11.1, 12.0, 12.4, 13.0, 13.4, 20.0, 25.5, 38.9, 51.2, 58.2, 65.1, 69.3, 73.3, 78.2, 82.3, 91.6, 97.0, 101.3, 108.6, 116.5, 124.9]
    # 0~4.5 제목: 반짝 + 패드
    for i, m in enumerate([72, 76, 79, 84, 88]):
        M.add(0.1 + i * 0.18, glock(m, 1.0), 0.32, pan=-0.4 + i * 0.2)
    M.add(0.2, pad(CH["C"], 4.2), 0.3)
    # 4.5~16 잔잔하게: 이름 → 숫자 6자리
    for b in range(3, 8):
        t0 = 2 * b; ch = prog[b % 4]
        M.add(t0, pad(CH[ch], 2.05), 0.22)
        for k in range(4): M.add(t0 + k * BEAT, tick(k % 2 == 0), 0.14)
        for k, m in enumerate(melody_a[b % 4]):
            if m and k % 2 == 0: M.add(t0 + k * 0.25, pluck(m - 12, 0.5), 0.2, pan=0.2)
        M.add(t0, bass(ROOT[ch], 0.9), 0.28)
    # 홈 도착 — 쿵
    M.add(15.2, kick(0.4, 1.0), 0.8); M.add(15.2, crash(), 0.3); ding(15.4, True, 0.4)
    # 16~116 본 박자
    for b in range(8, 58):
        t0 = 2 * b; ch = prog[b % 4]; big = 56 <= t0 < 104
        for k in range(4):
            M.add(t0 + k * BEAT, kick(0.35, 1.0), 0.72)
            if k in (1, 3): M.add(t0 + k * BEAT, clap(), 0.38, pan=0.05)
            M.add(t0 + k * BEAT, hat(), 0.13, pan=0.3); M.add(t0 + k * BEAT + 0.25, hat(open_=(k % 2 == 1)), 0.16, pan=0.3)
        for k in range(8): M.add(t0 + k * 0.25, bass(ROOT[ch] + (12 if k % 4 == 3 else 0), 0.24), 0.48)
        for k in range(4):
            for m in CH[ch]: M.add(t0 + k * BEAT + 0.25, epiano(m + 12, 0.22), 0.1, pan=-0.25)
        mel = (melody_b if big else melody_a)[b % 4]
        for k, m in enumerate(mel):
            if m: M.add(t0 + k * 0.25, pluck(m, 0.5), 0.34, pan=0.2)
        if big: M.add(t0, pad(CH[ch], 2.05), 0.12)
    # 누르는 소리
    for ct in CLICKS: M.add(ct, tick(True), 0.35)
    ding(20.2, True, 0.4); ding(25.7, True, 0.35); ding(39.0, True, 0.3)
    # 휴대폰 리모컨: 쓸어 오는 소리 + 쪽 넘김
    M.add(44.8, riser(1.5, 300, 2400), 0.2); M.add(46.3, boom(), 0.25)
    ding(51.4, True, 0.45)
    # 뽑기: 두구두구 → 결과
    M.add(58.2, riser(2.6, 200, 3000), 0.28)
    for k in range(10): M.add(58.3 + k * 0.25, tick(k % 2 == 0), 0.22)
    M.add(60.8, boom(), 0.5); ding(60.9, True, 0.6); ding(61.4, False, 0.5)
    # 모둠 점수·타이머·소음 신호등
    for i, tt in enumerate([71.0, 71.4, 71.8, 72.2]): M.add(tt, glock(79 + i * 2, 0.5), 0.3)
    M.add(77.0, riser(0.9, 300, 2000), 0.15)
    # 모둠 만들기 → 칠판에 띄움
    M.add(79.0, riser(1.2, 300, 2500), 0.18); ding(80.2, True, 0.35); M.add(82.8, boom(), 0.4)
    # 실험실: 슬라이더 움직임
    for i in range(6): M.add(91.7 + i * 0.18, glock(72 + i * 2, 0.4), 0.22)
    M.add(97.2, riser(0.8, 300, 1800), 0.15)
    # 놀이터: 들뜬 효과
    M.add(105.0, boom(), 0.4)
    for i, m in enumerate([76, 79, 83, 88]): M.add(105.1 + i * 0.1, glock(m, 1.0), 0.28)
    # 116.5: 수업 끝 🔒 — 부드럽게 낮아짐
    M.add(116.5, glock(72, 1.6), 0.5); M.add(116.7, glock(67, 1.8), 0.5); M.add(117.0, pad(CH["F"], 4.0), 0.3)
    for b in range(59, 64):
        t0 = 2 * b; ch = prog[b % 4]
        M.add(t0, pad(CH[ch], 2.05), 0.22)
        for k in range(4): M.add(t0 + k * BEAT, tick(k % 2 == 0), 0.14)
        M.add(t0, bass(ROOT[ch], 0.9), 0.28)
    ding(121.4, True, 0.45)
    M.add(124.0, riser(3.4, 200, 4000), 0.3)
    for k in range(8): M.add(123.5 + k * 0.5, tick(True), 0.2 + k * 0.03)
    # 127.5: 다음 편 예고
    M.add(127.5, boom(), 0.9); M.add(127.5, crash(3.0), 0.5); M.add(127.5, pad(CH["F"], 4.0), 0.3)
    for i, m in enumerate([72, 77, 81, 84]): M.add(127.6 + i * 0.12, glock(m, 1.4), 0.35, pan=-0.3 + i * 0.2)
    M.add(131.0, pad(CH["C"], 4.2), 0.28)
    for i, m in enumerate([72, 76, 79, 84]): M.add(131.1 + i * 0.1, glock(m, 2.0), 0.3)
    return M.out(fade_out=2.2)


def part3():
    M = Mix(138)
    prog = ["C", "G", "Am", "F"]
    melody_a = [[76, None, 74, 76, None, 79, 76, None], [74, None, 71, 74, None, 79, 74, None],
                [72, None, 76, 72, None, 69, 72, 74], [72, None, 69, 72, None, 77, 76, 74]]
    melody_b = [[79, 79, 76, 79, None, 84, 79, 76], [79, None, 74, 79, None, 83, 81, 79],
                [76, 79, 81, 76, None, 72, 76, 79], [77, None, 81, 77, 76, None, 74, 72]]
    def ding(t, hi=True, g=0.5):
        M.add(t, glock(88 if hi else 83, 0.8), g); M.add(t + 0.12, glock(91 if hi else 86, 0.9), g)
    CLICKS = [8.4, 9.9, 11.2, 12.7, 15.2, 16.7, 17.5, 29.4, 38.7, 44.6, 47.5, 48.7, 57.2, 62.2, 65.7, 68.3, 71.8, 76.3, 86.3, 98.8, 101.2, 111, 114.2, 123.4]
    for i, m in enumerate([72, 76, 79, 84, 88]):
        M.add(0.1 + i * 0.18, glock(m, 1.0), 0.32, pan=-0.4 + i * 0.2)
    M.add(0.2, pad(CH["C"], 4.2), 0.3)
    # 4.5~52 부드럽게(기록·출결·말로 기록), 52~121 본 박자(생기부), 121~130 퇴근 도장
    for b in range(3, 65):
        t0 = 2 * b; ch = prog[b % 4]; calm = t0 < 24 or 42 <= t0 < 54 or t0 >= 120
        if calm:
            M.add(t0, pad(CH[ch], 2.05), 0.22)
            for k in range(4): M.add(t0 + k * BEAT, tick(k % 2 == 0), 0.14)
            for k, m in enumerate(melody_a[b % 4]):
                if m and k % 2 == 0: M.add(t0 + k * 0.25, pluck(m - 12, 0.5), 0.2, pan=0.2)
            M.add(t0, bass(ROOT[ch], 0.9), 0.28)
        else:
            big = 54 <= t0 < 110
            for k in range(4):
                M.add(t0 + k * BEAT, kick(0.35, 1.0), 0.72)
                if k in (1, 3): M.add(t0 + k * BEAT, clap(), 0.38, pan=0.05)
                M.add(t0 + k * BEAT, hat(), 0.13, pan=0.3); M.add(t0 + k * BEAT + 0.25, hat(open_=(k % 2 == 1)), 0.16, pan=0.3)
            for k in range(8): M.add(t0 + k * 0.25, bass(ROOT[ch] + (12 if k % 4 == 3 else 0), 0.24), 0.48)
            for k in range(4):
                for m in CH[ch]: M.add(t0 + k * BEAT + 0.25, epiano(m + 12, 0.22), 0.1, pan=-0.25)
            for k, m in enumerate((melody_b if big else melody_a)[b % 4]):
                if m: M.add(t0 + k * 0.25, pluck(m, 0.5), 0.34, pan=0.2)
            if big: M.add(t0, pad(CH[ch], 2.05), 0.12)
    for ct in CLICKS: M.add(ct, tick(True), 0.35)
    ding(18.3, True, 0.4)            # 1분 기록 저장
    M.add(29.4, riser(1.0, 300, 2000), 0.15)
    M.add(52.6, boom(), 0.5); ding(52.8, True, 0.4)        # 생기부 도우미 도착
    M.add(65.4, riser(1.0, 300, 2200), 0.15)
    M.add(87.2, glock(60, 1.0), 0.45); M.add(87.4, glock(55, 1.2), 0.45)   # 확정이 막힘(낮은 소리)
    ding(102.5, True, 0.5); ding(103.0, False, 0.45)        # 확정!
    ding(112.5, True, 0.35)
    # 퇴근 도장 쾅
    M.add(123.2, riser(0.6, 300, 1800), 0.2); M.add(123.8, boom(), 0.9); M.add(123.8, crash(2.5), 0.4)
    for i, m in enumerate([72, 76, 79, 84]): M.add(124.0 + i * 0.12, glock(m, 1.4), 0.35, pan=-0.3 + i * 0.2)
    # 130.2 맺음
    M.add(130.2, boom(), 0.7); M.add(130.2, crash(3.0), 0.4); M.add(130.2, pad(CH["F"], 4.0), 0.3)
    M.add(133.0, pad(CH["C"], 5.0), 0.3)
    for i, m in enumerate([72, 76, 79, 84, 88]): M.add(133.1 + i * 0.12, glock(m, 2.0), 0.3)
    return M.out(fade_out=2.5)


def save(x, path):
    data = (np.clip(x.T, -1, 1) * 32767).astype("<i2")
    with wave.open(path, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(data.tobytes())


if __name__ == "__main__":
    which = sys.argv[1] if len(sys.argv) > 1 else "teacher"
    out = sys.argv[2] if len(sys.argv) > 2 else which + ".wav"
    save(teacher() if which == "teacher" else part1() if which == "part1" else part2() if which == "part2" else part3() if which == "part3" else student(), out)
    print("saved", out)
