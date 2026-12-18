"""python manage.py charger_demo : comptes et classe de démonstration (données simulées).

Responsable : Emmanuelcodeur. Peut être relancée sans créer de doublons :
un compte déjà présent est laissé tel quel (son mot de passe n'est pas changé).
"""
from datetime import date

from django.core.management.base import BaseCommand
from django.db import transaction

from apps.comptes.activation import generer_code_activation
from apps.comptes.models import Classe, Inscription, Utilisateur
from apps.systeme.parametres import creer_valeurs_par_defaut

PROF = ("prof@dave.demo", "prof123", "Prof Démo")
ADMIN = ("admin", "admin1234", "Administrateur")
ELEVES = [("26C0001", "eleve123", "Élève Démo Un"), ("26C0002", "eleve123", "Élève Démo Deux")]
ELEVE_A_ACTIVER = ("26C0003", "Élève Démo Trois", "DEMO03")  # pas encore activé (démo PC3)
CLASSE = {"nom": "Seconde C1", "serie": "C", "annee_scolaire": "2026-2027", "code_activation": "SC1-2026"}


class Command(BaseCommand):
    help = "Crée les comptes de démonstration (prof, admin, 3 élèves dont 1 à activer) et la classe Seconde C1."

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
        self.stdout.write(self.style.WARNING(
            "Le lien prof <-> classe (Affectation) demande un pack de matière (partie de Raphaël) : "
            "il sera créé quand le premier pack existera."
        ))
