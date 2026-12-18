"""Routes de l'API « Comptes, classes et rôles ». Responsable : Emmanuelcodeur.

Ce fichier est inclus sous /api/ par config/urls.py : seul Emmanuelcodeur le modifie.
Routes à écrire (spécification, section 9.7 du modèle de données) :
#   POST /api/auth/eleve/          PC2 connexion élève (matricule + mot de passe)
#   POST /api/auth/staff/          PC2 connexion enseignant / admin
#   POST /api/auth/activer/        PC3 activation d'un compte élève par code
#   POST /api/auth/deconnexion/
#   GET  /api/moi/                 utilisateur connecté (rôle, langue_ui)
#   GET  /api/classes/             T1, T2 : classes de l'enseignant connecté
#   GET/POST /api/admin/comptes/   A2
"""
from django.urls import path

from . import views, views_admin

app_name = "comptes"

urlpatterns = [
    path("auth/csrf/", views.csrf, name="csrf"),
    path("auth/eleve/", views.connexion_eleve, name="connexion_eleve"),
    path("auth/staff/", views.connexion_staff, name="connexion_staff"),
    path("auth/activer/", views.activer, name="activer"),
    path("auth/deconnexion/", views.deconnexion, name="deconnexion"),
    path("moi/", views.moi, name="moi"),
    path("classes/", views.mes_classes, name="mes_classes"),
    # Administration des comptes (A2)
    path("admin/classes/", views_admin.classes, name="admin_classes"),
    path("admin/comptes/", views_admin.comptes, name="admin_comptes"),
    path("admin/comptes/import/", views_admin.importer_classe, name="admin_import"),
    path("admin/comptes/<uuid:pk>/code/", views_admin.reinitialiser_code, name="admin_code"),
    path("admin/comptes/<uuid:pk>/desactiver/", views_admin.desactiver, name="admin_desactiver"),
    path("admin/comptes/<uuid:pk>/reactiver/", views_admin.reactiver, name="admin_reactiver"),
]
