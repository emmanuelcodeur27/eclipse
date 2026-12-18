"""Erreurs communes de l'API."""
from rest_framework import status
from rest_framework.exceptions import APIException
from rest_framework.views import exception_handler


class ConflitVersion(APIException):
    """409 : la version envoyée n'est plus celle de la base (séquence 4)."""

    status_code = status.HTTP_409_CONFLICT
    default_code = "conflit_version"
    default_detail = "Cet élément a été modifié par quelqu'un d'autre."

    def __init__(self, version_serveur, version_client, detail=None):
        super().__init__(detail)
        self.version_serveur = version_serveur
        self.version_client = version_client


def gestionnaire_exceptions(exc, context):
    reponse = exception_handler(exc, context)
    if reponse is not None and isinstance(exc, ConflitVersion):
        reponse.data = {
            "erreur": "conflit_version",
            "message": str(exc.detail),
            "version_serveur": exc.version_serveur,
            "version_client": exc.version_client,
        }
    return reponse
