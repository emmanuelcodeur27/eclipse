"""Routes de l'API « Fournisseurs d'IA ». Responsable : JD.

Ce fichier est inclus sous /api/ par config/urls.py : seul JD le modifie.
#   GET/PUT /api/admin/ia/                 A1 (choix du moteur : externe, local, aucun)
#   POST /api/admin/ia/tester/             A1 (test de santé)
#   POST /api/contenus/generer/            T8 (l'IA propose un exercice, vérifié par calcul)
#   POST /api/explication/<competence>/reformuler/   E5 (reformulation IA, règle 3b)
"""
from django.urls import path

from . import views

app_name = "ia"

urlpatterns = [
    path("admin/ia/", views.admin_ia, name="admin_ia"),
    path("admin/ia/tester/", views.admin_ia_tester, name="admin_ia_tester"),
    path("contenus/generer/", views.generer_exercice, name="generer_exercice"),
    path("explication/<str:code>/reformuler/", views.reformuler, name="reformuler"),
]
