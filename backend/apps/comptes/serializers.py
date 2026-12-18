from rest_framework import serializers

from .models import Utilisateur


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
    class Meta:
        model = Utilisateur
        fields = ["id", "identifiant", "role", "nom_affichage", "langue_ui", "niveau_lecture"]
        read_only_fields = fields


class ClasseProfSerializer(serializers.Serializer):
    """Une classe vue par son professeur (T1, T2). Pas de code d'activation ici :
    les codes sont personnels et gérés par l'administrateur (A2)."""

    id = serializers.UUIDField()
    nom = serializers.CharField()
    serie = serializers.CharField()
    annee_scolaire = serializers.CharField()
    effectif = serializers.IntegerField()
    matieres = serializers.ListField(child=serializers.CharField())
