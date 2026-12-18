"""Vérification par calcul des exercices de l'IA (scénario 5).

Les deux premiers cas sont les VRAIES réponses de qwen2.5:3b relevées le 18/12.
"""
from apps.ia.verification import calcul_attendu, verifier_exercice


def _ex(question, choix, reponse, explication=""):
    return {"question": question, "choix": choix, "reponse": reponse, "explication_erreur": explication}


def test_vraie_erreur_qwen_1_bonne_reponse_absente():
    v = verifier_exercice(_ex("A(2 ; 5) et B(7 ; 3). Coordonnées du vecteur AB ?",
                              ["(−3 ; −2)", "(5 ; 2)", "(−5 ; −3)"], 0))
    assert v["statut"] == "faux" and v["attendu"] == "(5 ; −2)"
    a = v["affirmations"][0]
    assert a["erreur"] is True and a["source"] is None
    assert "AB = B − A = (5 ; −2)" in a["verification"] and "pas parmi les choix" in a["verification"]


def test_vraie_erreur_qwen_2():
    v = verifier_exercice(_ex("A(2 ; 5) et B(6 ; 3). Quelles sont les coordonnées du vecteur AB ?",
                              ["(2 ; 2)", "(−2 ; 2)", "(2 ; −2)"], 0))
    assert v["statut"] == "faux" and v["attendu"] == "(4 ; −2)"


def test_bonne_reponse_presente_mais_mauvais_index():
    v = verifier_exercice(_ex("A(1 ; 2) et B(4 ; 7). Coordonnées du vecteur AB ?", ["(5 ; 9)", "(3 ; 5)", "(−3 ; −5)"], 0))
    assert v["statut"] == "faux" and "mauvais" in v["affirmations"][0]["verification"]


def test_exercice_juste_verifie_avec_source():
    v = verifier_exercice(_ex("A(2 ; 5) et B(6 ; 8). Coordonnées du vecteur AB ?", ["(4 ; 3)", "(−4 ; −3)", "(8 ; 13)"], 0,
                              "AB = (6 − 2 ; 8 − 5)."))
    assert v["statut"] == "verifie"
    assert v["affirmations"][0]["source"].startswith("Vérifié par calcul automatique : AB = B − A = (4 ; 3)")
    # le texte libre de l'IA reste à relire par le prof
    assert v["affirmations"][1]["source"] is None


def test_vecteur_dans_l_autre_sens_et_tiret_simple():
    assert calcul_attendu("A(3 ; -6) et B(1 ; 2). Coordonnées du vecteur BA ?") == ("BA", (2, -8))


def test_non_verifiable_dit_honnetement():
    v = verifier_exercice(_ex("A(1 ; 1) et le vecteur AB a pour coordonnées (2 ; −3). Coordonnées de B ?",
                              ["(3 ; −2)", "(−1 ; 4)", "(1 ; −3)"], 0))
    assert v["statut"] == "non_verifiable" and v["attendu"] is None
    assert "à vérifier par l'enseignant" in v["affirmations"][0]["verification"]
