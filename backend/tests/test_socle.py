"""Tests du socle commun (Emmanuelcodeur). Lancer : pytest (dans backend/)."""
import pytest
from django.core.exceptions import ValidationError

from apps.communs.exceptions import ConflitVersion
from apps.communs.versions import enregistrer_si_version
from apps.comptes.models import Classe, Utilisateur
from apps.contenus.models import Competence, Pack
from apps.recherche.models import SimulationRun
from apps.suivi.models import Activite, Groupe
from apps.systeme.models import ParametreSysteme

pytestmark = pytest.mark.django_db


def test_sante(client):
    r = client.get("/api/sante/")
    assert r.status_code == 200
    assert r.json() == {"serveur": "ok", "base": "ok"}


def test_mot_de_passe_hache_argon2():
    u = Utilisateur.objects.create_user("prof@test", "secret12", role="enseignant", nom_affichage="Prof")
    assert u.password.startswith("argon2")
    assert u.check_password("secret12")


def _activite():
    classe = Classe.objects.create(nom="2nde C1", serie="C", annee_scolaire="2026-2027", code_activation="X1")
    pack = Pack.objects.create(matiere="Maths", serie="C", version="1", completude="complet")
    comp = Competence.objects.create(pack=pack, code="F1", titre="Fractions")
    groupe = Groupe.objects.create(classe=classe, pack=pack, nom="G1", competence_cible=comp)
    return Activite.objects.create(groupe=groupe, consigne="v1")


def test_version_ok_puis_conflit_409():
    a = _activite()
    a2 = enregistrer_si_version(Activite, a.pk, version_client=1, champs={"consigne": "prof A"})
    assert a2.version == 2
    with pytest.raises(ConflitVersion) as e:
        enregistrer_si_version(Activite, a.pk, version_client=1, champs={"consigne": "prof B"})
    assert e.value.status_code == 409
    assert e.value.version_serveur == 2
    assert Activite.objects.get(pk=a.pk).consigne == "prof A"


def test_parametre_type_verifie():
    p = ParametreSysteme(cle="delai_validation_h", type="entier", valeur="24h")
    with pytest.raises(ValidationError):
        p.full_clean()
    ParametreSysteme(cle="delai_validation_h", type="entier", valeur=24).full_clean()


def test_simulation_toujours_simule():
    s = SimulationRun(hypothese="h", graine_aleatoire=42)
    s.etiquette = "Réel"
    s.save()
    assert SimulationRun.objects.get(pk=s.pk).etiquette == "Simulé"
