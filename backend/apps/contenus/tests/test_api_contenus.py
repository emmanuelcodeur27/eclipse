"""Tests des routes packs, explication, admin/packs (Raphaël)."""
import io
from datetime import date

import pytest
from django.core.management import call_command
from rest_framework.test import APIClient

from apps.comptes.models import Classe, Inscription, Utilisateur
from apps.contenus.models import ContenuTexte, Pack

pytestmark = pytest.mark.django_db


@pytest.fixture
def monde():
    prof = Utilisateur.objects.create_user("prof@dave.demo", "prof123", role="enseignant", nom_affichage="Prof Démo")
    call_command("importer_packs", valide_par="prof@dave.demo", stdout=io.StringIO())
    Pack.objects.create(matiere="SVT", serie="C", version="0.1", completude="squelette", langues=["fr"])
    eleve_c = Utilisateur.objects.create_user("26C0001", "eleve123", role="eleve", nom_affichage="Élève C")
    eleve_sans = Utilisateur.objects.create_user("26C0099", "eleve123", role="eleve", nom_affichage="Sans classe")
    c = Classe.objects.create(nom="Seconde C1", serie="C", annee_scolaire="2026-2027", code_activation="XC")
    Inscription.objects.create(classe=c, eleve=eleve_c, date_entree=date.today())
    admin = Utilisateur.objects.create_user("admin", "admin1234", role="admin", nom_affichage="Admin")
    return {"prof": prof, "c": eleve_c, "sans": eleve_sans, "admin": admin}


def _api(u):
    c = APIClient()
    c.force_authenticate(u)
    return c


def test_eleve_recoit_les_packs_de_sa_serie(monde):
    r = _api(monde["c"]).get("/api/packs/")
    assert [(p["matiere"], p["serie"]) for p in r.json()] == [("Mathématiques", "C"), ("SVT", "C")]
    p = r.json()[0]
    assert p["nb_competences"] == 6 and p["nb_exercices"] == 24
    ve5 = next(c for c in p["competences"] if c["code"] == "VE5")
    assert ve5["prerequis"] == ["VE3", "VE4"]
    assert _api(monde["sans"]).get("/api/packs/").json() == []  # pas de classe : aucun pack


def test_prof_voit_les_packs(monde):
    assert {p["matiere"] for p in _api(monde["prof"]).get("/api/packs/?serie=c").json()} == {"Mathématiques", "SVT"}


def test_packs_sans_connexion_refuse():
    assert APIClient().get("/api/packs/").status_code == 403


def test_explication_en_francais(monde):
    r = _api(monde["c"]).get("/api/explication/ve4/")
    assert r.status_code == 200
    d = r.json()
    assert d["competence"] == "VE4" and d["langue"] == "fr" and d["traduction_disponible"] is True
    assert "arrivée moins départ" in d["texte"] and d["exemple"] and d["source"]
    assert any(t["terme"] == "coordonnées" for t in d["glossaire"])


def test_langue_absente_on_garde_le_francais(monde):
    d = _api(monde["c"]).get("/api/explication/VE4/?langue=dyu").json()
    assert d["langue_demandee"] == "dyu" and d["langue"] == "fr" and d["traduction_disponible"] is False


def test_traduction_non_validee_pas_montree(monde):
    base = ContenuTexte.objects.get(competence__code="VE4", type="explication", langue="fr")
    ContenuTexte.objects.create(pack=base.pack, competence=base.competence, type="explication", langue="dyu",
                                texte=base.texte, statut="brouillon")  # règle 3 : pas encore relue
    assert _api(monde["c"]).get("/api/explication/VE4/?langue=dyu").json()["langue"] == "fr"


def test_explication_introuvable(monde):
    assert _api(monde["sans"]).get("/api/explication/VE4/").status_code == 404  # pas de classe
    assert _api(monde["c"]).get("/api/explication/ZZ9/").status_code == 404


def test_admin_packs(monde):
    r = _api(monde["admin"]).get("/api/admin/packs/")
    assert r.status_code == 200
    d = {p["matiere"]: p for p in r.json()}
    assert d["SVT"]["completude_libelle"] == "En préparation" and d["SVT"]["nb_competences"] == 0
    assert d["Mathématiques"]["completude_libelle"] == "Complet"
    assert _api(monde["prof"]).get("/api/admin/packs/").status_code == 403
