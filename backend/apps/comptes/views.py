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
from apps.systeme.journal import journaliser

from .activation import compte_pour_code

from .models import Affectation, Utilisateur
from .serializers import (
    ActivationSerializer,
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


MSG_CODE = "Code invalide ou expiré. Vérifiez-le avec votre professeur ou l'administrateur."


@api_view(["POST"])
@permission_classes([AllowAny])
def activer(request):
    """POST /api/auth/activer/ {code, password, confirm, langue} (page PC3).

    Code inconnu, expiré ou déjà utilisé : un seul message. Sinon le mot de
    passe est enregistré, le code effacé (usage unique), la langue retenue et
    l'activation journalisée. Aucune session n'est ouverte : la personne revient
    à l'accueil puis se connecte (PC2) avec le mot de passe qu'elle vient de
    choisir (décision d'équipe du 18/12, écart volontaire avec la spec PC3).
    """
    s = ActivationSerializer(data=request.data)
    s.is_valid(raise_exception=True)
    u = compte_pour_code(s.validated_data["code"])
    if u is None:
        return Response({"erreur": "code_invalide", "message": MSG_CODE}, status=status.HTTP_400_BAD_REQUEST)
    u.set_password(s.validated_data["password"])
    u.code_activation_hash = None
    u.code_expire_le = None
    u.langue_ui = s.validated_data["langue"]
    u.save(update_fields=["password", "code_activation_hash", "code_expire_le", "langue_ui"])
    journaliser(u, "activation_compte", u, {"langue": u.langue_ui})
    return Response(UtilisateurSerializer(u).data)
