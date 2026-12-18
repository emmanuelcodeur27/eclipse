"""Messagerie scolaire prof <-> élève, modérée avant envoi. Responsable : JD.

Tables ajoutées au modèle de données v3 (bilan-design.txt, section 5).
"""
from django.conf import settings
from django.db import models

from apps.communs.models import ModeleUUID

UTILISATEUR = settings.AUTH_USER_MODEL


class Message(ModeleUUID):
    """Message accepté par la modération. Un message refusé n'est JAMAIS stocké ici."""

    class Auteur(models.TextChoices):
        PROF = "prof", "Professeur"
        ELEVE = "eleve", "Élève"

    class Drapeau(models.TextChoices):
        AIDE = "aide", "L'élève exprime une difficulté (orienter vers un adulte de confiance)"
        A_RELIRE = "a_relire", "Vérifié par les règles seules (IA indisponible)"

    enseignant = models.ForeignKey(UTILISATEUR, on_delete=models.PROTECT, related_name="messages_prof")
    eleve = models.ForeignKey(UTILISATEUR, on_delete=models.PROTECT, related_name="messages_eleve")
    auteur = models.CharField(max_length=5, choices=Auteur.choices)
    texte = models.TextField(max_length=1000)
    date = models.DateTimeField(auto_now_add=True)
    lu = models.BooleanField(default=False)
    drapeau = models.CharField(max_length=8, choices=Drapeau.choices, null=True, blank=True)

    class Meta:
        ordering = ["date"]


class MessageRefuse(models.Model):
    """Journal des refus pour l'administrateur. Le texte n'est pas transmis au destinataire."""

    expediteur = models.ForeignKey(UTILISATEUR, on_delete=models.PROTECT, related_name="+")
    destinataire = models.ForeignKey(UTILISATEUR, on_delete=models.PROTECT, related_name="+")
    categorie = models.CharField(max_length=20)  # menace, insulte, coordonnees, argent, ...
    moteur = models.CharField(max_length=10)  # regles | ia
    date = models.DateTimeField(auto_now_add=True)
