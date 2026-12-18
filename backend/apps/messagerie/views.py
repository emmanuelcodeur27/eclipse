"""Messagerie prof <-> élève, modérée AVANT envoi. Responsable : JD (fait par Emmanuelcodeur).

- GET  /api/messages/conversations/   prof : ses élèves ; élève : ses professeurs
- GET  /api/messages/?eleve=<matricule> (prof) ou ?prof=<email> (élève) : un fil
- POST /api/messages/ {eleve | prof, texte}

Vérification d'un message, dans l'ordre :
1. contrôle d'accès : le prof enseigne (affectation en cours) dans la classe où
   l'élève est inscrit ; sinon 403 ;
2. règles (portage de moderation.js) : refus immédiat, sans IA ;
3. classement par le modèle d'IA actif (catégorie + confiance) ; seul le TEXTE du
   message est envoyé, jamais le nom ni l'identifiant de l'élève ;
4. IA indisponible -> règles seules, message marqué « à relire ».
Refus = 422 {categorie, message} ; une ligne dans MessageRefuse (sans le texte),
rien dans Message : le destinataire ne reçoit rien.
Un élève qui rapporte ce qu'il a subi n'est jamais bloqué (drapeau « aide »).
"""
from django.conf import settings
from django.db.models import Q
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.comptes.models import Affectation, Utilisateur
from apps.ia import service
from apps.ia.fournisseurs.base import IAIndisponible

from .models import Message, MessageRefuse
from .regles import SCOLAIRE, analyser, normaliser, texte_refus

SEUIL_IA = 0.7  # en dessous, l'avis de l'IA ne suffit pas à bloquer
SIGNALABLES = {"menace", "insulte", "personnel"}
# Catégories que les règles traitent déjà de façon fiable : l'IA seule ne bloque pas
# un message clairement scolaire pour elles (vu le 18/12 : qwen2.5 a classé
# « les coordonnées du vecteur AB » en « coordonnees »).
CONTEXTUELLES = {"coordonnees", "horssujet", "rendezvous"}


def _role(u):
    return "prof" if u.role == "enseignant" else "eleve" if u.role == "eleve" else None


def _lies(prof, eleve):
    """Règle 4 : le prof enseigne en ce moment dans la classe où l'élève est inscrit."""
    return Affectation.objects.filter(
        enseignant=prof, date_fin__isnull=True,
        classe__inscriptions__eleve=eleve, classe__inscriptions__date_sortie__isnull=True).exists()


def _interlocuteur(request, identifiant):
    """(prof, eleve) si la conversation est autorisée, sinon None."""
    moi = request.user
    if _role(moi) == "prof":
        autre = Utilisateur.objects.filter(identifiant=identifiant, role="eleve").first()
        prof, eleve = moi, autre
    elif _role(moi) == "eleve":
        autre = Utilisateur.objects.filter(identifiant=identifiant, role="enseignant").first()
        prof, eleve = autre, moi
    else:
        return None
    if autre is None or not _lies(prof, eleve):
        return None
    return prof, eleve


def _fiche(m):
    return {"id": str(m.id), "auteur": m.auteur, "texte": m.texte, "date": m.date.isoformat(), "lu": m.lu, "drapeau": m.drapeau}


def _refus_acces():
    return Response({"erreur": "acces_refuse",
                     "message": "Conversation impossible : cet élève et ce professeur ne sont pas dans la même classe."},
                    status=status.HTTP_403_FORBIDDEN)


def moderer(texte, role):
    """Renvoie {"ok", "drapeau", "moteur", "categorie", "message"}."""
    r = analyser(texte, role)
    if not r["ok"]:
        return {**r, "moteur": "regles"}
    drapeau = r["drapeau"]
    try:
        avis, modele = service.appeler("classer_message", texte.strip(), delai=settings.IA["DELAI_MODERATION"])
    except IAIndisponible:
        # IA indisponible : règles seules, jamais d'envoi silencieux -> à relire.
        return {"ok": True, "drapeau": drapeau or Message.Drapeau.A_RELIRE, "moteur": "regles"}
    cat, confiance = avis["categorie"], avis["confiance"]
    if cat == "aide":
        return {"ok": True, "drapeau": Message.Drapeau.AIDE, "moteur": "regles+ia", "modele": modele}
    # Un élève qui rapporte ce qu'il subit (drapeau aide des règles) n'est pas bloqué pour ces catégories.
    protege = (drapeau == "aide" and cat in SIGNALABLES) or (
        cat in CONTEXTUELLES and SCOLAIRE.search(normaliser(texte)) is not None)
    if cat and confiance >= SEUIL_IA and not protege:
        return {"ok": False, "categorie": cat, "message": texte_refus(cat, role), "moteur": "ia", "modele": modele}
    return {"ok": True, "drapeau": drapeau, "moteur": "regles+ia", "modele": modele}


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def conversations(request):
    """Les personnes avec qui on peut écrire, avec le dernier message et les non-lus."""
    moi, role = request.user, _role(request.user)
    if role == "prof":
        lignes = (Affectation.objects.filter(enseignant=moi, date_fin__isnull=True)
                  .values_list("classe__inscriptions__eleve", "classe__nom", "classe__inscriptions__date_sortie"))
        ids = {e: c for e, c, sortie in lignes if e and sortie is None}
        autres = [(u, ids[u.id]) for u in Utilisateur.objects.filter(id__in=ids).order_by("nom_affichage")]
        filtre = lambda u: Q(enseignant=moi, eleve=u)  # noqa: E731
        recu = Message.Auteur.ELEVE
    elif role == "eleve":
        profs = (Affectation.objects.filter(date_fin__isnull=True, classe__inscriptions__eleve=moi,
                                            classe__inscriptions__date_sortie__isnull=True)
                 .values_list("enseignant", "classe__nom"))
        ids = dict(profs)
        autres = [(u, ids[u.id]) for u in Utilisateur.objects.filter(id__in=ids).order_by("nom_affichage")]
        filtre = lambda u: Q(enseignant=u, eleve=moi)  # noqa: E731
        recu = Message.Auteur.PROF
    else:
        return Response([], status=status.HTTP_200_OK)
    sortie = []
    for u, classe in autres:
        msgs = Message.objects.filter(filtre(u))
        dernier = msgs.order_by("-date").first()
        sortie.append({"identifiant": u.identifiant, "nom": u.nom_affichage, "classe": classe,
                       "non_lus": msgs.filter(auteur=recu, lu=False).count(),
                       "aide": msgs.filter(drapeau=Message.Drapeau.AIDE, lu=False).exists() if role == "prof" else False,
                       "dernier": _fiche(dernier) if dernier else None})
    return Response(sortie)


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def messages(request):
    role = _role(request.user)
    if role is None:
        return Response({"erreur": "acces_refuse"}, status=status.HTTP_403_FORBIDDEN)
    cle = "eleve" if role == "prof" else "prof"
    source = request.query_params if request.method == "GET" else request.data
    paire = _interlocuteur(request, (source.get(cle) or "").strip())
    if paire is None:
        return _refus_acces()
    prof, eleve = paire

    if request.method == "GET":
        fil = Message.objects.filter(enseignant=prof, eleve=eleve)
        recu = Message.Auteur.ELEVE if role == "prof" else Message.Auteur.PROF
        fil.filter(auteur=recu, lu=False).update(lu=True)  # ouvrir le fil = lire les messages reçus
        return Response([_fiche(m) for m in fil.order_by("date")])

    texte = str(request.data.get("texte") or "")
    v = moderer(texte, role)
    if not v["ok"]:
        if v["categorie"] not in ("vide", "long"):
            MessageRefuse.objects.create(expediteur=request.user, destinataire=eleve if role == "prof" else prof,
                                         categorie=v["categorie"], moteur="ia" if v["moteur"] == "ia" else "regles")
        return Response({"categorie": v["categorie"], "message": v["message"], "moteur": v["moteur"]},
                        status=status.HTTP_422_UNPROCESSABLE_ENTITY)
    m = Message.objects.create(enseignant=prof, eleve=eleve, auteur=role, texte=texte.strip(), drapeau=v["drapeau"])
    return Response({**_fiche(m), "moteur": v["moteur"], "modele": v.get("modele")}, status=status.HTTP_201_CREATED)
