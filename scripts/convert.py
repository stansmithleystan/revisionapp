"""Convertit le contenu HTML des cours en blocs natifs :
- scripts/source-amf.json      -> src/data/content.json  (certification AMF)
- scripts/source-francais.json -> src/data/francais.json (cours de français ; les leçons de
  scripts/francais-detail/<id>.html, plus détaillées, remplacent celles du même numéro)
- scripts/source-ve-republique.json -> src/data/ve.json (révision de la Ve République)
- scripts/anglais/{weeks,verbs,ex}.json -> src/data/anglais.json (anglais en 12 semaines)
- scripts/lingala/{weeks,verbs,ex}.json -> src/data/lingala.json (lingala en 12 semaines, même format)
- scripts/espagnol/{weeks,verbs,ex}.json -> src/data/espagnol.json (espagnol en 12 semaines ; verbes à 3 formes)
- scripts/japonais/{weeks,verbs,ex,kana}.json -> src/data/japonais.json et kana.json (japonais en 12 semaines)
- scripts/pulaar/{weeks,verbs,ex}.json -> src/data/pulaar.json (pulaar en 12 semaines, même format que le lingala)
- scripts/swahili/{weeks,verbs,ex}.json -> src/data/swahili.json (swahili de l'est du Congo ; weeks.json est produit
  par scripts/swahili/build_weeks.py à partir du document source)
- scripts/laari/{weeks,verbs,ex}.json -> src/data/laari.json (laari de Brazzaville en 12 semaines, même format que le lingala)
- scripts/coreen/{weeks,verbs,ex}.json -> src/data/coreen.json (coréen en 12 semaines, hangeul et romanisation)
- scripts/creole/{weeks,verbs,ex}.json -> src/data/creole.json (créole de Guadeloupe et de Martinique en 12 semaines)

Usage : python3 scripts/convert.py
"""
import json
import re
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "scripts" / "source-amf.json"
OUT = ROOT / "src" / "data" / "content.json"
SRC_FR = ROOT / "scripts" / "source-francais.json"
# Leçons de français détaillées : remplacent le HTML d'origine de la leçon de même numéro.
DETAIL_FR = ROOT / "scripts" / "francais-detail"
OUT_FR = ROOT / "src" / "data" / "francais.json"
SRC_VE = ROOT / "scripts" / "source-ve-republique.json"
OUT_VE = ROOT / "src" / "data" / "ve.json"
SRC_EN = ROOT / "scripts" / "anglais"
OUT_EN = ROOT / "src" / "data" / "anglais.json"
SRC_ES = ROOT / "scripts" / "espagnol"
OUT_ES = ROOT / "src" / "data" / "espagnol.json"
SRC_JA = ROOT / "scripts" / "japonais"
OUT_JA = ROOT / "src" / "data" / "japonais.json"
SRC_LN = ROOT / "scripts" / "lingala"
OUT_LN = ROOT / "src" / "data" / "lingala.json"
SRC_PL = ROOT / "scripts" / "pulaar"
OUT_PL = ROOT / "src" / "data" / "pulaar.json"
SRC_SW = ROOT / "scripts" / "swahili"
OUT_SW = ROOT / "src" / "data" / "swahili.json"
SRC_LR = ROOT / "scripts" / "laari"
OUT_LR = ROOT / "src" / "data" / "laari.json"
SRC_KO = ROOT / "scripts" / "coreen"
OUT_KO = ROOT / "src" / "data" / "coreen.json"
SRC_CR = ROOT / "scripts" / "creole"
OUT_CR = ROOT / "src" / "data" / "creole.json"


# ---------- Formules LaTeX -> morceaux affichables ----------
SYMBOLS = {r"\Delta ": "Δ", r"\Delta": "Δ", r"\sigma": "σ", r"\approx": "≈", r"\times": "×", r"\ ": " "}


def read_group(s, i):
    """s[i] == '{' : renvoie (contenu, index après '}')."""
    depth, j = 0, i
    while j < len(s):
        if s[j] == "{":
            depth += 1
        elif s[j] == "}":
            depth -= 1
            if depth == 0:
                return s[i + 1 : j], j + 1
        j += 1
    raise ValueError("accolade non fermée : " + s)


def tex_runs(s):
    """Texte LaTeX simple (sans \\frac) -> liste de runs {s, sub?}."""
    runs, i, buf = [], 0, ""

    def flush():
        nonlocal buf
        if buf:
            runs.append({"s": buf})
            buf = ""

    while i < len(s):
        if s.startswith(r"\text{", i):
            inner, i = read_group(s, i + 5)
            buf += inner
            continue
        hit = next((k for k in SYMBOLS if s.startswith(k, i)), None)
        if hit:
            buf += SYMBOLS[hit]
            i += len(hit)
            continue
        if s[i] == "_" and i + 1 < len(s):
            flush()
            if s[i + 1] == "{":
                inner, i = read_group(s, i + 1)
            else:
                inner, i = s[i + 1], i + 2
            runs.append({"s": "".join(r["s"] for r in tex_runs(inner)), "sub": 1})
            continue
        if s[i] == "\\":
            raise ValueError("commande LaTeX non gérée : " + s[i : i + 12])
        buf += "−" if s[i] == "-" else s[i]
        i += 1
    flush()
    return runs


def tex_parts(s):
    parts, i, buf = [], 0, ""
    while i < len(s):
        if s.startswith(r"\frac", i):
            if buf.strip():
                parts.append({"r": tex_runs(buf.strip())})
            buf = ""
            num, i = read_group(s, i + 5)
            den, i = read_group(s, i)
            parts.append({"n": tex_runs(num), "d": tex_runs(den)})
        else:
            buf += s[i]
            i += 1
    if buf.strip():
        parts.append({"r": tex_runs(buf.strip())})
    return parts


# ---------- HTML -> blocs ----------
class Conv(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.blocks = []
        self.runs = None  # runs du bloc texte courant
        self.fmt = []  # pile de formats actifs : 'b', 'i', ('u', href)
        self.lists = []  # pile de listes ouvertes
        self.table = None
        self.row = None
        self.cell_is_head = False
        self.skip = 0  # contenu des div.tex
        self.quotes = []  # pile des blocs extérieurs quand on est dans un <blockquote>, un div.box ou un <details>
        self.divs = []  # pour chaque <div> ouvert : la variante d'encadré, ou None
        self.summary = None  # titre du <details> en cours

    # helpers
    def start_runs(self):
        self.runs = []

    def end_runs(self):
        r, self.runs = self.runs, None
        if r:
            r[0]["s"] = r[0]["s"].lstrip()
            r[-1]["s"] = r[-1]["s"].rstrip()
            r = [x for x in r if x["s"]]
        return r or []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if self.skip:
            if tag == "div":
                self.skip += 1
            return
        cls = (a.get("class") or "").split()
        if tag == "div" and "tex" in cls:
            self.blocks.append({"t": "f", "parts": tex_parts(a["data-tex"])})
            self.skip = 1
        elif tag == "div":
            # Encadré : div.box, éventuellement .warn (attention) ou .model (modèle).
            v = ("warn" if "warn" in cls else "model" if "model" in cls else "box") if "box" in cls else None
            self.divs.append(v)
            if v:
                self.quotes.append(self.blocks)
                self.blocks = []
        elif tag == "details":
            self.quotes.append(self.blocks)
            self.blocks = []
        elif tag == "summary":
            self.start_runs()
        elif tag in ("p", "h3", "h4"):
            self.start_runs()
        elif tag == "blockquote":
            self.quotes.append(self.blocks)
            self.blocks = []
        elif tag in ("ul", "ol"):
            self.lists.append({"t": tag, "items": []})
        elif tag == "li":
            self.start_runs()
        elif tag == "table":
            self.table = {"t": "table", "head": [], "rows": []}
        elif tag == "tr":
            self.row = []
        elif tag in ("td", "th"):
            self.cell_is_head = tag == "th"
            self.start_runs()
        elif tag == "b" or tag == "strong":
            self.fmt.append("b")
        elif tag == "i" or tag == "em":
            self.fmt.append("i")
        elif tag == "a":
            self.fmt.append(("u", a.get("href")))
        elif tag in ("del", "s"):
            self.fmt.append("x")
        elif tag == "br":
            self.handle_data("\n")

    def handle_endtag(self, tag):
        if self.skip:
            if tag == "div":
                self.skip -= 1
            return
        if tag == "div" and self.divs:
            v = self.divs.pop()
            if v:
                inner, self.blocks = self.blocks, self.quotes.pop()
                self.blocks.append({"t": "q", "v": v, "blocks": inner})
        elif tag == "summary":
            self.summary = self.end_runs()
        elif tag == "details":
            inner, self.blocks = self.blocks, self.quotes.pop()
            self.blocks.append({"t": "d", "title": self.summary or [{"s": "Afficher"}], "blocks": inner})
            self.summary = None
        elif tag in ("p", "h3", "h4"):
            r = self.end_runs()
            if r:
                self.blocks.append({"t": {"p": "p", "h3": "H", "h4": "h"}[tag], "r": r})
        elif tag == "blockquote":
            inner, self.blocks = self.blocks, self.quotes.pop()
            self.blocks.append({"t": "q", "blocks": inner})
        elif tag == "li":
            self.lists[-1]["items"].append(self.end_runs())
        elif tag in ("ul", "ol"):
            self.blocks.append(self.lists.pop())
        elif tag in ("td", "th"):
            self.row.append({"r": self.end_runs(), "h": self.cell_is_head})
        elif tag == "tr":
            if all(c["h"] for c in self.row) and not self.table["rows"]:
                self.table["head"] = [c["r"] for c in self.row]
            else:
                self.table["rows"].append([c["r"] for c in self.row])
            self.row = None
        elif tag == "table":
            self.blocks.append(self.table)
            self.table = None
        elif tag in ("b", "strong", "i", "em", "a", "del", "s"):
            self.fmt.pop()

    def handle_data(self, data):
        if self.skip:
            return
        data = re.sub(r"\s+", " ", data)
        if self.runs is None:
            if data.strip():
                # texte hors paragraphe : on ouvre un paragraphe implicite
                self.blocks.append({"t": "p", "r": [{"s": data.strip()}]})
            return
        run = {"s": data}
        for f in self.fmt:
            if f == "b":
                run["b"] = 1
            elif f == "i":
                run["i"] = 1
            elif f == "x":
                run["x"] = 1
            else:
                run["u"] = f[1]
        prev = self.runs[-1] if self.runs else None
        if prev and {k: v for k, v in prev.items() if k != "s"} == {k: v for k, v in run.items() if k != "s"}:
            prev["s"] += data
        else:
            self.runs.append(run)


def convert(html):
    c = Conv()
    c.feed(html or "")
    c.close()
    return c.blocks


def main():
    d = json.loads(SRC.read_text("utf-8"))
    out = {
        "intro": [{"title": s["title"], "blocks": convert(s["html"])} for s in d["intro"]],
        "annex": [{"title": s["title"], "blocks": convert(s["html"])} for s in d["annex"] if s["html"]],
        "themes": [
            {
                "n": t["n"],
                "title": t["title"],
                "sub": t.get("sub", ""),
                "intro": convert(t.get("intro")),
                "sections": [{"title": s["title"], "blocks": convert(s["html"])} for s in t["sections"]],
                "qcm": t["qcm"],
            }
            for t in d["themes"]
        ],
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), "utf-8")
    nb = sum(len(s["blocks"]) for t in out["themes"] for s in t["sections"])
    print(f"{OUT.relative_to(ROOT)} : {len(out['themes'])} thèmes, {nb} blocs de cours, "
          f"{sum(len(t['qcm']) for t in out['themes'])} questions")


def lesson_html_fr(l):
    f = DETAIL_FR / f"{l['id']}.html"
    return f.read_text("utf-8") if f.exists() else l["html"]


def main_fr():
    d = json.loads(SRC_FR.read_text("utf-8"))
    out = {
        "lessons": [{"id": l["id"], "title": l["title"], "blocks": convert(lesson_html_fr(l))} for l in d["lessons"]],
        "sets": d["sets"],
        "dictees": d["dictees"],
    }
    OUT_FR.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), "utf-8")
    print(f"{OUT_FR.relative_to(ROOT)} : {len(out['lessons'])} leçons, {len(out['sets'])} séries "
          f"({sum(len(s['items']) for s in out['sets'])} questions), {len(out['dictees'])} dictées")


def main_ve():
    """Les données de la Ve République sont déjà structurées : on les recopie en JSON compact."""
    d = json.loads(SRC_VE.read_text("utf-8"))
    OUT_VE.write_text(json.dumps({"chapters": d["CH"], "cours": d["COURS"]}, ensure_ascii=False, separators=(",", ":")), "utf-8")
    print(f"{OUT_VE.relative_to(ROOT)} : {len(d['CH'])} chapitres, {sum(len(c['qa']) for c in d['CH'])} questions")


def merge_plus(src, weeks, ex):
    """Contenu ajouté à un cours (dossier plus/, un fichier NN.json par semaine) :
    sections insérées après la section dont le nom commence par « after » (ou avant celle de « before »), cartes et exercices ajoutés à la fin."""
    for f in sorted((src / "plus").glob("*.json")) if (src / "plus").is_dir() else []:
        p = json.loads(f.read_text("utf-8"))
        w = next(x for x in weeks if x["n"] == p["n"])
        for s in p.get("sections", []):
            secs = w["sections"]
            if "before" in s:
                i = next(i for i, x in enumerate(secs) if x["name"].startswith(s["before"]) and not x.get("plus"))
                secs.insert(i, {"name": s["name"], "html": s["html"], "plus": 1, "after": ""})
                continue
            i = next(i for i, x in enumerate(secs) if x["name"].startswith(s["after"]))
            while i + 1 < len(secs) and secs[i + 1].get("plus") and secs[i + 1]["after"] == s["after"]:
                i += 1
            secs.insert(i + 1, {"name": s["name"], "html": s["html"], "plus": 1, "after": s["after"]})
        known = {c[0] for c in w["cards"]}
        dup = [c[0] for c in p.get("cards", []) if c[0] in known]
        if dup:
            raise SystemExit(f"{f.name} : cartes déjà présentes {dup}")
        w["cards"] += p.get("cards", [])
        ex.setdefault(str(p["n"]), []).extend(p.get("ex", []))


def main_en(src=SRC_EN, out=OUT_EN):
    """Cours de langue en 12 semaines (anglais, lingala) : leçons en blocs natifs, exercices interactifs, cartes et verbes."""
    weeks = json.loads((src / "weeks.json").read_text("utf-8"))["weeks"]
    verbs = json.loads((src / "verbs.json").read_text("utf-8"))
    ex = json.loads((src / "ex.json").read_text("utf-8"))
    merge_plus(src, weeks, ex)
    out_weeks = []
    for w in weeks:
        secs = []
        for s in w["sections"]:
            name = s["name"]
            if name.startswith("Exercices") and ex.get(str(w["n"])):
                # Remplacés dans l'app par les exercices à remplir (src/components/EnExercises.tsx).
                secs.append({"title": "Exercices", "ex": 1, "blocks": []})
            elif name.startswith("Corrigés") and ex.get(str(w["n"])):
                # Les corrigés sont donnés par la correction automatique : on ne garde que les encadrés.
                def boxes_in(bs):
                    for b in bs:
                        if b["t"] == "q" and b.get("v"):
                            yield b
                        elif "blocks" in b:
                            yield from boxes_in(b["blocks"])
                boxes = list(boxes_in(convert(s["html"])))
                if boxes:
                    txt = json.dumps(boxes, ensure_ascii=False)
                    secs.append({"title": "Bilan" if "Bilan" in txt else "À retenir", "blocks": boxes})
            else:
                secs.append({"title": name, "blocks": convert(s["html"])})
        out_weeks.append({k: w[k] for k in ("n", "phase", "title", "tag", "cards")} | {"sections": secs})
    # Les réponses libres ne sont pas corrigées dans l'app : on adapte la consigne.
    for exs in ex.values():
        for e in exs:
            if e.get("free"):
                e["t"] = re.sub(r"Pas de correction automatique.*$", "Pas de correction automatique : relis-toi ou fais-toi corriger.", e["t"])
    out.write_text(json.dumps({"weeks": out_weeks, "verbs": verbs, "ex": ex}, ensure_ascii=False, separators=(",", ":")), "utf-8")
    print(f"{out.relative_to(ROOT)} : {len(out_weeks)} semaines, {sum(len(w['cards']) for w in out_weeks)} cartes, "
          f"{len(verbs)} verbes, {sum(len(it['items']) for e in ex.values() for it in e)} questions d'exercices")


if __name__ == "__main__":
    main()
    main_fr()
    main_ve()
    main_en()
    main_en(SRC_LN, OUT_LN)
    main_en(SRC_ES, OUT_ES)
    main_en(SRC_JA, OUT_JA)
    main_en(SRC_PL, OUT_PL)
    main_en(SRC_SW, OUT_SW)
    main_en(SRC_LR, OUT_LR)
    main_en(SRC_KO, OUT_KO)
    main_en(SRC_CR, OUT_CR)
    # Japonais : le tableau des kana (signe, lecture en rōmaji, série) pour l'écran Kana.
    kana = json.loads((SRC_JA / "kana.json").read_text("utf-8"))
    (ROOT / "src/data/kana.json").write_text(json.dumps(kana, ensure_ascii=False, separators=(",", ":")), "utf-8")
    print(f"src/data/kana.json : {sum(1 for k in kana if k[0] != '-')} kana")
