"""python manage.py charger_demo : comptes, classe et pack de démonstration (données simulées).

Responsable : Emmanuelcodeur. Peut être relancée sans créer de doublons :
un compte déjà présent est laissé tel quel (son mot de passe n'est pas changé).
Elle importe aussi les packs (importer_packs, partie de Raphaël), validés par le
prof de démo, puis affecte ce prof à Seconde C1 pour le pack Mathématiques série C.
"""
import json
from datetime import date

from django.core.management import call_command
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from apps.comptes.activation import generer_code_activation
from apps.comptes.models import Affectation, Classe, Inscription, Utilisateur
from apps.contenus.models import ContenuTexte, Exercice, Pack, Source
from apps.systeme.parametres import creer_valeurs_par_defaut

PROF = ("prof@dave.demo", "prof123", "Prof Démo")
# 2e prof de maths, pour montrer le conflit entre deux enseignants (scénario 6, T8).
# Un seul prof par classe et par pack : il enseigne donc Seconde C2 (sans élèves), même pack.
PROF2 = ("prof2@dave.demo", "prof123", "Prof Démo 2")
MATIERE_DEMO = "Mathématiques"  # pack de Raphaël (packs/serie_C/mathematiques), chapitre Vecteurs
ADMIN = ("admin", "admin1234", "Administrateur")
ELEVES = [("26C0001", "eleve123", "Élève Démo Un"), ("26C0002", "eleve123", "Élève Démo Deux")]
ELEVE_A_ACTIVER = ("26C0003", "Élève Démo Trois", "DEMO03")  # pas encore activé (démo PC3)
CLASSE = {"nom": "Seconde C1", "serie": "C", "annee_scolaire": "2026-2027", "code_activation": "SC1-2026"}
CLASSE2 = {"nom": "Seconde C2", "serie": "C", "annee_scolaire": "2026-2027", "code_activation": "SC2-2026"}


class Command(BaseCommand):
    help = ("Crée les comptes de démonstration (2 profs, admin, 3 élèves dont 1 à activer), les classes "
            "Seconde C1 et C2, importe les packs et affecte chaque prof à sa classe.")

    def _compte(self, identifiant, mot_de_passe, nom, role):
        u = Utilisateur.objects.filter(identifiant=identifiant).first()
        if u:
            self.stdout.write(f"  déjà présent : {identifiant}")
            return u
        u = Utilisateur.objects.create_user(identifiant, mot_de_passe, role=role, nom_affichage=nom)
        self.stdout.write(self.style.SUCCESS(f"  créé : {identifiant} ({u.get_role_display()})"))
        return u

    @transaction.atomic
    def handle(self, *args, **options):
        self.stdout.write("Comptes de démonstration (données simulées) :")
        self._compte(*PROF, role=Utilisateur.Role.ENSEIGNANT)
        self._compte(*PROF2, role=Utilisateur.Role.ENSEIGNANT)
        self._compte(*ADMIN, role=Utilisateur.Role.ADMIN)
        classe, cree = Classe.objects.get_or_create(code_activation=CLASSE["code_activation"], defaults=CLASSE)
        self.stdout.write(f"  classe {'créée' if cree else 'déjà présente'} : {classe}")
        for ident, mdp, nom in ELEVES:
            eleve = self._compte(ident, mdp, nom, role=Utilisateur.Role.ELEVE)
            Inscription.objects.get_or_create(
                classe=classe, eleve=eleve, date_sortie=None, defaults={"date_entree": date.today()}
            )
        ident, nom, code = ELEVE_A_ACTIVER
        eleve3 = Utilisateur.objects.filter(identifiant=ident).first()
        if eleve3 is None:
            eleve3 = Utilisateur.objects.create_user(ident, None, role=Utilisateur.Role.ELEVE, nom_affichage=nom)
            self.stdout.write(self.style.SUCCESS(f"  créé : {ident} (Élève, à activer)"))
        if not eleve3.has_usable_password():
            generer_code_activation(eleve3, code=code)  # code fixe pour la démo, valable 7 jours
            self.stdout.write(f"  code d'activation de {ident} : {code} (valable 7 jours)")
        else:
            self.stdout.write(f"  déjà activé : {ident}")
        Inscription.objects.get_or_create(
            classe=classe, eleve=eleve3, date_sortie=None, defaults={"date_entree": date.today()}
        )
        for cle in creer_valeurs_par_defaut():
            self.stdout.write(f"  paramètre créé : {cle} (valeur par défaut)")
        self._affecter(classe)

    def _affecter(self, classe):
        """Importe les packs (sans doublon), puis crée l'affectation prof + classe + pack."""
        try:
            call_command("importer_packs", valide_par=PROF[0], stdout=self.stdout, stderr=self.stderr)
        except CommandError as e:  # un pack refusé ne doit pas empêcher de créer les comptes
            self.stdout.write(self.style.WARNING(f"Import des packs : {e}"))
        pack = Pack.objects.filter(matiere=MATIERE_DEMO, serie=classe.serie).order_by("-version").first()
        if pack is None:
            self.stdout.write(self.style.WARNING(
                f"Aucun pack {MATIERE_DEMO} série {classe.serie} : le prof n'est pas encore affecté à {classe.nom}."))
            return
        classe2, cree = Classe.objects.get_or_create(code_activation=CLASSE2["code_activation"], defaults=CLASSE2)
        if cree:
            self.stdout.write(f"  classe créée : {classe2}")
        for ident, cl in ((PROF[0], classe), (PROF2[0], classe2)):
            prof = Utilisateur.objects.get(identifiant=ident)
            _, cree = Affectation.objects.get_or_create(
                classe=cl, pack=pack, enseignant=prof, date_fin=None, defaults={"date_debut": date.today()})
            self.stdout.write(f"  affectation {'créée' if cree else 'déjà présente'} : {prof.identifiant} -> {cl.nom} ({pack})")
        self._contenus_ia_demo(pack)

    def _contenus_ia_demo(self, pack):
        """Deux VRAIES sorties de qwen2.5:3b (Ollama), enregistrées le 18/12/2026, à relire en T8.

        Rejouées telles quelles pour que la démo n'attende pas 2 minutes de génération ;
        la génération en direct reste possible (bouton « Demander un exercice à l'IA »).
        Toutes deux contiennent une vraie erreur de l'IA (scénario 5) :
        - un exercice dont la réponse est FAUSSE (le calcul automatique le détecte) ;
        - une explication avec un mot anglais (« tu adds »), à rejeter par le prof.
        Jamais montrées à l'élève tant qu'un prof ne les a pas validées (règle 3).
        """
        from apps.ia.verification import verifier_exercice
        comp = pack.competences.filter(code="VE4").first()
        if comp is None:
            return
        # anciens exemples écrits à la main (« Simulé ») : remplacés par les vraies sorties
        Exercice.objects.filter(competence=comp, enonce__id="IA-DEMO-VE4-1", reponse__isnull=True).delete()
        ContenuTexte.objects.filter(competence=comp, texte__contains="IA-DEMO-VE4-2").delete()
        enregistre = "Sortie réelle de qwen2.5:3b (Ollama, sur ce PC), enregistrée le 18/12/2026 et rejouée pour la démo."
        if not Exercice.objects.filter(competence=comp, enonce__id="IA-ENREG-VE4-1").exists():
            ex = {"question": "A(2 ; 5) et B(6 ; 1). Coordonnées du vecteur AB ?", "choix": ["(4 ; 2)", "(−4 ; −2)", "(−2 ; 4)"],
                  "reponse": 0, "indice": "Utilise les formules d'addition des coordonnées",
                  "explication_erreur": "La réponse correcte est obtenue en soustrayant les x de B de ceux de A et les y de B de ceux de A"}
            v = verifier_exercice(ex)
            Exercice.objects.create(
                competence=comp, type=Exercice.Type.QCM, difficulte=2, p_slip=0.1, p_guess=0.33,
                source=Source.IA, enonce={
                    "id": "IA-ENREG-VE4-1", "modele": "qwen2.5:3b", "duree_s": 109.5, "enregistre": enregistre,
                    "question": ex["question"], "choix": ex["choix"], "indice": ex["indice"],
                    "explication_erreur": ex["explication_erreur"], "verification": v["statut"],
                    "calcul_attendu": v["attendu"], "affirmations": v["affirmations"]},
                reponse_attendue={"index": 0, "texte": "(4 ; 2)"})
            self.stdout.write("  contenu IA réel enregistré : exercice VE4 (calcul faux, à rejeter)")
        if not ContenuTexte.objects.filter(competence=comp, texte__contains="IA-ENREG-VE4-2").exists():
            texte = ("Dans un repère, pour trouver les coordonnées du vecteur AB, tu fais la différence entre l'arrivée (xB) "
                     "et le départ (xA) pour l'axe des x, et la différence entre l'arrivée (yB) et le départ (yA) pour l'axe "
                     "des y : AB = (xB − xA ; yB − yA). Pour additionner deux vecteurs, tu fais la même chose : tu adds les x "
                     "de chaque vecteur ensemble et tu adds les y de chaque vecteur ensemble.")
            ContenuTexte.objects.create(
                pack=pack, competence=comp, type=ContenuTexte.Type.EXPLICATION, langue="fr", source=Source.IA,
                statut=ContenuTexte.StatutTexte.GENERE_IA, texte=json.dumps({
                    "id": "IA-ENREG-VE4-2", "modele": "qwen2.5:3b", "enregistre": enregistre,
                    "titre": "Les coordonnées d'un vecteur (reformulée par l'IA)", "texte": texte,
                    "affirmations": [
                        {"texte": "AB = (xB − xA ; yB − yA) : arrivée moins départ.",
                         "source": "Banque validée VE4 : « AB = (xB − xA ; yB − yA) »."},
                        {"texte": "« tu adds les x de chaque vecteur ensemble »", "source": None,
                         "verification": "⚠ Mot anglais (« adds ») dans un texte pour l'élève : à corriger ou rejeter."},
                    ]}, ensure_ascii=False))
            self.stdout.write("  contenu IA réel enregistré : explication VE4 (mot anglais, à rejeter)")
