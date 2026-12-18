"""Packs, compétences, prérequis, exercices, textes (diagramme 1).

Responsable : Raphaël.
"""
from django.conf import settings
from django.db import models

from apps.communs.models import ModeleUUID, Versionne
from apps.comptes.models import SERIES


class Pack(ModeleUUID):
    """Une matière d'une série (dossier packs/serie_X/matiere/)."""

    class Completude(models.TextChoices):
        COMPLET = "complet", "Complet"
        REDUIT = "reduit", "Réduit"
        SQUELETTE = "squelette", "Squelette (« En préparation »)"

    matiere = models.CharField(max_length=80)
    serie = models.CharField(max_length=1, choices=SERIES)
    niveau = models.CharField(max_length=20, default="seconde")
    version = models.CharField(max_length=20)
    completude = models.CharField(max_length=10, choices=Completude.choices)
    langues = models.JSONField(default=list)
    importe_le = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["matiere", "serie", "version"], name="pack_unique")]

    def __str__(self):
        return f"{self.matiere} {self.serie} v{self.version}"


class Competence(ModeleUUID):
    pack = models.ForeignKey(Pack, on_delete=models.CASCADE, related_name="competences")
    code = models.CharField(max_length=40)
    titre = models.CharField(max_length=200)
    ordre = models.PositiveIntegerField(default=0)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["pack", "code"], name="competence_unique_par_pack")]
        ordering = ["pack", "ordre"]

    def __str__(self):
        return f"{self.code} {self.titre}"


class Prerequis(models.Model):
    """competence demande prerequise. Les deux sont dans le même pack (règle 10) : à vérifier dans clean()."""

    competence = models.ForeignKey(Competence, on_delete=models.CASCADE, related_name="prerequis")
    prerequise = models.ForeignKey(Competence, on_delete=models.CASCADE, related_name="requise_par")

    class Meta:
        constraints = [models.UniqueConstraint(fields=["competence", "prerequise"], name="prerequis_unique")]


class Statut(models.TextChoices):
    BROUILLON = "brouillon", "Brouillon"
    VALIDE = "valide", "Validé"
    REJETE = "rejete", "Rejeté"


class Source(models.TextChoices):
    HUMAIN = "humain", "Humain"
    IA = "ia", "IA"


class Exercice(ModeleUUID, Versionne):
    """Montré à l'élève seulement si statut = valide ET valide_par rempli (règle 3)."""

    class Type(models.TextChoices):
        QCM = "qcm", "QCM"
        REPONSE_COURTE = "reponse_courte", "Réponse courte"

    competence = models.ForeignKey(Competence, on_delete=models.CASCADE, related_name="exercices")
    type = models.CharField(max_length=15, choices=Type.choices)
    enonce = models.JSONField()
    reponse_attendue = models.JSONField()
    difficulte = models.PositiveSmallIntegerField(default=1)  # 1 à 5
    p_slip = models.FloatField(default=0.1)
    p_guess = models.FloatField(default=0.2)
    statut = models.CharField(max_length=10, choices=Statut.choices, default=Statut.BROUILLON)
    source = models.CharField(max_length=10, choices=Source.choices, default=Source.HUMAIN)
    valide_par = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name="+")
    date_validation = models.DateTimeField(null=True, blank=True)


class ContenuTexte(ModeleUUID, Versionne):
    """Explication ou glossaire, en français ou en langue africaine."""

    class Type(models.TextChoices):
        EXPLICATION = "explication", "Explication"
        GLOSSAIRE = "glossaire", "Glossaire"

    class StatutTexte(models.TextChoices):
        BROUILLON = "brouillon", "Brouillon"
        GENERE_IA = "genere_ia", "Généré par IA, en attente de relecture"
        VALIDE = "valide", "Validé"
        REJETE = "rejete", "Rejeté"

    pack = models.ForeignKey(Pack, on_delete=models.CASCADE, related_name="textes")
    competence = models.ForeignKey(Competence, null=True, blank=True, on_delete=models.CASCADE, related_name="textes")
    type = models.CharField(max_length=12, choices=Type.choices)
    langue = models.CharField(max_length=5)
    texte = models.TextField()
    source = models.CharField(max_length=10, choices=Source.choices, default=Source.HUMAIN)
    fournisseur = models.ForeignKey("ia.FournisseurIA", null=True, blank=True, on_delete=models.SET_NULL)
    statut = models.CharField(max_length=10, choices=StatutTexte.choices, default=StatutTexte.BROUILLON)
    valide_par = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name="+")
