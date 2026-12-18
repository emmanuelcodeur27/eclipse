"""Tests du moteur (Raphaël) sur les cas partagés avec la copie JavaScript de la PWA."""
import json
from pathlib import Path

import pytest

from apps.moteur.lacune import GrapheInvalide, trouver_lacune, verifier_graphe
from apps.moteur.maitrise import maj_maitrise

CAS = json.loads((Path(__file__).parent / "cas_moteur.json").read_text(encoding="utf-8"))


@pytest.mark.parametrize("cas", CAS["maj_maitrise"], ids=lambda c: c["nom"])
def test_maj_maitrise_cas_partages(cas):
    r = maj_maitrise(cas["p_avant"], cas["correct"], cas["p_slip"], cas["p_guess"], cas["p_apprentissage"])
    assert r == pytest.approx(cas["attendu"], abs=1e-4)


def test_maj_maitrise_valeur_calculee_a_la_main():
    # p=0,3 ; juste : 0,27 / (0,27 + 0,14) = 0,6585 ; puis + (1 − 0,6585) × 0,1 = 0,6927
    assert maj_maitrise(0.3, True, 0.1, 0.2) == pytest.approx(0.6927, abs=1e-4)


def test_juste_fait_monter_faux_fait_baisser():
    assert maj_maitrise(0.5, True, 0.1, 0.25) > 0.5
    assert maj_maitrise(0.5, False, 0.1, 0.25, p_apprentissage=0) < 0.5


def test_reste_entre_0_et_1():
    for p in (0, 0.01, 0.5, 0.99, 1):
        for ok in (True, False):
            assert 0 <= maj_maitrise(p, ok, 0.1, 0.33) <= 1


def test_probabilite_invalide_refusee():
    with pytest.raises(ValueError):
        maj_maitrise(1.5, True, 0.1, 0.2)


@pytest.mark.parametrize("cas", CAS["trouver_lacune"], ids=lambda c: c["nom"])
def test_trouver_lacune_cas_partages(cas):
    r = trouver_lacune(cas["maitrises"], cas["prerequis"], cas["seuil"])
    assert r["competence"] == cas["attendu"]["competence"]
    assert r["confiance"] == pytest.approx(cas["attendu"]["confiance"], abs=1e-2)


def test_lacune_explicable():
    cas = CAS["trouver_lacune"][0]
    f = trouver_lacune(cas["maitrises"], cas["prerequis"])["facteurs"]
    assert f["prerequis_maitrises"] == ["VE1"]
    assert f["bloque"] == ["VE5", "VE6"]
    assert f["competences_sous_seuil"] == ["VE4", "VE5", "VE6"]
    assert f["donnees_utilisees"] == 6 and f["incertitude"] == pytest.approx(0.3)  # confiance 0,5 + 0,5 × 0,4 = 0,7
    assert "VE4" in f["raison"]


def test_graphe_sans_cycle_accepte():
    g = verifier_graphe(CAS["trouver_lacune"][0]["prerequis"])
    assert g.number_of_nodes() == 6


@pytest.mark.parametrize("prerequis", [
    [["VE2", "VE1"], ["VE1", "VE2"]],
    [["VE2", "VE1"], ["VE3", "VE2"], ["VE1", "VE3"]],
    [["VE1", "VE1"]],
])
def test_graphe_avec_cycle_refuse(prerequis):
    with pytest.raises(GrapheInvalide):
        verifier_graphe(prerequis)
