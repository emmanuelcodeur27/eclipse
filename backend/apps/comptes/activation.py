"""Codes d'activation personnels (page PC3, créés par l'administrateur en A2).

Responsable : Emmanuelcodeur.
- Un code par compte, à usage unique, valable 7 jours (spécification, A2).
- Stocké haché (HMAC-SHA256 avec la clé secrète du serveur) : la base ne
  contient jamais le code en clair, mais on peut retrouver le compte.
- Tant qu'un compte attend son activation, il n'a pas de mot de passe utilisable.
"""
import hashlib
import hmac
import secrets
from datetime import timedelta

from django.conf import settings
from django.utils import timezone

# Sans les caractères qu'on confond sur un papier (O/0, I/1/L).
ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"
DUREE_VALIDITE = timedelta(days=7)


def normaliser(code):
    """« k7q2 px » et « K7Q2-PX » désignent le même code."""
    return "".join(ch for ch in str(code).upper() if ch.isalnum())


def hacher(code):
    return hmac.new(settings.SECRET_KEY.encode(), normaliser(code).encode(), hashlib.sha256).hexdigest()


def generer_code_activation(utilisateur, code=None):
    """Crée (ou remplace) le code du compte et le renvoie EN CLAIR, une seule fois,
    pour l'impression. `code` fixe n'est utilisé que pour la démo (charger_demo)."""
    if code is None:
        brut = "".join(secrets.choice(ALPHABET) for _ in range(6))
        code = f"{brut[:4]}-{brut[4:]}"
    utilisateur.code_activation_hash = hacher(code)
    utilisateur.code_expire_le = timezone.now() + DUREE_VALIDITE
    utilisateur.set_unusable_password()
    utilisateur.save(update_fields=["code_activation_hash", "code_expire_le", "password"])
    return code


def compte_pour_code(code):
    """Compte actif dont le code est valide et non expiré, sinon None."""
    if not normaliser(code):
        return None
    return (
        type_utilisateur()
        .objects.filter(code_activation_hash=hacher(code), code_expire_le__gt=timezone.now(), actif=True)
        .first()
    )


def type_utilisateur():
    from .models import Utilisateur

    return Utilisateur
