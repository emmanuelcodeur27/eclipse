"""Permissions par rôle (Utilisateur.role : eleve, enseignant, admin)."""
from rest_framework.permissions import BasePermission


class _Role(BasePermission):
    role = None

    def has_permission(self, request, view):
        u = request.user
        return bool(u and u.is_authenticated and u.actif and u.role == self.role)


class EstEleve(_Role):
    role = "eleve"


class EstEnseignant(_Role):
    role = "enseignant"


class EstAdmin(_Role):
    role = "admin"
