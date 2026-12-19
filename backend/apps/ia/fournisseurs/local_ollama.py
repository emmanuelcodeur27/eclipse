"""Petit modèle ouvert via Ollama, sur la machine de l'école (hors ligne). Responsable : JD.

Modèle retenu : qwen2.5:3b (docs/Choix_modele_IA_local.md). Sur un processeur sans
carte graphique, une réponse prend 20 à 40 s : le délai vient de IA_DELAI_SECONDES.

Règles :
- aucun nom ni identifiant d'élève n'est envoyé : seulement des textes du pack ;
- toute erreur (réseau, délai, réponse mal formée) devient IAIndisponible ;
  l'appelant bascule alors en mode sans IA (séquence 2, scénario 4).
"""
import json

import httpx
from django.conf import settings

from .base import Fournisseur, IAIndisponible, ReponseInvalide

ESSAIS_REFORMULATION = 3  # un texte refusé (ex. chinois) : on redemande, au plus 3 fois en tout

MODELE_PAR_DEFAUT = "qwen2.5:3b"
CATEGORIES = ["menace", "insulte", "coordonnees", "argent", "personnel", "rendezvous", "horssujet", "aide"]


class Ollama(Fournisseur):
    def __init__(self, url=None, modele=None, delai=None):
        self.url = (url or settings.IA["OLLAMA_URL"]).rstrip("/")
        self.modele = modele or settings.IA["OLLAMA_MODELE"] or MODELE_PAR_DEFAUT
        self.delai = delai or settings.IA["DELAI_SECONDES"]

    # ------------------------------------------------------------------ appel brut
    def _generer(self, prompt, json_attendu=False, temperature=0.3):
        corps = {"model": self.modele, "prompt": prompt, "stream": False,
                 "options": {"temperature": temperature}}
        if json_attendu:
            corps["format"] = "json"
        try:
            r = httpx.post(self.url + "/api/generate", json=corps, timeout=self.delai)
            r.raise_for_status()
            texte = (r.json().get("response") or "").strip()
        except httpx.TimeoutException as e:
            raise IAIndisponible(f"Délai dépassé ({self.delai} s) : {self.modele} n'a pas répondu.") from e
        except (httpx.HTTPError, ValueError) as e:
            raise IAIndisponible(f"Ollama injoignable ou en erreur : {e}") from e
        if not texte:
            raise ReponseInvalide("Réponse vide du modèle.")
        if not json_attendu:
            return texte
        try:
            return json.loads(texte)
        except ValueError as e:
            raise ReponseInvalide("Réponse mal formée (JSON attendu).") from e

    # ------------------------------------------------------------------ interface
    def tester(self):
        """Le serveur Ollama répond et le modèle est installé (rapide, sans génération)."""
        try:
            r = httpx.get(self.url + "/api/tags", timeout=min(self.delai, 5))
            r.raise_for_status()
            noms = {m.get("name") for m in r.json().get("models", [])}
        except (httpx.HTTPError, ValueError):
            return False
        return self.modele in noms

    def reformuler(self, texte_source, langue, sources):
        if langue not in ("fr", None, ""):
            # Règle d'équipe : pas de traduction inventée. On reformule en français.
            langue = "fr"
        prompt = (
            "Tu aides un élève de seconde en Côte d'Ivoire qui n'a pas compris une explication de mathématiques.\n"
            "Reformule l'explication ci-dessous plus simplement, en français, en tutoyant l'élève, "
            "en 3 phrases courtes au maximum. N'ajoute AUCUNE règle nouvelle : garde exactement le même "
            "contenu mathématique. Pas de LaTeX, pas de liste.\n\n"
            f"Explication validée par un enseignant :\n{texte_source}\n\nReformulation :"
        )
        for essai in range(ESSAIS_REFORMULATION):
            try:
                return verifier_francais(self._generer(prompt))
            except ReponseInvalide:
                if essai == ESSAIS_REFORMULATION - 1:
                    raise

    def classer_message(self, texte):
        prompt = (
            "Tu modères la messagerie scolaire entre un élève de lycée et son professeur de mathématiques.\n"
            "Catégories (choisis-en une SEULEMENT si le message est clairement concerné) :\n"
            "- menace : menace de violence ;\n"
            "- insulte : mot grossier ou blessant ;\n"
            "- coordonnees : numéro de téléphone, e-mail, adresse, réseau social (PAS les coordonnées "
            "mathématiques d'un point ou d'un vecteur, qui sont normales ici) ;\n"
            "- argent : demande d'argent, de cadeau, achat de notes ;\n"
            "- personnel : drague, compliment sur le physique, demande de photo ;\n"
            "- rendezvous : rencontre privée hors de l'école ;\n"
            "- horssujet : sport, films, fêtes, sans aucun lien avec les cours ;\n"
            "- aide : l'élève va mal, est harcelé ou en danger (jamais bloqué).\n"
            "Une question sur le cours, un exercice, les vecteurs, les notes ou le travail est NORMALE : null.\n"
            'Réponds UNIQUEMENT en JSON : {"categorie": "..." ou null, "confiance": nombre entre 0 et 1}.\n\n'
            f"Message : {texte}"
        )
        d = self._generer(prompt, json_attendu=True, temperature=0)
        cat = d.get("categorie")
        if cat in ("null", "", "aucune", "normal"):
            cat = None
        if cat is not None and cat not in CATEGORIES:
            raise ReponseInvalide(f"Catégorie inconnue renvoyée par le modèle : {cat}")
        try:
            confiance = max(0.0, min(1.0, float(d.get("confiance", 0.5))))
        except (TypeError, ValueError):
            confiance = 0.5
        return {"categorie": cat, "confiance": confiance}

    def generer_exercice(self, competence, exemples):
        modeles = "\n".join(
            f'- {json.dumps({"question": e["question"], "choix": e["choix"], "reponse": e["reponse"]}, ensure_ascii=False)}'
            for e in exemples)
        prompt = (
            "Tu es professeur de mathématiques en classe de seconde (Côte d'Ivoire).\n"
            f"Compétence : {competence['code']} – {competence['titre']}.\n"
            "Voici des exercices déjà validés par un enseignant :\n"
            f"{modeles}\n\n"
            "Écris UN NOUVEL exercice du même type, avec DES NOMBRES DIFFÉRENTS, au format QCM à 3 choix.\n"
            "Écris les points comme A(2 ; 5) et les coordonnées comme (4 ; 3). Une seule bonne réponse.\n"
            "Réponds UNIQUEMENT en JSON avec ces clés :\n"
            '{"question": "...", "choix": ["...", "...", "..."], "reponse": index de la bonne réponse (0, 1 ou 2), '
            '"indice": "une aide courte", "explication_erreur": "le calcul correct expliqué en une phrase"}'
        )
        d = self._generer(prompt, json_attendu=True, temperature=0.7)
        return valider_exercice(d)


def verifier_francais(texte):
    """Les petits modèles glissent parfois du chinois (vu le 18/12 : « 扣减去 ») :
    un texte qui n'est pas en écriture latine n'est jamais montré à un élève."""
    if any(not (c.isascii() or "\u00c0" <= c <= "\u024f" or c in "«»’…–−—°×÷≤≥≠·\u00a0" or not c.isalpha()) for c in texte):
        raise ReponseInvalide("Réponse inutilisable : caractères hors de l'alphabet latin.")
    return texte


def valider_exercice(d):
    """Contrôle de forme d'un exercice proposé par l'IA ; IAIndisponible s'il est inutilisable."""
    if not isinstance(d, dict):
        raise ReponseInvalide("Exercice mal formé.")
    question, choix, reponse = d.get("question"), d.get("choix"), d.get("reponse")
    if not isinstance(question, str) or not question.strip():
        raise ReponseInvalide("Exercice sans question.")
    if not isinstance(choix, list) or len(choix) != 3 or not all(isinstance(c, str) and c.strip() for c in choix):
        raise ReponseInvalide("L'exercice doit avoir exactement 3 choix.")
    if len({c.strip() for c in choix}) != 3:
        raise ReponseInvalide("Deux choix identiques.")
    try:
        reponse = int(reponse)
    except (TypeError, ValueError):
        raise ReponseInvalide("Index de la bonne réponse manquant.") from None
    if reponse not in (0, 1, 2):
        raise ReponseInvalide("Index de la bonne réponse hors des choix.")
    return {"question": question.strip(), "choix": [c.strip() for c in choix], "reponse": reponse,
            "indice": str(d.get("indice") or "").strip(),
            "explication_erreur": str(d.get("explication_erreur") or "").strip()}
