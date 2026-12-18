from django.apps import AppConfig


class SystemeConfig(AppConfig):
    """Paramètres, journal, sauvegardes. Responsable : Emmanuelcodeur (voir backend/partie-à-faire.md)."""

    default_auto_field = "django.db.models.BigAutoField"
    name = "apps.systeme"
    verbose_name = "Paramètres, journal, sauvegardes"
