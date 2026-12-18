"""Vérification automatique des exercices proposés par l'IA (scénario 5 du cahier).

Un petit modèle se trompe souvent en calcul (constaté le 18/12 : qwen2.5:3b a donné
AB = (−3 ; −2) pour A(2 ; 5), B(7 ; 3) au lieu de (5 ; −2)). Quand c'est possible,
le serveur REFAIT le calcul et compare. Le résultat devient une liste
d'« affirmations » affichées au prof dans T8 : chacune a une source (vérifiée)
ou est signalée. La décision finale reste toujours au prof.

Vérifiable aujourd'hui : coordonnées d'un vecteur AB à partir de A(x ; y) et B(x ; y)
(compétence VE4). Pour les autres, on le dit honnêtement : à vérifier par le prof.
"""
import re
from fractions import Fraction

_NOMBRE = r"[−-]?\s*\d+(?:[.,]\d+)?"
_POINT = re.compile(r"\b([A-Z])\s*\(\s*(" + _NOMBRE + r")\s*;\s*(" + _NOMBRE + r")\s*\)")
_COUPLE = re.compile(r"\(\s*(" + _NOMBRE + r")\s*;\s*(" + _NOMBRE + r")\s*\)")
_VECTEUR = re.compile(r"vecteur\s+([A-Z])([A-Z])\b")


def _nb(s):
    return Fraction(s.replace("−", "-").replace(" ", "").replace(",", "."))


def _ecrire(x):
    x = Fraction(x)
    s = str(x.numerator) if x.denominator == 1 else str(float(x)).replace(".", ",")
    return s.replace("-", "−")


def _couple(texte):
    m = _COUPLE.search(texte)
    return (_nb(m.group(1)), _nb(m.group(2))) if m else None


def calcul_attendu(question):
    """(nom_vecteur, (x, y)) si la question demande les coordonnées d'un vecteur entre deux points donnés."""
    points = {m.group(1): (_nb(m.group(2)), _nb(m.group(3))) for m in _POINT.finditer(question)}
    v = _VECTEUR.search(question)
    if not v or "coordonn" not in question.lower():
        return None
    a, b = v.group(1), v.group(2)
    if a not in points or b not in points:
        return None  # ex. « trouve B » : pas encore vérifiable automatiquement
    (xa, ya), (xb, yb) = points[a], points[b]
    return a + b, (xb - xa, yb - ya)


def verifier_exercice(ex):
    """Renvoie {"statut": "verifie" | "faux" | "non_verifiable", "affirmations": [...], "attendu": str | None}."""
    reponse = ex["choix"][ex["reponse"]]
    affirmations = []
    calc = calcul_attendu(ex["question"])
    if calc is None:
        statut, attendu = "non_verifiable", None
        affirmations.append({"texte": f"{ex['question']} Réponse proposée par l'IA : {reponse}.", "source": None,
                             "verification": "Aucune vérification automatique pour ce type d'exercice : à vérifier par l'enseignant."})
    else:
        nom, (x, y) = calc
        attendu = f"({_ecrire(x)} ; {_ecrire(y)})"
        formule = f"{nom} = {nom[1]} − {nom[0]} = {attendu}"
        donne = _couple(reponse)
        if donne == (x, y):
            statut = "verifie"
            affirmations.append({"texte": f"{ex['question']} Réponse proposée par l'IA : {reponse}.",
                                 "source": f"Vérifié par calcul automatique : {formule} (arrivée moins départ, banque validée VE4)."})
        else:
            statut = "faux"
            present = any(_couple(c) == (x, y) for c in ex["choix"])
            affirmations.append({
                "texte": f"{ex['question']} Réponse proposée par l'IA : {reponse}.", "source": None, "erreur": True,
                "verification": f"⚠ Calcul faux. Le calcul automatique donne {formule}, et non {reponse}. "
                                + ("La bonne réponse est parmi les choix, mais l'IA a désigné le mauvais."
                                   if present else "La bonne réponse n'est même pas parmi les choix.")})
    if ex.get("explication_erreur"):
        affirmations.append({"texte": "Correction proposée par l'IA : " + ex["explication_erreur"], "source": None,
                             "verification": "Texte libre de l'IA : à relire par l'enseignant."})
    return {"statut": statut, "affirmations": affirmations, "attendu": attendu}
