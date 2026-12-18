"""Calcul de la maîtrise (Bayesian Knowledge Tracing). Responsable : Raphaël."""


def maj_maitrise(p_avant, correct, p_slip, p_guess, p_apprentissage=0.1):
    """Nouvelle probabilité de maîtrise après une réponse.

    p_avant : maîtrise avant la réponse (0 à 1)
    correct : la réponse est-elle juste
    p_slip, p_guess : paramètres de l'exercice, ou ceux d'un CorrectifEquite
        actif de type « ajustement_parametres » pour cette compétence (règle 12)
    Renvoie une valeur entre 0 et 1.
    """
    raise NotImplementedError("À écrire par Raphaël (voir partie-à-faire.md)")
