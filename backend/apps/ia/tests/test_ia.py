"""Tests de l'IA (JD) : fournisseur Ollama simulé, bascule sans IA, routes A1, T8, E5.

Ollama n'est jamais appelé pour de vrai ici : httpx est remplacé par un faux.
"""
import io
import json

import httpx
import pytest
from django.core.management import call_command
from rest_framework.test import APIClient

from apps.comptes.models import Utilisateur
from apps.contenus.models import ContenuTexte, Exercice
from apps.ia import service
from apps.ia.fournisseurs.base import IAIndisponible
from apps.ia.fournisseurs.local_ollama import Ollama, valider_exercice
from apps.ia.models import FournisseurIA
from apps.systeme.models import JournalAction

pytestmark = pytest.mark.django_db

EXO_FAUX = {"question": "A(2 ; 5) et B(7 ; 3). Coordonnées du vecteur AB ?", "choix": ["(−3 ; −2)", "(5 ; 2)", "(−5 ; −3)"],
            "reponse": 0, "indice": "B − A", "explication_erreur": "On soustrait."}
EXO_JUSTE = {"question": "A(1 ; 3) et B(4 ; 9). Coordonnées du vecteur AB ?", "choix": ["(3 ; 6)", "(5 ; 12)", "(−3 ; −6)"],
             "reponse": 0, "indice": "B − A", "explication_erreur": "AB = (4 − 1 ; 9 − 3) = (3 ; 6)."}


class _Rep:
    def __init__(self, data):
        self._d = data

    def raise_for_status(self):
        pass

    def json(self):
        return self._d


@pytest.fixture
def ollama(monkeypatch):
    """Faux Ollama : renvoie `reponses` dans l'ordre et garde les prompts envoyés."""
    etat = {"reponses": [], "prompts": [], "panne": None}

    def post(url, json=None, timeout=None):
        etat["prompts"].append(json["prompt"])
        if etat["panne"]:
            raise etat["panne"]
        r = etat["reponses"].pop(0)
        return _Rep({"response": r if isinstance(r, str) else __import__("json").dumps(r, ensure_ascii=False)})

    def get(url, timeout=None):
        if etat["panne"]:
            raise etat["panne"]
        return _Rep({"models": [{"name": "qwen2.5:3b"}]})

    monkeypatch.setattr(httpx, "post", post)
    monkeypatch.setattr(httpx, "get", get)
    return etat


@pytest.fixture
def demo():
    call_command("charger_demo", stdout=io.StringIO())
    return {u: Utilisateur.objects.get(identifiant=i) for u, i in
            [("prof", "prof@dave.demo"), ("eleve", "26C0001"), ("eleve2", "26C0002"), ("admin", "admin")]}


def _api(u):
    c = APIClient()
    c.force_authenticate(u)
    return c


def _activer(demo, t="local"):
    return _api(demo["admin"]).put("/api/admin/ia/", {"type": t}, format="json")


# ---------------------------------------------------------------- fournisseur Ollama

def test_ollama_delai_depasse_devient_ia_indisponible(ollama, settings):
    ollama["panne"] = httpx.ReadTimeout("trop long")
    with pytest.raises(IAIndisponible, match="Délai dépassé"):
        Ollama().reformuler("texte", "fr", [])


def test_ollama_json_mal_forme(ollama):
    ollama["reponses"].append("pas du json")
    with pytest.raises(IAIndisponible, match="mal formée"):
        Ollama().generer_exercice({"code": "VE4", "titre": "x"}, [])


@pytest.mark.parametrize("d, msg", [
    ({"choix": ["a", "b", "c"], "reponse": 0}, "sans question"),
    ({"question": "q", "choix": ["a", "b"], "reponse": 0}, "3 choix"),
    ({"question": "q", "choix": ["a", "a", "c"], "reponse": 0}, "identiques"),
    ({"question": "q", "choix": ["a", "b", "c"], "reponse": 5}, "hors des choix"),
])
def test_exercice_inutilisable_refuse(d, msg):
    with pytest.raises(IAIndisponible, match=msg):
        valider_exercice(d)


def test_dioula_demande_on_reformule_en_francais(ollama):
    ollama["reponses"].append("Fais B moins A.")
    Ollama().reformuler("AB = B − A", "dyu", [])
    assert "en français" in ollama["prompts"][0]


# ---------------------------------------------------------------- A1 : choix et santé

def test_admin_voit_et_change_le_fournisseur(demo, ollama):
    r = _api(demo["admin"]).get("/api/admin/ia/").json()
    assert r["actif"] == "aucun" and {f["type"] for f in r["fournisseurs"]} == {"local", "externe", "aucun"}
    r = _activer(demo).json()
    assert r["actif"] == "local" and next(f for f in r["fournisseurs"] if f["type"] == "local")["modele"] == "qwen2.5:3b"
    assert JournalAction.objects.filter(action="ia_fournisseur_change", acteur=demo["admin"]).exists()


def test_externe_non_configure_refuse(demo):
    r = _activer(demo, "externe")
    assert r.status_code == 400 and "non configuré" in r.json()["message"]


def test_tester_ok_puis_panne(demo, ollama):
    _activer(demo)
    assert _api(demo["admin"]).post("/api/admin/ia/tester/").json()["ok"] is True
    ollama["panne"] = httpx.ConnectError("Ollama arrêté")
    r = _api(demo["admin"]).post("/api/admin/ia/tester/").json()
    assert r["ok"] is False and r["etat"] == "hors_service"


@pytest.mark.parametrize("qui", ["prof", "eleve"])
def test_seul_l_admin_regle_l_ia(demo, qui):
    assert _api(demo[qui]).get("/api/admin/ia/").status_code == 403


# ---------------------------------------------------------------- T8 : l'IA propose un exercice

def _generer(demo, comp="VE4"):
    return _api(demo["prof"]).post("/api/contenus/generer/", {"competence": comp}, format="json")


def test_sans_ia_par_defaut_503_et_rien_ne_plante(demo, ollama):
    r = _generer(demo)
    assert r.status_code == 503 and r.json()["mode"] == "sans_ia"
    assert ollama["prompts"] == []  # l'IA n'est même pas appelée


def test_exercice_faux_de_l_ia_detecte_par_calcul(demo, ollama):
    _activer(demo)
    ollama["reponses"].append(EXO_FAUX)
    r = _generer(demo)
    assert r.status_code == 201
    d = r.json()
    assert (d["statut"], d["source"], d["modele"], d["simule"]) == ("brouillon", "ia", "qwen2.5:3b", False)
    assert d["contenu"]["verification"] == "faux" and d["contenu"]["calcul_attendu"] == "(5 ; −2)"
    assert d["contenu"]["affirmations"][0]["erreur"] is True
    # il arrive dans « Contenus à vérifier », jamais chez l'élève
    assert d["id"] in [c["id"] for c in _api(demo["prof"]).get("/api/contenus/").json()]
    assert d["id"] not in [e["id"] for e in _api(demo["eleve"]).get("/api/exercices/?competence=VE4").json()]
    assert JournalAction.objects.get(action="ia_exercice_genere").details["verification"] == "faux"


def test_exercice_juste_verifie_puis_valide_arrive_chez_l_eleve(demo, ollama):
    _activer(demo)
    ollama["reponses"].append(EXO_JUSTE)
    d = _generer(demo).json()
    assert d["contenu"]["verification"] == "verifie"
    _api(demo["prof"]).post(f"/api/contenus/{d['id']}/decision/", {"decision": "valider", "version": 1}, format="json")
    assert d["id"] in [e["id"] for e in _api(demo["eleve"]).get("/api/exercices/?competence=VE4").json()]


def test_aucune_donnee_d_eleve_envoyee_a_l_ia(demo, ollama):
    _activer(demo)
    ollama["reponses"] += [EXO_JUSTE, "Fais B moins A."]
    _generer(demo)
    _api(demo["eleve"]).post("/api/explication/VE4/reformuler/", {}, format="json")
    eleves = Utilisateur.objects.filter(role="eleve")
    for prompt in ollama["prompts"]:
        for e in eleves:
            assert e.identifiant not in prompt and e.nom_affichage not in prompt and str(e.id) not in prompt


def test_panne_pendant_la_generation_bascule_et_se_retablit(demo, ollama):
    _activer(demo)
    ollama["panne"] = httpx.ReadTimeout("trop long")
    r = _generer(demo)
    assert r.status_code == 503
    assert FournisseurIA.objects.get(type="local").etat == "hors_service"
    assert JournalAction.objects.filter(action="ia_hors_service").count() == 1
    # l'élève continue avec la banque validée
    assert len(_api(demo["eleve"]).get("/api/exercices/?competence=VE4").json()) == 4
    ollama["panne"] = None
    ollama["reponses"].append(EXO_JUSTE)
    assert _generer(demo).status_code == 201
    assert FournisseurIA.objects.get(type="local").etat == "ok"
    assert JournalAction.objects.filter(action="ia_retablie").count() == 1


def test_generer_reserve_au_prof_de_la_competence(demo, ollama):
    _activer(demo)
    assert _api(demo["eleve"]).post("/api/contenus/generer/", {"competence": "VE4"}, format="json").status_code == 403
    assert _generer(demo, "ZZ9").status_code == 404


# ---------------------------------------------------------------- E5 : reformuler (règle 3b)

def test_reformulation_pour_l_eleve_seulement_et_en_relecture(demo, ollama):
    _activer(demo)
    ollama["reponses"].append("Pour trouver AB, tu fais B moins A, pour x puis pour y.")
    r = _api(demo["eleve"]).post("/api/explication/VE4/reformuler/", {"langue": "fr"}, format="json")
    assert r.status_code == 201
    d = r.json()
    assert d["statut"] == "genere_ia" and "pas encore vérifié" in d["avertissement"] and d["modele"] == "qwen2.5:3b"
    t = ContenuTexte.objects.get(pk=d["id"])
    assert t.statut == "genere_ia" and t.valide_par is None
    # les autres élèves reçoivent toujours l'explication validée
    assert "tu fais B moins A" not in _api(demo["eleve2"]).get("/api/explication/VE4/").json()["texte"]
    # elle part en relecture chez le prof (T8)
    assert d["id"] in [c["id"] for c in _api(demo["prof"]).get("/api/contenus/").json()]
    # seul le texte validé a été envoyé à l'IA
    assert "arrivée moins départ" in ollama["prompts"][0]


def test_reformuler_sans_ia_503(demo):
    r = _api(demo["eleve"]).post("/api/explication/VE4/reformuler/", {}, format="json")
    assert r.status_code == 503 and "banque validée" in r.json()["message"]


def test_reformulation_avec_du_chinois_refusee(ollama):
    """Vu en vrai le 18/12 : qwen2.5 a écrit « tu en扣减去 la de A »."""
    ollama["reponses"] += ["tu prends x de B et tu en扣减去 la de A."] * 3
    with pytest.raises(IAIndisponible, match="alphabet latin"):
        Ollama().reformuler("AB = B − A", "fr", [])
    # une seule réponse en chinois : on redemande, et la deuxième est la bonne
    ollama["reponses"] += ["tu en扣减去 la de A.", "Tu fais « arrivée − départ » : AB = (xB − xA ; yB − yA), ça marche à 100 %."]
    assert Ollama().reformuler("AB = B − A", "fr", []).startswith("Tu fais")


def test_texte_refuse_ne_met_pas_l_ia_hors_service(demo, ollama):
    """Répétition du 19/12 : un texte en chinois avait mis toute l'IA « hors service »."""

    _activer(demo)
    ollama["reponses"] += ["你好"] * 3
    r = _api(demo["eleve"]).post("/api/explication/VE4/reformuler/", {}, format="json")
    assert r.status_code == 503
    assert FournisseurIA.objects.get(type="local").etat == "ok"
