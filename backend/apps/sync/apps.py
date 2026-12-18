from django.apps import AppConfig


class SyncConfig(AppConfig):
    """Synchronisation hors ligne. Responsable : Sarah (voir backend/partie-à-faire.md)."""

    default_auto_field = "django.db.models.BigAutoField"
    name = "apps.sync"
    verbose_name = "Synchronisation hors ligne"
