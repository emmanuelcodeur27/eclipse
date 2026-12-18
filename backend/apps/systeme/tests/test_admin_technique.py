"""Tests de la page A1 : paramètres, sauvegarde, export (tâche 6, Emmanuelcodeur)."""
import json

import pytest
from django.core.management import call_command
from rest_framework.test import APIClient

from apps.comptes.activation import generer_code_activation
from apps.comptes.models import Utilisateur
from apps.systeme.models import JournalAction, ParametreSysteme, Sauvegarde
from apps.systeme.parametres import valeur

pytestmark = pytest.mark.django_db


@pytest.fixture
def admin():
    a = Utilisateur.objects.create_user("admin", "admin1234", role="admin", nom_affichage="Administrateur")
    c = APIClient()
    c.force_authenticate(a)
    return c


@pytest.fixture(autouse=True)
def dossier_sauvegardes(settings, tmp_path):
    settings.SAUVEGARDES_DIR = tmp_path / "sauvegardes"


# ---------- droits ----------

@pytest.mark.parametrize("url", ["/api/admin/parametres/", "/api/admin/sauvegardes/", "/api/admin/export/"])
@pytest.mark.parametrize("role", ["enseignant", "eleve"])
def test_reserve_a_l_admin(url, role):
    u = Utilisateur.objects.create_user("x-" + role, "secret12", role=role, nom_affichage="X")
    c = APIClient()
    c.force_authenticate(u)
    assert c.get(url).status_code == 403
    assert APIClient().get(url).status_code == 403


# ---------- paramètres ----------

def test_valeurs_par_defaut(admin):
    d = {p["cle"]: p["valeur"] for p in admin.get("/api/admin/parametres/").json()}
    assert d == {"delai_validation_h": 24, "blocage_refus_j": 7}


def test_modifier_un_parametre_et_journal(admin):
    r = admin.put("/api/admin/parametres/", {"delai_validation_h": 48}, format="json")
    assert r.status_code == 200
    assert valeur("delai_validation_h") == 48
    j = JournalAction.objects.get(action="parametre_modifie")
    assert j.objet_id == "delai_validation_h" and j.details == {"ancien": 24, "nouveau": 48}


@pytest.mark.parametrize("donnees", [
    {"delai_validation_h": "24h"},
    {"delai_validation_h": 0},
    {"blocage_refus_j": 61},
    {"inconnu": 3},
    {},
])
def test_valeur_refusee_rien_n_est_change(admin, donnees):
    r = admin.put("/api/admin/parametres/", donnees, format="json")
    assert r.status_code == 400
    assert not ParametreSysteme.objects.exists()


def test_un_refus_annule_tout_l_envoi(admin):
    r = admin.put("/api/admin/parametres/", {"delai_validation_h": 12, "blocage_refus_j": "x"}, format="json")
    assert r.status_code == 400 and "blocage_refus_j" in r.json()
    assert valeur("delai_validation_h") == 24


def test_charger_demo_cree_les_parametres_sans_ecraser():
    call_command("charger_demo", stdout=open("nul" if __import__("os").name == "nt" else "/dev/null", "w"))
    assert valeur("delai_validation_h") == 24
    ParametreSysteme.objects.filter(cle="delai_validation_h").update(valeur=36)
    call_command("charger_demo", stdout=open("nul" if __import__("os").name == "nt" else "/dev/null", "w"))
    assert valeur("delai_validation_h") == 36


# ---------- sauvegarde ----------

def test_sauvegarde_json_verifiee_sans_secret_lisible(admin, settings):
    r = admin.post("/api/admin/sauvegardes/")
    assert r.status_code == 201
    d = r.json()
    assert d["verifiee"] is True and d["objets"] >= 1 and d["format"] == "json"
    fichiers = list(settings.SAUVEGARDES_DIR.glob("*.json"))
    assert len(fichiers) == 1
    contenu = json.loads(fichiers[0].read_text(encoding="utf-8"))
    assert any(o["model"] == "comptes.utilisateur" for o in contenu)
    assert Sauvegarde.objects.count() == 1
    assert JournalAction.objects.filter(action="sauvegarde_creee").exists()


def test_liste_des_sauvegardes(admin):
    admin.post("/api/admin/sauvegardes/")
    admin.post("/api/admin/sauvegardes/")
    liste = admin.get("/api/admin/sauvegardes/").json()
    assert len(liste) == 2 and "chemin" not in liste[0]


# ---------- export ----------

def _peupler():
    Utilisateur.objects.create_user("p@e.ci", "secret12", role="enseignant", nom_affichage="Prof Koffi")
    e = Utilisateur.objects.create_user("26C0101", None, role="eleve", nom_affichage="Awa Traoré")
    return generer_code_activation(e)


def test_export_csv_comptes_sans_secret(admin):
    code = _peupler()
    r = admin.get("/api/admin/export/?format=csv")
    assert r.status_code == 200 and r["Content-Type"].startswith("text/csv")
    texte = r.content.decode("utf-8-sig")
    lignes = texte.strip().splitlines()
    assert lignes[0] == "identifiant;nom_affichage;role;statut;classe;serie;langue_ui"
    assert "p@e.ci;Prof Koffi;enseignant;actif" in lignes[1]
    assert "26C0101;Awa Traoré;eleve;en_attente" in lignes[2]
    assert code not in texte and "argon2" not in texte and "admin" not in texte


def test_export_json(admin):
    _peupler()
    r = admin.get("/api/admin/export/?format=json")
    assert r.status_code == 200
    d = json.loads(r.content.decode("utf-8"))
    assert d["donnees"] == "simulées"
    assert {c["identifiant"] for c in d["comptes"]} == {"p@e.ci", "26C0101"}
    assert "password" not in r.content.decode("utf-8")
    assert JournalAction.objects.filter(action="export").exists()


def test_export_format_inconnu(admin):
    assert admin.get("/api/admin/export/?format=xml").status_code == 400
