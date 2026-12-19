from rest_framework import serializers

from .models import Classe, Utilisateur


class ConnexionEleveSerializer(serializers.Serializer):
    matricule = serializers.CharField(max_length=150)
    password = serializers.CharField(max_length=128, trim_whitespace=False)

    def validate_matricule(self, valeur):
        return valeur.strip().upper()


class ConnexionStaffSerializer(serializers.Serializer):
    """Professeur : e-mail. Administrateur : identifiant (« admin »)."""

    identifiant = serializers.CharField(max_length=150)
    password = serializers.CharField(max_length=128, trim_whitespace=False)

    def validate_identifiant(self, valeur):
        return valeur.strip().lower()


class UtilisateurSerializer(serializers.ModelSerializer):
    """Profil renvoyé par la connexion, l'activation et /api/moi/.
    classe : classe en cours de l'élève ({nom, serie}), None pour les autres."""

    classe = serializers.SerializerMethodField()

    class Meta:
        model = Utilisateur
        fields = ["id", "identifiant", "role", "nom_affichage", "langue_ui", "niveau_lecture", "classe"]
        read_only_fields = fields

    def get_classe(self, u):
        if u.role != Utilisateur.Role.ELEVE:
            return None
        i = u.inscriptions.filter(date_sortie__isnull=True).select_related("classe").first()
        return {"nom": i.classe.nom, "serie": i.classe.serie} if i else None


class ClasseProfSerializer(serializers.Serializer):
    """Une classe vue par son professeur (T1, T2). Pas de code d'activation ici :
    les codes sont personnels et gérés par l'administrateur (A2)."""

    id = serializers.UUIDField()
    nom = serializers.CharField()
    serie = serializers.CharField()
    annee_scolaire = serializers.CharField()
    effectif = serializers.IntegerField()
    matieres = serializers.ListField(child=serializers.CharField())


class ActivationSerializer(serializers.Serializer):
    """POST /api/auth/activer/ : mêmes noms de champs que le formulaire PC3."""

    LANGUES = ["fr", "dyu", "sw", "wo"]

    code = serializers.CharField(max_length=20)
    password = serializers.CharField(max_length=128, trim_whitespace=False)
    confirm = serializers.CharField(max_length=128, trim_whitespace=False)
    langue = serializers.ChoiceField(choices=LANGUES, default="fr")

    def validate(self, data):
        if data["password"] != data["confirm"]:
            raise serializers.ValidationError({"confirm": "Les mots de passe ne correspondent pas."})
        if len(data["password"]) < 6:
            raise serializers.ValidationError({"password": "Le mot de passe doit contenir au moins 6 caractères."})
        return data


class CompteCreationSerializer(serializers.Serializer):
    """POST /api/admin/comptes/ : un prof (e-mail) ou un élève (matricule + classe)."""

    role = serializers.ChoiceField(choices=["enseignant", "eleve"])
    identifiant = serializers.CharField(max_length=150)
    nom_affichage = serializers.CharField(max_length=150, min_length=3)
    classe_id = serializers.UUIDField(required=False)
    # prof : nom d'une NOUVELLE classe (série C) à lui confier, ex. « Seconde C3 » (facultatif)
    nouvelle_classe = serializers.CharField(max_length=80, required=False, allow_blank=True)

    def validate(self, data):
        from .views_admin import valider_identifiant

        try:
            data["identifiant"] = valider_identifiant(data["role"], data["identifiant"])
        except ValueError as e:
            raise serializers.ValidationError({"identifiant": str(e)})
        if data["role"] == "eleve":
            if not data.get("classe_id"):
                raise serializers.ValidationError({"classe_id": "Choisissez la classe de l'élève."})
            data["classe"] = _classe(data["classe_id"])
        nom = (data.get("nouvelle_classe") or "").strip()
        if data["role"] == "enseignant" and nom:
            if Classe.objects.filter(nom__iexact=nom).exists():
                raise serializers.ValidationError({"nouvelle_classe": "Une classe porte déjà ce nom."})
            data["nouvelle_classe"] = nom
        else:
            data["nouvelle_classe"] = ""
        return data


class ImportClasseSerializer(serializers.Serializer):
    """POST /api/admin/comptes/import/ : liste CSV « nom ; matricule »."""

    classe_id = serializers.UUIDField()
    csv = serializers.CharField(max_length=20000, trim_whitespace=False)
    confirmer = serializers.BooleanField(default=False)

    def validate(self, data):
        data["classe"] = _classe(data["classe_id"])
        return data


def _classe(pk):
    from .models import Classe

    c = Classe.objects.filter(pk=pk).first()
    if c is None:
        raise serializers.ValidationError({"classe_id": "Classe introuvable."})
    return c
