from django.contrib import admin

from . import models

admin.site.register(models.Pack)
admin.site.register(models.Competence)
admin.site.register(models.Prerequis)
admin.site.register(models.Exercice)
admin.site.register(models.ContenuTexte)
