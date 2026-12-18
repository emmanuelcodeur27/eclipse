"""Service d'IA externe par API (clé dans .env, jamais dans le code). Responsable : JD.

Pas encore branché (P2) : aucun service n'est choisi ni payé. Tant que IA_EXTERNE_URL
et IA_EXTERNE_CLE sont vides, ce fournisseur se déclare indisponible : l'application
bascule en mode sans IA au lieu de planter.
"""
from django.conf import settings

from .base import Fournisseur, IAIndisponible

NON_CONFIGURE = "Service externe non configuré (IA_EXTERNE_URL et IA_EXTERNE_CLE vides dans .env)."


class Externe(Fournisseur):
    modele = "externe"

    def _refuser(self):
        raise IAIndisponible(NON_CONFIGURE if not (settings.IA["EXTERNE_URL"] and settings.IA["EXTERNE_CLE"])
                             else "Service externe pas encore branché (P2).")

    def reformuler(self, texte_source, langue, sources):
        self._refuser()

    def classer_message(self, texte):
        self._refuser()

    def generer_exercice(self, competence, exemples):
        self._refuser()

    def tester(self):
        return False
