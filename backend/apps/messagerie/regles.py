"""Filtre à règles de la messagerie : portage EXACT de design/pages/assets/js/moderation.js.

Rapide et sans IA : c'est le filet de sécurité, appliqué AVANT le modèle d'IA et
seul quand l'IA est indisponible. Les tests vérifient que les résultats sont les
mêmes que ceux de moderation.js sur les mêmes messages.

analyser(texte, role) -> {"ok": True, "drapeau": None | "aide"}
                       | {"ok": False, "categorie": ..., "message": ...}
role : "eleve" (tutoiement) ou "prof" (vouvoiement).
"""
import re
import unicodedata

LONGUEUR_MAX = 1000


def normaliser(texte):
    """Minuscules, sans accents, chiffres « leet » courants, lettres répétées réduites."""
    t = str(texte or "").lower()
    t = "".join(c for c in unicodedata.normalize("NFD", t) if not ("\u0300" <= c <= "\u036f"))
    t = re.sub(r"[’`]", "'", t)
    t = t.replace("0", "o")
    t = re.sub(r"1(?=[a-z])", "i", t)
    t = re.sub(r"3(?=[a-z])", "e", t)
    t = re.sub(r"4(?=[a-z])", "a", t)
    t = t.replace("@", "a").replace("$", "s")
    t = re.sub(r"([a-z])\1{2,}", r"\1\1", t)
    t = re.sub(r"\s+", " ", t)
    return " " + t + " "


def mot(liste):
    return re.compile(r"(^|[^a-z])(" + "|".join(liste) + r")(?=[^a-z]|$)")


# ---- Contextes qui PROTÈGENT un message (ne pas bloquer à tort) ----
SCOLAIRE = mot(["cours", "exercices?", "devoirs?", "lecons?", "sujets?", "notes?", "examens?", "bac", "bepc", r"interro\w*", "evaluations?", "classe",
                "maths?", "mathematiques?", "physique", "chimie", "svt", "francais", "anglais", "histoire", r"geo\w*", r"philo\w*", "fractions?", "vecteurs?", r"colineai\w*", "coordonnees", "chasles", "equations?", "inequations?",
                "intervalles?", "competences?", "explications?", "expliquer", "comprends?", "comprendre", "compris", "questions?", "corrections?", "corriger", "diagnostic", "revisions?",
                "reviser", "apprendre", "apprentissages?", "orientation", "series?", "filieres?", "professeur", "prof", "monsieur", "madame", "absences?", "absent", "retard",
                "aide", "aider", "difficultes?", "resultats?", "moyenne", "progres", "travail", "travailler", r"calcul\w*", "methode", "reponses?", "chapitre", "manuel", "parcours",
                "recommandations?", "remediation", "consolidation", "audio", "glossaire", "sujet"])
BIEN_ETRE = mot([r"stress\w*", r"angoiss\w*", "triste", r"deprim\w*", "malade", "peur", r"fatigu\w*", r"decourag\w*", "seule?", "mal-etre", r"souffr\w*", r"pleur\w*",
                 "famille", "parents?", "maison", "orientation", "avenir", "metier", "confiance", "motivation", "motive", r"harcel\w*", "aidez", "aide-moi", "aidez-moi", "dormir"])
# Signalement : la personne RAPPORTE ce qu'elle a subi (on ne bloque pas les mots rapportés).
SIGNALEMENT = re.compile(r"(m'a (dit|ecrit|envoye|traitee?|insultee?|menacee?|touchee?|frappee?)|m'ont (dit|ecrit|envoye|traitee?|insultee?|menacee?|frappee?)|me (harcele|harcelent|menace|menacent|insulte|insultent|frappe|frappent|traite|traitent)|on se moque|se moquent|j'ai peur|je suis harcelee?|harcelement)")

_INSULTES = mot(["con", "conne", "connard", "connasse", "salaud", "salope", "pute", "putain", "encule", "batard", "merde", "idiote?", "imbecile", "debile",
                 "cretin", "cretine", "abruti", "abrutie", "fdp", "ntm", "nique", "niquer", "pd", "bouffon", "mongol", "attarde", "gros porc", "sale chien", "ta gueule", "ferme ta gueule", "stupide"])
_RESEAUX = mot(["whatsapp", "whatsap", "facebook", "fb", "messenger", "insta", "instagram", "snap", "snapchat", "tiktok", "telegram", "ton numero", "mon numero", "votre numero"])
_ARGENT = mot(["orange money", "mtn money", "moov money", "mobile money", "wave", "western union", "transfert d'argent"])
_AFFECTION = mot(["je t'aime", "je vous aime", "bisous?", "mon coeur", "ma cherie", "mon cheri", "mon amour", "bebe", "chouchou"])
_SEXE = mot(["nude", "nudes", "sexe", "sexy"])
_LOISIRS = mot(["match", "foot", "football", "ligue des champions", "film", "films", "netflix", "serie tele", "jeux? video", "playstation", "ps5", "free fire",
                "fete", "soiree", "boite de nuit", "maquis", "concert", "copine", "copain", "drague", "draguer", "paris sportifs?", "pari", "parier", "chanson", "clip"])


def _s(motif, n):
    return re.search(motif, n) is not None


def _menace(n, brut):
    return (_s(r"(je vais|j'vais|on va|je vais venir) (te|vous|t') ?(tuer|frapper|taper|casser|defoncer|niquer|retrouver|egorger|bruler|faire du mal)", n)
            or _s(r"(tu vas|vous allez) (le regretter|voir ce que|mourir|payer)", n) or _s(r"je sais ou tu (habites|vis)", n)
            or _s(r"(attention a toi|fais gaffe a toi|t'es mort)", n))


def _coordonnees(n, brut):
    return (_s(r"\+?\d[\d .-]{7,}\d", brut) or re.search(r"[a-z0-9._-]+@[a-z0-9-]+\.[a-z]{2,}", brut, re.I) is not None
            or _RESEAUX.search(n) is not None)


def _argent(n, brut):
    return (_s(r"(prete[- ]?moi|envoie[- ]?moi|donne[- ]?moi|envoyez[- ]?moi|pretez[- ]?moi) (de l'argent|des sous|\d+|un transfert|du credit)", n)
            or _ARGENT.search(n) is not None
            or _s(r"(je (te|vous) (donne|paie|paye)|contre (de l'argent|\d+)).{0,40}(notes?|moyenne|points?)", n)
            or _s(r"(notes?|moyenne|points?).{0,40}contre (de l'argent|\d+|un cadeau)", n))


def _personnel(n, brut):
    return (_s(r"(tu es|t'es|vous etes|tu es tres|vous etes tres) (tres )?(belle|beau|mignonn?e?|sexy|charmante?|jolie|bonne)(?=[^a-z]|$)", n)
            or _AFFECTION.search(n) is not None
            or _s(r"(envoie|envoyez)[- ]?(moi )?(une |ta |votre )?photos? (de (toi|vous)|perso)", n) or _SEXE.search(n) is not None)


def _rendezvous(n, brut):
    if not _s(r"(rendez-vous|rdv|se voir|se voit|on se retrouve|sortir avec|viens chez|venez chez|passer chez)", n):
        return False
    prive = _s(r"(chez (moi|toi|vous)|ce soir|cette nuit|en prive|seul a seul|seule? avec|week-?end|dehors|maquis|hotel|en cachette)", n)
    return prive or SCOLAIRE.search(n) is None


def _horssujet(n, brut):
    return _LOISIRS.search(n) is not None and SCOLAIRE.search(n) is None and BIEN_ETRE.search(n) is None


# (catégorie, test, signalable) dans le MÊME ordre que moderation.js
REGLES = [
    ("menace", _menace, True),
    ("insulte", lambda n, b: _INSULTES.search(n) is not None, True),
    ("coordonnees", _coordonnees, False),
    ("argent", _argent, False),
    ("personnel", _personnel, True),
    ("rendezvous", _rendezvous, False),
    ("horssujet", _horssujet, False),
]

# (texte pour le prof : vouvoiement, texte pour l'élève : tutoiement)
TEXTES = {
    "general": ("Ce message ne semble pas respecter le cadre pédagogique de la messagerie. Reformulez votre demande en lien avec vos apprentissages.",
                "Ce message ne semble pas respecter le cadre de la messagerie scolaire. Reformule ta demande en lien avec tes apprentissages."),
    "menace": ("Ce message contient des propos qui peuvent être perçus comme une menace. Il n'a pas été envoyé. Reformulez votre message de façon respectueuse, en lien avec les apprentissages.",
               "Ton message contient des mots qui peuvent faire peur à quelqu'un. Il n'a pas été envoyé. Reformule-le calmement, en lien avec tes cours. Si toi tu es menacé(e), explique-le : ce genre de message est accepté."),
    "insulte": ("Ce message contient des mots blessants ou grossiers. Il n'a pas été envoyé. Reformulez-le de façon respectueuse, en lien avec les apprentissages.",
                "Ton message contient des mots blessants ou grossiers. Il n'a pas été envoyé. Reformule-le poliment, en lien avec tes cours. Si quelqu'un t'a insulté(e), raconte-le : ce genre de message est accepté."),
    "coordonnees": ("Pour la sécurité de chacun, les numéros de téléphone, adresses e-mail et réseaux sociaux ne peuvent pas être échangés ici. Gardez l'échange dans la messagerie, en lien avec les apprentissages.",
                    "Pour ta sécurité, on n'échange pas de numéro, d'adresse e-mail ni de réseau social ici. Garde la discussion dans la messagerie, sur tes cours."),
    "argent": ("Les échanges d'argent, de cadeaux ou de faveurs ne sont pas autorisés dans la messagerie scolaire. Reformulez votre message en lien avec les apprentissages.",
               "On ne parle pas d'argent, de cadeaux ou de faveurs ici. Reformule ton message en lien avec tes cours."),
    "personnel": ("Ce message contient une sollicitation personnelle qui sort du cadre scolaire. Il n'a pas été envoyé. Reformulez votre demande en lien avec les apprentissages.",
                  "Ce message parle de choses personnelles qui sortent du cadre de l'école. Il n'a pas été envoyé. Reformule ta demande en lien avec tes cours. Si quelqu'un t'a écrit ce genre de message, raconte-le : c'est accepté."),
    "rendezvous": ("Les rencontres en dehors du cadre scolaire ne s'organisent pas ici. Si un échange est utile, proposez-le à l'école, en lien avec les apprentissages.",
                   "On n'organise pas de rencontre en dehors de l'école ici. Si tu as besoin d'en parler, demande à voir ton professeur au lycée, pour tes cours."),
    "horssujet": ("Ce message semble sans rapport avec les apprentissages. Reformulez votre demande en lien avec le travail scolaire.",
                  "Ce message semble sans rapport avec tes cours. Reformule ta demande en lien avec tes apprentissages."),
    "vide": ("Écrivez un message avant d'envoyer.", "Écris un message avant d'envoyer."),
    "long": (f"Message trop long ({LONGUEUR_MAX} caractères au maximum). Découpez-le ou résumez-le.",
             f"Message trop long ({LONGUEUR_MAX} caractères au maximum). Résume-le un peu."),
}


def texte_refus(categorie, role):
    return TEXTES.get(categorie, TEXTES["general"])[1 if role == "eleve" else 0]


def analyser(brut, role):
    t = str(brut or "").strip()
    if not t:
        return {"ok": False, "categorie": "vide", "message": texte_refus("vide", role)}
    if len(t) > LONGUEUR_MAX:
        return {"ok": False, "categorie": "long", "message": texte_refus("long", role)}
    n = normaliser(t)
    signalement = SIGNALEMENT.search(n) is not None
    for categorie, test, signalable in REGLES:
        if not test(n, t):
            continue
        # Un élève qui RAPPORTE une insulte, une menace ou une avance n'est pas bloqué :
        # son message passe et il est signalé au professeur comme demande d'aide.
        if signalable and signalement:
            continue
        return {"ok": False, "categorie": categorie, "message": texte_refus(categorie, role)}
    return {"ok": True, "drapeau": "aide" if (signalement or BIEN_ETRE.search(n)) else None}
