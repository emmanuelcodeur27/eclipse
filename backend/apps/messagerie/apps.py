from django.apps import AppConfig


class MessagerieConfig(AppConfig):
    """Messagerie prof <-> élève modérée. Responsable : JD (voir backend/partie-à-faire.md)."""

    default_auto_field = "django.db.models.BigAutoField"
    name = "apps.messagerie"
    verbose_name = "Messagerie prof <-> élève modérée"
