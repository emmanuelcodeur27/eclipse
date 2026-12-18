"""Routes de l'API « Packs, compétences, exercices ». Responsable : Raphaël.

Ce fichier est inclus sous /api/ par config/urls.py : seul Raphaël le modifie.
Routes à écrire (spécification, section 9.7 du modèle de données) :
#   GET  /api/packs/?serie=                E1
#   GET  /api/explication/<competence>/?langue=   E5 (contenu validé ; la reformulation IA passe par apps.ia)
#   GET  /api/exercices/?competence=       E6 (exercices validés)
#   GET  /api/contenus/?statut=            T8, T9
#   POST /api/contenus/<id>/decision/      T8 (valider / rejeter, avec version)
#   GET  /api/admin/packs/                 A3
"""
from django.urls import path

from . import views

app_name = "contenus"

urlpatterns = [
    path("packs/", views.packs, name="packs"),
    path("explication/<str:code>/", views.explication, name="explication"),
    path("exercices/", views.exercices, name="exercices"),
    path("contenus/", views.contenus, name="contenus"),
    path("contenus/<uuid:pk>/decision/", views.decision_contenu, name="decision_contenu"),
    path("admin/packs/", views.admin_packs, name="admin_packs"),
]
