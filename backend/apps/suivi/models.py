"""Suivi, décisions et classe différenciée (diagrammes 2 et 3).

Responsable : Sarah.
"""
from django.conf import settings
from django.db import models

from apps.communs.models import ModeleUUID, Versionne

UTILISATEUR = settings.AUTH_USER_MODEL


class Seance(ModeleUUID):
    class Type(models.TextChoices):
        TEST_DEPART = "test_depart", "Test de départ"
        TRAVAIL = "travail", "Travail"

    eleve = models.ForeignKey(UTILISATEUR, on_delete=models.PROTECT, related_name="seances")
    pack = models.ForeignKey("contenus.Pack", on_delete=models.PROTECT)
    type = models.CharField(max_length=12, choices=Type.choices)
    appareil_id = models.CharField(max_length=64)
    debut = models.DateTimeField()
    fin = models.DateTimeField(null=True, blank=True)


class Reponse(models.Model):
    """id créé sur l'appareil : un renvoi du même id = doublon (règle 1)."""

    id = models.UUIDField(primary_key=True, editable=False)
    seance = models.ForeignKey(Seance, on_delete=models.PROTECT, related_name="reponses")
    eleve = models.ForeignKey(UTILISATEUR, on_delete=models.PROTECT, related_name="reponses")
    exercice = models.ForeignKey("contenus.Exercice", on_delete=models.PROTECT)
    correct = models.BooleanField()
    reponse_donnee = models.JSONField()
    duree_ms = models.PositiveIntegerField(null=True, blank=True)
    repondu_le = models.DateTimeField()  # heure de l'appareil (peut être fausse, règle 11)
    recu_le = models.DateTimeField(auto_now_add=True)  # heure du serveur
    appareil_id = models.CharField(max_length=64)
    exclue = models.BooleanField(default=False)  # après une contestation acceptée


class Maitrise(Versionne):
    eleve = models.ForeignKey(UTILISATEUR, on_delete=models.CASCADE, related_name="maitrises")
    competence = models.ForeignKey("contenus.Competence", on_delete=models.CASCADE)
    p_maitrise = models.FloatField(default=0.0)  # 0 à 1
    nb_reponses = models.PositiveIntegerField(default=0)
    maj_le = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["eleve", "competence"], name="maitrise_unique")]


class Diagnostic(ModeleUUID):
    """Jamais modifié : un nouveau le remplace (remplace_par)."""

    eleve = models.ForeignKey(UTILISATEUR, on_delete=models.PROTECT, related_name="diagnostics")
    competence_lacune = models.ForeignKey("contenus.Competence", on_delete=models.PROTECT)
    confiance = models.FloatField()  # 0 à 1
    facteurs = models.JSONField(default=dict)  # facteurs, données utilisées, incertitude
    calcule_le = models.DateTimeField(auto_now_add=True)
    valide_jusqua = models.DateTimeField(null=True, blank=True)
    remplace_par = models.ForeignKey("self", null=True, blank=True, on_delete=models.SET_NULL, related_name="remplace")


class Recommandation(ModeleUUID, Versionne):
    class Source(models.TextChoices):
        IA = "ia", "IA"
        STANDARD = "standard", "Parcours standard"
        ENSEIGNANT = "enseignant", "Enseignant"

    class Statut(models.TextChoices):
        EN_ATTENTE = "en_attente", "En attente"
        VALIDEE = "validee", "Validée"
        MODIFIEE = "modifiee", "Modifiée"
        REFUSEE = "refusee", "Refusée"
        DELAI_DEPASSE = "delai_depasse", "Délai dépassé"

    diagnostic = models.ForeignKey(Diagnostic, on_delete=models.PROTECT, related_name="recommandations")
    source = models.CharField(max_length=10, choices=Source.choices)
    statut = models.CharField(max_length=14, choices=Statut.choices, default=Statut.EN_ATTENTE)
    date_limite = models.DateTimeField()
    decide_par = models.ForeignKey(UTILISATEUR, null=True, blank=True, on_delete=models.SET_NULL, related_name="+")
    decide_le = models.DateTimeField(null=True, blank=True)
    motif_refus = models.TextField(null=True, blank=True)
    bloquee_jusqu_au = models.DateTimeField(null=True, blank=True)  # 7 jours après refus (règle 6)
    exercices = models.ManyToManyField("contenus.Exercice", through="RecommandationExercice")


class RecommandationExercice(models.Model):
    recommandation = models.ForeignKey(Recommandation, on_delete=models.CASCADE)
    exercice = models.ForeignKey("contenus.Exercice", on_delete=models.PROTECT)
    ordre = models.PositiveSmallIntegerField()

    class Meta:
        ordering = ["ordre"]


class Contestation(ModeleUUID, Versionne):
    """Jamais clôturée automatiquement (règle 5)."""

    class Statut(models.TextChoices):
        OUVERTE = "ouverte", "Ouverte"
        ACCEPTEE = "acceptee", "Acceptée"
        MAINTENUE = "maintenue", "Maintenue"

    diagnostic = models.ForeignKey(Diagnostic, on_delete=models.PROTECT, related_name="contestations")
    eleve = models.ForeignKey(UTILISATEUR, on_delete=models.PROTECT, related_name="contestations")
    motif = models.TextField()
    reponses_contestees = models.JSONField(default=list)
    statut = models.CharField(max_length=10, choices=Statut.choices, default=Statut.OUVERTE)
    decide_par = models.ForeignKey(UTILISATEUR, null=True, blank=True, on_delete=models.SET_NULL, related_name="+")
    decide_le = models.DateTimeField(null=True, blank=True)


class Groupe(ModeleUUID):
    classe = models.ForeignKey("comptes.Classe", on_delete=models.CASCADE, related_name="groupes")
    pack = models.ForeignKey("contenus.Pack", on_delete=models.PROTECT)
    nom = models.CharField(max_length=80)
    competence_cible = models.ForeignKey("contenus.Competence", on_delete=models.PROTECT)
    membres = models.ManyToManyField(UTILISATEUR, through="GroupeMembre", related_name="groupes")


class GroupeMembre(models.Model):
    groupe = models.ForeignKey(Groupe, on_delete=models.CASCADE)
    eleve = models.ForeignKey(UTILISATEUR, on_delete=models.CASCADE)
    date_ajout = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["groupe", "eleve"], name="membre_unique")]


class Activite(ModeleUUID, Versionne):
    class Statut(models.TextChoices):
        PROPOSEE = "proposee", "Proposée"
        MODIFIEE = "modifiee", "Modifiée"
        VALIDEE = "validee", "Validée"

    groupe = models.ForeignKey(Groupe, on_delete=models.CASCADE, related_name="activites")
    exercice = models.ForeignKey("contenus.Exercice", null=True, blank=True, on_delete=models.SET_NULL)
    consigne = models.TextField()
    statut = models.CharField(max_length=10, choices=Statut.choices, default=Statut.PROPOSEE)
    modifiee_par = models.ForeignKey(UTILISATEUR, null=True, blank=True, on_delete=models.SET_NULL, related_name="+")
