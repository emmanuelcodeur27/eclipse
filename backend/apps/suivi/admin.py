from django.contrib import admin

from . import models

admin.site.register(models.Seance)
admin.site.register(models.Reponse)
admin.site.register(models.Maitrise)
admin.site.register(models.Diagnostic)
admin.site.register(models.Recommandation)
admin.site.register(models.RecommandationExercice)
admin.site.register(models.Contestation)
admin.site.register(models.Groupe)
admin.site.register(models.GroupeMembre)
admin.site.register(models.Activite)
