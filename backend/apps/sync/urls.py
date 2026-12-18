"""Routes de l'API « Synchronisation hors ligne ». Responsable : Sarah.

Ce fichier est inclus sous /api/ par config/urls.py : seul Sarah le modifie.
Routes à écrire (spécification, section 9.7 du modèle de données) :
#   POST /api/sync/                        lot d'écritures (idempotent, 409 si conflit)
#   GET  /api/admin/sync/                  A1 (état de la synchro)
"""
from django.urls import path  # noqa: F401

app_name = "sync"

urlpatterns = [
    # path("...", views.MaVue.as_view(), name="..."),
]
