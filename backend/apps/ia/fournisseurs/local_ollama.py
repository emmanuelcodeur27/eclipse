"""Petit modèle ouvert via Ollama (voir docs/Choix_modele_IA_local.md). Responsable : JD."""
from .base import Fournisseur


class Ollama(Fournisseur):
    def reformuler(self, texte_source, langue, sources):
        raise NotImplementedError("À écrire par JD")

    def classer_message(self, texte):
        raise NotImplementedError("À écrire par JD")

    def tester(self):
        raise NotImplementedError("À écrire par JD")
