/* =====================================================================
   SARAH - connexion et activation (pages PC2, PC3)
   Chaque page d'authentification contient un <form data-auth="...">.
   Valeurs possibles : teacher-login, student-login, admin-login,
   activation, teacher-signup, student-signup.

   Le mot de passe est vérifié par le SERVEUR (API Django, Argon2) :
     student-login           -> POST /api/auth/eleve/
     teacher-login, admin-*  -> POST /api/auth/staff/
     activation              -> POST /api/auth/activer/ puis retour à l'accueil :
                                on se connecte ensuite avec le mot de passe choisi
   Il n'y a pas d'inscription libre : l'administrateur crée les comptes (A2)
   et remet un code d'activation (*-signup renvoie vers l'activation).
   ===================================================================== */

const AUTH_REDIRECT = {
  teacher: '../professeurs/acceuil.html',
  student: '../eleves/acceuil.html',
  admin: '../administrateur/acceuil.html'
};
const MSG_ROLE = {
  teacher: 'Identifiant ou mot de passe incorrect.',
  admin: 'Identifiant ou mot de passe incorrect.',
  student: 'Matricule ou mot de passe incorrect.'
};

function authError(form, msg) {
  const e = form.querySelector('[data-err]');
  e.textContent = msg;
  e.style.display = 'block';
  e.classList.remove('hidden');
}

/* Connexion acceptée par le serveur : pont vers la base locale, puis accueil du rôle. */
function entrer(u) {
  const role = pontLocal(u);
  location.href = AUTH_REDIRECT[role];
}

async function handleAuth(key, form) {
  const v = (n) => (form.elements[n] ? form.elements[n].value : '');
  const pw = v('password');
  const bouton = form.querySelector('[type="submit"]');

  /* Pas d'inscription libre (spec A2) : les comptes sont créés par l'administrateur. */
  if (key === 'teacher-signup' || key === 'student-signup') {
    return authError(form, 'Les comptes sont créés par l\'administrateur de l\'établissement. Utilisez le code d\'activation qu\'il vous a remis.');
  }

  let url, corps, roleAttendu;
  if (key === 'student-login') {
    const mat = v('matricule').trim().toUpperCase();
    if (!mat || !pw) return authError(form, 'Renseignez votre matricule et votre mot de passe.');
    url = '/api/auth/eleve/'; corps = { matricule: mat, password: pw }; roleAttendu = 'student';
  } else if (key === 'teacher-login' || key === 'admin-login') {
    const champ = key === 'teacher-login' ? 'email' : 'identifiant';
    const ident = v(champ).trim().toLowerCase();
    if (!ident || !pw) return authError(form, key === 'teacher-login' ? 'Renseignez votre email et votre mot de passe.' : 'Renseignez votre identifiant et votre mot de passe.');
    url = '/api/auth/staff/'; corps = { identifiant: ident, password: pw }; roleAttendu = key === 'teacher-login' ? 'teacher' : 'admin';
  } else if (key === 'activation') {
    const code = v('code').trim();
    if (code.replace(/[^0-9a-z]/gi, '').length < 4) return authError(form, 'Entrez le code d\'activation qui vous a été remis.');
    if (pw.length < 6) return authError(form, 'Le mot de passe doit contenir au moins 6 caractères.');
    if (pw !== v('confirm')) return authError(form, 'Les mots de passe ne correspondent pas.');
    url = '/api/auth/activer/'; corps = { code: code, password: pw, confirm: v('confirm'), langue: v('langue') || 'fr' };
  } else {
    return;
  }

  if (bouton) bouton.disabled = true;
  const r = await Serveur.post(url, corps);
  if (bouton) bouton.disabled = false;
  if (!r.ok) return authError(form, Serveur.erreur(r, 'Connexion impossible.'));

  /* Activation réussie : pas de connexion automatique. Retour à l'accueil, où la
     personne choisit son statut puis se connecte avec le mot de passe choisi. */
  if (key === 'activation') {
    location.href = '../index.html?active=' + encodeURIComponent(ROLE_LOCAL[r.data.role]);
    return;
  }

  /* Un compte admin sur la page prof (ou l'inverse) : on referme la session serveur. */
  if (roleAttendu && ROLE_LOCAL[r.data.role] !== roleAttendu) {
    await Serveur.post('/api/auth/deconnexion/');
    return authError(form, MSG_ROLE[roleAttendu]);
  }
  entrer(r.data);
}

document.addEventListener('DOMContentLoaded', () => {
  /* Bouton œil : afficher / masquer le mot de passe */
  $$('[data-eye]').forEach((btn) => {
    btn.innerHTML = icon('eyeoff', 'w-5 h-5');
    btn.addEventListener('click', () => {
      const inp = btn.parentElement.querySelector('input');
      const show = inp.type === 'password';
      inp.type = show ? 'text' : 'password';
      btn.innerHTML = icon(show ? 'eye' : 'eyeoff', 'w-5 h-5');
    });
  });
  const radioLangue = window.SarahI18n && $('form[data-auth="activation"] input[name="langue"][value="' + SarahI18n.langue() + '"]');
  if (radioLangue) radioLangue.checked = true;
  $$('form[data-auth]').forEach((f) => f.addEventListener('submit', (e) => { e.preventDefault(); handleAuth(f.dataset.auth, f); }));

  /* Session déjà ouverte : on propose « Ce n'est pas moi » (spec PC2). */
  const s = getSession();
  const box = $('#sessionOuverte');
  if (s && box) {
    db = loadDB();
    const who = s.role === 'teacher' ? me() : s.role === 'student' ? meStudent() : meAdmin();
    if (who) {
      box.style.display = 'block';
      box.innerHTML = 'Une session est ouverte : <strong>' + esc(who.name || who.identifiant) + '</strong>. ' +
        '<a href="' + AUTH_REDIRECT[s.role] + '" style="color:#FFA040;font-weight:700">Continuer</a> • ' +
        '<button type="button" id="pasMoi" style="background:none;border:none;color:#7DE8F8;font-weight:700;cursor:pointer">Ce n\'est pas moi</button>';
      $('#pasMoi').addEventListener('click', async () => { await Serveur.post('/api/auth/deconnexion/'); setSession(null); box.style.display = 'none'; showToast('Ancienne session fermée.'); });
    }
  }
});
