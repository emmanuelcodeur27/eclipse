"""Compare les modèles Ollama locaux : temps de réponse, vitesse, réponses.

Utilise seulement la bibliothèque standard (aucun pip).
Usage : python comparer_modeles.py <fichier_resultats.md>
"""
import json
import sys
import time
import urllib.request

MODELES = ["qwen2.5:3b", "llama3.2:3b"]
URL = "http://localhost:11434/api/generate"

QUESTIONS = [
    "Explique simplement l'addition de fractions de même dénominateur "
    "à un élève de seconde, en 5 phrases maximum.",
    "Reformule plus simplement, pour un élève qui lit difficilement le "
    "français : « Un nombre premier est un entier naturel qui admet "
    "exactement deux diviseurs distincts : 1 et lui-même. »",
    "Un élève a écrit 1/4 + 2/4 = 3/8. Explique-lui son erreur avec "
    "bienveillance, en 4 phrases maximum.",
]


def interroger(modele, question):
    corps = json.dumps(
        {"model": modele, "prompt": question, "stream": False}
    ).encode("utf-8")
    req = urllib.request.Request(
        URL, data=corps, headers={"Content-Type": "application/json"}
    )
    debut = time.perf_counter()
    with urllib.request.urlopen(req, timeout=300) as rep:
        donnees = json.loads(rep.read().decode("utf-8"))
    total = time.perf_counter() - debut
    nb = donnees.get("eval_count", 0)
    duree_gen = donnees.get("eval_duration", 0) / 1e9
    vitesse = nb / duree_gen if duree_gen else 0
    return donnees.get("response", "").strip(), total, vitesse


def main():
    sortie = sys.argv[1] if len(sys.argv) > 1 else "resultats_modeles.md"
    lignes = ["# Comparaison des modèles Ollama (Mesuré en démo)", ""]
    resume = []
    for modele in MODELES:
        print(f"== {modele} : chargement (1re question plus lente) ==")
        lignes += [f"## {modele}", ""]
        temps = []
        for i, q in enumerate(QUESTIONS, 1):
            try:
                texte, total, vitesse = interroger(modele, q)
            except Exception as e:  # modèle absent, Ollama arrêté...
                print(f"  question {i} : ERREUR {e}")
                lignes += [f"### Question {i}", f"ERREUR : {e}", ""]
                continue
            temps.append(total)
            print(f"  question {i} : {total:.1f} s, {vitesse:.1f} tokens/s")
            lignes += [
                f"### Question {i} ({total:.1f} s, {vitesse:.1f} tokens/s)",
                f"> {q}",
                "",
                texte,
                "",
            ]
        if temps:
            resume.append((modele, temps[0], sum(temps[1:]) / max(len(temps) - 1, 1)))
    lignes += ["## Résumé", "", "| Modèle | 1re réponse (avec chargement) | Moyenne ensuite |", "|---|---|---|"]
    for m, premier, moyen in resume:
        lignes.append(f"| {m} | {premier:.1f} s | {moyen:.1f} s |")
    with open(sortie, "w", encoding="utf-8") as f:
        f.write("\n".join(lignes) + "\n")
    print(f"\nRésultats complets : {sortie}")


if __name__ == "__main__":
    main()
