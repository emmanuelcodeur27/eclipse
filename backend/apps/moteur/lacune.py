"""Recherche de la lacune dans le graphe des compétences. Responsable : Raphaël.

Graphe : une arête va du prérequis vers la compétence qui en dépend.
Exemple (pack Vecteurs) : VE4 (coordonnées) → VE5 (colinéarité) → VE6 (alignement).
"""
import networkx as nx


class GrapheInvalide(ValueError):
    """Le graphe des prérequis contient un cycle ou une boucle."""


def verifier_graphe(prerequis):
    """Lève GrapheInvalide si le graphe contient un cycle (utilisé par importer_packs).

    prerequis : liste de couples (competence, prerequise). Renvoie le graphe networkx.
    """
    g = nx.DiGraph()
    for competence, prerequise in prerequis:
        if competence == prerequise:
            raise GrapheInvalide(f"{competence} ne peut pas être son propre prérequis.")
        g.add_edge(prerequise, competence)
    try:
        cycle = nx.find_cycle(g)
    except nx.NetworkXNoCycle:
        return g
    chemin = " → ".join([a for a, _ in cycle] + [cycle[0][0]])
    raise GrapheInvalide(f"Le graphe des prérequis contient un cycle : {chemin}.")


def _profondeur(g):
    """Distance de chaque compétence à la racine la plus éloignée (0 = aucun prérequis)."""
    prof = {}
    for n in nx.topological_sort(g):
        prof[n] = max((prof[p] + 1 for p in g.predecessors(n)), default=0)
    return prof


def trouver_lacune(maitrises, prerequis, seuil=0.5):
    """Compétence non maîtrisée la plus en amont du graphe.

    maitrises : {code_competence: p_maitrise} ; une compétence absente ou à None
        n'a pas encore de mesure (on la considère non maîtrisée, avec incertitude).
    prerequis : liste de couples (competence, prerequise)
    Renvoie {"competence": code, "confiance": 0..1, "facteurs": {...}}
    « facteurs » contient les facteurs déterminants, les données utilisées et
    l'incertitude (explicabilité demandée par le cahier, section 07).

    Règle : parmi les compétences sous le seuil, on prend celle qui a la plus
    petite profondeur dans le graphe. Ses prérequis, plus en amont, sont donc tous
    maîtrisés : c'est là que l'élève bloque vraiment. À égalité, la maîtrise la
    plus faible, puis le code.
    """
    g = verifier_graphe(prerequis)
    g.add_nodes_from(maitrises)
    prof = _profondeur(g)
    mesure = {c: maitrises.get(c) for c in g.nodes}
    sous_seuil = sorted(c for c, p in mesure.items() if p is None or p < seuil)
    donnees = sum(1 for p in mesure.values() if p is not None)

    if not sous_seuil:
        return {"competence": None, "confiance": 1.0, "facteurs": {
            "raison": "Toutes les compétences sont maîtrisées.", "seuil": seuil,
            "competences_sous_seuil": [], "donnees_utilisees": donnees, "incertitude": 0.0}}

    lacune = min(sous_seuil, key=lambda c: (prof[c], -1 if mesure[c] is None else mesure[c], c))
    p = mesure[lacune]
    if p is None:
        confiance = 0.3  # pas encore de mesure : il faut d'abord la tester
        raison = f"{lacune} n'a pas encore été testée alors que ses prérequis sont maîtrisés."
    else:
        ecart = (seuil - p) / seuil  # 0 = juste sous le seuil, 1 = maîtrise nulle
        confiance = 0.5 + 0.5 * ecart
        raison = f"{lacune} est sous le seuil ({p:.2f} < {seuil}) alors que ses prérequis sont maîtrisés."
    confiance = round(confiance, 2)
    return {
        "competence": lacune,
        "confiance": confiance,
        "facteurs": {
            "raison": raison,
            "maitrise": p,
            "seuil": seuil,
            "prerequis_maitrises": sorted(g.predecessors(lacune)),
            "bloque": sorted(nx.descendants(g, lacune)),
            "competences_sous_seuil": sous_seuil,
            "donnees_utilisees": donnees,
            "incertitude": round(1 - confiance, 2),
        },
    }
