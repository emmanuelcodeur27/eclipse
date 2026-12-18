"""Routes de l'API « Messagerie prof <-> élève modérée ». Responsable : JD.

Ce fichier est inclus sous /api/ par config/urls.py : seul JD le modifie.
#   GET  /api/messages/conversations/      liste des conversations possibles
#   GET  /api/messages/?eleve= | ?prof=    fil d'une conversation (contrôle d'accès)
#   POST /api/messages/                    envoi : règles + IA locale ; 422 si refusé
"""
from django.urls import path

from . import views

app_name = "messagerie"

urlpatterns = [
    path("messages/", views.messages, name="messages"),
    path("messages/conversations/", views.conversations, name="conversations"),
]
