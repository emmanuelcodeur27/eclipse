"""Écriture conditionnelle par numéro de version (erreur 409 sinon).

Exemple dans une vue :

    activite = enregistrer_si_version(
        Activite, pk=activite_id, version_client=data["version"],
        champs={"consigne": data["consigne"]},
    )
"""
from django.db.models import F

from .exceptions import ConflitVersion


def enregistrer_si_version(modele, pk, version_client, champs):
    """Met à jour `champs` seulement si la version en base vaut `version_client`.

    Renvoie l'objet à jour (version + 1). Lève ConflitVersion (409) sinon.
    """
    nb = modele.objects.filter(pk=pk, version=version_client).update(
        version=F("version") + 1, **champs
    )
    objet = modele.objects.get(pk=pk)
    if nb == 0:
        raise ConflitVersion(version_serveur=objet.version, version_client=version_client)
    return objet
