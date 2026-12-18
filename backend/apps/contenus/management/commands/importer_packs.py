"""python manage.py importer_packs --valide-par prof@dave.demo

Importe les packs de packs/serie_X/<matiere>/ dans PostgreSQL. Responsable : Raphaël.

Pour chaque pack :
1. chaque fichier est vérifié avec son schéma (packs/schemas/*.schema.json) ;
2. les codes cités existent, le graphe des prérequis n'a pas de cycle ;
3. un pack « complet » a au moins 3 exercices par compétence ;
4. tout est importé en une seule transaction (une erreur = rien d'importé).
Un pack déjà importé dans la même version est ignoré : on peut relancer.

Règle 3 : un exercice n'est montré que s'il est validé ET que l'on sait qui l'a
validé. --valide-par indique l'enseignant qui a relu la banque du pack.
"""
import json
from pathlib import Path

import jsonschema
from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone

from apps.comptes.models import Utilisateur
from apps.contenus.models import Competence, ContenuTexte, Exercice, Pack, Prerequis
from apps.moteur.lacune import GrapheInvalide, verifier_graphe

FICHIERS = ["meta", "competences", "questions", "explications", "glossaire"]
MIN_EXERCICES_COMPLET = 3


class PackInvalide(Exception):
    pass


def _lire(dossier, nom, schemas):
    chemin = dossier / f"{nom}.json"
    if not chemin.exists():
        raise PackInvalide(f"fichier manquant : {nom}.json")
    try:
        data = json.loads(chemin.read_text(encoding="utf-8"))
    except json.JSONDecodeError as e:
        raise PackInvalide(f"{nom}.json n'est pas un JSON valide (ligne {e.lineno}) : {e.msg}")
    try:
        jsonschema.validate(data, schemas[nom])
    except jsonschema.ValidationError as e:
        ou = "/".join(str(x) for x in e.absolute_path) or "racine"
        raise PackInvalide(f"{nom}.json ne respecte pas le schéma ({ou}) : {e.message}")
    return data


def lire_pack(dossier, schemas):
    """Lit et vérifie un pack. Renvoie un dict prêt à importer, ou lève PackInvalide."""
    d = {nom: _lire(dossier, nom, schemas) for nom in FICHIERS}
    codes = [c["code"] for c in d["competences"]["competences"]]
    if len(codes) != len(set(codes)):
        raise PackInvalide("un code de compétence apparaît deux fois")
    connus = set(codes)

    def verifier_code(code, ou):
        if code not in connus:
            raise PackInvalide(f"{ou} cite la compétence inconnue « {code} »")

    for comp, pre in d["competences"]["prerequis"]:
        verifier_code(comp, "competences.json (prérequis)")
        verifier_code(pre, "competences.json (prérequis)")
    try:
        verifier_graphe(d["competences"]["prerequis"])
    except GrapheInvalide as e:
        raise PackInvalide(str(e))

    ids = set()
    for q in d["questions"]["questions"]:
        verifier_code(q["competence"], f"la question {q['id']}")
        if q["id"] in ids:
            raise PackInvalide(f"l'identifiant de question {q['id']} apparaît deux fois")
        ids.add(q["id"])
        if q["reponse"] >= len(q["choix"]):
            raise PackInvalide(f"la question {q['id']} a une réponse hors des choix")
    for e in d["explications"]["explications"]:
        verifier_code(e["competence"], "explications.json")
    for t in d["glossaire"]["termes"]:
        if "competence" in t:
            verifier_code(t["competence"], "glossaire.json")

    if d["meta"]["completude"] == "complet":
        for code in codes:
            n = sum(1 for q in d["questions"]["questions"] if q["competence"] == code)
            if n < MIN_EXERCICES_COMPLET:
                raise PackInvalide(f"pack « complet » mais {code} n'a que {n} exercice(s) (au moins {MIN_EXERCICES_COMPLET})")
    return d


@transaction.atomic
def importer(d, valideur):
    """Crée le pack et son contenu. Renvoie (pack, cree)."""
    m = d["meta"]
    existant = Pack.objects.filter(matiere=m["matiere"], serie=m["serie"], version=m["version"]).first()
    if existant:
        return existant, False
    pack = Pack.objects.create(matiere=m["matiere"], serie=m["serie"], niveau=m["niveau"], version=m["version"],
                               completude=m["completude"], langues=m["langues"])
    comps = {c["code"]: Competence.objects.create(pack=pack, code=c["code"], titre=c["titre"], ordre=c["ordre"])
             for c in d["competences"]["competences"]}
    Prerequis.objects.bulk_create([Prerequis(competence=comps[c], prerequise=comps[p])
                                   for c, p in d["competences"]["prerequis"]])
    maintenant = timezone.now()
    Exercice.objects.bulk_create([Exercice(
        competence=comps[q["competence"]], type=Exercice.Type.QCM,
        enonce={"id": q["id"], "question": q["question"], "choix": q["choix"],
                "indice": q.get("indice", ""), "explication_erreur": q.get("explication_erreur", "")},
        reponse_attendue={"index": q["reponse"], "texte": q["choix"][q["reponse"]]},
        difficulte=q["difficulte"], p_slip=q["p_slip"], p_guess=q["p_guess"],
        statut="valide", source="humain", valide_par=valideur, date_validation=maintenant,
    ) for q in d["questions"]["questions"]])
    textes = []
    for e in d["explications"]["explications"]:
        contenu = {k: e.get(k, "") for k in ("titre", "texte", "simple", "exemple", "source")}
        valide = e["statut"] == "valide"
        textes.append(ContenuTexte(
            pack=pack, competence=comps[e["competence"]], type=ContenuTexte.Type.EXPLICATION, langue=e["langue"],
            texte=json.dumps(contenu, ensure_ascii=False), source="humain",
            statut=ContenuTexte.StatutTexte.VALIDE if valide else ContenuTexte.StatutTexte.BROUILLON,
            valide_par=valideur if valide else None))
    for t in d["glossaire"]["termes"]:
        textes.append(ContenuTexte(
            pack=pack, competence=comps.get(t.get("competence")), type=ContenuTexte.Type.GLOSSAIRE, langue=t["langue"],
            texte=json.dumps({"terme": t["terme"], "definition": t["definition"]}, ensure_ascii=False), source="humain",
            statut=ContenuTexte.StatutTexte.VALIDE, valide_par=valideur))
    ContenuTexte.objects.bulk_create(textes)
    return pack, True


def charger_schemas(racine):
    dossier = Path(racine) / "schemas"
    return {nom: json.loads((dossier / f"{nom}.schema.json").read_text(encoding="utf-8")) for nom in FICHIERS}


class Command(BaseCommand):
    help = "Vérifie et importe les packs de matière (packs/serie_X/<matiere>/)."

    def add_arguments(self, parser):
        parser.add_argument("--valide-par", required=True,
                            help="Identifiant de l'enseignant qui a relu la banque (règle 3), ex. prof@dave.demo")
        parser.add_argument("--dossier", default=str(settings.PACKS_DIR), help="Dossier des packs (par défaut : packs/)")

    def handle(self, *args, **opts):
        valideur = Utilisateur.objects.filter(identifiant=opts["valide_par"].strip().lower(),
                                              role=Utilisateur.Role.ENSEIGNANT).first()
        if valideur is None:
            raise CommandError(f"--valide-par : aucun enseignant « {opts['valide_par']} ».")
        racine = Path(opts["dossier"])
        schemas = charger_schemas(racine)
        dossiers = sorted(p.parent for p in racine.glob("serie_*/*/meta.json"))
        if not dossiers:
            self.stdout.write(self.style.WARNING(f"Aucun pack trouvé dans {racine}."))
            return
        erreurs = 0
        for dossier in dossiers:
            nom = f"{dossier.parent.name}/{dossier.name}"
            try:
                d = lire_pack(dossier, schemas)
            except PackInvalide as e:
                erreurs += 1
                self.stderr.write(self.style.ERROR(f"  refusé : {nom} : {e}"))
                continue
            pack, cree = importer(d, valideur)
            if cree:
                self.stdout.write(self.style.SUCCESS(
                    f"  importé : {nom} ({pack}) : {pack.competences.count()} compétences, "
                    f"{Exercice.objects.filter(competence__pack=pack).count()} exercices"))
            else:
                self.stdout.write(f"  déjà importé : {nom} ({pack})")
        if erreurs:
            raise CommandError(f"{erreurs} pack(s) refusé(s) : rien n'a été importé pour eux.")
