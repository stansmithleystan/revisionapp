"""Compose et synthétise la bande son de l'app : 10 boucles originales, sans échantillons.

Chaque morceau est écrit note par note ci-dessous et joué par un petit synthétiseur (cordes pincées
Karplus-Strong, marimba, piano, nappes, flûte, accordéon, percussions). Les boucles s'enchaînent sans
coupure : les notes qui dépassent la fin reviennent au début.

Usage : python3 scripts/music/compose.py   (macOS : convertit ensuite en AAC avec afconvert)
Sortie : assets/music/<id>.m4a
"""
import math
import random
import struct
import subprocess
import sys
import wave
from array import array
from pathlib import Path

SR = 22050
ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "assets" / "music"
TMP = Path(sys.argv[1]) if len(sys.argv) > 1 else OUT


def hz(m):
    return 440.0 * 2 ** ((m - 69) / 12)


NOTE = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}


def n(name):
    """« A3 », « F#4 », « Bb2 » -> numéro MIDI."""
    k = NOTE[name[0]]
    rest = name[1:]
    if rest[0] == "#":
        k += 1
        rest = rest[1:]
    elif rest[0] == "b":
        k -= 1
        rest = rest[1:]
    return 12 * (int(rest) + 1) + k


# ---------- Instruments : chacun renvoie une liste d'échantillons ----------
def env_ar(i, a, total, r):
    t = i / SR
    if t < a:
        return t / a
    if t > total - r:
        return max(0.0, (total - t) / r)
    return 1.0


def pluck(f, dur=1.6, bright=0.6, decay=0.996, seed=1):
    rnd = random.Random(seed * 7919 + int(f * 10))
    N = max(2, int(SR / f))
    buf = [rnd.uniform(-1, 1) for _ in range(N)]
    for _ in range(int((1 - bright) * 4)):  # moins brillant : bruit initial adouci
        buf = [(buf[i] + buf[i - 1]) * 0.5 for i in range(N)]
    out = []
    for i in range(int(dur * SR)):
        j = i % N
        v = buf[j]
        buf[j] = decay * 0.5 * (v + buf[(j + 1) % N])
        out.append(v)
    return out


def marimba(f, dur=1.2):
    out = []
    w1, w4 = 2 * math.pi * f / SR, 2 * math.pi * f * 3.93 / SR
    for i in range(int(dur * SR)):
        t = i / SR
        a = min(1.0, t / 0.003)
        out.append(a * (math.sin(w1 * i) * math.exp(-t * 5) + 0.35 * math.sin(w4 * i) * math.exp(-t * 28)))
    return out


def kalimba(f, dur=1.5):
    out = []
    w1, w2 = 2 * math.pi * f / SR, 2 * math.pi * f * 5.4 / SR
    for i in range(int(dur * SR)):
        t = i / SR
        a = min(1.0, t / 0.002)
        out.append(a * (math.sin(w1 * i) * math.exp(-t * 3.5) + 0.25 * math.sin(w2 * i) * math.exp(-t * 20)))
    return out


def piano(f, dur=2.5):
    amps = [1, 0.45, 0.25, 0.12, 0.06]
    ws = [2 * math.pi * f * (h + 1) * (1 + 0.0004 * h * h) / SR for h in range(5)]
    out = []
    for i in range(int(dur * SR)):
        t = i / SR
        a = min(1.0, t / 0.004)
        s = 0.0
        for h in range(5):
            s += amps[h] * math.sin(ws[h] * i) * math.exp(-t * (1.2 + h * 0.9))
        out.append(a * s * 0.6)
    return out


def pad(f, dur, att=0.8, rel=1.0):
    out = []
    ws = [2 * math.pi * f * d / SR for d in (0.997, 1.0, 1.003)]
    w2 = 2 * math.pi * f * 2 / SR
    for i in range(int((dur + rel) * SR)):
        e = env_ar(i, att, dur + rel, rel)
        s = sum(math.sin(w * i) for w in ws) / 3 + 0.18 * math.sin(w2 * i)
        out.append(e * s * 0.5)
    return out


def flute(f, dur, seed=3):
    rnd = random.Random(seed)
    out, ph, noise = [], 0.0, 0.0
    for i in range(int((dur + 0.3) * SR)):
        t = i / SR
        e = env_ar(i, 0.18, dur + 0.3, 0.3)
        vib = 1 + 0.006 * min(1.0, t / 0.6) * math.sin(2 * math.pi * 5 * t)
        ph += 2 * math.pi * f * vib / SR
        noise = noise * 0.9 + rnd.uniform(-1, 1) * 0.1
        out.append(e * (math.sin(ph) + 0.12 * math.sin(2 * ph) + 0.35 * noise * (0.4 + 0.6 * math.exp(-t * 4))) * 0.6)
    return out


def accordion(f, dur):
    out, p1, p2 = [], 0.0, 0.0
    for i in range(int((dur + 0.08) * SR)):
        t = i / SR
        e = env_ar(i, 0.03, dur + 0.08, 0.08)
        p1 += 2 * math.pi * f / SR
        p2 += 2 * math.pi * f * 1.006 / SR  # anches désaccordées : son « musette »
        s = 0.0
        for h, a in ((1, 1), (3, 0.35), (5, 0.15)):
            s += a * (math.sin(h * p1) + math.sin(h * p2))
        out.append(e * s * 0.22)
    return out


def bass(f, dur=0.6):
    out = []
    w = 2 * math.pi * f / SR
    for i in range(int(dur * SR)):
        t = i / SR
        a = min(1.0, t / 0.005)
        out.append(a * (math.sin(w * i) + 0.3 * math.sin(2 * w * i)) * math.exp(-t * 3.2))
    return out


def kick(dur=0.35):
    out, ph = [], 0.0
    for i in range(int(dur * SR)):
        t = i / SR
        ph += 2 * math.pi * (45 + 80 * math.exp(-t * 30)) / SR
        out.append(math.sin(ph) * math.exp(-t * 11))
    return out


def noise_hit(dur, decay, hp=True, seed=5):
    rnd = random.Random(seed)
    out, prev = [], 0.0
    for i in range(int(dur * SR)):
        x = rnd.uniform(-1, 1)
        y = x - prev if hp else (x + prev) * 0.5
        prev = x
        out.append(y * math.exp(-i / SR * decay))
    return out


def hat():
    return [v * 0.5 for v in noise_hit(0.06, 70)]


def shaker():
    return [v * 0.35 * min(1, i / 200) for i, v in enumerate(noise_hit(0.09, 45, seed=9))]


def snare():
    return [v * 0.7 for v in noise_hit(0.18, 22, hp=False, seed=11)]


def clap():
    out = [0.0] * int(0.2 * SR)
    for k, off in enumerate((0, 0.011, 0.022)):
        for i, v in enumerate(noise_hit(0.15, 30, seed=13 + k)):
            j = i + int(off * SR)
            if j < len(out):
                out[j] += v * 0.45
    return out


def hand_drum(f, dur=0.4, slap=0.3):
    rnd = random.Random(int(f))
    out, ph = [], 0.0
    for i in range(int(dur * SR)):
        t = i / SR
        ph += 2 * math.pi * f * (1 + 0.5 * math.exp(-t * 40)) / SR
        out.append(math.sin(ph) * math.exp(-t * 14) + slap * rnd.uniform(-1, 1) * math.exp(-t * 60))
    return out


# ---------- Piste ----------
class Track:
    def __init__(self, bpm, beats, bars):
        self.beat = 60.0 / bpm
        self.length = int(beats * bars * self.beat * SR)
        self.buf = array("f", [0.0]) * self.length

    def add(self, beat_pos, samples, gain=1.0):
        """Ajoute un son à la position donnée (en temps) ; ce qui dépasse la fin revient au début."""
        start = int(beat_pos * self.beat * SR)
        L = self.length
        b = self.buf
        for i, v in enumerate(samples):
            b[(start + i) % L] += v * gain

    def save(self, name):
        # Même niveau moyen pour tous les morceaux (-18 dB), les pointes sont adoucies par tanh.
        rms = math.sqrt(sum(x * x for x in self.buf) / self.length) or 1e-6
        k = 10 ** (-18 / 20) / rms
        data = b"".join(struct.pack("<h", int(math.tanh(x * k) * 32000)) for x in self.buf)
        TMP.mkdir(parents=True, exist_ok=True)
        wav = TMP / f"{name}.wav"
        with wave.open(str(wav), "wb") as w:
            w.setnchannels(1)
            w.setsampwidth(2)
            w.setframerate(SR)
            w.writeframes(data)
        OUT.mkdir(parents=True, exist_ok=True)
        m4a = OUT / f"{name}.m4a"
        subprocess.run(["afconvert", "-f", "m4af", "-d", "aac", "-b", "64000", str(wav), str(m4a)], check=True)
        print(f"{m4a.relative_to(ROOT)} : {self.length / SR:.1f} s, {m4a.stat().st_size // 1024} Ko")


def chord(names):
    return [n(x) for x in names.split()]


# ---------- Les morceaux ----------
def accueil():
    """Accueil : lo-fi calme, piano feutré, basse ronde, shaker."""
    t = Track(78, 4, 8)
    prog = ["C3 E3 G3 B3", "A2 C3 E3 G3", "F2 A2 C3 E3", "G2 B2 D3 E3"] * 2
    roots = ["C2", "A1", "F1", "G1"] * 2
    melody = [("E5", 0), ("G5", 1.5), ("A5", 2.5), ("G5", 3.5), ("E5", 5), ("D5", 6.5), ("C5", 8), ("D5", 9.5), ("E5", 10.5),
              ("G5", 12), ("A5", 13.5), ("C6", 14.5), ("A5", 16), ("G5", 17.5), ("E5", 18.5), ("D5", 20), ("E5", 22), ("C5", 24),
              ("D5", 25.5), ("E5", 26.5), ("G5", 28), ("E5", 29.5), ("D5", 30.5)]
    for bar in range(8):
        b0 = bar * 4
        for k, m in enumerate(chord(prog[bar])):
            t.add(b0 + k * 0.03, piano(hz(m + 12), 3.0), 0.28)
            t.add(b0 + 2.5 + k * 0.03, piano(hz(m + 12), 1.5), 0.14)
        t.add(b0, bass(hz(n(roots[bar])), 1.2), 0.55)
        t.add(b0 + 2, bass(hz(n(roots[bar]) + 7), 0.9), 0.35)
        t.add(b0, kick(), 0.45)
        t.add(b0 + 2.5, kick(), 0.3)
        for e in range(8):
            t.add(b0 + e * 0.5, shaker(), 0.25 if e % 2 else 0.12)
        t.add(b0 + 1, snare(), 0.12)
        t.add(b0 + 3, snare(), 0.12)
    for name, pos in melody:
        t.add(pos, marimba(hz(n(name))), 0.18)
    t.save("accueil")


def finance():
    """Finance : piano calme en arpèges, nappe douce, sans percussions."""
    t = Track(72, 4, 8)
    prog = ["D3 F3 A3 C4 E4", "Bb2 D3 F3 A3 C4", "G2 Bb2 D3 F3 A3", "A2 D3 E3 G3 C#4"] * 2
    for bar in range(8):
        notes = chord(prog[bar])
        b0 = bar * 4
        t.add(b0, pad(hz(notes[0] - 12), 3.6, 0.6, 0.8), 0.25)
        t.add(b0, pad(hz(notes[2]), 3.6, 0.8, 0.8), 0.12)
        order = [0, 2, 3, 4, 3, 2, 1, 2]
        for e, k in enumerate(order):
            t.add(b0 + e * 0.5, piano(hz(notes[k] + 12), 2.2), 0.22 if e % 2 == 0 else 0.16)
        top = [notes[4] + 12, notes[3] + 12][bar % 2]
        t.add(b0 + 3, piano(hz(top + 12), 2.0), 0.12)
    t.save("finance")


def culture():
    """Culture générale : cordes en nappes et pizzicati, timbale grave."""
    t = Track(66, 4, 8)
    prog = ["G2 D3 G3 B3", "E2 B2 E3 G3", "C3 G3 C4 E4", "D3 A3 D4 F#4"] * 2
    for bar in range(8):
        notes = chord(prog[bar])
        b0 = bar * 4
        for m in notes:
            t.add(b0, pad(hz(m), 3.8, 1.0, 1.2), 0.16)
        for e, m in enumerate([notes[1], notes[2], notes[3], notes[2]]):
            t.add(b0 + e, pluck(hz(m + 12), 0.8, 0.3, 0.990, seed=bar), 0.3)
        if bar % 2 == 0:
            t.add(b0, hand_drum(70, 0.8, 0.05), 0.35)
    melo = [("B4", 0, 2), ("D5", 2, 2), ("E5", 4, 3), ("G5", 7, 1), ("E5", 8, 2), ("D5", 10, 2), ("A4", 12, 4),
            ("B4", 16, 2), ("D5", 18, 2), ("G5", 20, 3), ("F#5", 23, 1), ("E5", 24, 2), ("D5", 26, 2), ("F#4", 28, 4)]
    for name, pos, d in melo:
        t.add(pos, pad(hz(n(name)), d * 0.9 * 60 / 66, 0.3, 0.5), 0.1)
    t.save("culture")


def grammaire():
    """Grammaire : valse de café parisien, accordéon et guitare « oum-pa-pa »."""
    t = Track(150, 3, 16)
    prog = [("A2", "A3 C4 E4"), ("A2", "A3 C4 E4"), ("D3", "D4 F4 A4"), ("D3", "D4 F4 A4"),
            ("E2", "E3 G#3 D4"), ("E2", "E3 G#3 D4"), ("A2", "A3 C4 E4"), ("E2", "E3 G#3 B3")] * 2
    for bar in range(16):
        root, ch = prog[bar]
        b0 = bar * 3
        t.add(b0, bass(hz(n(root)), 0.5), 0.5)
        for beat in (1, 2):
            for k, m in enumerate(chord(ch)):
                t.add(b0 + beat + k * 0.02, pluck(hz(m), 0.5, 0.5, 0.985, seed=beat + k), 0.18)
    melo = ["E5", "", "A5", "C6", "B5", "A5", "D5", "", "F5", "A5", "G5", "F5", "E5", "", "G#5", "B5", "A5", "G#5",
            "A5", "", "", "E5", "", "", "E5", "", "A5", "C6", "B5", "A5", "D5", "", "F5", "A5", "G5", "F5",
            "E5", "D5", "C5", "B4", "D5", "G#5", "A5", "", "", "", "", ""]
    d = 0
    for i, name in enumerate(melo):
        if not name:
            continue
        j = i + 1
        while j < len(melo) and not melo[j] and j - i < 3:
            j += 1
        t.add(i, accordion(hz(n(name)), (j - i) * 0.38), 0.32)
        d += 1
    t.save("grammaire")


def en():
    """Anglais : pop entraînante, piano en croches, basse, batterie légère."""
    t = Track(104, 4, 8)
    prog = ["D3 F#3 A3", "A2 C#3 E3", "B2 D3 F#3", "G2 B2 D3"] * 2
    roots = ["D2", "A1", "B1", "G1"] * 2
    hook = [("A5", 0), ("F#5", 0.5), ("A5", 1), ("B5", 1.5), ("A5", 2.5), ("E5", 4), ("F#5", 4.5), ("A5", 5), ("C#6", 6),
            ("B5", 8), ("A5", 8.5), ("F#5", 9), ("D5", 10), ("G5", 12), ("F#5", 13), ("E5", 14), ("D5", 14.5)]
    for bar in range(8):
        b0 = bar * 4
        for e in range(8):
            for k, m in enumerate(chord(prog[bar])):
                t.add(b0 + e * 0.5 + k * 0.01, piano(hz(m + 12), 0.6), 0.12 if e % 2 else 0.16)
            t.add(b0 + e * 0.5, bass(hz(n(roots[bar])), 0.45), 0.4 if e % 2 == 0 else 0.25)
            t.add(b0 + e * 0.5, hat(), 0.25 if e % 2 else 0.4)
        t.add(b0, kick(), 0.6)
        t.add(b0 + 2, kick(), 0.6)
        t.add(b0 + 2.5, kick(), 0.35)
        t.add(b0 + 1, snare(), 0.4)
        t.add(b0 + 3, snare(), 0.4)
    for rep in (0, 16):
        for name, pos in hook:
            t.add(rep + pos, marimba(hz(n(name))), 0.22)
    t.save("en")


def es():
    """Espagnol : cadence andalouse à la guitare (rasgueados), palmas, mélodie phrygienne."""
    t = Track(100, 4, 8)
    prog = ["A2 E3 A3 C4 E4", "G2 D3 G3 B3 D4", "F2 C3 F3 A3 C4", "E2 B2 E3 G#3 B3"] * 2

    def strum(pos, notes, gain, up=False):
        seq = list(reversed(notes)) if up else notes
        for k, m in enumerate(seq):
            t.add(pos + k * 0.025, pluck(hz(m), 1.2, 0.8, 0.993, seed=k), gain)

    for bar in range(8):
        b0 = bar * 4
        notes = chord(prog[bar])
        for pos, g, up in ((0, 0.3, False), (1, 0.18, True), (1.5, 0.22, False), (2.5, 0.2, True), (3, 0.26, False)):
            strum(b0 + pos, notes, g, up)
        for p in (1, 2.5, 3.5):
            t.add(b0 + p, clap(), 0.35)
        t.add(b0, hand_drum(90, 0.5, 0.1), 0.3)
    melo = [("E5", 12), ("F5", 12.5), ("G#5", 13), ("A5", 13.5), ("G#5", 14), ("F5", 14.5), ("E5", 15),
            ("A5", 16), ("C6", 16.5), ("B5", 17), ("A5", 17.5), ("G5", 18), ("F5", 20), ("E5", 21), ("D5", 22),
            ("C5", 23), ("B4", 24), ("C5", 26), ("D5", 27), ("F5", 28), ("E5", 28.5), ("D5", 29), ("C5", 29.5),
            ("B4", 30), ("G#4", 30.5), ("E4", 31)]
    for name, pos in melo:
        t.add(pos, pluck(hz(n(name)), 1.0, 0.9, 0.994, seed=2), 0.3)
    t.save("es")


def ln():
    """Lingala : esprit rumba congolaise, guitare solo en arpèges rapides, basse syncopée, congas."""
    t = Track(124, 4, 16)
    prog = [("E2", "E4 G#4 B4 E5"), ("A2", "A4 C#5 E5 A5"), ("B2", "B4 D#5 F#5 B5"), ("A2", "A4 C#5 E5 A5")] * 4
    pattern = [0, 1, 2, 3, 2, 1, 2, 3, 0, 2, 1, 3, 2, 3, 1, 2]
    for bar in range(16):
        root, ch = prog[bar]
        notes = chord(ch)
        b0 = bar * 4
        for e, k in enumerate(pattern):
            t.add(b0 + e * 0.25, pluck(hz(notes[k]), 0.5, 0.95, 0.992, seed=e), 0.2 if e % 4 else 0.28)
        for p in (0.5, 1.5, 2.5, 3.5):
            for k, m in enumerate(notes[:3]):
                t.add(b0 + p + k * 0.01, pluck(hz(m - 12), 0.3, 0.6, 0.98, seed=9 + k), 0.12)
        r = hz(n(root))
        for p, f, g in ((0, r, 0.6), (1.5, r * 1.5, 0.4), (2, r, 0.5), (3, r * 1.5, 0.35), (3.5, r * 2, 0.3)):
            t.add(b0 + p, bass(f, 0.4), g)
        t.add(b0, kick(), 0.5)
        t.add(b0 + 2, kick(), 0.45)
        t.add(b0 + 1, snare(), 0.3)
        t.add(b0 + 3, snare(), 0.3)
        for e in range(8):
            t.add(b0 + e * 0.5, hat(), 0.2)
        for p, f in ((0.75, 220), (1.5, 180), (2.75, 220), (3.25, 180), (3.5, 160)):
            t.add(b0 + p, hand_drum(f, 0.25, 0.25), 0.25)
    t.save("ln")


def sw():
    """Swahili : esprit d'Afrique de l'Est, marimbas qui s'entrecroisent, kalimba, shaker et tambour."""
    t = Track(108, 4, 12)
    prog = [("G2", "G4 B4 D5 E5"), ("C3", "G4 C5 E5 G5"), ("D3", "A4 D5 E5 A5"), ("G2", "G4 B4 D5 G5")] * 3
    for bar in range(12):
        root, ch = prog[bar]
        notes = chord(ch)
        b0 = bar * 4
        for e, k in enumerate([0, 2, 1, 3, 2, 1, 3, 2]):
            t.add(b0 + e * 0.5, marimba(hz(notes[k])), 0.22)
        for e, k in enumerate([3, 1, 2, 0, 1, 3, 0, 2]):
            t.add(b0 + 0.25 + e * 0.5, marimba(hz(notes[k] - 12)), 0.14)
        t.add(b0, bass(hz(n(root)), 0.6), 0.5)
        t.add(b0 + 1.5, bass(hz(n(root)) * 1.5, 0.4), 0.35)
        t.add(b0 + 2.5, bass(hz(n(root)), 0.4), 0.4)
        for e in range(16):
            t.add(b0 + e * 0.25, shaker(), 0.22 if e % 2 else 0.12)
        for p, f in ((0, 120), (1, 200), (1.75, 200), (2, 120), (3, 200), (3.5, 240)):
            t.add(b0 + p, hand_drum(f, 0.3, 0.15), 0.3)
    melo = [("D6", 0), ("E6", 1), ("G6", 1.5), ("E6", 2.5), ("D6", 4), ("B5", 5), ("A5", 6), ("G5", 8), ("A5", 9),
            ("B5", 9.5), ("D6", 10.5), ("E6", 12), ("D6", 13), ("B5", 14), ("A5", 15)]
    for rep in (16, 32):
        for name, pos in melo:
            t.add(rep + pos, kalimba(hz(n(name))), 0.22)
    t.save("sw")


def pl():
    """Pulaar : esprit sahélien, ostinato de kora en 6/8, bourdon, djembé et calebasse."""
    t = Track(270, 6, 12)  # 270 croches par minute : la mesure de 6/8 dure 1,33 s
    prog = ["F3 A3 C4 F4 A4 C5", "F3 Bb3 D4 F4 Bb4 D5", "F3 A3 C4 E4 G4 C5", "F3 A3 C4 F4 A4 C5"] * 3
    for bar in range(12):
        notes = chord(prog[bar])
        b0 = bar * 6
        for e, k in enumerate([0, 3, 4, 2, 5, 3]):
            t.add(b0 + e, pluck(hz(notes[k]), 1.4, 0.7, 0.995, seed=e), 0.22)
        if bar % 2:
            for e, k in enumerate([5, 4, 3]):
                t.add(b0 + 3 + e, pluck(hz(notes[k] + 12), 1.0, 0.8, 0.994, seed=20 + e), 0.14)
        t.add(b0, pad(hz(n("F2")), 1.2, 0.2, 0.4), 0.25)
        t.add(b0, kick(), 0.45)
        t.add(b0 + 3, kick(), 0.3)
        for p, f, s in ((0, 110, 0.1), (2, 330, 0.5), (3, 110, 0.1), (4, 330, 0.5), (5, 330, 0.5)):
            t.add(b0 + p, hand_drum(f, 0.3, s), 0.25)
        for e in range(6):
            t.add(b0 + e, shaker(), 0.1)
    melo = [("C5", 24), ("A4", 27), ("C5", 29), ("D5", 30), ("C5", 33), ("A4", 34), ("G4", 36), ("F4", 39), ("A4", 42),
            ("G4", 45), ("F4", 46)]
    for name, pos in melo:
        t.add(pos, flute(hz(n(name)), 0.8, seed=pos), 0.14)
    t.save("pl")


def ja():
    """Japonais : esprit traditionnel, koto en gamme pentatonique « in », flûte shakuhachi, taiko lointain."""
    t = Track(66, 4, 8)
    koto = ["E4", "F4", "A4", "B4", "C5", "E5", "F5", "A5"]
    pat = [[0, 2, 4, 5], [1, 3, 4, 2], [0, 2, 3, 5], [4, 2, 1, 0]]
    for bar in range(8):
        b0 = bar * 4
        for e, k in enumerate(pat[bar % 4]):
            t.add(b0 + e, pluck(hz(n(koto[k])), 2.5, 0.85, 0.998, seed=bar * 4 + e), 0.3)
            if e == 2:
                t.add(b0 + e + 0.5, pluck(hz(n(koto[(k + 2) % 8])), 2.0, 0.85, 0.998, seed=99), 0.16)
        t.add(b0, pluck(hz(n("E3")), 3.0, 0.6, 0.998, seed=50), 0.25)
        if bar % 2 == 0:
            t.add(b0, hand_drum(65, 1.0, 0.05), 0.4)
    shaku = [("B4", 2, 2.5), ("A4", 5, 1), ("B4", 6, 3), ("C5", 10, 2), ("B4", 12, 1), ("A4", 13, 3),
             ("E5", 18, 2.5), ("C5", 21, 1), ("B4", 22, 3), ("A4", 26, 1), ("F4", 27, 1), ("E4", 28, 3.5)]
    for name, pos, d in shaku:
        t.add(pos, flute(hz(n(name)), d * 60 / 66, seed=int(pos)), 0.2)
    t.save("ja")


if __name__ == "__main__":
    for fn in (accueil, finance, culture, grammaire, en, es, ln, sw, pl, ja):
        fn()
