/* =====================================================================
   SARAH - fonctions communes à toutes les pages
   Repris de design/codeexple/sarah.html (utilitaires, icônes, base
   locale, session) + bandeaux d'état et fenêtre modale partagés.

   ASSEMBLAGE (en cours) : la connexion, l'activation et l'espace
   administrateur passent par l'API Django (section SERVEUR ci-dessous).
   Les autres données sont encore dans localStorage, en attendant les
   routes de chaque partie (voir backend/partie-à-faire.md).
   ===================================================================== */

/* ========================= MODE SIMULATION ========================= */
/* true  = contrôles JS EN PAUSE : on clique et on passe à la page suivante
           (connexion sans vérification, pages protégées ouvertes avec un
           compte de démo, « Suivant » sans réponse accepté).
   false = contrôles normaux (identifiants, champs obligatoires...).
   Remettre à false avant de montrer les contrôles au jury. */
const SARAH_SIMULATION = false;

/* ========================= CONSTANTES ========================= */
const DB_KEY = 'sarah_db_v1';            // mêmes clés que sarah.html : données compatibles
const SESSION_KEY = 'sarah_session_v1';
const NET_SIM_KEY = 'sarah_net_sim';     // simulation de coupure réseau pour la démo
const IA_MODE_KEY = 'sarah_ia_mode';     // 'externe' | 'local' | 'aucun' (réglé dans A1)

const ICONS = {
  user: 'M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z',
  mail: 'M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75',
  lock: 'M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z',
  id: 'M15 9h3.75M15 12h3.75M15 15h3.75M4.5 19.5h15a2.25 2.25 0 002.25-2.25V6.75A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25v10.5A2.25 2.25 0 004.5 19.5zm6-10.125a1.875 1.875 0 11-3.75 0 1.875 1.875 0 013.75 0zm1.294 6.336a6.721 6.721 0 01-3.17.789 6.721 6.721 0 01-3.168-.789 3.376 3.376 0 016.338 0z',
  eye: 'M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178zM15 12a3 3 0 11-6 0 3 3 0 016 0z',
  eyeoff: 'M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88',
  userplus: 'M18 7.5v3m0 0v3m0-3h3m-3 0h-3m-2.25-4.125a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zM3 19.235v-.11a6.375 6.375 0 0112.75 0v.109A12.318 12.318 0 019.374 21c-2.331 0-4.512-.645-6.374-1.766z',
  login: 'M8.25 9V5.25A2.25 2.25 0 0110.5 3h6a2.25 2.25 0 012.25 2.25v13.5A2.25 2.25 0 0116.5 21h-6a2.25 2.25 0 01-2.25-2.25V15M12 9l3 3m0 0l-3 3m3-3H2.25',
  arrow: 'M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3',
  chevron: 'M8.25 4.5l7.5 7.5-7.5 7.5',
  back: 'M15.75 19.5L8.25 12l7.5-7.5',
  plus: 'M12 4.5v15m7.5-7.5h-15',
  cap: 'M4.26 10.147a60.436 60.436 0 00-.491 6.347A48.627 48.627 0 0112 20.904a48.627 48.627 0 018.232-4.41 60.46 60.46 0 00-.491-6.347m-15.482 0a50.57 50.57 0 00-2.658-.813A59.905 59.905 0 0112 3.493a59.902 59.902 0 0110.399 5.84c-.896.248-1.783.52-2.658.814m-15.482 0A50.697 50.697 0 0112 13.489a50.702 50.702 0 017.74-3.342M6.75 15a.75.75 0 100-1.5.75.75 0 000 1.5zm0 0v-3.675A55.378 55.378 0 0112 8.443m-7.007 11.55A5.981 5.981 0 006.75 15.75v-1.5',
  board: 'M3.75 3v11.25A2.25 2.25 0 006 16.5h2.25M3.75 3h-1.5m1.5 0h16.5m0 0h1.5m-1.5 0v11.25A2.25 2.25 0 0118 16.5h-2.25m-7.5 0h7.5m-7.5 0l-1 3m8.5-3l1 3m0 0l.5 1.5m-.5-1.5h-9.5m0 0l-.5 1.5M9 11.25v1.5M12 9v3.75m3-6v6',
  book: 'M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25',
  bell: 'M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0',
  send: 'M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5',
  cloud: 'M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z',
  spark: 'M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z',
  pencil: 'M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931z',
  home: 'M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25',
  users: 'M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z',
  pin: 'M15 10.5a3 3 0 11-6 0 3 3 0 016 0zM19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z',
  warn: 'M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z',
  menu: 'M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5',
  check: 'M4.5 12.75l6 6 9-13.5',
  chat: 'M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zM2.25 12.76c0 1.6 1.123 2.994 2.707 3.227 1.087.16 2.185.283 3.293.369V21l4.076-4.076a1.526 1.526 0 011.037-.443 48.282 48.282 0 005.68-.494c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z',
  globe: 'M12 21a9.004 9.004 0 008.716-6.747M12 21a9.004 9.004 0 01-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 017.843 4.582M12 3a8.997 8.997 0 00-7.843 4.582m15.686 0A11.953 11.953 0 0112 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0121 12c0 .778-.099 1.533-.284 2.253m0 0A17.919 17.919 0 0112 16.5c-3.162 0-6.133-.815-8.716-2.247m0 0A9.015 9.015 0 013 12c0-1.605.42-3.113 1.157-4.418',
  grid: 'M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zM3.75 15.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zM13.5 15.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25A2.25 2.25 0 0113.5 18v-2.25z'
};

function icon(name, cls) {
  return '<svg class="' + (cls || 'w-5 h-5') + '" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="' + (ICONS[name] || '') + '"/></svg>';
}

/* ========================= UTILITAIRES ========================= */
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const initials = (n) => String(n || '?').trim().split(/\s+/).slice(0, 2).map((w) => w.charAt(0).toUpperCase()).join('') || '?';
const fmtDate = (ts) => new Date(ts).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
const param = (name) => new URLSearchParams(location.search).get(name);
/* Traduction : texte français par défaut, autre langue si i18n.js est chargé (voir i18n.js). */
const tr = (cle, fr) => (window.SarahI18n ? window.SarahI18n.t(cle, fr) : fr);

/* MAQUETTE SEULEMENT : le vrai hachage se fait côté serveur (Argon2, Django). */
async function hashPw(pw) {
  const data = 'sarah::' + pw;
  try {
    if (window.crypto && crypto.subtle) {
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(data));
      return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
    }
  } catch (e) { /* repli ci-dessous */ }
  return 'x' + btoa(unescape(encodeURIComponent(data)));
}

/* ========================= SERVEUR (API Django) =========================
   Pages et API ont la même adresse (Django sert design/pages) : le cookie de
   session suit chaque appel. Le jeton CSRF est lu dans son cookie.
   Réponse : { ok, status, data } ; ok = false aussi si le serveur est injoignable
   (status 0). */
const Serveur = {
  _cookie(nom) {
    const m = document.cookie.match('(?:^|; )' + nom + '=([^;]*)');
    return m ? decodeURIComponent(m[1]) : '';
  },
  async appel(methode, url, corps) {
    try {
      if (methode !== 'GET' && !this._cookie('csrftoken')) await fetch('/api/auth/csrf/', { credentials: 'same-origin' });
      const opts = { method: methode, credentials: 'same-origin', headers: { Accept: 'application/json' } };
      if (methode !== 'GET') opts.headers['X-CSRFToken'] = this._cookie('csrftoken');
      if (corps !== undefined) { opts.headers['Content-Type'] = 'application/json'; opts.body = JSON.stringify(corps); }
      const r = await fetch(url, opts);
      const type = r.headers.get('Content-Type') || '';
      const data = type.indexOf('application/json') !== -1 ? await r.json() : null;
      return { ok: r.ok, status: r.status, data: data };
    } catch (e) {
      return { ok: false, status: 0, data: null };
    }
  },
  get(url) { return this.appel('GET', url); },
  post(url, corps) { return this.appel('POST', url, corps); },
  put(url, corps) { return this.appel('PUT', url, corps); },
  /* Premier message d'erreur lisible d'une réponse DRF. */
  erreur(rep, defaut) {
    if (rep.status === 0) return 'Serveur injoignable. Vérifiez que l\'application est lancée.';
    const d = rep.data;
    if (!d) return defaut;
    if (d.message) return d.message;
    if (d.detail) return d.detail;
    const k = Object.keys(d)[0];
    if (k) return Array.isArray(d[k]) ? d[k][0] : String(d[k]);
    return defaut;
  }
};

/* Rôles : noms de l'API -> noms des pages. */
const ROLE_LOCAL = { eleve: 'student', enseignant: 'teacher', admin: 'admin' };

/* PONT TEMPORAIRE (à retirer quand chaque partie aura ses routes) :
   le serveur a vérifié l'identité ; on relie ce compte à sa fiche dans la base
   locale (même e-mail, matricule ou identifiant), créée si besoin, pour que les
   pages pas encore branchées sur l'API continuent de fonctionner. */
function pontLocal(u) {
  const role = ROLE_LOCAL[u.role];
  const id = mutate((d) => {
    if (role === 'admin') {
      let a = d.admins.find((x) => x.identifiant === u.identifiant);
      if (!a) { a = { id: uid('a_'), identifiant: u.identifiant, passHash: null, createdAt: Date.now() }; d.admins.push(a); }
      return a.id;
    }
    if (role === 'teacher') {
      let t = d.teachers.find((x) => x.email === u.identifiant);
      if (!t) {
        t = { id: uid('t_'), name: u.nom_affichage, email: u.identifiant, passHash: null, school: '', subject: '', settings: { bilingual: true, offline: true, ai: false }, createdAt: Date.now() };
        d.teachers.push(t);
      }
      t.name = u.nom_affichage;
      /* Classes locales créées pour des élèves avant la première connexion du prof. */
      d.classes.filter((c) => !c.teacherId).forEach((c) => { c.teacherId = t.id; d.students.filter((s) => s.classId === c.id).forEach((s) => { s.teacherId = t.id; }); });
      return t.id;
    }
    let s = d.students.find((x) => x.matricule === u.identifiant);
    if (!s) {
      s = { id: uid('s_'), matricule: u.identifiant, name: u.nom_affichage, passHash: null, claimed: true, teacherId: null, classId: null, startScore: null, score: 0, history: [], competences: {}, results: [], notes: [], createdAt: Date.now() };
      d.students.push(s);
    }
    s.name = u.nom_affichage; s.claimed = true; s.activationCode = null; s.langue = u.langue_ui;
    if (u.classe && !s.classId) {
      let c = d.classes.find((x) => x.name === u.classe.nom && x.serie === u.classe.serie);
      if (!c) { c = { id: uid('c_'), teacherId: (d.teachers[0] || {}).id || null, name: u.classe.nom, serie: u.classe.serie, createdAt: Date.now() }; d.classes.push(c); }
      s.classId = c.id; s.teacherId = c.teacherId;
    }
    return s.id;
  });
  setSession({ role: role, id: id, serveur: u.id });
  return role;
}

/* ========================= BASE DE DONNÉES LOCALE ========================= */
function defaultDB() {
  /* messages : messagerie pédagogique élève <-> professeur (voir messagerie.js) */
  return { teachers: [], students: [], classes: [], assignments: [], admins: [], contestations: [], signaux: [], messages: [] };
}
function loadDB() {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (raw) return Object.assign(defaultDB(), JSON.parse(raw));
  } catch (e) { /* ignore */ }
  return defaultDB();
}
let db = loadDB();
function saveDB() {
  try { localStorage.setItem(DB_KEY, JSON.stringify(db)); }
  catch (e) { showToast('Stockage local indisponible : les données ne seront pas conservées.'); }
}
function mutate(fn) { db = loadDB(); const r = fn(db); saveDB(); return r; }

function getSession() { try { return JSON.parse(localStorage.getItem(SESSION_KEY)); } catch (e) { return null; } }
function setSession(s) { if (s) localStorage.setItem(SESSION_KEY, JSON.stringify(s)); else localStorage.removeItem(SESSION_KEY); }
function me() { const s = getSession(); return s && s.role === 'teacher' ? (db.teachers.find((t) => t.id === s.id) || null) : null; }
function meStudent() { const s = getSession(); return s && s.role === 'student' ? (db.students.find((x) => x.id === s.id) || null) : null; }
function meAdmin() { const s = getSession(); return s && s.role === 'admin' ? (db.admins.find((x) => x.id === s.id) || null) : null; }

/* Mode simulation : renvoie l'id d'un compte de démo du rôle demandé
   (le crée s'il n'existe pas : Prof Démo, classe Seconde C1, Élève Démo Un, admin). */
function simCompte(role) {
  return mutate((d) => {
    if (role === 'admin') {
      let a = d.admins[0];
      if (!a) { a = { id: uid('a_'), identifiant: 'admin', passHash: null, createdAt: Date.now() }; d.admins.push(a); }
      return a.id;
    }
    let t = d.teachers.find((x) => x.email === 'prof@dave.demo') || d.teachers[0];
    if (!t) {
      t = { id: uid('t_'), name: 'Prof Démo', email: 'prof@dave.demo', passHash: null, school: 'Lycée de démonstration', subject: 'Mathématiques', settings: { bilingual: true, offline: true, ai: false }, createdAt: Date.now() };
      d.teachers.push(t);
    }
    let c = d.classes.find((x) => x.teacherId === t.id);
    if (!c) { c = { id: uid('c_'), teacherId: t.id, name: 'Seconde C1', serie: 'C', createdAt: Date.now() }; d.classes.push(c); }
    let s = d.students.find((x) => x.matricule === '26C0001') || d.students.find((x) => x.claimed);
    if (!s) {
      s = { id: uid('s_'), matricule: '26C0001', name: 'Élève Démo Un', passHash: null, claimed: true, teacherId: t.id, classId: c.id, startScore: null, score: 0, history: [], competences: {}, results: [], notes: [], createdAt: Date.now() };
      d.students.push(s);
    }
    return role === 'teacher' ? t.id : s.id;
  });
}

/* Redirige vers la page de connexion si personne n'est connecté avec ce rôle.
   En mode simulation : ouvre la page avec un compte de démo. */
function requireRole(role, loginUrl) {
  db = loadDB();
  let ok = role === 'teacher' ? me() : role === 'student' ? meStudent() : meAdmin();
  if (!ok && SARAH_SIMULATION) {
    setSession({ role: role, id: simCompte(role) });
    db = loadDB();
    ok = role === 'teacher' ? me() : role === 'student' ? meStudent() : meAdmin();
  }
  if (!ok) { location.replace(loginUrl || 'connexion.html'); return null; }
  if (!SARAH_SIMULATION) verifierSessionServeur(role, loginUrl);
  return ok;
}
/* Le serveur fait foi : si sa session a expiré ou ne correspond pas au rôle
   de la page, on ferme la session locale et on renvoie vers la connexion. */
async function verifierSessionServeur(role, loginUrl) {
  const r = await Serveur.get('/api/moi/');
  if (r.status === 0 || (r.status === 404)) return; // pages ouvertes sans le serveur Django
  if (!r.ok || ROLE_LOCAL[r.data.role] !== role) {
    setSession(null);
    location.replace(loginUrl || 'connexion.html');
  }
}
async function logout(url) {
  await Serveur.post('/api/auth/deconnexion/');
  setSession(null);
  location.href = url || '../index.html';
}

/* API publique pour l'espace élève (reprise de sarah.html) */
window.SarahAPI = {
  getDB: () => loadDB(),
  assignmentsFor: (studentId) => loadDB().assignments.filter((a) => a.recipientIds.indexOf(studentId) !== -1)
};

/* ========================= GRAPHIQUE D'ÉVOLUTION (prof : fiche élève, élève : profil) =========================
   Une seule série (maîtrise en %), axe 0-100, seuil de lacune à 50 %, infobulle au survol
   de chaque point (<title>), dernière valeur écrite à côté du point. Styles : commun.css (.chart-svg). */
function chartEvolution(history) {
  const W = 600, H = 220, L = 40, R = 16, T = 14, B = 30;
  const x = (i, n) => (n === 1 ? L + (W - L - R) / 2 : L + i * ((W - L - R) / (n - 1)));
  const y = (v) => T + (100 - v) * ((H - T - B) / 100);
  let g = '';
  [0, 25, 50, 75, 100].forEach((v) => { g += '<line class="grid-line" x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v) + '" y2="' + y(v) + '"/><text class="axe-txt" x="' + (L - 8) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + v + '%</text>'; });
  g += '<line class="seuil" x1="' + L + '" x2="' + (W - R) + '" y1="' + y(50) + '" y2="' + y(50) + '"/><text class="axe-txt" x="' + (L + 6) + '" y="' + (y(50) + 14) + '" text-anchor="start">Seuil lacune (50 %)</text>';
  const n = history.length;
  if (!n) return '<svg class="chart-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Aucune mesure">' + g + '<text class="axe-txt" x="' + (W / 2) + '" y="' + (H / 2) + '" text-anchor="middle">En attente des premiers résultats</text></svg>';
  const pts = history.map((v, i) => [x(i, n), y(v), v]);
  const ligne = n > 1 ? '<polyline class="serie" points="' + pts.map((p) => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ') + '"/>' : '';
  const marques = pts.map((p, i) => '<g><title>Mesure ' + (i + 1) + ' : ' + p[2] + ' %</title><circle class="hit" cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="14"/>' +
    '<circle class="point' + (i === n - 1 ? ' actif' : '') + '" cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="5"/></g>' +
    (n <= 12 ? '<text class="axe-txt" x="' + p[0].toFixed(1) + '" y="' + (H - 8) + '" text-anchor="middle">M' + (i + 1) + '</text>' : '')).join('');
  const der = pts[n - 1];
  const etiquette = '<text x="' + Math.min(der[0], W - R - 4) + '" y="' + (der[1] - 12) + '" text-anchor="' + (n === 1 ? 'middle' : 'end') + '" fill="#F8FAFC" font-size="13" font-weight="800">' + der[2] + ' %</text>';
  return '<svg class="chart-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Évolution de la maîtrise : ' + history.join(', ') + ' %">' + g + ligne + marques + etiquette + '</svg>';
}
/* ========================= TOAST ========================= */
function showToast(msg, duree) {
  let el = $('#toast');
  if (!el) { el = document.createElement('div'); el.id = 'toast'; el.className = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
  el.textContent = msg;
  el.style.display = 'block';
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => { el.style.display = 'none'; }, duree || 3500);
}

/* ========================= FENÊTRE MODALE ========================= */
let modalHandler = null;
function ensureModal() {
  if ($('#shModal')) return;
  const m = document.createElement('div');
  m.id = 'shModal'; m.className = 'sh-modal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true');
  m.innerHTML = '<div class="sh-modal-box"><div class="sh-modal-head"><h3 id="shModalTitle"></h3>' +
    '<button type="button" class="sh-x" id="shModalClose" aria-label="Fermer">✕</button></div>' +
    '<div class="sh-modal-body" id="shModalBody"></div><p class="sh-modal-err" id="shModalErr"></p>' +
    '<div class="sh-modal-actions"><button type="button" class="sh-btn" id="shModalCancel">Annuler</button>' +
    '<button type="button" class="sh-btn sh-btn-ok" id="shModalOk">Enregistrer</button></div></div>';
  document.body.appendChild(m);
  $('#shModalClose').addEventListener('click', closeModal);
  $('#shModalCancel').addEventListener('click', closeModal);
  $('#shModalOk').addEventListener('click', modalConfirm);
  m.addEventListener('click', (e) => { if (e.target === m) closeModal(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });
}
/* o = { title, body (HTML), confirmLabel, cancelLabel, hideCancel, wide, onConfirm(body) -> string d'erreur ou rien } */
function openModal(o) {
  ensureModal();
  $('#shModalTitle').textContent = o.title;
  $('#shModalBody').innerHTML = o.body;
  $('#shModalOk').textContent = o.confirmLabel || tr('commun.enregistrer', 'Enregistrer');
  $('#shModalOk').style.display = o.hideConfirm ? 'none' : '';
  $('#shModalCancel').textContent = o.cancelLabel || tr('commun.annuler', 'Annuler');
  $('#shModalCancel').style.display = o.hideCancel ? 'none' : '';
  $('.sh-modal-box').classList.toggle('wide', !!o.wide);
  $('#shModalErr').style.display = 'none';
  modalHandler = o.onConfirm || null;
  $('#shModal').classList.add('open');
  const first = $('#shModalBody input, #shModalBody select, #shModalBody textarea');
  if (first) setTimeout(() => first.focus(), 50);
}
function closeModal() { const m = $('#shModal'); if (m) m.classList.remove('open'); modalHandler = null; }
function modalConfirm() {
  const r = modalHandler ? modalHandler($('#shModalBody')) : true;
  if (r === false) return; // la fenêtre reste ouverte (réponse du serveur attendue) : le code appellera closeModal()
  if (typeof r === 'string') { const e = $('#shModalErr'); e.textContent = r; e.style.display = 'block'; return; }
  closeModal();
}

/* Fenêtre de conflit (spec section 10) : deux versions côte à côte. */
function openConflict(o) {
  // o = { objet, mine: {label, lignes[]}, theirs: {label, lignes[]}, choix?: [{v, l}], onChoice(choix) }
  const col = (v) => '<div class="conflict-col"><h4>' + esc(v.label) + '</h4>' + v.lignes.map((l) => '<div>' + esc(l) + '</div>').join('') + '</div>';
  openModal({
    title: 'Deux versions de ' + o.objet + ' existent',
    body: '<p class="muted" style="font-size:.78rem">Une autre personne ou un autre appareil a modifié cet élément pendant que vous travailliez (réponse 409 du serveur). Rien n\'est perdu : choisissez.</p>' +
      '<div class="conflict-cols">' + col(o.mine) + col(o.theirs) + '</div>' +
      (o.choix || [{ v: 'mienne', l: 'Garder ma version' }, { v: 'sienne', l: 'Garder l\'autre version' }, { v: 'fusion', l: 'Fusionner à la main' }])
        .map((c, i) => '<label class="radio-row"><input type="radio" name="cf" value="' + c.v + '"' + (i === 0 ? ' checked' : '') + '> ' + esc(c.l) + '</label>').join(''),
    confirmLabel: 'Appliquer',
    onConfirm: (b) => { const v = $('input[name="cf"]:checked', b).value; if (o.onChoice) o.onChoice(v); }
  });
}

/* ========================= BANDEAUX D'ÉTAT ========================= */
/* Connexion : en ligne / hors ligne / synchro en cours / terminée / interrompue.
   La coupure peut être simulée pour la démo avec SarahNet.simulerCoupure(true). */
function isOffline() { return !navigator.onLine || localStorage.getItem(NET_SIM_KEY) === '1'; }
function setNetBanner(state, text) {
  let b = $('#netBanner');
  if (!b) { b = document.createElement('div'); b.id = 'netBanner'; b.className = 'net-banner'; b.setAttribute('role', 'status'); document.body.prepend(b); }
  b.className = 'net-banner show ' + state;
  b.innerHTML = '<span>' + esc(text) + '</span>' + (state === 'interrupted' ? '<button type="button" id="netRetry">' + esc(tr('net.reessayer', 'Réessayer')) + '</button>' : '');
  if (state === 'interrupted') $('#netRetry').addEventListener('click', () => window.SarahNet.synchroniser());
  if (state === 'ok') setTimeout(() => setNetBanner('online', tr('net.ajour', 'À jour')), 4000);
}
function refreshNetBanner() {
  const role = (getSession() || {}).role;
  if (isOffline()) setNetBanner('offline', role === 'student' ? tr('net.horsligne.eleve', 'Hors ligne. Tes progrès sont gardés sur cet appareil.') : tr('net.horsligne.staff', 'Hors ligne. Vos modifications sont gardées sur cet appareil.'));
  else setNetBanner('online', tr('net.ajour', 'À jour'));
}
window.SarahNet = {
  simulerCoupure(on) { localStorage.setItem(NET_SIM_KEY, on ? '1' : '0'); refreshNetBanner(); },
  /* Démo : simule l'envoi de la file d'écritures (POST /api/sync dans l'application finale). */
  synchroniser(interrompre) {
    if (isOffline()) { refreshNetBanner(); return; }
    setNetBanner('sync', tr('net.envoi', 'Envoi des progrès...'));
    setTimeout(() => {
      if (interrompre) setNetBanner('interrupted', tr('net.interrompu', 'Envoi interrompu. Rien n\'est perdu, on réessaiera.'));
      else setNetBanner('ok', tr('net.termine', 'Synchronisation terminée.'));
    }, 1500);
  }
};
window.addEventListener('online', () => window.SarahNet.synchroniser());
window.addEventListener('offline', refreshNetBanner);

/* Mode d'IA choisi dans A1. « aucun » = mode sans IA, affiché sur E5, T4, T6, T8. */
function iaMode() { return localStorage.getItem(IA_MODE_KEY) || 'local'; }
function refreshIABanner() {
  if (!document.body.hasAttribute('data-ia-banner')) return;
  let b = $('#iaBanner');
  if (!b) { b = document.createElement('div'); b.id = 'iaBanner'; b.className = 'ia-banner'; const nb = $('#netBanner'); nb ? nb.after(b) : document.body.prepend(b); }
  b.textContent = 'Mode sans IA : exercices et explications pré-enregistrés (banque validée).';
  b.classList.toggle('show', iaMode() === 'aucun');
}

/* ========================= INITIALISATION COMMUNE ========================= */
document.addEventListener('DOMContentLoaded', () => {
  $$('[data-icon]').forEach((el) => { el.innerHTML = icon(el.dataset.icon, el.dataset.cls || 'w-5 h-5'); });
  if (SARAH_SIMULATION) {
    const b = document.createElement('div');
    b.textContent = 'Simulation : contrôles en pause';
    b.setAttribute('style', 'position:fixed;left:8px;top:4px;z-index:70;font:700 10px system-ui;padding:3px 8px;border-radius:999px;background:rgba(255,138,31,.2);color:#FFA040;border:1px solid rgba(255,138,31,.5);pointer-events:none');
    document.body.appendChild(b);
  }
  refreshNetBanner();
  refreshIABanner();
});
window.addEventListener('storage', (e) => { if (e.key === IA_MODE_KEY) refreshIABanner(); if (e.key === NET_SIM_KEY) refreshNetBanner(); });
