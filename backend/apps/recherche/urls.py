"""Routes de l'API « Simulation, coûts et équité ». Responsable : JD.

Ce fichier est inclus sous /api/ par config/urls.py : seul JD le modifie.
Routes à écrire (spécification, section 9.7 du modèle de données) :
#   GET  /api/resultats/cohorte/           R1
#   GET  /api/resultats/equite/            R2
#   POST /api/admin/correctifs/            R2 (appliquer / désactiver un correctif)
"""
from django.urls import path  # noqa: F401

app_name = "recherche"

urlpatterns = [
    # path("...", views.MaVue.as_view(), name="..."),
]
