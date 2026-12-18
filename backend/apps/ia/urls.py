"""Routes de l'API « Fournisseurs d'IA ». Responsable : JD.

Ce fichier est inclus sous /api/ par config/urls.py : seul JD le modifie.
Routes à écrire (spécification, section 9.7 du modèle de données) :
#   PUT  /api/admin/ia/                    A1 (choix du moteur : externe, local, aucun)
#   POST /api/admin/ia/tester/             A1 (test de santé)
#   POST /api/explication/<competence>/reformuler/   E5 (reformulation IA + verifier_sources)
"""
from django.urls import path  # noqa: F401

app_name = "ia"

urlpatterns = [
    # path("...", views.MaVue.as_view(), name="..."),
]
