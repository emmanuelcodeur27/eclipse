"""Réponses de l'élève, maîtrise et lacune, calculées par le SERVEUR. Fait pour Sarah.

- POST /api/reponses/     E6 : l'élève envoie son choix ; le serveur corrige, enregistre
                          la réponse et met à jour la maîtrise (moteur BKT de Raphaël).
- GET  /api/progression/  E1, E3, E4 : points, niveau, maîtrise par compétence, lacune.

L'élève n'envoie jamais « juste » ou « faux » : il envoie son choix, le serveur décide.
Il ne peut donc pas augmenter son niveau sans répondre juste. Un même id de réponse
envoyé deux fois n'est compté qu'une fois (règle 1, renvoi après coupure réseau).
"""
import uuid

from django.db import transaction
from django.db.models import Max
from django.utils import timezone
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response

from apps.communs.permissions import EstEleve, EstEnseignant
from apps.comptes.models import Affectation, Utilisateur
from apps.contenus.models import Competence, Exercice, Prerequis, Statut
from apps.contenus.views import _packs_visibles
from apps.moteur.lacune import trouver_lacune
from apps.moteur.maitrise import maj_maitrise

from .models import Maitrise, Reponse, Seance

POINTS_PAR_REPONSE_JUSTE = 10
SEUIL_MAITRISE = 0.5


def _progression(eleve):
    packs = _packs_visibles(eleve)
    comps = list(Competence.objects.filter(pack__in=packs).order_by("code"))
    m = {x.competence_id: x for x in Maitrise.objects.filter(eleve=eleve, competence__in=comps)}
    rep = Reponse.objects.filter(eleve=eleve, exclue=False)
    justes, total = rep.filter(correct=True).count(), rep.count()
    maitrises = [{"competence": c.code, "titre": c.titre,
                  "p_maitrise": round(m[c.id].p_maitrise, 3) if c.id in m else None,
                  "nb_reponses": m[c.id].nb_reponses if c.id in m else 0} for c in comps]
    mesurees = [x["p_maitrise"] for x in maitrises if x["p_maitrise"] is not None]
    lacune = None
    if mesurees:
        prerequis = list(Prerequis.objects.filter(competence__in=comps).values_list("competence__code", "prerequise__code"))
        lacune = trouver_lacune({x["competence"]: x["p_maitrise"] for x in maitrises}, prerequis, seuil=SEUIL_MAITRISE)
    return {
        "points": justes * POINTS_PAR_REPONSE_JUSTE, "reponses": total, "reponses_justes": justes,
        "maitrise_globale": round(sum(mesurees) / len(maitrises), 3) if maitrises and mesurees else 0.0,
        "competences_maitrisees": sum(1 for p in mesurees if p >= SEUIL_MAITRISE),
        "maitrises": maitrises, "lacune": lacune, "seuil": SEUIL_MAITRISE,
    }


@api_view(["GET"])
@permission_classes([EstEleve])
def progression(request):
    return Response(_progression(request.user))


@api_view(["POST"])
@permission_classes([EstEleve])
def repondre(request):
    """{exercice, choix (index, ou null = « Je ne sais pas » / passer), id?, duree_ms?, appareil_id?}"""
    eleve, d = request.user, request.data
    try:
        rid = uuid.UUID(str(d.get("id"))) if d.get("id") else uuid.uuid4()
    except ValueError:
        return Response({"erreur": "id_invalide"}, status=status.HTTP_400_BAD_REQUEST)
    deja = Reponse.objects.filter(pk=rid).select_related("exercice").first()
    if deja:  # renvoi du même id : on ne compte pas deux fois (règle 1)
        if deja.eleve_id != eleve.id:
            return Response({"erreur": "id_invalide"}, status=status.HTTP_400_BAD_REQUEST)
        return Response(_resultat(deja, eleve, doublon=True))

    ex = (Exercice.objects.filter(pk=d.get("exercice"), statut=Statut.VALIDE, valide_par__isnull=False,
                                  competence__pack__in=_packs_visibles(eleve))
          .select_related("competence__pack").first()) if _uuid_ok(d.get("exercice")) else None
    if ex is None:  # pas validé, hors de sa série, ou inexistant (règles 3 et 4)
        return Response({"erreur": "exercice_introuvable", "message": "Exercice introuvable."},
                        status=status.HTTP_404_NOT_FOUND)
    choix = d.get("choix")
    if choix is not None and (not isinstance(choix, int) or not 0 <= choix < len(ex.enonce.get("choix", []))):
        return Response({"erreur": "choix_invalide", "message": "Choix invalide."}, status=status.HTTP_400_BAD_REQUEST)
    correct = choix is not None and choix == ex.reponse_attendue.get("index")
    appareil = str(d.get("appareil_id") or "web")[:64]

    with transaction.atomic():
        seance = (Seance.objects.filter(eleve=eleve, pack=ex.competence.pack, type=Seance.Type.TRAVAIL, fin__isnull=True)
                  .order_by("-debut").first()) or Seance.objects.create(
            eleve=eleve, pack=ex.competence.pack, type=Seance.Type.TRAVAIL, appareil_id=appareil, debut=timezone.now())
        r = Reponse.objects.create(id=rid, seance=seance, eleve=eleve, exercice=ex, correct=correct,
                                   reponse_donnee={"choix": choix}, duree_ms=d.get("duree_ms") if isinstance(d.get("duree_ms"), int) else None,
                                   repondu_le=timezone.now(), appareil_id=appareil)
        m, _ = Maitrise.objects.select_for_update().get_or_create(eleve=eleve, competence=ex.competence)
        avant = m.p_maitrise
        m.p_maitrise = maj_maitrise(avant, correct, ex.p_slip, ex.p_guess)
        m.nb_reponses += 1
        m.version += 1
        m.save()
    return Response(_resultat(r, eleve, avant=avant, maitrise=m), status=status.HTTP_201_CREATED)


def _uuid_ok(v):
    try:
        uuid.UUID(str(v))
        return True
    except ValueError:
        return False


def _resultat(r, eleve, doublon=False, avant=None, maitrise=None):
    ex = r.exercice
    m = maitrise or Maitrise.objects.get(eleve=eleve, competence=ex.competence)
    return {
        "id": str(r.id), "correct": r.correct, "doublon": doublon,
        # la bonne réponse n'est donnée qu'APRÈS la réponse de l'élève
        "bonne_reponse": ex.reponse_attendue.get("index"),
        "explication_erreur": "" if r.correct else ex.enonce.get("explication_erreur", ""),
        "competence": ex.competence.code,
        "maitrise_avant": round(avant, 3) if avant is not None else None,
        "maitrise": round(m.p_maitrise, 3),
        "progression": _progression(eleve),
    }


# ---------------------------------------------------------------- T2 : maîtrise de la classe (prof)

@api_view(["GET"])
@permission_classes([EstEnseignant])
def maitrises_classe(request, pk):
    """GET /api/classes/<id>/maitrises/ : maîtrise (0-100) de chaque élève par compétence.

    Règle 4 : seulement une classe où le prof a une affectation en cours.
    Une compétence jamais travaillée vaut 0 avec mesure = False (affichée « à revoir »).
    """
    aff = (Affectation.objects.filter(enseignant=request.user, classe_id=pk, date_fin__isnull=True)
           .select_related("classe", "pack").first())
    if aff is None:
        return Response({"erreur": "acces_refuse", "message": "Cette classe n'est pas dans vos affectations."},
                        status=status.HTTP_403_FORBIDDEN)
    comps = list(Competence.objects.filter(pack=aff.pack).order_by("code"))
    eleves = list(Utilisateur.objects.filter(inscriptions__classe=aff.classe, inscriptions__date_sortie__isnull=True)
                  .order_by("nom_affichage"))
    m = {(x.eleve_id, x.competence_id): x for x in Maitrise.objects.filter(eleve__in=eleves, competence__in=comps)}
    derniere = dict(Reponse.objects.filter(eleve__in=eleves).values("eleve").annotate(d=Max("recu_le")).values_list("eleve", "d"))
    aujourd_hui = timezone.now()
    prerequis = list(Prerequis.objects.filter(competence__in=comps).values_list("competence__code", "prerequise__code"))

    def lacune(e):  # T4 : le moteur propose, le prof décide
        if not any((e.id, c.id) in m for c in comps):
            return None
        return trouver_lacune({c.code: m[(e.id, c.id)].p_maitrise if (e.id, c.id) in m else None for c in comps},
                              prerequis, seuil=SEUIL_MAITRISE)
    return Response({
        "classe": {"id": str(aff.classe.id), "nom": aff.classe.nom, "serie": aff.classe.serie, "matiere": aff.pack.matiere},
        "competences": [{"code": c.code, "titre": c.titre} for c in comps],
        "eleves": [{
            "id": e.identifiant, "nom": e.nom_affichage,
            "maitrise": {c.code: round(m[(e.id, c.id)].p_maitrise * 100) if (e.id, c.id) in m else 0 for c in comps},
            "mesure": {c.code: (e.id, c.id) in m for c in comps},
            "derniere": (aujourd_hui - derniere[e.id]).days if e.id in derniere else None,
            "nb_reponses": {c.code: m[(e.id, c.id)].nb_reponses for c in comps if (e.id, c.id) in m},
            "lacune": lacune(e),
        } for e in eleves],
    })
