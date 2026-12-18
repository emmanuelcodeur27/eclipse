from django.apps import AppConfig


class MoteurConfig(AppConfig):
    """Moteur pédagogique (sans IA). Responsable : Raphaël (voir backend/partie-à-faire.md)."""

    default_auto_field = "django.db.models.BigAutoField"
    name = "apps.moteur"
    verbose_name = "Moteur pédagogique (sans IA)"
