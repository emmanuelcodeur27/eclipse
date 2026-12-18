/* =====================================================================
   SARAH - Comptes de démonstration (MAQUETTE SEULEMENT)
   Crée en un clic un professeur, une classe, des élèves et un
   administrateur avec des identifiants connus, pour tester et pour la
   soutenance. Données fictives. Ne pas utiliser dans l'application réelle.
   ===================================================================== */
const DEMO_COMPTES = {
  admin: { identifiant: 'admin', password: 'admin1234' },
  prof: { name: 'Prof Démo', email: 'prof@sarah.demo', password: 'prof123', school: 'Lycée de démonstration', subject: 'Mathématiques' },
  classe: { name: 'Seconde C1', serie: 'C' },
  eleves: [
    { name: 'Élève Démo Un', matricule: '26C0001', password: 'eleve123' },
    { name: 'Élève Démo Deux', matricule: '26C0002', password: 'eleve123' },
    { name: 'Élève Démo Trois', matricule: '26C0003', activationCode: 'DEMO03' }
  ]
};

async function creerComptesDemo() {
  const hProf = await hashPw(DEMO_COMPTES.prof.password);
  const hEleve = await hashPw('eleve123');
  const hAdmin = await hashPw(DEMO_COMPTES.admin.password);
  mutate((d) => {
    // Administrateur
    let a = d.admins.find((x) => x.identifiant === DEMO_COMPTES.admin.identifiant);
    if (!a) d.admins.push({ id: uid('a_'), identifiant: DEMO_COMPTES.admin.identifiant, passHash: hAdmin, createdAt: Date.now() });
    else a.passHash = hAdmin;
    // Professeur
    const P = DEMO_COMPTES.prof;
    let t = d.teachers.find((x) => x.email === P.email);
    if (!t) { t = { id: uid('t_'), name: P.name, email: P.email, school: P.school, subject: P.subject, settings: { bilingual: true, offline: true, ai: false }, createdAt: Date.now() }; d.teachers.push(t); }
    t.passHash = hProf; t.activationCode = null;
    // Classe
    let c = d.classes.find((x) => x.teacherId === t.id && x.name === DEMO_COMPTES.classe.name);
    if (!c) { c = { id: uid('c_'), teacherId: t.id, name: DEMO_COMPTES.classe.name, serie: DEMO_COMPTES.classe.serie, createdAt: Date.now() }; d.classes.push(c); }
    // Élèves
    DEMO_COMPTES.eleves.forEach((e) => {
      let s = d.students.find((x) => x.matricule === e.matricule);
      if (!s) { s = { id: uid('s_'), matricule: e.matricule, name: e.name, startScore: null, score: 0, history: [], competences: {}, results: [], notes: [], createdAt: Date.now() }; d.students.push(s); }
      s.teacherId = t.id; s.classId = c.id; s.desactive = false;
      if (e.activationCode) { s.claimed = false; s.passHash = null; s.activationCode = e.activationCode; }
      else { s.claimed = true; s.passHash = hEleve; s.activationCode = null; }
    });
  });
  setSession(null);
}
