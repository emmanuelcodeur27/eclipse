"""Recherche de la lacune dans le graphe des compétences. Responsable : Raphaël."""


def trouver_lacune(maitrises, prerequis, seuil=0.5):
    """Compétence non maîtrisée la plus en amont du graphe.

    maitrises : {code_competence: p_maitrise}
    prerequis : liste de couples (competence, prerequise)
    Renvoie {"competence": code, "confiance": 0..1, "facteurs": {...}}
    « facteurs » contient les facteurs déterminants, les données utilisées et
    l'incertitude (explicabilité demandée par le cahier, section 07).
    """
    raise NotImplementedError("À écrire par Raphaël (voir partie-à-faire.md)")


def verifier_graphe(prerequis):
    """Lève une erreur si le graphe contient un cycle (utilisé par importer_packs)."""
    raise NotImplementedError("À écrire par Raphaël (voir partie-à-faire.md)")
