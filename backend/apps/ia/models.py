"""Fournisseurs d'IA (diagramme 3). Responsable : JD."""
from django.db import models

from apps.communs.models import ModeleUUID


class FournisseurIA(ModeleUUID):
    class Type(models.TextChoices):
        EXTERNE = "externe", "Service externe (API)"
        LOCAL = "local", "Modèle local (Ollama)"
        AUCUN = "aucun", "Aucun (mode sans IA)"

    class Etat(models.TextChoices):
        OK = "ok", "OK"
        DEGRADE = "degrade", "Dégradé"
        HORS_SERVICE = "hors_service", "Hors service"

    nom = models.CharField(max_length=80)
    type = models.CharField(max_length=8, choices=Type.choices)
    actif = models.BooleanField(default=False)
    priorite = models.PositiveSmallIntegerField(default=1)
    etat = models.CharField(max_length=12, choices=Etat.choices, default=Etat.OK)
    derniere_verif = models.DateTimeField(null=True, blank=True)

    def __str__(self):
        return f"{self.nom} ({self.type}, {self.etat})"
