"""Routes de l'API « Suivi, diagnostics et recommandations ». Responsable : Sarah.

Ce fichier est inclus sous /api/ par config/urls.py : seul Sarah le modifie.
Routes à écrire (spécification, section 9.7 du modèle de données) :
#   GET  /api/eleve/diagnostic/            E3
#   GET  /api/eleve/parcours/              E4
#   POST /api/contestation/                E3
#   GET  /api/classe/<id>/maitrises/       T2
#   GET  /api/eleve/<id>/                  T3 (statistiques ; 403 si l'élève n'est pas dans une classe du prof)
#   GET  /api/recommandations/             T4
#   POST /api/recommandations/<id>/decision/   T4 (avec version, 409 si conflit)
#   GET  /api/signaux/                     T5
#   GET/PUT /api/activites/<id>/           T6, T7 (avec version, 409 si conflit)
"""
from django.urls import path  # noqa: F401

from . import views

app_name = "suivi"

urlpatterns = [
    path("reponses/", views.repondre, name="repondre"),
    path("progression/", views.progression, name="progression"),
    path("classes/<uuid:pk>/maitrises/", views.maitrises_classe, name="maitrises_classe"),
]
