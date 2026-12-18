"""Paramètres pédagogiques réglables par l'administrateur (page A1).

Responsable : Emmanuelcodeur. Les autres parties lisent une valeur avec
valeur("delai_validation_h") (ex. Sarah pour le délai de 24 h, règle 7).
"""
from .models import ParametreSysteme

# clé : (type, valeur par défaut, minimum, maximum, libellé)
PARAMETRES = {
    "delai_validation_h": ("entier", 24, 1, 168, "Délai de validation d'une recommandation (heures)"),
    "blocage_refus_j": ("entier", 7, 1, 60, "Durée sans reproposition après un refus (jours)"),
}


def valeur(cle):
    """Valeur enregistrée, sinon valeur par défaut."""
    p = ParametreSysteme.objects.filter(cle=cle).first()
    return p.valeur if p else PARAMETRES[cle][1]


def creer_valeurs_par_defaut():
    """Crée les paramètres absents (sans toucher à ceux déjà réglés). Renvoie les clés créées."""
    crees = []
    for cle, (type_, defaut, *_rest) in PARAMETRES.items():
        _, cree = ParametreSysteme.objects.get_or_create(cle=cle, defaults={"type": type_, "valeur": defaut})
        if cree:
            crees.append(cle)
    return crees
