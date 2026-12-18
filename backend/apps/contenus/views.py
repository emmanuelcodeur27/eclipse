"""Routes « Packs, compétences, explications ». Responsable : Raphaël.

Règles appliquées :
- règle 3 : seuls les contenus validés (statut valide ET valide_par rempli) sont montrés ;
- règle 4 : un élève ne voit que les packs de sa série (celle de sa classe) ;
- langue : si la traduction demandée n'existe pas (ou n'est pas validée), on
  renvoie le français, avec traduction_disponible = false ;
- T8, T9 : un enseignant ne relit que les contenus des packs qu'il enseigne
  (affectation en cours) ; chaque décision porte la version lue, sinon 409.
"""
import json

from django.db import transaction
from django.db.models import Count, Q
from django.utils import timezone
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.communs.permissions import EstAdmin, EstEnseignant
from apps.comptes.models import Utilisateur
from apps.systeme.journal import journaliser
from apps.systeme.models import JournalAction

from .models import Competence, ContenuTexte, Exercice, Pack, Statut

LIBELLE_COMPLETUDE = {"complet": "Complet", "reduit": "Réduit", "squelette": "En préparation"}


def _serie_eleve(user):
    i = user.inscriptions.filter(date_sortie__isnull=True).select_related("classe").first()
    return i.classe.serie if i else None


def _packs_visibles(user, serie_demandee=None):
    """Élève : sa série seulement. Prof et admin : la série demandée, ou toutes."""
    qs = Pack.objects.all()
    if user.role == Utilisateur.Role.ELEVE:
        serie = _serie_eleve(user)
        return qs.filter(serie=serie) if serie else qs.none()
    return qs.filter(serie=serie_demandee.upper()) if serie_demandee else qs


def _fiche_pack(p, detail=True):
    valides = Q(competences__exercices__statut=Statut.VALIDE, competences__exercices__valide_par__isnull=False)
    nb = Pack.objects.filter(pk=p.pk).aggregate(c=Count("competences", distinct=True),
                                                 e=Count("competences__exercices", filter=valides, distinct=True))
    f = {"id": str(p.id), "matiere": p.matiere, "serie": p.serie, "niveau": p.niveau, "version": p.version,
         "completude": p.completude, "completude_libelle": LIBELLE_COMPLETUDE[p.completude], "langues": p.langues,
         "nb_competences": nb["c"], "nb_exercices": nb["e"]}
    if detail:
        comps = list(p.competences.prefetch_related("prerequis__prerequise").order_by("ordre"))
        f["competences"] = [{"code": c.code, "titre": c.titre, "ordre": c.ordre,
                             "prerequis": sorted(x.prerequise.code for x in c.prerequis.all())} for c in comps]
    return f


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def packs(request):
    """GET /api/packs/?serie= (E1). Un élève reçoit toujours les packs de SA série."""
    qs = _packs_visibles(request.user, request.query_params.get("serie"))
    return Response([_fiche_pack(p) for p in qs.order_by("serie", "matiere", "-version")])


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def explication(request, code):
    """GET /api/explication/<code>/?langue=&pack= (E5) : contenu validé seulement.

    Si la langue demandée n'a pas d'explication validée, on renvoie le français
    (règle d'équipe : on garde la langue d'origine plutôt qu'une traduction douteuse).
    """
    langue = request.query_params.get("langue", "fr")
    comps = Competence.objects.filter(code=code.upper(), pack__in=_packs_visibles(request.user))
    if request.query_params.get("pack"):
        comps = comps.filter(pack_id=request.query_params["pack"])
    comp = comps.select_related("pack").order_by("-pack__version").first()
    if comp is None:
        return Response({"erreur": "introuvable", "message": "Compétence introuvable."}, status=status.HTTP_404_NOT_FOUND)
    valides = ContenuTexte.objects.filter(competence=comp, statut=ContenuTexte.StatutTexte.VALIDE, valide_par__isnull=False)
    expl = valides.filter(type=ContenuTexte.Type.EXPLICATION)
    choisie = expl.filter(langue=langue).first() or expl.filter(langue="fr").first()
    if choisie is None:
        return Response({"erreur": "a_rediger", "message": "Aucune explication validée pour cette compétence."},
                        status=status.HTTP_404_NOT_FOUND)
    glossaire = [dict(json.loads(t.texte), langue=t.langue)
                 for t in valides.filter(type=ContenuTexte.Type.GLOSSAIRE, langue__in=[choisie.langue, "fr"])]
    return Response({
        "competence": comp.code, "titre_competence": comp.titre, "pack": str(comp.pack_id),
        "langue_demandee": langue, "langue": choisie.langue,
        "traduction_disponible": choisie.langue == langue,
        "origine": "banque validée", "valide_par": choisie.valide_par.nom_affichage,
        **json.loads(choisie.texte),
        "glossaire": glossaire,
    })


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def exercices(request):
    """GET /api/exercices/?competence=VE4 (E6) : exercices VALIDÉS seulement (règle 3).

    Un élève ne reçoit que ceux de sa série (règle 4). La bonne réponse est envoyée
    pour que la page corrige tout de suite, même sans réseau (limite connue du MVP).
    Ordre : ceux de la banque du pack, puis ceux de l'IA validés par un prof.
    """
    code = (request.query_params.get("competence") or "").upper()
    if not code:
        return Response({"erreur": "competence_manquante", "message": "Paramètre competence obligatoire."},
                        status=status.HTTP_400_BAD_REQUEST)
    qs = (Exercice.objects.filter(competence__code=code, competence__pack__in=_packs_visibles(request.user),
                                  statut=Statut.VALIDE, valide_par__isnull=False)
          .select_related("competence", "valide_par"))
    liste = sorted(qs, key=lambda e: (e.source == "ia", str(e.enonce.get("id", "")), e.date_validation))
    return Response([{
        "id": str(e.id), "competence": e.competence.code, "titre_competence": e.competence.titre,
        "question": e.enonce.get("question"), "choix": e.enonce.get("choix", []),
        "reponse": e.reponse_attendue.get("index"), "indice": e.enonce.get("indice", ""),
        "explication_erreur": e.enonce.get("explication_erreur", ""), "difficulte": e.difficulte,
        "source": e.source, "modele": e.enonce.get("modele"), "simule": bool(e.enonce.get("simule")),
        "valide_par": e.valide_par.nom_affichage,
    } for e in liste])


@api_view(["GET"])
@permission_classes([EstAdmin])
def admin_packs(request):
    """GET /api/admin/packs/ (A3) : tous les packs, complétude, graphe des compétences."""
    return Response([_fiche_pack(p) for p in Pack.objects.order_by("serie", "matiere", "-version")])


# ---------------------------------------------------------------- T8, T9 : relecture

A_VERIFIER = "a_verifier"
FILTRES_STATUT = {
    # statut demandé -> (statuts Exercice, statuts ContenuTexte)
    A_VERIFIER: ([Statut.BROUILLON], [ContenuTexte.StatutTexte.BROUILLON, ContenuTexte.StatutTexte.GENERE_IA]),
    "valide": ([Statut.VALIDE], [ContenuTexte.StatutTexte.VALIDE]),
    "rejete": ([Statut.REJETE], [ContenuTexte.StatutTexte.REJETE]),
}


def _packs_du_prof(user):
    return Pack.objects.filter(affectations__enseignant=user, affectations__date_fin__isnull=True).distinct()


def _fiche_contenu(obj):
    """Même forme pour un exercice et pour un texte (explication, glossaire)."""
    est_exo = isinstance(obj, Exercice)
    comp = obj.competence
    contenu = obj.enonce if est_exo else json.loads(obj.texte)
    statut = obj.statut if obj.statut != ContenuTexte.StatutTexte.GENERE_IA else Statut.BROUILLON
    return {
        "id": str(obj.id), "type": "exercice" if est_exo else obj.type,
        "competence": comp.code if comp else None, "titre_competence": comp.titre if comp else None,
        "pack": str(comp.pack_id if comp else obj.pack_id), "langue": "fr" if est_exo else obj.langue,
        "source": obj.source, "modele": contenu.get("modele"), "simule": bool(contenu.get("simule")),
        "statut": statut, "version": obj.version, "contenu": contenu,
        "reponse_attendue": obj.reponse_attendue if est_exo else None,
        "valide_par": obj.valide_par.nom_affichage if obj.valide_par else None,
        "date_validation": obj.date_validation.isoformat() if est_exo and obj.date_validation else None,
    }


@api_view(["GET"])
@permission_classes([EstEnseignant])
def contenus(request):
    """GET /api/contenus/?statut=a_verifier|valide|rejete (T8, T9).

    Par défaut : ce qui attend une relecture. Seulement les packs que le prof enseigne.
    """
    statut = request.query_params.get("statut", A_VERIFIER)
    if statut not in FILTRES_STATUT:
        return Response({"erreur": "statut_inconnu", "message": "Statut attendu : " + ", ".join(FILTRES_STATUT)},
                        status=status.HTTP_400_BAD_REQUEST)
    st_exo, st_txt = FILTRES_STATUT[statut]
    packs_prof = _packs_du_prof(request.user)
    exos = Exercice.objects.filter(competence__pack__in=packs_prof, statut__in=st_exo).select_related("competence", "valide_par")
    textes = ContenuTexte.objects.filter(pack__in=packs_prof, statut__in=st_txt).select_related("competence", "valide_par")
    fiches = [_fiche_contenu(o) for o in list(exos) + list(textes)]
    # L'IA d'abord (relecture prioritaire), puis par compétence.
    fiches.sort(key=lambda f: (f["source"] != "ia", f["competence"] or "", f["type"]))
    return Response(fiches)


def _trouver_contenu(pk, user):
    """Exercice ou texte d'un pack que le prof enseigne, verrouillé jusqu'à la fin de la décision."""
    packs_prof = _packs_du_prof(user)
    return (Exercice.objects.select_for_update().filter(pk=pk, competence__pack__in=packs_prof).first()
            or ContenuTexte.objects.select_for_update().filter(pk=pk, pack__in=packs_prof).first())


def _derniere_decision(obj):
    """Qui a décidé en dernier, quoi, quand et pourquoi (journal d'audit)."""
    j = (JournalAction.objects.filter(objet_type=type(obj).__name__, objet_id=str(obj.pk),
                                      action__in=["contenu_valide", "contenu_rejete"])
         .select_related("acteur").order_by("-date").first())
    if j is None:
        return None
    return {"par": j.acteur.nom_affichage if j.acteur else None,
            "decision": "valider" if j.action == "contenu_valide" else "rejeter",
            "date": j.date.isoformat(), "motif": j.details.get("motif", "")}


@api_view(["POST"])
@permission_classes([EstEnseignant])
@transaction.atomic
def decision_contenu(request, pk):
    """POST /api/contenus/<id>/decision/ {decision: valider|rejeter, version, motif?} (T8).

    Valider : statut valide, valide_par = le prof, date ; le contenu entre dans la banque (T9).
    Rejeter : statut rejeté, jamais montré à l'élève.
    Si la version envoyée n'est plus celle de la base (un autre enseignant a décidé) : 409.
    """
    decision = request.data.get("decision")
    if decision not in ("valider", "rejeter"):
        return Response({"erreur": "decision_invalide", "message": "Décision attendue : valider ou rejeter."},
                        status=status.HTTP_400_BAD_REQUEST)
    try:
        version_client = int(request.data.get("version"))
    except (TypeError, ValueError):
        return Response({"erreur": "version_manquante", "message": "La version lue est obligatoire."},
                        status=status.HTTP_400_BAD_REQUEST)
    obj = _trouver_contenu(pk, request.user)
    if obj is None:
        return Response({"erreur": "introuvable", "message": "Contenu introuvable."}, status=status.HTTP_404_NOT_FOUND)
    if obj.version != version_client:
        # 409 avec les deux versions (spécification, « Hors ligne et synchronisation ») :
        # la page ouvre la fenêtre de conflit, le prof choisit en connaissance de cause.
        return Response({
            "erreur": "conflit_version", "message": "Ce contenu a déjà été traité par un autre enseignant.",
            "version_serveur": obj.version, "version_client": version_client,
            "actuel": _fiche_contenu(obj), "derniere_decision": _derniere_decision(obj),
        }, status=status.HTTP_409_CONFLICT)
    est_exo = isinstance(obj, Exercice)
    if decision == "valider":
        obj.statut = Statut.VALIDE if est_exo else ContenuTexte.StatutTexte.VALIDE
        obj.valide_par = request.user
        if est_exo:
            obj.date_validation = timezone.now()
    else:
        obj.statut = Statut.REJETE if est_exo else ContenuTexte.StatutTexte.REJETE
        obj.valide_par = None
        if est_exo:
            obj.date_validation = None
    obj.version += 1
    obj.save()
    motif = (request.data.get("motif") or "").strip()[:200]
    journaliser(request.user, "contenu_valide" if decision == "valider" else "contenu_rejete", obj,
                {"competence": obj.competence.code if obj.competence else None, "source": obj.source,
                 "motif": motif, "version": obj.version})
    return Response(_fiche_contenu(obj))
