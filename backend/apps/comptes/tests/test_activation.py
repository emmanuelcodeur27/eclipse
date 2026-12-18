"""Tests de l'activation par code (tâche 4, Emmanuelcodeur)."""
from datetime import timedelta

import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.comptes.activation import generer_code_activation, hacher
from apps.comptes.models import Utilisateur
from apps.systeme.models import JournalAction

pytestmark = pytest.mark.django_db
MSG = "Code invalide ou expiré. Vérifiez-le avec votre professeur ou l'administrateur."


@pytest.fixture
def eleve_a_activer():
    u = Utilisateur.objects.create_user("26C0003", None, role="eleve", nom_affichage="Élève Démo Trois")
    code = generer_code_activation(u)
    return u, code


def _activer(api, code, pw="monmdp1", confirm=None, langue="dyu"):
    return api.post("/api/auth/activer/", {"code": code, "password": pw, "confirm": confirm or pw, "langue": langue},
                    format="json")


def test_code_genere_lisible_et_stocke_hache(eleve_a_activer):
    u, code = eleve_a_activer
    u.refresh_from_db()
    assert len(code) == 7 and code[4] == "-"
    assert not set(code.replace("-", "")) & set("O0I1L")
    assert u.code_activation_hash == hacher(code) and code not in u.code_activation_hash
    assert not u.has_usable_password()


def test_compte_en_attente_ne_peut_pas_se_connecter(eleve_a_activer):
    r = APIClient().post("/api/auth/eleve/", {"matricule": "26C0003", "password": ""}, format="json")
    assert r.status_code == 400


def test_activation_reussie_puis_connexion_par_pc2(eleve_a_activer):
    u, code = eleve_a_activer
    api = APIClient()
    r = _activer(api, code.lower().replace("-", " "))  # saisie approximative acceptée
    assert r.status_code == 200
    assert r.json()["identifiant"] == "26C0003"
    assert r.json()["langue_ui"] == "dyu"
    assert api.get("/api/moi/").status_code == 403  # pas de session : il faut passer par la connexion (PC2)
    u.refresh_from_db()
    assert u.code_activation_hash is None
    r2 = APIClient().post("/api/auth/eleve/", {"matricule": "26C0003", "password": "monmdp1"}, format="json")
    assert r2.status_code == 200


def test_code_utilise_une_seule_fois(eleve_a_activer):
    _, code = eleve_a_activer
    assert _activer(APIClient(), code).status_code == 200
    r = _activer(APIClient(), code, pw="autremdp")
    assert r.status_code == 400 and r.json()["message"] == MSG


def test_code_expire(eleve_a_activer):
    u, code = eleve_a_activer
    Utilisateur.objects.filter(pk=u.pk).update(code_expire_le=timezone.now() - timedelta(minutes=1))
    r = _activer(APIClient(), code)
    assert r.status_code == 400 and r.json()["message"] == MSG


def test_code_inconnu(eleve_a_activer):
    r = _activer(APIClient(), "ZZZZ-ZZ")
    assert r.status_code == 400 and r.json()["message"] == MSG


def test_compte_desactive_refuse(eleve_a_activer):
    u, code = eleve_a_activer
    Utilisateur.objects.filter(pk=u.pk).update(actif=False)
    assert _activer(APIClient(), code).status_code == 400


@pytest.mark.parametrize("pw,confirm", [("monmdp1", "different"), ("court", "court")])
def test_mot_de_passe_refuse(eleve_a_activer, pw, confirm):
    _, code = eleve_a_activer
    assert _activer(APIClient(), code, pw=pw, confirm=confirm).status_code == 400


def test_langue_invalide(eleve_a_activer):
    _, code = eleve_a_activer
    assert _activer(APIClient(), code, langue="en").status_code == 400


def test_mot_de_passe_refuse_ne_consomme_pas_le_code(eleve_a_activer):
    _, code = eleve_a_activer
    _activer(APIClient(), code, pw="court", confirm="court")
    assert _activer(APIClient(), code).status_code == 200


def test_activation_journalisee(eleve_a_activer):
    u, code = eleve_a_activer
    _activer(APIClient(), code)
    j = JournalAction.objects.get(action="activation_compte")
    assert j.acteur == u and j.objet_id == str(u.pk)


def test_nouveau_code_remplace_l_ancien(eleve_a_activer):
    u, ancien = eleve_a_activer
    nouveau = generer_code_activation(u)
    assert _activer(APIClient(), ancien).status_code == 400
    assert _activer(APIClient(), nouveau).status_code == 200
