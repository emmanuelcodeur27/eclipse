"""Simulations et correctifs d'équité (diagramme 3). Responsable : JD."""
from django.conf import settings
from django.db import models

from apps.communs.models import ModeleUUID


class SimulationRun(ModeleUUID):
    """Résultat du simulateur (R1, R2). Toujours étiqueté « Simulé » (règle 9)."""

    ETIQUETTE = "Simulé"

    hypothese = models.TextField()
    seuil_x = models.FloatField(null=True, blank=True)
    graine_aleatoire = models.BigIntegerField()
    parametres = models.JSONField(default=dict)
    resultats = models.JSONField(default=dict)
    etiquette = models.CharField(max_length=10, default=ETIQUETTE, editable=False)
    lance_par = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL)
    cree_le = models.DateTimeField(auto_now_add=True)

    def save(self, *args, **kwargs):
        self.etiquette = self.ETIQUETTE  # jamais « Réel »
        super().save(*args, **kwargs)


class CorrectifEquite(ModeleUUID):
    """Mesure corrective appliquée depuis R2 (règle 12). Désactivable (actif = faux)."""

    class Mesure(models.TextChoices):
        AJUSTEMENT_PARAMETRES = "ajustement_parametres", "Ajustement des paramètres"
        REVISION_CONTENU = "revision_contenu", "Révision du contenu"
        GROUPE_DE_SOUTIEN = "groupe_de_soutien", "Groupe de soutien"

    pack = models.ForeignKey("contenus.Pack", on_delete=models.PROTECT)
    competence = models.ForeignKey("contenus.Competence", null=True, blank=True, on_delete=models.PROTECT)
    simulation = models.ForeignKey(SimulationRun, null=True, blank=True, on_delete=models.SET_NULL)
    mesure = models.CharField(max_length=22, choices=Mesure.choices)
    parametres = models.JSONField(default=dict)
    ecart_avant = models.FloatField()
    ecart_apres = models.FloatField(null=True, blank=True)
    actif = models.BooleanField(default=True)
    applique_par = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)
    applique_le = models.DateTimeField(auto_now_add=True)
