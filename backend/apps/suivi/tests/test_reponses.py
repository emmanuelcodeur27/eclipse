"""Réponses corrigées par le serveur, maîtrise BKT et lacune (correction B du 18/12)."""
import io
import uuid

import pytest
from django.core.management import call_command
from rest_framework.test import APIClient

from apps.comptes.models import Utilisateur
from apps.contenus.models import Exercice
from apps.suivi.models import Maitrise, Reponse

pytestmark = pytest.mark.django_db


@pytest.fixture
def demo():
    call_command("charger_demo", stdout=io.StringIO())
    return {k: Utilisateur.objects.get(identifiant=i) for k, i in
            [("eleve", "26C0001"), ("eleve2", "26C0002"), ("prof", "prof@dave.demo")]}


def _api(u):
    c = APIClient()
    c.force_authenticate(u)
    return c


def _exo(code="VE4"):
    return Exercice.objects.filter(competence__code=code, statut="valide", source="humain").order_by("id").first()


def _repondre(u, ex, choix, rid=None):
    corps = {"exercice": str(ex.id), "choix": choix}
    if rid:
        corps["id"] = rid
    return _api(u).post("/api/reponses/", corps, format="json")


def test_le_serveur_corrige_et_la_maitrise_monte(demo):
    ex = _exo()
    r = _repondre(demo["eleve"], ex, ex.reponse_attendue["index"])
    assert r.status_code == 201
    d = r.json()
    assert d["correct"] is True and d["maitrise_avant"] == 0.0 and d["maitrise"] > 0.0
    assert d["progression"]["points"] == 10 and d["progression"]["reponses_justes"] == 1
    m = Maitrise.objects.get(eleve=demo["eleve"], competence=ex.competence)
    assert m.nb_reponses == 1 and m.p_maitrise == d["maitrise"]


def test_reponse_fausse_pas_de_points_et_maitrise_baisse(demo):
    ex = _exo()
    juste = ex.reponse_attendue["index"]
    for _ in range(3):
        _repondre(demo["eleve"], ex, juste)
    haut = Maitrise.objects.get(eleve=demo["eleve"], competence=ex.competence).p_maitrise
    d = _repondre(demo["eleve"], ex, (juste + 1) % 3).json()
    assert d["correct"] is False and d["maitrise"] < haut and d["explication_erreur"]
    assert d["progression"]["points"] == 30


def test_je_ne_sais_pas_compte_comme_faux(demo):
    d = _repondre(demo["eleve"], _exo(), None).json()
    assert d["correct"] is False and d["progression"]["points"] == 0


def test_meme_id_envoye_deux_fois_compte_une_fois(demo):
    ex, rid = _exo(), str(uuid.uuid4())
    _repondre(demo["eleve"], ex, ex.reponse_attendue["index"], rid)
    d = _repondre(demo["eleve"], ex, ex.reponse_attendue["index"], rid).json()
    assert d["doublon"] is True and Reponse.objects.count() == 1 and d["progression"]["points"] == 10


def test_impossible_de_gagner_des_points_sans_repondre(demo):
    """Plus de bouton « +1 Exercice réussi » : le niveau vient du serveur."""
    assert _api(demo["eleve"]).get("/api/progression/").json()["points"] == 0
    assert _api(demo["eleve"]).post("/api/progression/", {"points": 999}, format="json").status_code == 405
    # envoyer « correct: true » ne sert à rien : seul le choix compte
    ex = _exo()
    d = _api(demo["eleve"]).post("/api/reponses/", {"exercice": str(ex.id), "choix": (ex.reponse_attendue["index"] + 1) % 3,
                                                    "correct": True}, format="json").json()
    assert d["correct"] is False and d["progression"]["points"] == 0


def test_exercice_non_valide_refuse(demo):
    brouillon = Exercice.objects.filter(statut="brouillon").first()
    assert _repondre(demo["eleve"], brouillon, 0).status_code == 404


@pytest.mark.parametrize("choix", [7, -1, "0"])
def test_choix_invalide(demo, choix):
    assert _repondre(demo["eleve"], _exo(), choix).status_code == 400


def test_reserve_a_l_eleve(demo):
    assert _repondre(demo["prof"], _exo(), 0).status_code == 403
    assert _api(demo["prof"]).get("/api/progression/").status_code == 403


def test_chaque_eleve_sa_progression(demo):
    ex = _exo()
    _repondre(demo["eleve"], ex, ex.reponse_attendue["index"])
    assert _api(demo["eleve2"]).get("/api/progression/").json()["points"] == 0


def test_lacune_calculee_par_le_moteur(demo):
    # VE4 bien maîtrisée, VE5 ratée : la lacune trouvée doit être en aval de VE4
    ve4, ve5 = _exo("VE4"), _exo("VE5")
    for _ in range(4):
        _repondre(demo["eleve"], ve4, ve4.reponse_attendue["index"])
    p = _repondre(demo["eleve"], ve5, (ve5.reponse_attendue["index"] + 1) % 3).json()["progression"]
    assert p["lacune"]["competence"] is not None and p["lacune"]["facteurs"]["raison"]
    assert {m["competence"]: m["p_maitrise"] for m in p["maitrises"]}["VE4"] >= 0.5


def test_t2_maitrise_de_la_classe_pour_son_prof(demo):
    from apps.comptes.models import Classe
    c1, c2 = Classe.objects.get(nom="Seconde C1"), Classe.objects.get(nom="Seconde C2")
    ex = _exo()
    _repondre(demo["eleve"], ex, ex.reponse_attendue["index"])
    d = _api(demo["prof"]).get(f"/api/classes/{c1.id}/maitrises/").json()
    un = next(e for e in d["eleves"] if e["id"] == "26C0001")
    assert un["maitrise"]["VE4"] > 0 and un["mesure"]["VE4"] is True and un["mesure"]["VE1"] is False and un["derniere"] == 0
    assert next(e for e in d["eleves"] if e["id"] == "26C0002")["derniere"] is None
    assert un["lacune"] is not None and "competence" in un["lacune"] and un["nb_reponses"]["VE4"] == 1
    # règle 4 : pas la classe d'un autre prof, et pas pour un élève
    assert _api(demo["prof"]).get(f"/api/classes/{c2.id}/maitrises/").status_code == 403
    assert _api(demo["eleve"]).get(f"/api/classes/{c1.id}/maitrises/").status_code == 403
