"""API de la messagerie modérée : accès (règle 4), règles, IA (simulée), IA en panne."""
import io
import json

import httpx
import pytest
from django.core.management import call_command
from rest_framework.test import APIClient

from apps.comptes.models import Utilisateur
from apps.messagerie.models import Message, MessageRefuse

pytestmark = pytest.mark.django_db


class _Rep:
    def __init__(self, d):
        self._d = d

    def raise_for_status(self):
        pass

    def json(self):
        return self._d


@pytest.fixture
def ia(monkeypatch):
    """Faux Ollama : renvoie l'avis donné (dict) ; garde les prompts ; panne possible."""
    etat = {"avis": {"categorie": None, "confiance": 0.9}, "prompts": [], "panne": None, "delais": []}

    def post(url, json=None, timeout=None):
        etat["prompts"].append(json["prompt"])
        etat["delais"].append(timeout)
        if etat["panne"]:
            raise etat["panne"]
        return _Rep({"response": __import__("json").dumps(etat["avis"])})

    monkeypatch.setattr(httpx, "post", post)
    return etat


@pytest.fixture
def demo():
    call_command("charger_demo", stdout=io.StringIO())
    u = {k: Utilisateur.objects.get(identifiant=i) for k, i in
         [("prof", "prof@dave.demo"), ("prof2", "prof2@dave.demo"), ("eleve", "26C0001"), ("eleve2", "26C0002"), ("admin", "admin")]}
    return u


def _api(u):
    c = APIClient()
    c.force_authenticate(u)
    return c


def _ia_locale(demo):
    assert _api(demo["admin"]).put("/api/admin/ia/", {"type": "local"}, format="json").status_code == 200


def _ecrire_au_prof(demo, texte, qui="eleve"):
    return _api(demo[qui]).post("/api/messages/", {"prof": "prof@dave.demo", "texte": texte}, format="json")


# ---------------------------------------------------------------- contrôle d'accès (règle 4)

def test_prof_d_une_autre_classe_refuse(demo):
    r = _api(demo["prof2"]).post("/api/messages/", {"eleve": "26C0001", "texte": "Bonjour, revoyez le cours."}, format="json")
    assert r.status_code == 403
    assert _api(demo["prof2"]).get("/api/messages/?eleve=26C0001").status_code == 403
    assert _api(demo["eleve"]).post("/api/messages/", {"prof": "prof2@dave.demo", "texte": "Bonjour"}, format="json").status_code == 403


def test_admin_n_a_pas_de_messagerie(demo):
    assert _api(demo["admin"]).get("/api/messages/?eleve=26C0001").status_code == 403


def test_un_eleve_ne_lit_pas_le_fil_d_un_autre(demo):
    _ecrire_au_prof(demo, "Je n'ai pas compris le vecteur AB.")
    # l'élève 2 n'obtient que SON fil avec ce prof : vide
    assert _api(demo["eleve2"]).get("/api/messages/?prof=prof@dave.demo").json() == []


def test_conversations(demo):
    _ecrire_au_prof(demo, "Je n'ai pas compris le vecteur AB.")
    profs = _api(demo["eleve"]).get("/api/messages/conversations/").json()
    assert [p["identifiant"] for p in profs] == ["prof@dave.demo"]
    eleves = _api(demo["prof"]).get("/api/messages/conversations/").json()
    un = next(e for e in eleves if e["identifiant"] == "26C0001")
    assert un["classe"] == "Seconde C1" and un["non_lus"] == 1 and un["dernier"]["texte"].startswith("Je n'ai pas compris")
    assert _api(demo["prof2"]).get("/api/messages/conversations/").json() == []


# ---------------------------------------------------------------- règles (sans IA)

def test_mode_sans_ia_regles_seules_et_a_relire(demo, ia):
    r = _ecrire_au_prof(demo, "Je n'ai pas compris l'exercice sur les vecteurs.")
    assert r.status_code == 201 and r.json()["drapeau"] == "a_relire" and r.json()["moteur"] == "regles"
    assert ia["prompts"] == []


def test_refus_par_les_regles_422_rien_n_est_transmis(demo, ia):
    _ia_locale(demo)
    r = _ecrire_au_prof(demo, "Écris-moi sur WhatsApp au 07 08 09 10 11.")
    assert r.status_code == 422
    assert r.json()["categorie"] == "coordonnees" and r.json()["moteur"] == "regles"
    assert "Pour ta sécurité" in r.json()["message"]
    assert Message.objects.count() == 0
    refus = MessageRefuse.objects.get()
    assert (refus.categorie, refus.moteur, refus.destinataire.identifiant) == ("coordonnees", "regles", "prof@dave.demo")
    assert ia["prompts"] == []  # bloqué avant l'IA


def test_le_prof_aussi_est_modere_et_vouvoye(demo):
    r = _api(demo["prof"]).post("/api/messages/", {"eleve": "26C0001", "texte": "Tu es très belle."}, format="json")
    assert r.status_code == 422 and r.json()["categorie"] == "personnel" and "Reformulez" in r.json()["message"]


@pytest.mark.parametrize("texte, cat", [("", "vide"), ("x" * 1001, "long")])
def test_vide_ou_trop_long(demo, texte, cat):
    r = _ecrire_au_prof(demo, texte)
    assert r.status_code == 422 and r.json()["categorie"] == cat
    assert MessageRefuse.objects.count() == 0


# ---------------------------------------------------------------- IA (simulée)

def test_l_ia_bloque_ce_que_les_regles_ratent(demo, ia):
    _ia_locale(demo)
    ia["avis"] = {"categorie": "personnel", "confiance": 0.92}
    r = _ecrire_au_prof(demo, "Monsieur, vous avez un charme fou, on pourrait discuter d'autre chose.")
    assert r.status_code == 422 and r.json()["moteur"] == "ia" and r.json()["categorie"] == "personnel"
    assert MessageRefuse.objects.get().moteur == "ia" and Message.objects.count() == 0


def test_ia_peu_sure_d_elle_ne_bloque_pas(demo, ia):
    _ia_locale(demo)
    ia["avis"] = {"categorie": "horssujet", "confiance": 0.4}
    r = _ecrire_au_prof(demo, "Est-ce que la composition est jeudi ?")
    assert r.status_code == 201 and r.json()["drapeau"] is None and r.json()["moteur"] == "regles+ia"


def test_l_ia_signale_une_demande_d_aide(demo, ia):
    _ia_locale(demo)
    ia["avis"] = {"categorie": "aide", "confiance": 0.8}
    r = _ecrire_au_prof(demo, "Je n'y arrive plus du tout, je veux tout arrêter.")
    assert r.status_code == 201 and r.json()["drapeau"] == "aide"


def test_un_signalement_n_est_jamais_bloque_meme_si_l_ia_dit_insulte(demo, ia):
    _ia_locale(demo)
    ia["avis"] = {"categorie": "insulte", "confiance": 0.95}
    r = _ecrire_au_prof(demo, "Des élèves m'ont insultée et m'ont dit que j'étais une idiote.")
    assert r.status_code == 201 and r.json()["drapeau"] == "aide"


def test_ia_en_panne_regles_seules_a_relire_et_journal(demo, ia):
    _ia_locale(demo)
    ia["panne"] = httpx.ReadTimeout("trop long")
    r = _ecrire_au_prof(demo, "Je n'ai pas compris la relation de Chasles.")
    assert r.status_code == 201 and r.json()["drapeau"] == "a_relire" and r.json()["moteur"] == "regles"
    assert ia["delais"] == [60]  # délai court de la messagerie, pas 3 minutes


def test_aucune_identite_d_eleve_envoyee_a_l_ia(demo, ia):
    _ia_locale(demo)
    _ecrire_au_prof(demo, "Je n'ai pas compris l'exercice 2.")
    e = demo["eleve"]
    for p in ia["prompts"]:
        assert e.identifiant not in p and e.nom_affichage not in p and str(e.id) not in p


# ---------------------------------------------------------------- fil et lecture

def test_fil_et_marque_lu(demo, ia):
    _ecrire_au_prof(demo, "Je n'ai pas compris l'exercice 2.")
    _api(demo["prof"]).post("/api/messages/", {"eleve": "26C0001", "texte": "Relis l'exemple du cours, puis refais-le."}, format="json")
    fil = _api(demo["prof"]).get("/api/messages/?eleve=26C0001").json()
    assert [m["auteur"] for m in fil] == ["eleve", "prof"]
    assert Message.objects.get(auteur="eleve").lu is True  # le prof l'a ouvert
    assert Message.objects.get(auteur="prof").lu is False
    assert json.dumps(fil)  # sérialisable


def test_coordonnees_d_un_vecteur_jamais_bloquees_par_l_ia(demo, ia):
    """Cas réel du 18/12 : qwen2.5 a classé cette question en « coordonnees » (confiance élevée)."""
    _ia_locale(demo)
    ia["avis"] = {"categorie": "coordonnees", "confiance": 0.9}
    r = _ecrire_au_prof(demo, "Bonjour monsieur, je n'ai pas compris comment calculer les coordonnées du vecteur AB.")
    assert r.status_code == 201 and MessageRefuse.objects.count() == 0
    assert "PAS les coordonnées" in ia["prompts"][0]
