"""Interface commune : tout le code du projet appelle l'IA par cette interface,
jamais directement Ollama ou un service externe."""
from abc import ABC, abstractmethod


class IAIndisponible(Exception):
    """Délai dépassé ou erreur : l'appelant bascule en mode sans IA (séquence 2)."""


class Fournisseur(ABC):
    @abstractmethod
    def reformuler(self, texte_source, langue, sources):
        """Reformule une explication du pack. Renvoie le texte, ou lève IAIndisponible.

        Aucun nom ni identifiant d'élève ne doit être envoyé (règle du projet).
        """

    @abstractmethod
    def classer_message(self, texte):
        """Modération : {"categorie": str | None, "confiance": float}. Lève IAIndisponible."""

    @abstractmethod
    def tester(self):
        """Test de santé : True si le moteur répond dans le délai."""
