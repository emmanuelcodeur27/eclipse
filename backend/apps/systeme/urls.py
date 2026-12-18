"""Routes de l'API « Paramètres, journal, sauvegardes ». Responsable : Emmanuelcodeur.

Ce fichier est inclus sous /api/ par config/urls.py : seul Emmanuelcodeur le modifie.
Routes à écrire (spécification, section 9.7 du modèle de données) :
#   GET/PUT /api/admin/parametres/         A1
#   POST /api/admin/sauvegarde/            A1
#   POST /api/admin/restauration/          A1
"""
from django.urls import path

from . import views

app_name = "systeme"

urlpatterns = [
    path("admin/parametres/", views.parametres, name="admin_parametres"),
    path("admin/sauvegardes/", views.sauvegardes, name="admin_sauvegardes"),
    path("admin/export/", views.Export.as_view(), name="admin_export"),
]
