"""Service d'IA externe par API (clé dans .env, jamais dans le code). Responsable : JD."""
from .base import Fournisseur


class Externe(Fournisseur):
    def reformuler(self, texte_source, langue, sources):
        raise NotImplementedError("À écrire par JD")

    def classer_message(self, texte):
        raise NotImplementedError("À écrire par JD")

    def tester(self):
        raise NotImplementedError("À écrire par JD")
