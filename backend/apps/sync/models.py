"""Journal de synchronisation (diagramme 3). Responsable : Sarah."""
from django.conf import settings
from django.db import models


class JournalSynchro(models.Model):
    """Une ligne par écriture reçue. Statut écrit dans la même transaction que l'écriture."""

    class Statut(models.TextChoices):
        APPLIQUE = "applique", "Appliqué"
        DOUBLON = "doublon", "Doublon (ignoré)"
        CONFLIT = "conflit", "Conflit (409)"
        REJETE = "rejete", "Rejeté"

    id_ecriture = models.UUIDField(primary_key=True)  # créé sur l'appareil
    appareil_id = models.CharField(max_length=64)
    utilisateur = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)
    objet_type = models.CharField(max_length=40)
    objet_id = models.CharField(max_length=64)
    version_client = models.PositiveIntegerField(null=True, blank=True)
    statut = models.CharField(max_length=8, choices=Statut.choices)
    recu_le = models.DateTimeField(auto_now_add=True)
