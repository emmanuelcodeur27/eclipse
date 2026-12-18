"""Traductions de l'interface SARAH : extraire les phrases, puis générer le dictionnaire.

    python design/traductions/outil_traduction.py extraire
        -> design/traductions/phrases-a-traduire.csv  (une ligne par phrase et par espace)
           Les traductions déjà saisies dans le fichier sont CONSERVÉES.
    python design/traductions/outil_traduction.py generer
        -> design/pages/assets/js/i18n-phrases.js  (lu par i18n.js)

Règle d'équipe : aucune phrase inventée. Une case vide = le français reste affiché.
Seul un locuteur remplit les colonnes de langue ; « relu_par » dit qui a relu.
Espaces : eleve (tutoiement), prof (vouvoiement) ; admin : français seulement (décision du 18/12) ; commun (pages d'entrée,
textes partagés : la traduction vaut partout sauf si une ligne d'espace la remplace).
"""
import csv
import json
import re
import sys
from html.parser import HTMLParser
from pathlib import Path

ICI = Path(__file__).resolve().parent
PAGES = ICI.parent / "pages"
CSV = ICI / "phrases-a-traduire.csv"
SORTIE_JS = PAGES / "assets" / "js" / "i18n-phrases.js"
LANGUES = ["dyu", "sw"]  # colonnes du tableau (Dioula, Kiswahili)
COLONNES = ["espace", "phrase_fr"] + LANGUES + ["relu_par", "vu_dans"]

ESPACE_DOSSIER = {"eleves": "eleve", "professeurs": "prof", "administrateur": "admin", "commun": "commun"}
ESPACE_JS = {"eleve.js": "eleve", "prof.js": "prof", "prof-outils.js": "prof", "admin.js": "admin",
             "commun.js": "commun", "auth.js": "commun", "messagerie.js": "commun", "moderation.js": "commun"}
# Pas d'interface à traduire dans ces fichiers (données simulées, dictionnaire lui-même...).
JS_IGNORES = {"i18n.js", "i18n-phrases.js", "demo-data.js"}
IGNORES = {"script", "style", "textarea", "code", "pre"}


def _francais(t):
    """Vrai si le texte ressemble à une phrase d'interface (pas à du code ni à des classes CSS)."""
    t = t.strip()
    if len(t) < 2 or not re.search(r"[A-Za-zÀ-ÿ]{2}", t):
        return False
    if sum(c.isdigit() for c in t) > 0.3 * len(t):
        return False  # tracé d'icône SVG, nombres
    if re.search(r"[{}();=<>]|=>|\$|\\u|^\W*$|https?:|\.(html|js|css|png|svg)\b", t):
        return False
    accent = re.search(r"[À-ÿ’«»]", t) is not None
    mots = t.split()
    css = all(re.fullmatch(r"[a-z0-9:\-/\[\]\.#%!]+", m) for m in mots)
    if css and not accent:
        return False
    if len(mots) == 1 and not accent and not t[0].isupper():
        return False  # identifiant, clé, nom de variable
    return True


class _Lecteur(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.pile, self.textes = [], []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        bloque = tag in IGNORES or "data-i18n" in a or a.get("translate") == "no" or "data-no-i18n" in a
        if tag not in ("br", "img", "input", "meta", "link", "hr", "source"):
            self.pile.append(bloque)
        if not any(self.pile):
            for k in ("placeholder", "aria-label", "title"):
                if a.get(k):
                    self.textes.append(a[k])

    def handle_endtag(self, tag):
        if self.pile and tag not in ("br", "img", "input", "meta", "link", "hr", "source"):
            self.pile.pop()

    def handle_data(self, data):
        if not any(self.pile) and data.strip():
            self.textes.append(data)


def _chaines_js(code):
    """Chaînes '...' et "..." du JS, découpées autour des balises HTML qu'elles contiennent."""
    for m in re.finditer(r"'((?:[^'\\\n]|\\.)*)'|\"((?:[^\"\\\n]|\\.)*)\"", code):
        s = m.group(1) if m.group(1) is not None else m.group(2)
        s = s.replace("\\'", "'").replace('\\"', '"').replace("\\n", " ")
        for morceau in re.split(r"<[^>]*>|&[a-z#0-9]+;", s):
            yield morceau


def extraire():
    trouve = {}  # (espace, phrase) -> set(fichiers)

    def ajouter(espace, texte, ou):
        if espace == "admin":
            return  # décision d'équipe du 18/12 : l'espace administrateur reste en français
        p = re.sub(r"\s+", " ", texte).strip()
        if _francais(p):
            trouve.setdefault((espace, p), set()).add(ou)

    for f in sorted(PAGES.rglob("*.html")):
        rel = f.relative_to(PAGES).as_posix()
        espace = ESPACE_DOSSIER.get(rel.split("/")[0], "commun")
        lecteur = _Lecteur()
        lecteur.feed(f.read_text(encoding="utf-8"))
        for t in lecteur.textes:
            ajouter(espace, t, rel)
    for f in sorted((PAGES / "assets" / "js").glob("*.js")):
        if f.name in JS_IGNORES:
            continue
        code = re.sub(r"/\*[\s\S]*?\*/", "", f.read_text(encoding="utf-8"))
        code = re.sub(r"(?m)^\s*//.*$", "", code)
        if f.name == "moderation.js":  # seulement les messages affichés, pas les listes de mots des règles
            code = code[code.index("const TEXTES"):code.index("const texte =")]
        for s in _chaines_js(code):
            ajouter(ESPACE_JS.get(f.name, "commun"), s, "assets/js/" + f.name)

    anciens = {}
    if CSV.exists():
        with CSV.open(encoding="utf-8-sig", newline="") as fh:
            for r in csv.DictReader(fh, delimiter=";"):
                anciens[(r["espace"], r["phrase_fr"])] = r
    ordre = {"commun": 0, "eleve": 1, "prof": 2, "admin": 3}
    lignes = []
    for (espace, p), ou in sorted(trouve.items(), key=lambda x: (ordre.get(x[0][0], 9), x[0][1].lower())):
        a = anciens.get((espace, p), {})
        lignes.append({"espace": espace, "phrase_fr": p, **{l: a.get(l, "") for l in LANGUES},
                       "relu_par": a.get("relu_par", ""), "vu_dans": ", ".join(sorted(ou))[:200]})
    perdus = [k for k, r in anciens.items() if k not in trouve and any(r.get(l) for l in LANGUES)]
    with CSV.open("w", encoding="utf-8-sig", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=COLONNES, delimiter=";")
        w.writeheader()
        w.writerows(lignes)
        for k in perdus:  # une traduction n'est jamais effacée sans qu'on le voie
            r = anciens[k]
            w.writerow({**{c: r.get(c, "") for c in COLONNES}, "vu_dans": "PLUS UTILISÉE DANS LES PAGES"})
    par_espace = {}
    for e, _ in trouve:
        par_espace[e] = par_espace.get(e, 0) + 1
    print(f"{len(lignes)} phrases -> {CSV.name} ({par_espace}) ; traductions conservées : "
          f"{sum(1 for r in lignes if any(r[l] for l in LANGUES))}")


def generer():
    dico = {l: {} for l in LANGUES}
    with CSV.open(encoding="utf-8-sig", newline="") as fh:
        for r in csv.DictReader(fh, delimiter=";"):
            for l in LANGUES:
                v = (r.get(l) or "").strip()
                if not v:
                    continue  # jamais de case vide dans le dictionnaire : le français reste
                cle = r["phrase_fr"] if r["espace"] == "commun" else r["espace"] + "|" + r["phrase_fr"]
                dico[l][cle] = v
    entete = ("/* FICHIER GÉNÉRÉ par design/traductions/outil_traduction.py (commande « generer »)\n"
              "   depuis design/traductions/phrases-a-traduire.csv : ne pas modifier à la main.\n"
              "   Traductions de l'interface par phrase française (voir i18n.js). Statut : brouillon\n"
              "   tant qu'un locuteur ne les a pas relues (colonne relu_par). */\n")
    SORTIE_JS.write_text(entete + "window.SARAH_PHRASES = " + json.dumps(dico, ensure_ascii=False, indent=1) + ";\n",
                         encoding="utf-8", newline="\n")
    print(f"{SORTIE_JS.name} : " + ", ".join(f"{l} {len(d)} phrase(s)" for l, d in dico.items()))


if __name__ == "__main__":
    {"extraire": extraire, "generer": generer}.get(sys.argv[1] if len(sys.argv) > 1 else "", lambda: print(__doc__))()
