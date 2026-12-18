"""Briques de modèles partagées par toutes les applications.

Responsable : Emmanuelcodeur. Ne contient AUCUNE table (modèles abstraits).
"""
import uuid

from django.db import models


class ModeleUUID(models.Model):
    """Clé primaire UUID : peut être créée sur l'appareil (hors ligne)."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    class Meta:
        abstract = True


class Versionne(models.Model):
    """Objet modifiable par plusieurs personnes (règle d'intégrité 2).

    Le serveur n'écrit que si la version reçue est celle de la base ;
    sinon il renvoie 409 avec les deux versions. Utiliser
    apps.communs.versions.enregistrer_si_version().
    """

    version = models.PositiveIntegerField(default=1)

    class Meta:
        abstract = True
