"""Génère les icônes de l'app (un livre ouvert + une ligne de métro à trois stations) dans assets/.

Thème sombre élégant : fond anthracite, couverture turquoise, stations turquoise (AMF), ambre (Anglais) et rose (Ve République).

Usage : python3 scripts/make_icons.py   (nécessite Pillow : pip install pillow)
"""
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "assets"

BLUE = (18, 20, 28, 255)  # fond anthracite #12141C
COVER = (46, 196, 182, 255)  # turquoise #2EC4B6
WHITE = (242, 243, 247, 255)
LINE = (176, 182, 200, 255)
STATIONS = ((46, 196, 182, 255), (255, 181, 71, 255), (255, 92, 138, 255))
CLEAR = (0, 0, 0, 0)

SS = 4  # suréchantillonnage pour des bords lisses


def artwork(size, *, background, scale=1.0, mono=False):
    """Dessine l'icône. scale < 1 resserre le motif au centre (zone sûre Android)."""
    S = size * SS
    img = Image.new("RGBA", (S, S), BLUE if background else CLEAR)
    d = ImageDraw.Draw(img)
    cx = S / 2
    u = S * scale  # unité : la largeur utile du motif

    # Livre ouvert : deux pages dont les coins extérieurs remontent, posées sur une couverture.
    W = u * 0.34          # largeur d'une page
    H = u * 0.40          # hauteur d'une page
    dip = u * 0.05        # creux au niveau de la reliure
    gap = u * 0.012       # espace entre les pages
    top = S / 2 - u * 0.33
    cov = u * 0.035       # épaisseur visible de la couverture
    cover_fill = WHITE if mono else COVER
    for sgn in (-1, 1):
        o = cx + sgn * (W + cov)
        d.polygon([(cx, top + dip + cov), (o, top + cov), (o, top + H + cov * 2), (cx, top + H + dip + cov * 2)],
                  fill=CLEAR if mono else cover_fill)
    for sgn in (-1, 1):
        inner, outer = cx + sgn * gap, cx + sgn * W
        d.polygon([(inner, top + dip), (outer, top), (outer, top + H), (inner, top + H + dip)], fill=WHITE)
        # Lignes de texte, parallèles au bord haut de la page.
        if not mono:
            m = u * 0.05
            for k in range(4):
                off = H * (0.22 + 0.17 * k)
                left = min(inner, outer) + m
                x1, x2 = left, max(inner, outer) - m
                if k == 3:
                    x2 = left + W * 0.45
                y = lambda x: top + off + dip * (1 - abs(x - cx) / W)
                d.line([(x1, y(x1)), (x2, y(x2))], fill=LINE, width=int(u * 0.022))

    # Ligne de métro sous le livre : un rail et trois stations aux couleurs des sections.
    ly = S / 2 + u * 0.33
    half = W * 0.95
    rail_h = u * 0.045
    d.rounded_rectangle((cx - half, ly - rail_h / 2, cx + half, ly + rail_h / 2), radius=rail_h / 2, fill=WHITE)
    ring = u * 0.085
    dot = u * 0.050
    for x, col in zip((cx - half + ring, cx, cx + half - ring), STATIONS):
        d.ellipse((x - ring, ly - ring, x + ring, ly + ring), fill=WHITE)
        d.ellipse((x - dot, ly - dot, x + dot, ly + dot), fill=CLEAR if mono else col)

    return img.resize((size, size), Image.LANCZOS)


def main():
    # iOS et icône générique : fond plein, sans transparence.
    artwork(1024, background=True, scale=0.86).convert("RGB").save(ASSETS / "icon.png")
    # Android adaptatif : le motif doit tenir dans les 66 % centraux.
    Image.new("RGBA", (512, 512), BLUE).save(ASSETS / "android-icon-background.png")
    artwork(512, background=False, scale=0.62).save(ASSETS / "android-icon-foreground.png")
    artwork(432, background=False, scale=0.62, mono=True).save(ASSETS / "android-icon-monochrome.png")
    # Favicon (version web).
    artwork(48, background=True, scale=0.95).save(ASSETS / "favicon.png")
    print("Icônes écrites dans", ASSETS.relative_to(ROOT))


if __name__ == "__main__":
    main()
