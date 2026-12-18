"""Routes de l'API « Messagerie prof <-> élève modérée ». Responsable : JD.

Ce fichier est inclus sous /api/ par config/urls.py : seul JD le modifie.
Routes à écrire (spécification, section 9.7 du modèle de données) :
#   GET  /api/messages/?eleve=             fil d'une conversation (contrôle d'accès)
#   POST /api/messages/                    envoi : règles + IA locale ; 422 si refusé
"""
from django.urls import path  # noqa: F401

app_name = "messagerie"

urlpatterns = [
    # path("...", views.MaVue.as_view(), name="..."),
]
