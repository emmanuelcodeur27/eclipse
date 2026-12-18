"""Routes principales. Responsable : Emmanuelcodeur.

Chaque application a déjà son fichier urls.py, inclus ci-dessous sous /api/.
Pour ajouter une route, modifiez uniquement le urls.py de VOTRE application :
ce fichier-ci n'a pas besoin de changer, ce qui évite les conflits Git.
"""
from django.contrib import admin
from django.urls import include, path

from apps.communs.views import sante

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/sante/", sante, name="sante"),
    path("api/", include("apps.comptes.urls")),
    path("api/", include("apps.systeme.urls")),
    path("api/", include("apps.contenus.urls")),
    path("api/", include("apps.suivi.urls")),
    path("api/", include("apps.sync.urls")),
    path("api/", include("apps.ia.urls")),
    path("api/", include("apps.messagerie.urls")),
    path("api/", include("apps.recherche.urls")),
]
