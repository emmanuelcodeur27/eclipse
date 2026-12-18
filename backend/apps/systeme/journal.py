"""Point d'entrée unique pour écrire dans le journal d'audit (utilisable par tous)."""
from .models import JournalAction


def journaliser(acteur, action, objet, details=None):
    """journaliser(request.user, "contestation_acceptee", contestation, {"motif": ...})"""
    return JournalAction.objects.create(
        acteur=acteur if getattr(acteur, "is_authenticated", False) else None,
        action=action,
        objet_type=type(objet).__name__,
        objet_id=str(objet.pk),
        details=details or {},
    )
