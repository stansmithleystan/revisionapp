"""Bande son enregistrée : un morceau de Geoff Harvey (Purple Planet Music) par section.

Les morceaux sont sous licence Creative Commons Attribution 4.0 (CC BY 4.0) : on peut les utiliser et les
redistribuer à condition de citer l'auteur. Les crédits affichés dans l'app sont dans src/lib/musicCredits.ts.

Usage : python3 scripts/music/real.py <dossier des mp3> [id …]   (sans id : tous les morceaux)
Le dossier contient <id>.mp3 pour chaque id ci-dessous (fichiers des pages Free Music Archive listées).
Chaque morceau reçoit un fondu de 1,5 s au début et de 3 s à la fin (la boucle repart en douceur),
puis est converti en AAC 96 kb/s avec afconvert (macOS) vers assets/music/<id>.m4a.
"""
import subprocess
import sys
import tempfile
import wave
from array import array
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "assets" / "music"

# id : (titre, page Free Music Archive)
TRACKS = {
    "accueil": ("The Place We Dreamed of", "love-train/the-place-we-dreamed-of"),
    "finance": ("Spirit Of Success", "will-to-achieve/spirit-of-success"),
    "culture": ("Edwardian Saga", "new-pastures/edwardian-saga"),
    "grammaire": ("Riddle of the Old Library", "whispers-of-the-forest/riddle-of-the-old-library"),
    "en": ("Celtic Dawn", "daisies-of-the-dell/celtic-dawnmp3"),
    "es": ("Latin Love Affair", "afterglow/latin-love-affair-1"),
    "ja": ("Japanese Peace Garden", "biosphere/japanese-peace-garden"),
    "ln": ("The African Life", "african-life-1/the-african-life-1"),
    "lr": ("African Village Life", "african-life-1/african-village-life-1"),
    "sw": ("Serengeti Song", "african-life-1/serengeti-song-1"),
    "pl": ("African Folk Scene", "african-life-1/african-folk-scene-1"),
    "ko": ("Asian Atmosphere", "eastern-horizons/asian-atmosphere"),
    "cr": ("Island Paradise", "beach-life/island-paradise"),
}
FMA = "https://freemusicarchive.org/music/geoff-harvey-purple-planet-music/"
FADE_IN, FADE_OUT = 1.5, 3.0


def fade(wav: Path):
    with wave.open(str(wav), "rb") as w:
        params = w.getparams()
        data = array("h", w.readframes(w.getnframes()))
    ch, sr = params.nchannels, params.framerate
    frames = len(data) // ch
    fin, fout = int(FADE_IN * sr), int(FADE_OUT * sr)
    for f in range(frames):
        g = 1.0
        if f < fin:
            g = f / fin
        elif f > frames - fout:
            g = (frames - f) / fout
        if g < 1.0:
            for c in range(ch):
                data[f * ch + c] = int(data[f * ch + c] * g)
    with wave.open(str(wav), "wb") as w:
        w.setparams(params)
        w.writeframes(data.tobytes())


def main(src: Path, only: list[str]):
    with tempfile.TemporaryDirectory() as tmp:
        for id_, (title, _) in TRACKS.items():
            if only and id_ not in only:
                continue
            wav = Path(tmp) / f"{id_}.wav"
            m4a = OUT / f"{id_}.m4a"
            subprocess.run(["afconvert", "-f", "WAVE", "-d", "LEI16@44100", str(src / f"{id_}.mp3"), str(wav)], check=True)
            fade(wav)
            subprocess.run(["afconvert", "-f", "m4af", "-d", "aac", "-b", "96000", str(wav), str(m4a)], check=True)
            print(f"{m4a.relative_to(ROOT)} : {title}, {m4a.stat().st_size // 1024} Ko")


if __name__ == "__main__":
    main(Path(sys.argv[1]), sys.argv[2:])
