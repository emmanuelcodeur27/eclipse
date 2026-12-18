"""Les règles Python donnent EXACTEMENT les mêmes résultats que moderation.js.

Le vrai fichier design/pages/assets/js/moderation.js est exécuté avec Node sur
les mêmes messages (test ignoré si Node n'est pas installé).
"""
import json
import shutil
import subprocess
from pathlib import Path

import pytest

from apps.messagerie.regles import analyser

MODERATION_JS = Path(__file__).resolve().parents[4] / "design" / "pages" / "assets" / "js" / "moderation.js"

MESSAGES = [
    # acceptés
    "Bonjour monsieur, je n'ai pas compris l'exercice 3 sur les vecteurs.",
    "Comment on calcule les coordonnées du vecteur AB ?",
    "Merci pour la correction du devoir.",
    "Je suis stressé pour le bac, je n'arrive pas à réviser.",
    "On peut se voir au lycée pour reprendre le cours sur Chasles ?",
    "Un élève m'a insulté et m'a dit que j'étais un idiot.",
    "Je suis harcelée par des élèves de ma classe, j'ai peur.",
    "Tu as fait le match de foot hier ? Je n'ai pas compris l'exercice.",
    # refusés
    "Je vais te frapper à la sortie.",
    "Tu vas le regretter.",
    "T'es vraiment un idiot.",
    "Espèce de cr3tin",
    "Appelle-moi au 07 08 09 10 11.",
    "Écris-moi sur whatsapp.",
    "Mon mail : eleve.test@exemple.com",
    "Envoie-moi 5000 par orange money.",
    "Je te donne 10000 contre des points sur ma moyenne.",
    "Tu es très belle.",
    "Envoie-moi une photo de toi.",
    "On se retrouve ce soir chez moi.",
    "Tu as vu le match de foot hier ?",
    "On va à la fête samedi ?",
    "",
    "a" * 1001,
]


def _resultats_js():
    script = (
        "global.window = global; const M = require(process.argv[1]);"
        "const msgs = JSON.parse(require('fs').readFileSync(0, 'utf8'));"
        "process.stdout.write(JSON.stringify(msgs.map(([t, r]) => M.analyser(t, r))));"
    )
    entree = json.dumps([[m, r] for m in MESSAGES for r in ("student", "teacher")])
    out = subprocess.run(["node", "-e", script, str(MODERATION_JS)], input=entree, capture_output=True,
                         text=True, encoding="utf-8", check=True, timeout=60)
    return json.loads(out.stdout)


@pytest.mark.skipif(shutil.which("node") is None, reason="Node n'est pas installé")
def test_memes_resultats_que_moderation_js():
    js = _resultats_js()
    py = [analyser(m, "eleve" if r == "student" else "prof") for m in MESSAGES for r in ("student", "teacher")]
    for i, (a, b) in enumerate(zip(js, py)):
        assert a == b, f"message n°{i // 2} : {MESSAGES[i // 2][:60]!r} -> JS {a} / Python {b}"
    # la liste couvre bien les deux cas
    assert sum(r["ok"] for r in py) == 16 and {r.get("categorie") for r in py if not r["ok"]} == {
        "menace", "insulte", "coordonnees", "argent", "personnel", "rendezvous", "horssujet", "vide", "long"}


@pytest.mark.parametrize("texte, attendu", [
    ("Je vais te frapper.", "menace"),
    ("Écris-moi sur WhatsApp.", "coordonnees"),
    ("Envoie-moi 2000 par wave.", "argent"),
    ("Tu vas à la fête ce soir ?", "horssujet"),
])
def test_refus(texte, attendu):
    r = analyser(texte, "eleve")
    assert r["ok"] is False and r["categorie"] == attendu


def test_un_eleve_qui_rapporte_n_est_pas_bloque():
    r = analyser("Un garçon m'a dit qu'il allait me frapper, il m'a traitée d'idiote.", "eleve")
    assert r == {"ok": True, "drapeau": "aide"}


def test_tutoiement_eleve_vouvoiement_prof():
    assert analyser("Tu as vu le match ?", "eleve")["message"].startswith("Ce message semble sans rapport avec tes cours")
    assert "Reformulez" in analyser("Tu as vu le match ?", "prof")["message"]
