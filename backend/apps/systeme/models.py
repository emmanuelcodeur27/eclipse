"""Paramètres, journal d'audit, sauvegardes (diagramme 3). Responsable : Emmanuelcodeur."""
from django.conf import settings
from django.core.exceptions import ValidationError
from django.db import models


class ParametreSysteme(models.Model):
    """Ex. : delai_validation_h = 24, blocage_refus_j = 7, seuil_equite_points = 15."""

    class Type(models.TextChoices):
        ENTIER = "entier", "Entier"
        BOOLEEN = "booleen", "Booléen"
        TEXTE = "texte", "Texte"

    cle = models.CharField(max_length=60, primary_key=True)
    type = models.CharField(max_length=8, choices=Type.choices)
    valeur = models.JSONField()
    modifie_par = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL)
    modifie_le = models.DateTimeField(auto_now=True)

    def clean(self):
        attendu = {"entier": int, "booleen": bool, "texte": str}[self.type]
        if type(self.valeur) is not attendu:  # bool n'est pas accepté comme entier
            raise ValidationError({"valeur": f"La valeur doit être de type {self.get_type_display()}."})


class JournalAction(models.Model):
    """Audit : qui a fait quoi. À remplir via apps.systeme.journal.journaliser()."""

    acteur = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL)
    action = models.CharField(max_length=60)
    objet_type = models.CharField(max_length=40)
    objet_id = models.CharField(max_length=64)
    details = models.JSONField(default=dict)
    date = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-date"]


class Sauvegarde(models.Model):
    class Format(models.TextChoices):
        COMPLET = "complet", "Export complet de la base"
        JSON = "json", "Export JSON (format ouvert)"

    cree_le = models.DateTimeField(auto_now_add=True)
    taille = models.PositiveBigIntegerField(default=0)
    verifiee = models.BooleanField(default=False)
    chemin = models.CharField(max_length=500)
    format = models.CharField(max_length=8, choices=Format.choices)
