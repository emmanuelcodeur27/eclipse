"""Tests de importer_packs (Raphaël) : le vrai pack Vecteurs et des packs cassés."""
import io
import json
import shutil

import pytest
from django.conf import settings
from django.core.management import CommandError, call_command

from apps.comptes.models import Utilisateur
from apps.contenus.models import Competence, ContenuTexte, Exercice, Pack, Prerequis

pytestmark = pytest.mark.django_db


@pytest.fixture
def prof():
    return Utilisateur.objects.create_user("prof@dave.demo", "prof123", role="enseignant", nom_affichage="Prof Démo")


def _importer(**kw):
    out, err = io.StringIO(), io.StringIO()
    call_command("importer_packs", valide_par="prof@dave.demo", stdout=out, stderr=err, **kw)
    return out.getvalue() + err.getvalue()


def test_import_du_pack_vecteurs(prof):
    sortie = _importer()
    assert "importé" in sortie
    pack = Pack.objects.get(matiere="Mathématiques", serie="C")
    assert pack.completude == "complet" and pack.version == "1.0"
    assert list(pack.competences.values_list("code", flat=True)) == ["VE1", "VE2", "VE3", "VE4", "VE5", "VE6"]
    assert Prerequis.objects.filter(competence__pack=pack).count() == 7
    ex = Exercice.objects.filter(competence__pack=pack)
    assert ex.count() == 24
    assert all(e.statut == "valide" and e.valide_par == prof for e in ex)  # règle 3
    for e in ex:  # la bonne réponse est bien dans les choix
        assert e.enonce["choix"][e.reponse_attendue["index"]] == e.reponse_attendue["texte"]
    assert ContenuTexte.objects.filter(pack=pack, type="explication", langue="fr", statut="valide").count() == 6


def test_relancer_ne_cree_pas_de_doublon(prof):
    _importer()
    assert "déjà importé" in _importer()
    assert Pack.objects.count() == 1 and Exercice.objects.count() == 24


def test_valideur_obligatoire_et_enseignant():
    Utilisateur.objects.create_user("admin", "admin1234", role="admin", nom_affichage="Admin")
    with pytest.raises(CommandError):
        call_command("importer_packs", valide_par="admin", stdout=io.StringIO())


@pytest.fixture
def copie(tmp_path):
    """Copie du dossier packs/ que l'on peut casser."""
    shutil.copytree(settings.PACKS_DIR / "schemas", tmp_path / "schemas")
    shutil.copytree(settings.PACKS_DIR / "serie_C" / "mathematiques", tmp_path / "serie_C" / "mathematiques")
    return tmp_path / "serie_C" / "mathematiques"


def _modifier(dossier, nom, fn):
    p = dossier / f"{nom}.json"
    d = json.loads(p.read_text(encoding="utf-8"))
    fn(d)
    p.write_text(json.dumps(d, ensure_ascii=False), encoding="utf-8")


@pytest.mark.parametrize("nom,casse,message", [
    ("competences", lambda d: d["prerequis"].append(["VE1", "VE6"]), "cycle"),
    ("competences", lambda d: d["prerequis"].append(["VE9", "VE1"]), "inconnue"),
    ("questions", lambda d: d["questions"][0].update(reponse=7), "hors des choix"),
    ("questions", lambda d: d["questions"][0].update(difficulte=9), "schéma"),
    ("meta", lambda d: d.update(serie="Z"), "schéma"),
    ("meta", lambda d: d.update(serie="A"), "schéma"),  # seule la série C existe
    ("questions", lambda d: d.update(questions=[q for q in d["questions"] if q["competence"] != "VE3"][:]), "VE3"),
])
def test_pack_casse_refuse_rien_importe(prof, copie, nom, casse, message):
    _modifier(copie, nom, casse)
    err = io.StringIO()
    with pytest.raises(CommandError):
        call_command("importer_packs", valide_par="prof@dave.demo", dossier=str(copie.parent.parent),
                     stdout=io.StringIO(), stderr=err)
    assert message in err.getvalue()
    assert Pack.objects.count() == 0 and Competence.objects.count() == 0


def test_json_illisible_refuse(prof, copie):
    (copie / "glossaire.json").write_text("{ pas du json", encoding="utf-8")
    with pytest.raises(CommandError):
        call_command("importer_packs", valide_par="prof@dave.demo", dossier=str(copie.parent.parent),
                     stdout=io.StringIO(), stderr=io.StringIO())
