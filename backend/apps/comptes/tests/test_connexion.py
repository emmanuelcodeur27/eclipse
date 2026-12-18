"""Tests de la connexion (tâche 1, Emmanuelcodeur). Base de test effacée à la fin."""
import pytest
from rest_framework.test import APIClient

from apps.comptes.models import Utilisateur

pytestmark = pytest.mark.django_db


@pytest.fixture
def comptes():
    return {
        "eleve": Utilisateur.objects.create_user("26C0001", "eleve123", role="eleve", nom_affichage="Élève Démo Un"),
        "prof": Utilisateur.objects.create_user("prof@dave.demo", "prof123", role="enseignant", nom_affichage="Prof Démo"),
        "admin": Utilisateur.objects.create_user("admin", "admin1234", role="admin", nom_affichage="Administrateur"),
    }


@pytest.fixture
def api():
    return APIClient()


def test_eleve_se_connecte(api, comptes):
    r = api.post("/api/auth/eleve/", {"matricule": " 26c0001 ", "password": "eleve123"}, format="json")
    assert r.status_code == 200
    assert r.json()["role"] == "eleve"
    assert "password" not in r.json()
    assert api.get("/api/moi/").json()["identifiant"] == "26C0001"


def test_eleve_mauvais_mot_de_passe(api, comptes):
    r = api.post("/api/auth/eleve/", {"matricule": "26C0001", "password": "faux"}, format="json")
    assert r.status_code == 400
    assert r.json()["message"] == "Matricule ou mot de passe incorrect."
    assert api.get("/api/moi/").status_code == 403


def test_matricule_inconnu_meme_message(api, comptes):
    r = api.post("/api/auth/eleve/", {"matricule": "XXX", "password": "eleve123"}, format="json")
    assert r.json()["message"] == "Matricule ou mot de passe incorrect."


@pytest.mark.parametrize("ident,pw,role", [
    ("PROF@dave.demo", "prof123", "enseignant"),
    ("admin", "admin1234", "admin"),
])
def test_prof_et_admin_se_connectent(api, comptes, ident, pw, role):
    r = api.post("/api/auth/staff/", {"identifiant": ident, "password": pw}, format="json")
    assert r.status_code == 200
    assert r.json()["role"] == role


def test_eleve_refuse_sur_connexion_staff(api, comptes):
    r = api.post("/api/auth/staff/", {"identifiant": "26c0001", "password": "eleve123"}, format="json")
    assert r.status_code == 400


def test_prof_refuse_sur_connexion_eleve(api, comptes):
    r = api.post("/api/auth/eleve/", {"matricule": "prof@dave.demo", "password": "prof123"}, format="json")
    assert r.status_code == 400


def test_compte_desactive_refuse(api, comptes):
    comptes["prof"].actif = False
    comptes["prof"].save()
    r = api.post("/api/auth/staff/", {"identifiant": "prof@dave.demo", "password": "prof123"}, format="json")
    assert r.status_code == 400


def test_champs_manquants(api, comptes):
    assert api.post("/api/auth/eleve/", {"matricule": ""}, format="json").status_code == 400


def test_moi_sans_connexion(api):
    assert api.get("/api/moi/").status_code == 403


def test_deconnexion(api, comptes):
    api.post("/api/auth/staff/", {"identifiant": "admin", "password": "admin1234"}, format="json")
    assert api.get("/api/moi/").status_code == 200
    assert api.post("/api/auth/deconnexion/").status_code == 204
    assert api.get("/api/moi/").status_code == 403


def test_jeton_csrf_comme_le_navigateur(comptes):
    """Une fois connecté, une requête POST sans jeton CSRF est refusée."""
    nav = APIClient(enforce_csrf_checks=True)
    jeton = nav.get("/api/auth/csrf/").json()["csrftoken"]
    r = nav.post("/api/auth/staff/", {"identifiant": "prof@dave.demo", "password": "prof123"},
                 format="json", HTTP_X_CSRFTOKEN=jeton)
    assert r.status_code == 200
    assert nav.post("/api/auth/deconnexion/").status_code == 403
    jeton = nav.cookies["csrftoken"].value
    assert nav.post("/api/auth/deconnexion/", HTTP_X_CSRFTOKEN=jeton).status_code == 204
