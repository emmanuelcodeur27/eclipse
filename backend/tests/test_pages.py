"""Les pages du design sont servies par Django (tâche 7, assemblage)."""
import pytest
from django.test import Client


@pytest.mark.parametrize("url,texte", [
    ("/", "Quel est votre statut"),
    ("/eleves/connexion.html", 'data-auth="student-login"'),
    ("/administrateur/comptes.html", 'data-page="comptes"'),
    ("/assets/js/commun.js", "SARAH_SIMULATION"),
])
def test_page_servie(url, texte):
    r = Client().get(url)
    assert r.status_code == 200
    assert texte in b"".join(r.streaming_content).decode("utf-8")


@pytest.mark.django_db
def test_l_api_reste_prioritaire():
    assert Client().get("/api/sante/").status_code == 200
