"""Construit scripts/swahili/weeks.json à partir du document « Swahili en 12 semaines (est du Congo) ».

Source : scripts/swahili/source-doc.xml (le document exporté de Claude Docs).
- Chaque « Semaine N » devient une semaine ; chacun de ses sous-titres devient une section.
- L'introduction (swahili du Congo, prononciation) ouvre la semaine 1, les annexes ferment la semaine 12.
- Les exercices du document sont remplacés dans l'app par scripts/swahili/ex.json ; leurs corrigés sont retirés.
- Les cartes mémoire sont tirées des tableaux de vocabulaire et des phrases « swahili = français ».

Usage : python3 scripts/swahili/build_weeks.py, puis python3 scripts/convert.py
"""
import html
import json
import re
import xml.etree.ElementTree as ET
from pathlib import Path

HERE = Path(__file__).resolve().parent
root = ET.parse(HERE / "source-doc.xml").getroot()

PHASES = {1: 1, 2: 1, 3: 1, 4: 1, 5: 2, 6: 2, 7: 2, 8: 2, 9: 3, 10: 3, 11: 3, 12: 3}


# ---------- XML -> HTML ----------
def inline(p):
    out = ""
    for t in p:
        if t.tag == "text":
            s = html.escape("".join(t.itertext()), quote=False)
            if t.find("italic") is not None:
                s = f"<em>{s}</em>"
            if t.find("bold") is not None:
                s = f"<strong>{s}</strong>"
            out += s
        elif t.tag == "hardBreak":
            out += "<br>"
        else:
            out += html.escape("".join(t.itertext()), quote=False)
    return out


def plain(p):
    return "".join(p.itertext()).strip()


def to_html(e):
    if e.tag == "paragraph":
        return f"<p>{inline(e)}</p>"
    if e.tag == "list":
        tag = "ol" if e.get("ordered") == "true" else "ul"
        items = "".join("<li>" + "".join(inline(c) if c.tag == "paragraph" else to_html(c) for c in li) + "</li>" for li in e)
        return f"<{tag}>{items}</{tag}>"
    if e.tag == "table":
        rows = list(e)
        head = "".join(f"<th>{' '.join(inline(p) for p in c)}</th>" for c in rows[0])
        body = "".join(
            "<tr>" + "".join(f"<td>{' '.join(inline(p) for p in c)}</td>" for c in r) + "</tr>" for r in rows[1:]
        )
        return f"<table><thead><tr>{head}</tr></thead><tbody>{body}</tbody></table>"
    if e.tag == "blockquote":
        # Les dialogues : encadrés « modèle ».
        return '<div class="box model">' + "".join(to_html(c) for c in e) + "</div>"
    return ""


# ---------- Découpage en semaines et sections ----------
weeks, intro, annex = [], [], []
cur_week, cur_sec, where = None, None, "intro"
for e in root:
    h = e.get("heading") if e.tag == "paragraph" else None
    if h == "1" or (e.tag == "paragraph" and e.find("date") is not None):
        continue
    if h == "2":
        title = plain(e)
        m = re.match(r"Semaine (\d+) — (.*)", title)
        if m:
            cur_week = {"n": int(m[1]), "title": m[2], "secs": [], "obj": ""}
            weeks.append(cur_week)
            where = "week"
        else:
            where = "annex" if title.startswith("Annexes") else "intro"
        cur_sec = None
        continue
    if h == "3":
        cur_sec = {"name": plain(e), "els": []}
        target = {"week": cur_week["secs"] if cur_week else intro, "intro": intro, "annex": annex}[where]
        target.append(cur_sec)
        continue
    if where == "week" and cur_sec is None and e.tag == "paragraph" and plain(e).startswith("Objectif"):
        obj = plain(e).split(":", 1)[1].strip()
        cur_week["obj"] = obj[:1].upper() + obj[1:]
        continue
    if cur_sec is None:
        if where == "intro":
            cur_sec = {"name": "Introduction", "els": []}
            intro.append(cur_sec)
        else:
            continue
    cur_sec["els"].append(e)


# ---------- Cartes mémoire ----------
def clean(s):
    s = s.replace("\u2019", "’").strip()
    return re.sub(r"\s+", " ", s)


def cards_of(sec):
    out = []
    for e in sec["els"]:
        if e.tag == "table":
            rows = [[" ".join(plain(p) for p in c) for c in r] for r in e]
            hd, body = rows[0], rows[1:]
            h0 = hd[0]
            for r in body:
                if h0 in ("Swahili", "Swahili (Congo)", "Expression", "Racine") and len(r) >= 2:
                    out.append((r[0], r[1]))
                elif h0 == "Infinitif" and len(hd) > 2 and hd[1] == "Tu":
                    out.append((f"{r[1]} / {r[2]}", r[3]))
                elif h0 == "Infinitif":
                    out.append((r[0], r[1]))
                elif h0 == "Chiffre":
                    out += [(r[1], r[0]), (r[3], r[2])]
                elif h0 == "Nombre":
                    out.append((r[1], r[0]))
                elif h0 == "Singulier":
                    out.append((f"{r[0]} / {r[1]}", r[2]))
                elif h0 == "Français" and len(r) == 3:
                    out.append((f"{r[1]} / {r[2]}", r[0]))
                elif h0 in ("Positif", "Présent") and len(r) == 3:
                    out.append((r[1], r[2]))
        elif e.tag == "list":
            for li in e:
                t = " ".join(plain(p) for p in li if p.tag == "paragraph")
                sep = " = " if " = " in t else (" — " if sec["name"].startswith("C.") and " — " in t else None)
                if not sep:
                    continue
                sw, fr = t.split(sep, 1)
                if len(sw) > 70 or ":" in sw:
                    continue
                fr = re.sub(r"\s*\([^)]*\)\s*$", "", fr).strip()
                out.append((sw, fr))
    return [(clean(a), clean(b)) for a, b in out if a.strip() and b.strip()]


# ---------- Assemblage ----------
def section(name, els):
    return {"name": name, "html": "".join(to_html(x) for x in els)}


out = []
for w in weeks:
    secs = []
    if w["obj"]:
        secs.append({"name": "Objectifs de la semaine", "html": f"<p>{html.escape(w['obj'], quote=False)}</p>"})
    if w["n"] == 1:
        secs += [section(s["name"], s["els"]) for s in intro]
    cards = []
    for s in w["secs"]:
        els = s["els"]
        if s["name"] == "Exercices":
            # Remplacés dans l'app par les exercices de ex.json ; on retire le corrigé.
            els = [x for x in els if not plain(x).startswith("Corrigé")]
        elif s["name"].startswith("Test final"):
            continue
        secs.append(section(s["name"], els))
        cards += cards_of(s)
    if w["n"] == 12:
        secs.append({"name": "Exercices", "html": "<p>Le test final, en exercices corrigés.</p>"})
        for s in annex:
            secs.append(section("Annexe " + s["name"], s["els"]))
            cards += cards_of(s)
    seen, uniq = set(), []
    for c in cards:
        if c[0].lower() not in seen:
            seen.add(c[0].lower())
            uniq.append(list(c))
    out.append({"n": w["n"], "phase": PHASES[w["n"]], "title": w["title"], "tag": w["obj"], "sections": secs, "cards": uniq})

(HERE / "weeks.json").write_text(json.dumps({"weeks": out}, ensure_ascii=False, indent=1), "utf-8")
print(f"scripts/swahili/weeks.json : {len(out)} semaines, {sum(len(w['cards']) for w in out)} cartes")
for w in out:
    print(w["n"], w["title"], "·", len(w["cards"]), "cartes ·", [s["name"] for s in w["sections"]])
