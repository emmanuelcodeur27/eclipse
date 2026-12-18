"""Routes de l'IA. Responsable : JD.

- GET/PUT /api/admin/ia/           A1 : fournisseur actif (local, externe, aucun)
- POST    /api/admin/ia/tester/    A1 : test de santé
- POST    /api/contenus/generer/   T8 : l'IA propose un exercice (brouillon, vérifié par calcul si possible)
- POST    /api/explication/<code>/reformuler/   E5 : « Je n'ai pas compris » (règle 3b)

Règles : aucun nom ni identifiant d'élève n'est envoyé à l'IA ; tout contenu de l'IA
porte son modèle et reste en brouillon tant qu'un enseignant ne l'a pas validé ;
IA en panne -> 503 explicite, l'application continue sans IA.
"""
import json
import time
import uuid

from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.communs.permissions import EstAdmin, EstEnseignant
from apps.contenus.models import Competence, ContenuTexte, Exercice, Source, Statut
from apps.contenus.views import _fiche_contenu, _packs_du_prof, _packs_visibles
from apps.systeme.journal import journaliser

from . import service
from .fournisseurs.base import IAIndisponible
from .fournisseurs.local_ollama import Ollama
from .models import FournisseurIA
from .verification import verifier_exercice


def _sans_ia(e):
    return Response({"erreur": "ia_indisponible", "mode": "sans_ia", "detail": str(e),
                     "message": "L'IA ne répond pas. L'application continue avec la banque validée."},
                    status=status.HTTP_503_SERVICE_UNAVAILABLE)


def _fiche_fournisseur(f):
    return {"type": f.type, "nom": f.nom, "etat": f.etat, "actif": f.actif,
            "modele": Ollama().modele if f.type == FournisseurIA.Type.LOCAL else None,
            "derniere_verif": f.derniere_verif.isoformat() if f.derniere_verif else None}


# ---------------------------------------------------------------- A1 : administration

@api_view(["GET", "PUT"])
@permission_classes([EstAdmin])
def admin_ia(request):
    """GET : les 3 fournisseurs ; PUT {type} : changer le fournisseur actif (journalisé)."""
    fournisseurs = list(service.assurer_fournisseurs())
    if request.method == "PUT":
        t = request.data.get("type")
        f = next((x for x in fournisseurs if x.type == t), None)
        if f is None:
            return Response({"erreur": "type_inconnu", "message": "Type attendu : local, externe ou aucun."},
                            status=status.HTTP_400_BAD_REQUEST)
        if t == FournisseurIA.Type.EXTERNE and not service.instance(f).tester():
            return Response({"erreur": "non_configure",
                             "message": "Service externe non configuré : renseignez IA_EXTERNE_URL et IA_EXTERNE_CLE dans .env."},
                            status=status.HTTP_400_BAD_REQUEST)
        FournisseurIA.objects.update(actif=False)
        FournisseurIA.objects.filter(pk=f.pk).update(actif=True)
        journaliser(request.user, "ia_fournisseur_change", f, {"type": t})
        fournisseurs = list(service.assurer_fournisseurs())
    actif = next(f for f in fournisseurs if f.actif)
    return Response({"actif": actif.type, "fournisseurs": [_fiche_fournisseur(f) for f in fournisseurs]})


@api_view(["POST"])
@permission_classes([EstAdmin])
def admin_ia_tester(request):
    """Test de santé du fournisseur actif (ou de celui demandé)."""
    service.assurer_fournisseurs()
    t = request.data.get("type")
    f = FournisseurIA.objects.filter(type=t).first() if t else service.fournisseur_actif()
    if f is None:
        return Response({"erreur": "type_inconnu"}, status=status.HTTP_400_BAD_REQUEST)
    debut = time.monotonic()
    ok = service.tester(f)
    f.refresh_from_db()
    return Response({"ok": ok, "duree_ms": round((time.monotonic() - debut) * 1000), **_fiche_fournisseur(f)})


# ---------------------------------------------------------------- T8 : l'IA propose un exercice

@api_view(["POST"])
@permission_classes([EstEnseignant])
def generer_exercice(request):
    """POST {competence} : un exercice proposé par l'IA, en BROUILLON, avec sa vérification."""
    code = (request.data.get("competence") or "").upper()
    comp = (Competence.objects.filter(code=code, pack__in=_packs_du_prof(request.user))
            .select_related("pack").order_by("-pack__version").first())
    if comp is None:
        return Response({"erreur": "introuvable", "message": "Compétence introuvable dans vos packs."},
                        status=status.HTTP_404_NOT_FOUND)
    # Modèles : des exercices validés du pack (jamais de réponse d'élève).
    exemples = [{"question": e.enonce["question"], "choix": e.enonce["choix"], "reponse": e.reponse_attendue["index"]}
                for e in Exercice.objects.filter(competence=comp, statut=Statut.VALIDE, source=Source.HUMAIN)[:2]]
    debut = time.monotonic()
    try:
        ex, modele = service.appeler("generer_exercice", {"code": comp.code, "titre": comp.titre}, exemples)
    except IAIndisponible as e:
        return _sans_ia(e)
    duree = round(time.monotonic() - debut, 1)
    verif = verifier_exercice(ex)
    obj = Exercice.objects.create(
        competence=comp, type=Exercice.Type.QCM, difficulte=2, p_slip=0.1, p_guess=0.33,
        source=Source.IA, statut=Statut.BROUILLON,
        enonce={"id": "IA-" + uuid.uuid4().hex[:8], "question": ex["question"], "choix": ex["choix"],
                "indice": ex["indice"], "explication_erreur": ex["explication_erreur"], "modele": modele,
                "duree_s": duree, "verification": verif["statut"], "calcul_attendu": verif["attendu"],
                "affirmations": verif["affirmations"]},
        reponse_attendue={"index": ex["reponse"], "texte": ex["choix"][ex["reponse"]]})
    journaliser(request.user, "ia_exercice_genere", obj,
                {"competence": comp.code, "modele": modele, "duree_s": duree, "verification": verif["statut"]})
    return Response(_fiche_contenu(obj), status=status.HTTP_201_CREATED)


# ---------------------------------------------------------------- E5 : reformuler pour l'élève

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def reformuler(request, code):
    """« Je n'ai pas compris » : l'IA reformule l'explication VALIDÉE, plus simplement.

    Règle 3b : la reformulation est montrée à l'élève qui l'a demandée seulement, avec
    l'étiquette « pas encore vérifiée » ; elle part aussi en relecture chez le prof (T8).
    Seul le texte validé est envoyé à l'IA, jamais l'identité de l'élève.
    """
    comp = (Competence.objects.filter(code=code.upper(), pack__in=_packs_visibles(request.user))
            .select_related("pack").order_by("-pack__version").first())
    if comp is None:
        return Response({"erreur": "introuvable", "message": "Compétence introuvable."}, status=status.HTTP_404_NOT_FOUND)
    source = ContenuTexte.objects.filter(competence=comp, type=ContenuTexte.Type.EXPLICATION, langue="fr",
                                         statut=ContenuTexte.StatutTexte.VALIDE, valide_par__isnull=False).first()
    if source is None:
        return Response({"erreur": "a_rediger", "message": "Aucune explication validée à reformuler."},
                        status=status.HTTP_404_NOT_FOUND)
    s = json.loads(source.texte)
    try:
        texte, modele = service.appeler("reformuler", s["texte"], request.data.get("langue", "fr"), [s.get("source", "")])
    except IAIndisponible as e:
        return _sans_ia(e)
    obj = ContenuTexte.objects.create(
        pack=comp.pack, competence=comp, type=ContenuTexte.Type.EXPLICATION, langue="fr", source=Source.IA,
        fournisseur=service.fournisseur_actif(), statut=ContenuTexte.StatutTexte.GENERE_IA,
        texte=json.dumps({
            "titre": s["titre"] + " (reformulée par l'IA)", "texte": texte, "modele": modele,
            "reformule": str(source.id), "pour_eleve": str(request.user.id),
            "affirmations": [{"texte": texte, "source": None,
                              "verification": "Reformulation d'une explication validée : vérifier qu'aucune règle n'a été changée."}],
        }, ensure_ascii=False))
    journaliser(request.user, "ia_reformulation", obj, {"competence": comp.code, "modele": modele})
    return Response({"id": str(obj.id), "competence": comp.code, "titre": s["titre"], "texte": texte,
                     "modele": modele, "statut": "genere_ia",
                     "avertissement": f"Généré par l'IA ({modele}), pas encore vérifié par ton professeur."},
                    status=status.HTTP_201_CREATED)
