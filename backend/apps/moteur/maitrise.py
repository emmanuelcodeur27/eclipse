"""Calcul de la maîtrise (Bayesian Knowledge Tracing). Responsable : Raphaël.

Le même calcul existe en JavaScript dans la PWA (hors ligne) : les deux versions
doivent donner les mêmes résultats sur apps/moteur/tests/cas_moteur.json.
"""


def _proba(nom, valeur):
    if not 0 <= valeur <= 1:
        raise ValueError(f"{nom} doit être entre 0 et 1 (reçu {valeur}).")
    return float(valeur)


def maj_maitrise(p_avant, correct, p_slip, p_guess, p_apprentissage=0.1):
    """Nouvelle probabilité de maîtrise après une réponse.

    p_avant : maîtrise avant la réponse (0 à 1)
    correct : la réponse est-elle juste
    p_slip, p_guess : paramètres de l'exercice, ou ceux d'un CorrectifEquite
        actif de type « ajustement_parametres » pour cette compétence (règle 12)
    Renvoie une valeur entre 0 et 1.

    1. On corrige la croyance avec la réponse (formule de Bayes) :
       - juste : P(sait | juste) = p(1−s) / (p(1−s) + (1−p)g)
         (une bonne réponse peut venir de la chance : g)
       - fausse : P(sait | fausse) = p·s / (p·s + (1−p)(1−g))
         (une erreur peut être une étourderie : s)
    2. On ajoute l'apprentissage pendant l'exercice : p + (1 − p)·T.
    """
    p = _proba("p_avant", p_avant)
    s = _proba("p_slip", p_slip)
    g = _proba("p_guess", p_guess)
    t = _proba("p_apprentissage", p_apprentissage)
    if correct:
        num, den = p * (1 - s), p * (1 - s) + (1 - p) * g
    else:
        num, den = p * s, p * s + (1 - p) * (1 - g)
    p_sachant = num / den if den > 0 else p
    p_apres = p_sachant + (1 - p_sachant) * t
    return round(min(1.0, max(0.0, p_apres)), 6)
