"""Tests de charger_demo (tâche 2, Emmanuelcodeur)."""
import pytest
from django.core.management import call_command
from rest_framework.test import APIClient

from apps.comptes.models import Classe, Inscription, Utilisateur

pytestmark = pytest.mark.django_db


def test_cree_les_comptes_et_la_classe():
    call_command("charger_demo")
    assert set(Utilisateur.objects.values_list("identifiant", "role")) == {
        ("prof@dave.demo", "enseignant"), ("prof2@dave.demo", "enseignant"), ("admin", "admin"),
        ("26C0001", "eleve"), ("26C0002", "eleve"), ("26C0003", "eleve"),
    }
    classe = Classe.objects.get(nom="Seconde C1")
    assert classe.serie == "C"
    assert Inscription.objects.filter(classe=classe, date_sortie__isnull=True).count() == 3


def test_relancer_ne_cree_pas_de_doublon():
    call_command("charger_demo")
    call_command("charger_demo")
    assert Utilisateur.objects.count() == 6
    assert Classe.objects.count() == 2  # Seconde C1 (prof 1, 3 élèves), Seconde C2 (prof 2)
    assert Inscription.objects.count() == 3


def test_relancer_ne_change_pas_un_mot_de_passe_modifie():
    call_command("charger_demo")
    prof = Utilisateur.objects.get(identifiant="prof@dave.demo")
    prof.set_password("nouveau1")
    prof.save()
    call_command("charger_demo")
    prof.refresh_from_db()
    assert prof.check_password("nouveau1")


@pytest.mark.parametrize("route,donnees,role", [
    ("/api/auth/staff/", {"identifiant": "prof@dave.demo", "password": "prof123"}, "enseignant"),
    ("/api/auth/staff/", {"identifiant": "admin", "password": "admin1234"}, "admin"),
    ("/api/auth/eleve/", {"matricule": "26C0001", "password": "eleve123"}, "eleve"),
    ("/api/auth/eleve/", {"matricule": "26C0002", "password": "eleve123"}, "eleve"),
])
def test_les_comptes_de_demo_peuvent_se_connecter(route, donnees, role):
    call_command("charger_demo")
    r = APIClient().post(route, donnees, format="json")
    assert r.status_code == 200
    assert r.json()["role"] == role


def test_eleve_3_s_active_avec_demo03():
    call_command("charger_demo")
    api = APIClient()
    r = api.post("/api/auth/activer/", {"code": "DEMO03", "password": "eleve123", "confirm": "eleve123"}, format="json")
    assert r.status_code == 200
    assert r.json()["identifiant"] == "26C0003"
    call_command("charger_demo")  # relancer ne remet pas de code sur un compte déjà activé
    assert Utilisateur.objects.get(identifiant="26C0003").code_activation_hash is None


def test_pack_importe_et_prof_affecte_a_sa_classe():
    from apps.comptes.models import Affectation
    from apps.contenus.models import Pack
    call_command("charger_demo")
    call_command("charger_demo")  # relancer : ni doublon de pack, ni doublon d'affectation
    assert Pack.objects.filter(matiere="Mathématiques", serie="C").count() == 1
    assert sorted(Affectation.objects.values_list("enseignant__identifiant", "classe__nom", "date_fin")) == [
        ("prof2@dave.demo", "Seconde C2", None), ("prof@dave.demo", "Seconde C1", None)]
    api = APIClient()
    api.post("/api/auth/staff/", {"identifiant": "prof@dave.demo", "password": "prof123"}, format="json")
    classes = api.get("/api/classes/").json()
    assert [(c["nom"], c["effectif"], c["matieres"]) for c in classes] == [("Seconde C1", 3, ["Mathématiques"])]
