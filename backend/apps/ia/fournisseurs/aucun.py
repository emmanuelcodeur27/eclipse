from .base import Fournisseur, IAIndisponible


class SansIA(Fournisseur):
    """Mode « aucun » : l'application marche sans IA (contenus validés, règles seules)."""

    def reformuler(self, texte_source, langue, sources):
        raise IAIndisponible("Mode sans IA choisi par l'administrateur.")

    def classer_message(self, texte):
        raise IAIndisponible("Mode sans IA choisi par l'administrateur.")

    def tester(self):
        return True
