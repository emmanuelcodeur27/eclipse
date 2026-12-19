"""Gestion des comptes par l'administrateur (page A2). Responsable : Emmanuelcodeur.

Il n'y a pas d'inscription libre : l'administrateur crée les comptes (profs et
élèves). Chaque compte reçoit un code d'activation personnel, renvoyé en clair
une seule fois pour l'impression (voir activation.py). Aucune donnée
pédagogique n'apparaît ici. Chaque action est notée dans le journal d'audit.
"""
import re
import secrets
from datetime import date

from django.db import transaction
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response

from apps.communs.permissions import EstAdmin
from apps.systeme.journal import journaliser

from .activation import generer_code_activation
from .models import Affectation, Classe, Inscription, Utilisateur
from .serializers import CompteCreationSerializer, ImportClasseSerializer

IMPORT_MAX = 80
RE_EMAIL = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")
RE_MATRICULE = re.compile(r"^[A-Z0-9]{3,20}$")


def _statut(u):
    if not u.actif:
        return "desactive"
    if not u.has_usable_password():
        return "en_attente"
    return "actif"


def _classe_en_cours(u):
    i = next((i for i in u.inscriptions.all() if i.date_sortie is None), None)
    return i.classe if i else None


def _fiche(u, code=None):
    if u.role == Utilisateur.Role.ELEVE:
        classe = _classe_en_cours(u)
    else:  # prof : la classe qu'il a en charge (affectation en cours)
        aff = Affectation.objects.filter(enseignant=u, date_fin__isnull=True).select_related("classe").first()
        classe = aff.classe if aff else None
    fiche = {
        "id": str(u.id),
        "identifiant": u.identifiant,
        "nom_affichage": u.nom_affichage,
        "role": u.role,
        "statut": _statut(u),
        "code_expire_le": u.code_expire_le,
        "classe": classe.nom if classe else None,
        "serie": classe.serie if classe else None,
        "derniere_connexion": u.last_login,
    }
    if code:
        fiche["code_activation"] = code  # en clair, une seule fois, pour l'impression
    return fiche


def _inscrire(eleve, classe):
    Inscription.objects.create(classe=classe, eleve=eleve, date_entree=date.today())


@api_view(["GET", "POST"])
@permission_classes([EstAdmin])
def comptes(request):
    """GET : liste (profs, puis élèves par classe). POST : créer un compte (prof ou élève)."""
    if request.method == "GET":
        qs = (
            Utilisateur.objects.filter(role__in=[Utilisateur.Role.ENSEIGNANT, Utilisateur.Role.ELEVE])
            .prefetch_related("inscriptions__classe")
        )
        fiches = [_fiche(u) for u in qs]
        fiches.sort(key=lambda f: (f["role"] != "enseignant", f["classe"] or "", f["nom_affichage"]))
        return Response(fiches)

    s = CompteCreationSerializer(data=request.data)
    s.is_valid(raise_exception=True)
    d = s.validated_data
    with transaction.atomic():
        u = Utilisateur.objects.create_user(d["identifiant"], None, role=d["role"], nom_affichage=d["nom_affichage"])
        if d["role"] == Utilisateur.Role.ELEVE:
            _inscrire(u, d["classe"])
        if d["nouvelle_classe"]:
            erreur = _confier_nouvelle_classe(request.user, u, d["nouvelle_classe"])
            if erreur:
                transaction.set_rollback(True)
                return Response({"erreur": "pack_absent", "message": erreur}, status=status.HTTP_400_BAD_REQUEST)
        code = generer_code_activation(u)
        journaliser(request.user, "compte_cree", u, {"role": u.role})
    return Response(_fiche(u, code), status=status.HTTP_201_CREATED)


def _confier_nouvelle_classe(admin, prof, nom):
    """Crée la classe (série C, seule série du prototype) et y affecte le prof pour le pack
    de mathématiques le plus récent. Renvoie un message d'erreur, ou None."""
    from apps.contenus.models import Pack
    pack = Pack.objects.filter(matiere="Mathématiques", serie="C").order_by("-version").first()
    if pack is None:
        return "Aucun pack de mathématiques série C sur le serveur : importez-le d'abord."
    annee = Classe.objects.order_by("-annee_scolaire").values_list("annee_scolaire", flat=True).first() or "2026-2027"
    classe = Classe.objects.create(nom=nom, serie="C", annee_scolaire=annee,
                                   code_activation="CL-" + secrets.token_hex(4).upper())
    Affectation.objects.create(classe=classe, pack=pack, enseignant=prof, date_debut=date.today())
    journaliser(admin, "classe_creee", classe, {"nom": nom, "enseignant": prof.identifiant})
    return None


def _analyser_csv(texte):
    """Lignes « nom ; matricule » (séparateur ; ou ,). Renvoie (valides, erreurs)."""
    valides, erreurs, vus = [], [], set()
    for n, brut in enumerate(texte.splitlines(), start=1):
        ligne = brut.strip()
        if not ligne:
            continue
        morceaux = [m.strip() for m in re.split(r"[;,]", ligne)]
        if n == 1 and any("matricule" in m.lower() for m in morceaux):
            continue  # ligne d'en-tête
        if len(morceaux) != 2:
            erreurs.append({"ligne": n, "texte": brut, "motif": "Format attendu : nom ; matricule"})
            continue
        nom, matricule = morceaux[0], morceaux[1].upper()
        if len(nom) < 3:
            motif = "Nom trop court (3 caractères minimum)"
        elif not RE_MATRICULE.match(matricule):
            motif = "Matricule invalide (lettres et chiffres, 3 à 20 caractères)"
        elif matricule in vus:
            motif = "Matricule en double dans la liste"
        elif Utilisateur.objects.filter(identifiant=matricule).exists():
            motif = "Matricule déjà utilisé par un compte existant"
        else:
            motif = None
        if motif:
            erreurs.append({"ligne": n, "texte": brut, "motif": motif})
        else:
            vus.add(matricule)
            valides.append({"ligne": n, "nom": nom, "matricule": matricule})
    return valides, erreurs


@api_view(["POST"])
@permission_classes([EstAdmin])
def importer_classe(request):
    """POST /api/admin/comptes/import/ {classe_id, csv, confirmer}.

    confirmer = faux : aperçu (lignes valides et erreurs), rien n'est créé.
    confirmer = vrai : crée les comptes des lignes valides et renvoie leurs codes.
    """
    s = ImportClasseSerializer(data=request.data)
    s.is_valid(raise_exception=True)
    classe = s.validated_data["classe"]
    valides, erreurs = _analyser_csv(s.validated_data["csv"])
    if len(valides) > IMPORT_MAX:
        return Response({"erreur": "trop_de_lignes", "message": f"{IMPORT_MAX} élèves au maximum par import."},
                        status=status.HTTP_400_BAD_REQUEST)
    if not s.validated_data["confirmer"]:
        return Response({"classe": classe.nom, "valides": valides, "erreurs": erreurs})
    crees = []
    with transaction.atomic():
        for v in valides:
            u = Utilisateur.objects.create_user(v["matricule"], None, role=Utilisateur.Role.ELEVE, nom_affichage=v["nom"])
            _inscrire(u, classe)
            crees.append(_fiche(u, generer_code_activation(u)))
        journaliser(request.user, "import_classe", classe, {"comptes_crees": len(crees), "lignes_refusees": len(erreurs)})
    return Response({"classe": classe.nom, "crees": crees, "erreurs": erreurs}, status=status.HTTP_201_CREATED)


def _compte_gere(pk):
    """Seuls les comptes prof et élève sont gérés ici (pas les administrateurs)."""
    return get_object_or_404(Utilisateur, pk=pk, role__in=[Utilisateur.Role.ENSEIGNANT, Utilisateur.Role.ELEVE])


@api_view(["POST"])
@permission_classes([EstAdmin])
def reinitialiser_code(request, pk):
    """Nouveau code (papier perdu, code expiré, mot de passe oublié). L'ancien code
    et l'ancien mot de passe ne marchent plus : le compte repasse « en attente »."""
    u = _compte_gere(pk)
    code = generer_code_activation(u)
    journaliser(request.user, "code_reinitialise", u)
    return Response(_fiche(u, code))


@api_view(["POST"])
@permission_classes([EstAdmin])
def desactiver(request, pk):
    """Le compte ne peut plus se connecter. Rien n'est supprimé."""
    u = _compte_gere(pk)
    u.actif = False
    u.save(update_fields=["actif"])
    journaliser(request.user, "compte_desactive", u)
    return Response(_fiche(u))


@api_view(["POST"])
@permission_classes([EstAdmin])
def reactiver(request, pk):
    u = _compte_gere(pk)
    u.actif = True
    u.save(update_fields=["actif"])
    journaliser(request.user, "compte_reactive", u)
    return Response(_fiche(u))


def valider_identifiant(role, identifiant):
    """Prof : e-mail en minuscules. Élève : matricule en majuscules."""
    if role == Utilisateur.Role.ENSEIGNANT:
        ident = identifiant.strip().lower()
        if not RE_EMAIL.match(ident):
            raise ValueError("Adresse e-mail invalide.")
    else:
        ident = identifiant.strip().upper()
        if not RE_MATRICULE.match(ident):
            raise ValueError("Matricule invalide (lettres et chiffres, 3 à 20 caractères).")
    if Utilisateur.objects.filter(identifiant=ident).exists():
        raise ValueError("Cet identifiant est déjà utilisé.")
    return ident




@api_view(["GET"])
@permission_classes([EstAdmin])
def classes(request):
    """GET /api/admin/classes/ : toutes les classes (choix de la classe à la création
    d'un élève ou à l'import), avec leur effectif en cours."""
    return Response([
        {"id": str(c.id), "nom": c.nom, "serie": c.serie, "annee_scolaire": c.annee_scolaire,
         "effectif": c.inscriptions.filter(date_sortie__isnull=True).count()}
        for c in Classe.objects.order_by("serie", "nom")
    ])
