"""Point d'entrée unique vers l'IA (séquence 2, scénario 4). Responsable : JD.

    resultat, f = appeler("generer_exercice", competence, exemples)

- L'administrateur choisit UN fournisseur actif (local, externe ou aucun) dans A1.
- Si l'appel échoue (Ollama arrêté, délai dépassé, réponse inutilisable), le
  fournisseur passe « hors service », c'est journalisé, et IAIndisponible remonte :
  l'appelant continue SANS IA (banque validée). Rien ne plante.
- Au prochain appel réussi, il repasse « ok » (journalisé aussi).
"""
from django.conf import settings
from django.utils import timezone

from apps.systeme.journal import journaliser

from .fournisseurs.aucun import SansIA
from .fournisseurs.base import IAIndisponible, ReponseInvalide
from .fournisseurs.externe import Externe
from .fournisseurs.local_ollama import Ollama
from .models import FournisseurIA

CLASSES = {FournisseurIA.Type.LOCAL: Ollama, FournisseurIA.Type.EXTERNE: Externe, FournisseurIA.Type.AUCUN: SansIA}
NOMS = {FournisseurIA.Type.LOCAL: "Modèle local (Ollama)", FournisseurIA.Type.EXTERNE: "Service externe par API",
        FournisseurIA.Type.AUCUN: "Sans IA (banque validée uniquement)"}


def assurer_fournisseurs():
    """Crée les 3 fournisseurs s'ils manquent ; l'actif par défaut vient de .env."""
    if not FournisseurIA.objects.exists():
        defaut = settings.IA["FOURNISSEUR_PAR_DEFAUT"]
        for i, (t, nom) in enumerate(NOMS.items(), start=1):
            FournisseurIA.objects.create(nom=nom, type=t, priorite=i, actif=(t == defaut))
    if not FournisseurIA.objects.filter(actif=True).exists():
        FournisseurIA.objects.filter(type=FournisseurIA.Type.AUCUN).update(actif=True)
    return FournisseurIA.objects.order_by("priorite")


def fournisseur_actif():
    assurer_fournisseurs()
    return FournisseurIA.objects.filter(actif=True).first()


def instance(f, delai=None):
    if f.type == FournisseurIA.Type.LOCAL and delai:
        return Ollama(delai=delai)
    return CLASSES[f.type]()


def _noter_etat(f, etat, erreur=None):
    ancien = f.etat
    f.etat, f.derniere_verif = etat, timezone.now()
    f.save(update_fields=["etat", "derniere_verif"])
    if ancien != etat:
        action = "ia_hors_service" if etat == FournisseurIA.Etat.HORS_SERVICE else "ia_retablie"
        journaliser(None, action, f, {"erreur": erreur or "", "ancien_etat": ancien})


def appeler(methode, *args, delai=None):
    """Appelle le fournisseur actif. Renvoie (résultat, nom du modèle) ou lève IAIndisponible.
    delai : délai propre à cet appel (ex. messagerie), sinon IA_DELAI_SECONDES."""
    f = fournisseur_actif()
    if f.type == FournisseurIA.Type.AUCUN:
        raise IAIndisponible("Mode sans IA choisi par l'administrateur.")
    moteur = instance(f, delai)
    try:
        resultat = getattr(moteur, methode)(*args)
    except ReponseInvalide:
        _noter_etat(f, FournisseurIA.Etat.OK)   # l'IA a répondu : pas une panne, on refuse juste ce texte
        raise
    except IAIndisponible as e:
        _noter_etat(f, FournisseurIA.Etat.HORS_SERVICE, str(e))
        raise
    _noter_etat(f, FournisseurIA.Etat.OK)
    return resultat, moteur.modele


def tester(f):
    """Test de santé d'un fournisseur ; met à jour son état. Renvoie True/False."""
    ok = instance(f).tester()
    _noter_etat(f, FournisseurIA.Etat.OK if ok else FournisseurIA.Etat.HORS_SERVICE,
                None if ok else "Test de santé : pas de réponse.")
    return ok
