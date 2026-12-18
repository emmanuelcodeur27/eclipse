/* =====================================================================
   SARAH - connexion, inscription et activation
   Repris de handleAuth() dans design/codeexple/sarah.html.
   Chaque page d'authentification contient un <form data-auth="...">.
   Valeurs possibles : teacher-login, teacher-signup, student-login,
   student-signup, admin-login, activation.

   MAQUETTE : dans l'application finale, ces formulaires appellent
   POST /api/auth/eleve, /api/auth/staff et /api/auth/activer (spec PC2,
   PC3) ; aucun mot de passe n'est vérifié dans le navigateur.
   ===================================================================== */

const AUTH_REDIRECT = {
  teacher: '../professeurs/acceuil.html',
  student: '../eleves/acceuil.html',
  admin: '../administrateur/acceuil.html'
};

function authError(form, msg) {
  const e = form.querySelector('[data-err]');
  e.textContent = msg;
  e.style.display = 'block';
  e.classList.remove('hidden');
}

async function handleAuth(key, form) {
  const v = (n) => (form.elements[n] ? form.elements[n].value : '');
  const pw = v('password');

  /* ---------- MODE SIMULATION (commun.js) : aucun contrôle ----------
     Si l'identifiant tapé correspond à un compte existant, on l'utilise ;
     sinon on entre avec le compte de démo du rôle. */
  if (SARAH_SIMULATION) {
    const role = key.indexOf('teacher') === 0 ? 'teacher' : key === 'admin-login' ? 'admin' : 'student';
    db = loadDB();
    let found = null;
    if (role === 'teacher') found = db.teachers.find((t) => t.email === v('email').trim().toLowerCase());
    if (role === 'student') found = db.students.find((s) => (v('matricule') && s.matricule === v('matricule').trim().toUpperCase()) || (v('code') && s.activationCode === v('code').trim().toUpperCase()));
    if (role === 'admin') found = db.admins.find((a) => a.identifiant === v('identifiant').trim().toLowerCase());
    if (found && role === 'student' && !found.claimed) mutate((d) => { const s = d.students.find((x) => x.id === found.id); s.claimed = true; s.activationCode = null; });
    setSession({ role: role, id: found ? found.id : simCompte(role) });
    location.href = AUTH_REDIRECT[role];
    return;
  }

  /* ---------- Professeur ---------- */
  if (key === 'teacher-signup' || key === 'teacher-login') {
    const email = v('email').trim().toLowerCase();
    if (key === 'teacher-signup') {
      const name = v('name').trim();
      if (name.length < 3) return authError(form, 'Entrez votre nom complet (3 caractères minimum).');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return authError(form, 'Adresse email invalide.');
      if (pw.length < 6) return authError(form, 'Le mot de passe doit contenir au moins 6 caractères.');
      if (pw !== v('confirm')) return authError(form, 'Les mots de passe ne correspondent pas.');
      const h = await hashPw(pw);
      const res = mutate((d) => {
        if (d.teachers.some((t) => t.email === email)) return { error: 'Un compte existe déjà avec cet email.' };
        const t = { id: uid('t_'), name: name, email: email, passHash: h, school: '', subject: '', settings: { bilingual: true, offline: true, ai: false }, createdAt: Date.now() };
        d.teachers.push(t);
        return { id: t.id };
      });
      if (res.error) return authError(form, res.error);
      setSession({ role: 'teacher', id: res.id });
    } else {
      if (!email || !pw) return authError(form, 'Renseignez votre email et votre mot de passe.');
      db = loadDB();
      const t = db.teachers.find((x) => x.email === email);
      if (!t || t.passHash !== await hashPw(pw)) return authError(form, 'Email ou mot de passe incorrect.');
      setSession({ role: 'teacher', id: t.id });
    }
    location.href = AUTH_REDIRECT.teacher;
    return;
  }

  /* ---------- Élève ---------- */
  if (key === 'student-signup' || key === 'student-login') {
    const mat = v('matricule').trim().toUpperCase();
    if (key === 'student-signup') {
      const name = v('name').trim();
      if (name.length < 3) return authError(form, 'Entrez votre nom complet (3 caractères minimum).');
      if (mat.length < 3) return authError(form, 'Entrez un matricule valide.');
      if (pw.length < 6) return authError(form, 'Le mot de passe doit contenir au moins 6 caractères.');
      if (pw !== v('confirm')) return authError(form, 'Les mots de passe ne correspondent pas.');
      const h = await hashPw(pw);
      const res = mutate((d) => {
        let s = d.students.find((x) => x.matricule === mat);
        if (s && s.claimed) return { error: 'Ce matricule est déjà inscrit. Utilisez « Se connecter ».' };
        if (!s) {
          s = { id: uid('s_'), matricule: mat, name: name, passHash: h, claimed: true, teacherId: null, classId: null, startScore: null, score: 0, history: [], competences: {}, results: [], notes: [], createdAt: Date.now() };
          d.students.push(s);
        } else { s.name = name; s.passHash = h; s.claimed = true; }
        return { id: s.id };
      });
      if (res.error) return authError(form, res.error);
      setSession({ role: 'student', id: res.id });
    } else {
      if (!mat || !pw) return authError(form, 'Renseignez votre matricule et votre mot de passe.');
      db = loadDB();
      const s = db.students.find((x) => x.matricule === mat && x.claimed);
      if (!s || s.passHash !== await hashPw(pw)) return authError(form, 'Matricule ou mot de passe incorrect.');
      setSession({ role: 'student', id: s.id });
    }
    location.href = AUTH_REDIRECT.student;
    return;
  }

  /* ---------- Activation du compte (PC3) ---------- */
  if (key === 'activation') {
    const code = v('code').trim().toUpperCase();
    if (code.length < 4) return authError(form, 'Entrez le code d\'activation donné par votre professeur.');
    if (pw.length < 6) return authError(form, 'Le mot de passe doit contenir au moins 6 caractères.');
    if (pw !== v('confirm')) return authError(form, 'Les mots de passe ne correspondent pas.');
    const h = await hashPw(pw);
    const langue = v('langue') || 'fr';
    const res = mutate((d) => {
      const s = d.students.find((x) => x.activationCode === code);
      if (s) {
        if (s.claimed) return { error: 'Ce code a déjà été utilisé. Connectez-vous avec votre matricule.' };
        s.passHash = h; s.claimed = true; s.langue = langue; s.activationCode = null;
        return { id: s.id, role: 'student' };
      }
      /* Compte professeur créé par l'administrateur (A2) */
      const t = d.teachers.find((x) => x.activationCode === code);
      if (t) { t.passHash = h; t.activationCode = null; return { id: t.id, role: 'teacher' }; }
      return { error: 'Code invalide ou expiré. Vérifiez-le avec votre professeur ou l\'administrateur.' };
    });
    if (res.error) return authError(form, res.error);
    setSession({ role: res.role, id: res.id });
    location.href = AUTH_REDIRECT[res.role];
    return;
  }

  /* ---------- Administrateur (pas d'inscription libre) ---------- */
  if (key === 'admin-login') {
    const ident = v('identifiant').trim().toLowerCase();
    if (!ident || !pw) return authError(form, 'Renseignez votre identifiant et votre mot de passe.');
    db = loadDB();
    if (!db.admins.length) {
      /* Premier lancement de la maquette : le premier compte saisi devient l'administrateur. */
      if (pw.length < 8) return authError(form, 'Premier lancement : choisissez un mot de passe d\'au moins 8 caractères.');
      const h = await hashPw(pw);
      const id = mutate((d) => { const a = { id: uid('a_'), identifiant: ident, passHash: h, createdAt: Date.now() }; d.admins.push(a); return a.id; });
      setSession({ role: 'admin', id: id });
    } else {
      const a = db.admins.find((x) => x.identifiant === ident);
      if (!a || a.passHash !== await hashPw(pw)) return authError(form, 'Identifiant ou mot de passe incorrect.');
      setSession({ role: 'admin', id: a.id });
    }
    location.href = AUTH_REDIRECT.admin;
  }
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
      $('#pasMoi').addEventListener('click', () => { setSession(null); box.style.display = 'none'; showToast('Ancienne session fermée.'); });
    }
  }
});
