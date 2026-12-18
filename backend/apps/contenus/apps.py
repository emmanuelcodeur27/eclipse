from django.apps import AppConfig


class ContenusConfig(AppConfig):
    """Packs, compétences, exercices. Responsable : Raphaël (voir backend/partie-à-faire.md)."""

    default_auto_field = "django.db.models.BigAutoField"
    name = "apps.contenus"
    verbose_name = "Packs, compétences, exercices"
