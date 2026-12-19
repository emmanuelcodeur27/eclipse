"""Tests de la gestion des comptes par l'administrateur (tâche 5, Emmanuelcodeur)."""
from datetime import date

import pytest
from rest_framework.test import APIClient

from apps.comptes.models import Classe, Inscription, Utilisateur
from apps.systeme.models import JournalAction

pytestmark = pytest.mark.django_db


@pytest.fixture
def classe():
    return Classe.objects.create(nom="Seconde C1", serie="C", annee_scolaire="2026-2027", code_activation="C1")


@pytest.fixture
def admin():
    a = Utilisateur.objects.create_user("admin", "admin1234", role="admin", nom_affichage="Administrateur")
    c = APIClient()
    c.force_authenticate(a)
    return c


def _activer(code, pw="monmdp1"):
    return APIClient().post("/api/auth/activer/", {"code": code, "password": pw, "confirm": pw}, format="json")


# ---------- droits ----------

@pytest.mark.parametrize("role", ["enseignant", "eleve"])
def test_reserve_a_l_admin(role, classe):
    u = Utilisateur.objects.create_user("x-" + role, "secret12", role=role, nom_affichage="X")
    c = APIClient()
    c.force_authenticate(u)
    assert c.get("/api/admin/comptes/").status_code == 403
    assert c.post("/api/admin/comptes/", {"role": "enseignant", "identifiant": "a@b.ci", "nom_affichage": "Abc"},
                  format="json").status_code == 403


def test_sans_connexion_refuse():
    assert APIClient().get("/api/admin/comptes/").status_code == 403


# ---------- création ----------

def test_creer_un_prof_puis_il_s_active(admin):
    r = admin.post("/api/admin/comptes/", {"role": "enseignant", "identifiant": " M.Koffi@Ecole.CI ",
                                           "nom_affichage": "M. Koffi"}, format="json")
    assert r.status_code == 201
    f = r.json()
    assert f["identifiant"] == "m.koffi@ecole.ci"
    assert f["statut"] == "en_attente" and f["code_activation"]
    assert _activer(f["code_activation"]).status_code == 200
    connexion = APIClient().post("/api/auth/staff/", {"identifiant": "m.koffi@ecole.ci", "password": "monmdp1"},
                                 format="json")
    assert connexion.status_code == 200


def test_creer_un_eleve_dans_sa_classe(admin, classe):
    r = admin.post("/api/admin/comptes/", {"role": "eleve", "identifiant": "26c0101", "nom_affichage": "Awa Traoré",
                                           "classe_id": str(classe.id)}, format="json")
    assert r.status_code == 201
    assert r.json()["classe"] == "Seconde C1" and r.json()["identifiant"] == "26C0101"
    assert Inscription.objects.filter(eleve__identifiant="26C0101", classe=classe, date_sortie__isnull=True).exists()


@pytest.mark.parametrize("donnees,champ", [
    ({"role": "eleve", "identifiant": "26C0101", "nom_affichage": "Awa"}, "classe_id"),
    ({"role": "enseignant", "identifiant": "pas-un-email", "nom_affichage": "Prof"}, "identifiant"),
    ({"role": "eleve", "identifiant": "26-01!", "nom_affichage": "Awa", "classe_id": None}, "identifiant"),
    ({"role": "admin", "identifiant": "chef", "nom_affichage": "Chef"}, "role"),
])
def test_creation_refusee(admin, classe, donnees, champ):
    if "classe_id" in donnees and donnees["classe_id"] is None:
        donnees["classe_id"] = str(classe.id)
    r = admin.post("/api/admin/comptes/", donnees, format="json")
    assert r.status_code == 400 and champ in r.json()


def test_identifiant_deja_utilise(admin, classe):
    Utilisateur.objects.create_user("26C0101", "secret12", role="eleve", nom_affichage="Déjà là")
    r = admin.post("/api/admin/comptes/", {"role": "eleve", "identifiant": "26c0101", "nom_affichage": "Awa",
                                           "classe_id": str(classe.id)}, format="json")
    assert r.status_code == 400


# ---------- liste ----------

def test_liste_profs_puis_eleves_sans_donnees_pedagogiques(admin, classe):
    admin.post("/api/admin/comptes/", {"role": "eleve", "identifiant": "26C0101", "nom_affichage": "Awa",
                                       "classe_id": str(classe.id)}, format="json")
    admin.post("/api/admin/comptes/", {"role": "enseignant", "identifiant": "p@e.ci", "nom_affichage": "Prof"},
               format="json")
    liste = admin.get("/api/admin/comptes/").json()
    assert [f["role"] for f in liste] == ["enseignant", "eleve"]
    assert "code_activation" not in liste[0]  # le code n'est montré qu'à la création
    assert set(liste[1]) == {"id", "identifiant", "nom_affichage", "role", "statut", "code_expire_le",
                             "classe", "serie", "derniere_connexion"}


# ---------- import ----------

CSV = """nom ; matricule
Awa Traoré ; 26C0101
Moussa Koné ; 26c0102
Ab ; 26C0103
Fatou Diallo ; 26C0102
ligne sans separateur
Ibrahim Sow ; 26C0001
"""


def test_import_apercu_ne_cree_rien(admin, classe):
    Utilisateur.objects.create_user("26C0001", "secret12", role="eleve", nom_affichage="Existant")
    r = admin.post("/api/admin/comptes/import/", {"classe_id": str(classe.id), "csv": CSV}, format="json")
    assert r.status_code == 200
    d = r.json()
    assert [v["matricule"] for v in d["valides"]] == ["26C0101", "26C0102"]
    assert [e["ligne"] for e in d["erreurs"]] == [4, 5, 6, 7]
    assert Utilisateur.objects.count() == 2  # l'admin + l'existant : rien de créé


def test_import_confirme_cree_les_comptes_avec_codes(admin, classe):
    r = admin.post("/api/admin/comptes/import/", {"classe_id": str(classe.id), "csv": CSV, "confirmer": True},
                   format="json")
    assert r.status_code == 201
    crees = r.json()["crees"]
    assert len(crees) == 3  # 26C0101, 26C0102, 26C0001
    assert all(c["code_activation"] and c["classe"] == "Seconde C1" for c in crees)
    assert _activer(crees[0]["code_activation"]).status_code == 200
    assert JournalAction.objects.filter(action="import_classe").exists()


def test_import_limite_a_80(admin, classe):
    csv = "\n".join(f"Élève numéro {i} ; 26X{i:04d}" for i in range(81))
    r = admin.post("/api/admin/comptes/import/", {"classe_id": str(classe.id), "csv": csv}, format="json")
    assert r.status_code == 400


def test_import_classe_inconnue(admin):
    r = admin.post("/api/admin/comptes/import/", {"classe_id": "00000000-0000-0000-0000-000000000000",
                                                  "csv": "Awa ; 26C0101"}, format="json")
    assert r.status_code == 400


# ---------- code, désactivation ----------

def test_reinitialiser_le_code(admin):
    prof = Utilisateur.objects.create_user("p@e.ci", "ancien12", role="enseignant", nom_affichage="Prof")
    r = admin.post(f"/api/admin/comptes/{prof.id}/code/")
    assert r.status_code == 200 and r.json()["statut"] == "en_attente"
    ancien = APIClient().post("/api/auth/staff/", {"identifiant": "p@e.ci", "password": "ancien12"}, format="json")
    assert ancien.status_code == 400  # l'ancien mot de passe ne marche plus
    assert _activer(r.json()["code_activation"]).status_code == 200


def test_desactiver_puis_reactiver(admin):
    prof = Utilisateur.objects.create_user("p@e.ci", "secret12", role="enseignant", nom_affichage="Prof")
    assert admin.post(f"/api/admin/comptes/{prof.id}/desactiver/").json()["statut"] == "desactive"
    login = lambda: APIClient().post("/api/auth/staff/", {"identifiant": "p@e.ci", "password": "secret12"},
                                     format="json").status_code
    assert login() == 400
    assert admin.post(f"/api/admin/comptes/{prof.id}/reactiver/").json()["statut"] == "actif"
    assert login() == 200
    actions = set(JournalAction.objects.values_list("action", flat=True))
    assert {"compte_desactive", "compte_reactive"} <= actions


def test_un_admin_ne_peut_pas_etre_gere_ici(admin):
    autre_admin = Utilisateur.objects.create_user("admin2", "secret12", role="admin", nom_affichage="Admin 2")
    assert admin.post(f"/api/admin/comptes/{autre_admin.id}/desactiver/").status_code == 404


def test_journal_creation_sans_le_code(admin):
    r = admin.post("/api/admin/comptes/", {"role": "enseignant", "identifiant": "p@e.ci", "nom_affichage": "Prof"},
                   format="json")
    j = JournalAction.objects.get(action="compte_cree")
    assert r.json()["code_activation"] not in str(j.details)


def test_eleve_cree_et_date_entree(admin, classe):
    admin.post("/api/admin/comptes/", {"role": "eleve", "identifiant": "26C0101", "nom_affichage": "Awa",
                                       "classe_id": str(classe.id)}, format="json")
    assert Inscription.objects.get(eleve__identifiant="26C0101").date_entree == date.today()


def test_liste_des_classes_pour_l_admin(admin, classe):
    admin.post("/api/admin/comptes/", {"role": "eleve", "identifiant": "26C0101", "nom_affichage": "Awa",
                                       "classe_id": str(classe.id)}, format="json")
    assert admin.get("/api/admin/classes/").json() == [
        {"id": str(classe.id), "nom": "Seconde C1", "serie": "C", "annee_scolaire": "2026-2027", "effectif": 1}
    ]
    prof = Utilisateur.objects.create_user("p@e.ci", "secret12", role="enseignant", nom_affichage="Prof")
    c = APIClient()
    c.force_authenticate(prof)
    assert c.get("/api/admin/classes/").status_code == 403


def test_moi_donne_la_classe_de_l_eleve(admin, classe):
    admin.post("/api/admin/comptes/", {"role": "eleve", "identifiant": "26C0101", "nom_affichage": "Awa",
                                       "classe_id": str(classe.id)}, format="json")
    e = Utilisateur.objects.get(identifiant="26C0101")
    c = APIClient()
    c.force_authenticate(e)
    assert c.get("/api/moi/").json()["classe"] == {"nom": "Seconde C1", "serie": "C"}



def test_nouveau_prof_avec_nouvelle_classe():
    """Soutenance : l'admin crée un prof neuf et lui confie une classe neuve (série C) ;
    un élève neuf y est inscrit ; le prof neuf voit cet élève (règle 4)."""
    import io
    from django.core.management import call_command
    from apps.comptes.models import Affectation
    call_command("charger_demo", stdout=io.StringIO())
    a = APIClient(); a.force_authenticate(Utilisateur.objects.get(identifiant="admin"))
    r = a.post("/api/admin/comptes/", {"role": "enseignant", "identifiant": "neuf@ecole.ci",
                                       "nom_affichage": "Prof Neuf", "nouvelle_classe": "Seconde C3"}, format="json")
    assert r.status_code == 201 and r.json()["classe"] == "Seconde C3" and r.json()["code_activation"]
    c3 = Classe.objects.get(nom="Seconde C3")
    assert c3.serie == "C" and Affectation.objects.get(classe=c3, date_fin__isnull=True).enseignant.identifiant == "neuf@ecole.ci"
    assert _activer(r.json()["code_activation"]).status_code == 200
    r = a.post("/api/admin/comptes/", {"role": "eleve", "identifiant": "26C0901", "nom_affichage": "Élève Neuf",
                                       "classe_id": str(c3.id)}, format="json")
    assert r.status_code == 201
    prof = APIClient(); prof.force_authenticate(Utilisateur.objects.get(identifiant="neuf@ecole.ci"))
    assert [c["nom"] for c in prof.get("/api/classes/").json()] == ["Seconde C3"]
    eleves = prof.get(f"/api/classes/{c3.id}/maitrises/").json()["eleves"]
    assert [e["id"] for e in eleves] == ["26C0901"]
    r = a.post("/api/admin/comptes/", {"role": "enseignant", "identifiant": "autre@ecole.ci",
                                       "nom_affichage": "Autre Prof", "nouvelle_classe": "seconde c3"}, format="json")
    assert r.status_code == 400
