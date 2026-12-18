from django.apps import AppConfig


class SuiviConfig(AppConfig):
    """Suivi, diagnostics et recommandations. Responsable : Sarah (voir backend/partie-à-faire.md)."""

    default_auto_field = "django.db.models.BigAutoField"
    name = "apps.suivi"
    verbose_name = "Suivi, diagnostics et recommandations"
