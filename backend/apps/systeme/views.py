"""Administration technique (page A1) : paramètres pédagogiques, sauvegarde, export.

Responsable : Emmanuelcodeur. Les blocs Synchronisation (Sarah) et Modèle d'IA (JD)
de la même page sont dans leurs applications. Réservé à l'administrateur.
La restauration est reportée après le MVP (elle écrase la base).
"""
import csv
import io
import json
from datetime import datetime

from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.management import call_command
from django.http import HttpResponse
from django.utils import timezone
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.negotiation import DefaultContentNegotiation
from rest_framework.views import APIView
from rest_framework.response import Response

from apps.communs.permissions import EstAdmin
from apps.comptes.models import Classe, Inscription, Utilisateur

from .journal import journaliser
from .models import ParametreSysteme, Sauvegarde
from .parametres import PARAMETRES, valeur

# Exclus de la sauvegarde : tables techniques recréées par Django.
EXCLUS_SAUVEGARDE = ["contenttypes", "auth.permission", "sessions", "admin.logentry", "django_apscheduler"]


def _liste_parametres():
    return [
        {"cle": cle, "type": type_, "valeur": valeur(cle), "defaut": defaut, "min": mini, "max": maxi, "libelle": libelle}
        for cle, (type_, defaut, mini, maxi, libelle) in PARAMETRES.items()
    ]


@api_view(["GET", "PUT"])
@permission_classes([EstAdmin])
def parametres(request):
    """GET : paramètres et valeurs. PUT {cle: valeur, ...} : modifie, vérifie le type et les bornes, journalise."""
    if request.method == "GET":
        return Response(_liste_parametres())

    donnees = request.data if isinstance(request.data, dict) else {}
    erreurs = {}
    for cle, v in donnees.items():
        if cle not in PARAMETRES:
            erreurs[cle] = "Paramètre inconnu."
            continue
        type_, _defaut, mini, maxi, _lib = PARAMETRES[cle]
        p = ParametreSysteme(cle=cle, type=type_, valeur=v)
        try:
            p.clean()  # « 24h » refusé, 24 accepté
        except ValidationError:
            erreurs[cle] = "La valeur doit être un nombre entier."
            continue
        if not mini <= v <= maxi:
            erreurs[cle] = f"La valeur doit être comprise entre {mini} et {maxi}."
    if erreurs or not donnees:
        return Response(erreurs or {"erreur": "Aucun paramètre envoyé."}, status=status.HTTP_400_BAD_REQUEST)
    for cle, v in donnees.items():
        ancien = valeur(cle)
        ParametreSysteme.objects.update_or_create(
            cle=cle, defaults={"type": PARAMETRES[cle][0], "valeur": v, "modifie_par": request.user}
        )
        journaliser(request.user, "parametre_modifie", ParametreSysteme(cle=cle), {"ancien": ancien, "nouveau": v})
    return Response(_liste_parametres())


def _fiche_sauvegarde(s):
    return {"id": s.id, "cree_le": s.cree_le, "taille": s.taille, "verifiee": s.verifiee, "format": s.format,
            "fichier": s.chemin.rsplit("/", 1)[-1].rsplit("\\", 1)[-1]}


@api_view(["GET", "POST"])
@permission_classes([EstAdmin])
def sauvegardes(request):
    """GET : liste des sauvegardes. POST : nouvelle sauvegarde JSON (format ouvert), puis relue pour vérification."""
    if request.method == "GET":
        return Response([_fiche_sauvegarde(s) for s in Sauvegarde.objects.order_by("-cree_le")])

    dossier = settings.SAUVEGARDES_DIR
    dossier.mkdir(parents=True, exist_ok=True)
    chemin = dossier / f"sauvegarde-{timezone.now():%Y%m%d-%H%M%S-%f}.json"
    with open(chemin, "w", encoding="utf-8") as f:
        call_command("dumpdata", exclude=EXCLUS_SAUVEGARDE, indent=1, stdout=f)
    try:  # vérification : le fichier se relit et contient des objets
        with open(chemin, encoding="utf-8") as f:
            nb_objets = len(json.load(f))
        verifiee = True
    except (OSError, ValueError):
        nb_objets, verifiee = 0, False
    s = Sauvegarde.objects.create(taille=chemin.stat().st_size, verifiee=verifiee, chemin=str(chemin),
                                  format=Sauvegarde.Format.JSON)
    journaliser(request.user, "sauvegarde_creee", s, {"objets": nb_objets, "verifiee": verifiee})
    return Response({**_fiche_sauvegarde(s), "objets": nb_objets}, status=status.HTTP_201_CREATED)


def _comptes_sans_secret():
    """Comptes prof et élève, sans mot de passe ni code d'activation."""
    lignes = []
    for u in Utilisateur.objects.filter(role__in=["enseignant", "eleve"]).prefetch_related("inscriptions__classe"):
        i = next((i for i in u.inscriptions.all() if i.date_sortie is None), None)
        lignes.append({
            "identifiant": u.identifiant, "nom_affichage": u.nom_affichage, "role": u.role,
            "statut": "desactive" if not u.actif else ("en_attente" if not u.has_usable_password() else "actif"),
            "classe": i.classe.nom if i else "", "serie": i.classe.serie if i else "", "langue_ui": u.langue_ui,
        })
    return sorted(lignes, key=lambda x: (x["role"] != "enseignant", x["classe"], x["nom_affichage"]))


class _FormatLibre(DefaultContentNegotiation):
    """DRF lit ?format= pour choisir son rendu : ici ce paramètre est le nôtre."""

    def select_renderer(self, request, renderers, format_suffix=None):
        return renderers[0], renderers[0].media_type


class Export(APIView):
    """GET /api/admin/export/?format=json|csv. JSON : comptes, classes, inscriptions,
    paramètres (sans aucun secret). CSV : liste des comptes."""

    permission_classes = [EstAdmin]
    content_negotiation_class = _FormatLibre

    def get(self, request):
        return _exporter(request)


def _exporter(request):
    fmt = request.query_params.get("format", "json")
    horodatage = datetime.now().strftime("%Y%m%d-%H%M")
    if fmt == "csv":
        sortie = io.StringIO()
        champs = ["identifiant", "nom_affichage", "role", "statut", "classe", "serie", "langue_ui"]
        w = csv.DictWriter(sortie, fieldnames=champs, delimiter=";")
        w.writeheader()
        w.writerows(_comptes_sans_secret())
        rep = HttpResponse("\ufeff" + sortie.getvalue(), content_type="text/csv; charset=utf-8")  # BOM : accents dans Excel
        rep["Content-Disposition"] = f'attachment; filename="comptes-{horodatage}.csv"'
    elif fmt == "json":
        donnees = {
            "exporte_le": timezone.now().isoformat(),
            "donnees": "simulées",
            "comptes": _comptes_sans_secret(),
            "classes": list(Classe.objects.values("id", "nom", "serie", "annee_scolaire")),
            "inscriptions": list(Inscription.objects.values("classe__nom", "eleve__identifiant", "date_entree", "date_sortie")),
            "parametres": _liste_parametres(),
        }
        rep = HttpResponse(json.dumps(donnees, ensure_ascii=False, indent=1, default=str),
                           content_type="application/json; charset=utf-8")
        rep["Content-Disposition"] = f'attachment; filename="export-{horodatage}.json"'
    else:
        return Response({"erreur": "Format inconnu : json ou csv."}, status=status.HTTP_400_BAD_REQUEST)
    journaliser(request.user, "export", request.user, {"format": fmt})
    return rep
