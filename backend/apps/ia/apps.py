from django.apps import AppConfig


class IaConfig(AppConfig):
    """Fournisseurs d'IA. Responsable : JD (voir backend/partie-à-faire.md)."""

    default_auto_field = "django.db.models.BigAutoField"
    name = "apps.ia"
    verbose_name = "Fournisseurs d'IA"
