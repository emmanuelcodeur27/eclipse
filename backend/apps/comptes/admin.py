from django.contrib import admin

from . import models

admin.site.register(models.Utilisateur)
admin.site.register(models.Classe)
admin.site.register(models.Inscription)
admin.site.register(models.Affectation)
