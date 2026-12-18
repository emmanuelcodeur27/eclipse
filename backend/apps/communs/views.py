from django.db import connection
from django.http import JsonResponse


def sante(request):
    """GET /api/sante/ : le serveur répond et la base est joignable."""
    try:
        with connection.cursor() as c:
            c.execute("SELECT 1")
        base = "ok"
    except Exception:  # noqa: BLE001 - on veut juste l'état
        base = "indisponible"
    return JsonResponse({"serveur": "ok", "base": base}, status=200 if base == "ok" else 503)
