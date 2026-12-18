"""Comptes, classes, inscriptions, affectations (diagramme 1).

Responsable : Emmanuelcodeur.
"""
from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin
from django.db import models
from django.db.models import Q

from apps.communs.models import ModeleUUID

SERIES = [("C", "Série C")]  # le projet ne couvre que la seconde C (décision d'équipe du 18/12)


class GestionnaireUtilisateur(BaseUserManager):
    def create_user(self, identifiant, password=None, **extra):
        if not identifiant:
            raise ValueError("L'identifiant est obligatoire.")
        u = self.model(identifiant=identifiant, **extra)
        u.set_password(password)
        u.save(using=self._db)
        return u

    def create_superuser(self, identifiant, password=None, **extra):
        extra.setdefault("role", Utilisateur.Role.ADMIN)
        extra.setdefault("is_staff", True)
        extra.setdefault("is_superuser", True)
        return self.create_user(identifiant, password, **extra)


class Utilisateur(ModeleUUID, AbstractBaseUser, PermissionsMixin):
    """Élève, enseignant ou administrateur.

    identifiant = matricule pour un élève, e-mail pour le personnel.
    """

    class Role(models.TextChoices):
        ELEVE = "eleve", "Élève"
        ENSEIGNANT = "enseignant", "Enseignant"
        ADMIN = "admin", "Administrateur"

    identifiant = models.CharField(max_length=150, unique=True)
    role = models.CharField(max_length=12, choices=Role.choices)
    nom_affichage = models.CharField(max_length=150)
    langue_ui = models.CharField(max_length=5, default="fr")  # fr, dyu, sw, wo
    niveau_lecture = models.PositiveSmallIntegerField(default=2)  # 1 à 3
    actif = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)  # accès à /admin/ de Django
    cree_le = models.DateTimeField(auto_now_add=True)
    # Activation par code personnel (page PC3, codes créés en A2) : code stocké
    # haché (HMAC-SHA256), à usage unique, valable 7 jours. Voir activation.py.
    code_activation_hash = models.CharField(max_length=64, null=True, blank=True, unique=True)
    code_expire_le = models.DateTimeField(null=True, blank=True)

    USERNAME_FIELD = "identifiant"
    REQUIRED_FIELDS = ["nom_affichage"]

    objects = GestionnaireUtilisateur()

    @property
    def is_active(self):
        return self.actif

    def __str__(self):
        return f"{self.nom_affichage} ({self.get_role_display()})"


class Classe(ModeleUUID):
    nom = models.CharField(max_length=80)
    serie = models.CharField(max_length=1, choices=SERIES)
    annee_scolaire = models.CharField(max_length=9)  # ex. 2026-2027
    code_activation = models.CharField(max_length=20, unique=True)

    def __str__(self):
        return f"{self.nom} ({self.serie})"


class Inscription(models.Model):
    """Un élève dans une classe. date_sortie vide = inscription en cours."""

    classe = models.ForeignKey(Classe, on_delete=models.PROTECT, related_name="inscriptions")
    eleve = models.ForeignKey(Utilisateur, on_delete=models.PROTECT, related_name="inscriptions")
    date_entree = models.DateField()
    date_sortie = models.DateField(null=True, blank=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["classe", "eleve"], condition=Q(date_sortie__isnull=True),
                name="une_inscription_en_cours_par_classe_eleve",
            )
        ]


class Affectation(models.Model):
    """Un enseignant enseigne un pack dans une classe (règle 4 : il ne voit que ses classes)."""

    classe = models.ForeignKey(Classe, on_delete=models.PROTECT, related_name="affectations")
    pack = models.ForeignKey("contenus.Pack", on_delete=models.PROTECT, related_name="affectations")
    enseignant = models.ForeignKey(Utilisateur, on_delete=models.PROTECT, related_name="affectations")
    date_debut = models.DateField()
    date_fin = models.DateField(null=True, blank=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["classe", "pack"], condition=Q(date_fin__isnull=True),
                name="une_affectation_en_cours_par_classe_pack",
            )
        ]
