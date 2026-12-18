"""Tests de GET /api/classes/ (tâche 3, Emmanuelcodeur).

Le pack est créé ici uniquement dans la base de test (effacée à la fin) :
les vrais packs sont la partie de Raphaël.
"""
from datetime import date

import pytest
from rest_framework.test import APIClient

from apps.comptes.models import Affectation, Classe, Inscription, Utilisateur
from apps.contenus.models import Pack

pytestmark = pytest.mark.django_db


def _user(ident, role):
    return Utilisateur.objects.create_user(ident, "secret12", role=role, nom_affichage=ident)


def _client(user):
    c = APIClient()
    c.force_authenticate(user)
    return c


@pytest.fixture
def ecole():
    prof = _user("prof@dave.demo", "enseignant")
    autre_prof = _user("autre@dave.demo", "enseignant")
    maths = Pack.objects.create(matiere="Mathématiques", serie="C", version="1", completude="complet")
    pc = Pack.objects.create(matiere="Physique-Chimie", serie="C", version="1", completude="complet")
    c1 = Classe.objects.create(nom="Seconde C1", serie="C", annee_scolaire="2026-2027", code_activation="C1")
    c2 = Classe.objects.create(nom="Seconde C2", serie="C", annee_scolaire="2026-2027", code_activation="C2")
    debut = date(2026, 9, 1)
    Affectation.objects.create(classe=c1, pack=maths, enseignant=prof, date_debut=debut)
    Affectation.objects.create(classe=c1, pack=pc, enseignant=prof, date_debut=debut)
    Affectation.objects.create(classe=c2, pack=maths, enseignant=autre_prof, date_debut=debut)
    for i in range(3):
        Inscription.objects.create(classe=c1, eleve=_user(f"E{i}", "eleve"), date_entree=debut)
    sorti = _user("SORTI", "eleve")
    Inscription.objects.create(classe=c1, eleve=sorti, date_entree=debut, date_sortie=date(2026, 11, 1))
    return {"prof": prof, "autre_prof": autre_prof, "c1": c1, "c2": c2, "maths": maths}


def test_prof_voit_sa_classe_une_seule_fois(ecole):
    r = _client(ecole["prof"]).get("/api/classes/")
    assert r.status_code == 200
    data = r.json()
    assert len(data) == 1  # deux matières dans la même classe : une seule ligne
    assert data[0]["nom"] == "Seconde C1"
    assert data[0]["serie"] == "C"
    assert data[0]["matieres"] == ["Mathématiques", "Physique-Chimie"]


def test_effectif_ne_compte_que_les_eleves_presents(ecole):
    data = _client(ecole["prof"]).get("/api/classes/").json()
    assert data[0]["effectif"] == 3  # l'élève sorti n'est pas compté


def test_prof_ne_voit_pas_la_classe_d_un_autre(ecole):
    noms = [c["nom"] for c in _client(ecole["prof"]).get("/api/classes/").json()]
    assert "Seconde C2" not in noms
    noms_autre = [c["nom"] for c in _client(ecole["autre_prof"]).get("/api/classes/").json()]
    assert noms_autre == ["Seconde C2"]


def test_affectation_terminee_n_apparait_plus(ecole):
    Affectation.objects.filter(enseignant=ecole["autre_prof"]).update(date_fin=date(2026, 12, 1))
    assert _client(ecole["autre_prof"]).get("/api/classes/").json() == []


def test_pas_de_code_d_activation_dans_la_reponse(ecole):
    data = _client(ecole["prof"]).get("/api/classes/").json()
    assert "code_activation" not in data[0]


def test_prof_sans_classe_liste_vide():
    prof = _user("nouveau@dave.demo", "enseignant")
    assert _client(prof).get("/api/classes/").json() == []


@pytest.mark.parametrize("role", ["eleve", "admin"])
def test_autres_roles_refuses(ecole, role):
    assert _client(_user("x-" + role, role)).get("/api/classes/").status_code == 403


def test_sans_connexion_refuse():
    assert APIClient().get("/api/classes/").status_code == 403
