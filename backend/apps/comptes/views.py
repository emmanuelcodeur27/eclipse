"""Connexion, déconnexion, utilisateur connecté (page PC2). Responsable : Emmanuelcodeur.

Le mot de passe est vérifié par Django (hachage Argon2), jamais dans le navigateur.
La session est gardée dans un cookie (SessionAuthentication de DRF).
"""
from django.contrib.auth import authenticate, login, logout
from django.middleware.csrf import get_token
from django.views.decorators.csrf import ensure_csrf_cookie
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

from apps.communs.permissions import EstEnseignant

from .models import Affectation, Utilisateur
from .serializers import (
    ClasseProfSerializer,
    ConnexionEleveSerializer,
    ConnexionStaffSerializer,
    UtilisateurSerializer,
)

MSG_ELEVE = "Matricule ou mot de passe incorrect."
MSG_STAFF = "Identifiant ou mot de passe incorrect."


def _connecter(request, identifiant, password, roles, message):
    """Mot de passe ET rôle vérifiés. Même message pour tout échec :
    on ne révèle pas si un compte existe."""
    u = authenticate(request, username=identifiant, password=password)
    if u is None or u.role not in roles:
        return Response({"erreur": "connexion_refusee", "message": message}, status=status.HTTP_400_BAD_REQUEST)
    login(request, u)
    return Response(UtilisateurSerializer(u).data)


@api_view(["GET"])
@permission_classes([AllowAny])
@ensure_csrf_cookie
def csrf(request):
    """GET /api/auth/csrf/ : pose le cookie csrftoken (à renvoyer dans l'en-tête X-CSRFToken)."""
    return Response({"csrftoken": get_token(request)})


@api_view(["POST"])
@permission_classes([AllowAny])
def connexion_eleve(request):
    """POST /api/auth/eleve/ {matricule, password}"""
    s = ConnexionEleveSerializer(data=request.data)
    s.is_valid(raise_exception=True)
    return _connecter(request, s.validated_data["matricule"], s.validated_data["password"],
                      {Utilisateur.Role.ELEVE}, MSG_ELEVE)


@api_view(["POST"])
@permission_classes([AllowAny])
def connexion_staff(request):
    """POST /api/auth/staff/ {identifiant, password} : professeur (e-mail) ou admin."""
    s = ConnexionStaffSerializer(data=request.data)
    s.is_valid(raise_exception=True)
    return _connecter(request, s.validated_data["identifiant"], s.validated_data["password"],
                      {Utilisateur.Role.ENSEIGNANT, Utilisateur.Role.ADMIN}, MSG_STAFF)


@api_view(["POST"])
@permission_classes([AllowAny])
def deconnexion(request):
    """POST /api/auth/deconnexion/ : ferme la session (poste partagé)."""
    logout(request)
    return Response(status=status.HTTP_204_NO_CONTENT)


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def moi(request):
    """GET /api/moi/ : utilisateur connecté (rôle, langue de l'interface)."""
    return Response(UtilisateurSerializer(request.user).data)


@api_view(["GET"])
@permission_classes([EstEnseignant])
def mes_classes(request):
    """GET /api/classes/ : classes du professeur connecté (règle 4 : il ne voit que les siennes).

    Une classe apparaît si le prof y a une Affectation en cours (sans date de fin).
    effectif = élèves inscrits en ce moment (inscription sans date de sortie).
    """
    affectations = (
        Affectation.objects.filter(enseignant=request.user, date_fin__isnull=True)
        .select_related("classe", "pack")
        .order_by("classe__nom", "pack__matiere")
    )
    classes = {}
    for a in affectations:
        c = classes.setdefault(a.classe_id, {
            "id": a.classe.id,
            "nom": a.classe.nom,
            "serie": a.classe.serie,
            "annee_scolaire": a.classe.annee_scolaire,
            "effectif": a.classe.inscriptions.filter(date_sortie__isnull=True).count(),
            "matieres": [],
        })
        if a.pack.matiere not in c["matieres"]:
            c["matieres"].append(a.pack.matiere)
    return Response(ClasseProfSerializer(list(classes.values()), many=True).data)
