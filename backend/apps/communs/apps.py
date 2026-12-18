from django.apps import AppConfig


class CommunsConfig(AppConfig):
    """Communs (outils partagés). Responsable : Emmanuelcodeur (voir backend/partie-à-faire.md)."""

    default_auto_field = "django.db.models.BigAutoField"
    name = "apps.communs"
    verbose_name = "Communs (outils partagés)"
