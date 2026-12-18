"""Tests de la relecture des contenus par l'enseignant (T8, T9, Raphaël).

Règle 3 : un contenu de l'IA n'arrive chez l'élève qu'après validation par un prof.
Règle 2 : la décision porte la version lue ; sinon 409, rien n'est écrasé.
"""
import io

import pytest
from django.core.management import call_command
from rest_framework.test import APIClient

from apps.comptes.models import Utilisateur
from apps.contenus.models import ContenuTexte, Exercice
from apps.systeme.models import JournalAction

pytestmark = pytest.mark.django_db


@pytest.fixture
def demo():
    """charger_demo : comptes, pack, affectation du prof et 2 contenus IA à relire."""
    call_command("charger_demo", stdout=io.StringIO())
    autre_prof = Utilisateur.objects.create_user("prof.sans.classe@dave.demo", "prof123", role="enseignant",
                                                  nom_affichage="Prof sans classe")
    return {
        "prof": Utilisateur.objects.get(identifiant="prof@dave.demo"),
        "autre_prof": autre_prof,
        "eleve": Utilisateur.objects.get(identifiant="26C0001"),
        "admin": Utilisateur.objects.get(identifiant="admin"),
    }


def _api(u):
    c = APIClient()
    c.force_authenticate(u)
    return c


def _a_verifier(u):
    return _api(u).get("/api/contenus/").json()


def test_charger_demo_cree_deux_contenus_ia_a_relire(demo):
    liste = _a_verifier(demo["prof"])
    assert [(c["type"], c["competence"], c["source"], c["simule"]) for c in liste] == [
        ("exercice", "VE4", "ia", False), ("explication", "VE4", "ia", False)]
    # vraies sorties de qwen2.5, avec leurs vraies erreurs (scénario 5)
    exo = liste[0]["contenu"]
    assert exo["verification"] == "faux" and exo["calcul_attendu"] == "(4 ; −4)" and exo["enregistre"]
    assert all(c["statut"] == "brouillon" and c["version"] == 1 for c in liste)
    call_command("charger_demo", stdout=io.StringIO())  # relancer : pas de doublon
    assert len(_a_verifier(demo["prof"])) == 2


def test_valider_un_exercice_le_met_dans_la_banque(demo):
    exo = next(c for c in _a_verifier(demo["prof"]) if c["type"] == "exercice")
    r = _api(demo["prof"]).post(f"/api/contenus/{exo['id']}/decision/", {"decision": "valider", "version": 1}, format="json")
    assert r.status_code == 200
    assert r.json()["statut"] == "valide" and r.json()["valide_par"] == "Prof Démo" and r.json()["version"] == 2
    e = Exercice.objects.get(pk=exo["id"])
    assert e.valide_par == demo["prof"] and e.date_validation is not None
    assert exo["id"] in [c["id"] for c in _api(demo["prof"]).get("/api/contenus/?statut=valide").json()]
    assert exo["id"] not in [c["id"] for c in _a_verifier(demo["prof"])]
    j = JournalAction.objects.get(action="contenu_valide")
    assert j.acteur == demo["prof"] and j.objet_id == exo["id"]
    # L'élève voit désormais 25 exercices validés au lieu de 24.
    assert _api(demo["eleve"]).get("/api/packs/").json()[0]["nb_exercices"] == 25


def test_exercice_ia_non_valide_invisible_pour_l_eleve(demo):
    assert _api(demo["eleve"]).get("/api/packs/").json()[0]["nb_exercices"] == 24


def test_rejeter_l_explication_fausse(demo):
    expl = next(c for c in _a_verifier(demo["prof"]) if c["type"] == "explication")
    assert "tu adds" in expl["contenu"]["texte"]
    r = _api(demo["prof"]).post(f"/api/contenus/{expl['id']}/decision/",
                                {"decision": "rejeter", "version": 1, "motif": "Mot anglais dans le texte"}, format="json")
    assert r.status_code == 200 and r.json()["statut"] == "rejete"
    t = ContenuTexte.objects.get(pk=expl["id"])
    assert t.statut == "rejete" and t.valide_par is None
    assert JournalAction.objects.get(action="contenu_rejete").details["motif"] == "Mot anglais dans le texte"
    # L'élève reçoit toujours l'explication validée de la banque, jamais celle de l'IA.
    r = _api(demo["eleve"]).get("/api/explication/VE4/").json()
    assert "tu adds" not in r["texte"] and r["titre"] == "Les coordonnées d'un vecteur"


def test_deux_profs_en_meme_temps_conflit_409(demo):
    exo = next(c for c in _a_verifier(demo["prof"]) if c["type"] == "exercice")
    url = f"/api/contenus/{exo['id']}/decision/"
    assert _api(demo["prof"]).post(url, {"decision": "valider", "version": 1}, format="json").status_code == 200
    r = _api(demo["prof"]).post(url, {"decision": "rejeter", "version": 1}, format="json")  # version périmée
    assert r.status_code == 409
    d = r.json()
    assert (d["erreur"], d["version_serveur"], d["version_client"]) == ("conflit_version", 2, 1)
    assert d["message"] == "Ce contenu a déjà été traité par un autre enseignant."
    assert d["actuel"]["statut"] == "valide" and d["actuel"]["valide_par"] == "Prof Démo"
    assert d["derniere_decision"]["par"] == "Prof Démo" and d["derniere_decision"]["decision"] == "valider"
    assert Exercice.objects.get(pk=exo["id"]).statut == "valide"  # rien n'est écrasé
    # En connaissance de cause (version à jour), le prof peut revenir sur la décision.
    assert _api(demo["prof"]).post(url, {"decision": "rejeter", "version": 2}, format="json").json()["statut"] == "rejete"


@pytest.mark.parametrize("corps, code", [
    ({"decision": "supprimer", "version": 1}, 400),
    ({"decision": "valider"}, 400),
    ({"decision": "valider", "version": "x"}, 400),
])
def test_requete_invalide(demo, corps, code):
    exo = _a_verifier(demo["prof"])[0]
    assert _api(demo["prof"]).post(f"/api/contenus/{exo['id']}/decision/", corps, format="json").status_code == code


def test_statut_inconnu_400(demo):
    assert _api(demo["prof"]).get("/api/contenus/?statut=publie").status_code == 400


@pytest.mark.parametrize("qui", ["eleve", "admin"])
def test_seul_un_enseignant_relit(demo, qui):
    exo = _a_verifier(demo["prof"])[0]
    assert _api(demo[qui]).get("/api/contenus/").status_code == 403
    r = _api(demo[qui]).post(f"/api/contenus/{exo['id']}/decision/", {"decision": "valider", "version": 1}, format="json")
    assert r.status_code == 403


def test_prof_sans_affectation_ne_voit_rien(demo):
    """Règle 4 : un prof ne relit que les packs qu'il enseigne."""
    exo = _a_verifier(demo["prof"])[0]
    assert _a_verifier(demo["autre_prof"]) == []
    r = _api(demo["autre_prof"]).post(f"/api/contenus/{exo['id']}/decision/", {"decision": "valider", "version": 1}, format="json")
    assert r.status_code == 404


def test_non_connecte_refuse():
    assert APIClient().get("/api/contenus/").status_code in (401, 403)


# ---------------------------------------------------------------- E6 : exercices de l'élève

def _exos(u, comp="VE4"):
    return _api(u).get(f"/api/exercices/?competence={comp}")


def test_eleve_recoit_seulement_les_exercices_valides(demo):
    r = _exos(demo["eleve"])
    assert r.status_code == 200
    assert [e["source"] for e in r.json()] == ["humain"] * 4  # l'exercice IA est encore en brouillon
    assert all(e["valide_par"] == "Prof Démo" and len(e["choix"]) == 3 for e in r.json())


def test_exercice_ia_valide_arrive_chez_l_eleve(demo):
    exo = next(c for c in _a_verifier(demo["prof"]) if c["type"] == "exercice")
    _api(demo["prof"]).post(f"/api/contenus/{exo['id']}/decision/", {"decision": "valider", "version": 1}, format="json")
    dernier = _exos(demo["eleve"]).json()[-1]
    assert dernier["id"] == exo["id"] and dernier["source"] == "ia" and dernier["simule"] is False
    assert dernier["question"].startswith("A(2 ; 5)") and "(4 ; 2)" in dernier["choix"]
    assert "reponse" not in dernier  # la bonne réponse ne part jamais chez l'élève (le serveur corrige)


def test_exercice_rejete_jamais_chez_l_eleve(demo):
    exo = next(c for c in _a_verifier(demo["prof"]) if c["type"] == "exercice")
    _api(demo["prof"]).post(f"/api/contenus/{exo['id']}/decision/", {"decision": "rejeter", "version": 1}, format="json")
    assert exo["id"] not in [e["id"] for e in _exos(demo["eleve"]).json()]


def test_exercices_sans_classe_ou_sans_competence(demo):
    sans = Utilisateur.objects.create_user("26C0098", "eleve123", role="eleve", nom_affichage="Sans classe")
    assert _exos(sans).json() == []
    assert _api(demo["eleve"]).get("/api/exercices/").status_code == 400
    assert _exos(demo["eleve"], "ZZ9").json() == []


def test_deux_profs_de_demo_relisent_le_meme_pack(demo):
    """Prof Démo (Seconde C1) et Prof Démo 2 (Seconde C2) voient les mêmes contenus à relire."""
    prof2 = Utilisateur.objects.get(identifiant="prof2@dave.demo")
    assert [c["id"] for c in _a_verifier(prof2)] == [c["id"] for c in _a_verifier(demo["prof"])]
    exo = _a_verifier(prof2)[0]
    url = f"/api/contenus/{exo['id']}/decision/"
    assert _api(demo["prof"]).post(url, {"decision": "valider", "version": 1}, format="json").status_code == 200
    r = _api(prof2).post(url, {"decision": "rejeter", "version": 1, "motif": "Mal formulé"}, format="json")
    assert r.status_code == 409 and r.json()["derniere_decision"]["par"] == "Prof Démo"
