"""Interface commune : tout le code du projet appelle l'IA par cette interface,
jamais directement Ollama ou un service externe."""
from abc import ABC, abstractmethod


class IAIndisponible(Exception):
    """Délai dépassé ou erreur : l'appelant bascule en mode sans IA (séquence 2)."""


class ReponseInvalide(IAIndisponible):
    """L'IA a RÉPONDU, mais le texte est inutilisable (chinois, JSON cassé…).
    Ce n'est pas une panne : le fournisseur reste « ok » (vu le 19/12 pendant la répétition)."""


class Fournisseur(ABC):
    #: nom du modèle, affiché à côté de chaque contenu généré (règle : un contenu IA porte son modèle)
    modele = ""

    @abstractmethod
    def reformuler(self, texte_source, langue, sources):
        """Reformule une explication du pack. Renvoie le texte, ou lève IAIndisponible.

        Aucun nom ni identifiant d'élève ne doit être envoyé (règle du projet).
        """

    @abstractmethod
    def classer_message(self, texte):
        """Modération : {"categorie": str | None, "confiance": float}. Lève IAIndisponible."""

    @abstractmethod
    def generer_exercice(self, competence, exemples):
        """Propose UN QCM sur la compétence, sur le modèle des exemples validés.

        competence : {"code", "titre"} ; exemples : [{"question", "choix", "reponse"}].
        Renvoie {"question", "choix" (3), "reponse" (index), "indice", "explication_erreur"}
        ou lève IAIndisponible. Aucune donnée d'élève n'est envoyée.
        """

    @abstractmethod
    def tester(self):
        """Test de santé : True si le moteur répond dans le délai."""
