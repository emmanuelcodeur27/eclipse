/* =====================================================================
   SARAH - Messagerie pédagogique élève <-> professeur (composant commun)
   Chargé après commun.js, i18n.js et moderation.js, dans l'espace élève
   (eleves/messages.html) et dans l'espace professeur
   (professeurs/messages.html). Mêmes règles pour les deux rôles.

   Données (maquette) : db.messages dans localStorage (clé sarah_db_v1)
     { id, teacherId, studentId, auteur: 'prof'|'eleve', texte, date,
       lu: bool, drapeau: null|'aide' }
   Un message BLOQUÉ par la vérification n'est jamais enregistré, donc
   jamais transmis au destinataire.

   Application Django (prévu) :
     GET  /api/messages?eleve=<id>   fil d'une conversation (contrôle d'accès serveur)
     POST /api/messages              vérification serveur, puis enregistrement ;
                                     refus = 422 { categorie, message }
   ===================================================================== */

(function () {
  const fil = (teacherId, studentId) => loadDB().messages
    .filter((m) => m.teacherId === teacherId && m.studentId === studentId)
    .sort((a, b) => a.date - b.date);

  /* Messages non lus reçus par cette personne. */
  function nonLus(role, id, autreId) {
    return loadDB().messages.filter((m) => (role === 'teacher'
      ? m.teacherId === id && m.auteur === 'eleve' && (!autreId || m.studentId === autreId)
      : m.studentId === id && m.auteur === 'prof' && (!autreId || m.teacherId === autreId)) && !m.lu).length;
  }

  /* Contrôle d'accès (rejoué par le serveur dans l'application finale) :
     un prof n'écrit qu'à SES élèves, un élève qu'à SON professeur. */
  function autorise(role, teacherId, studentId) {
    const d = loadDB(), s = getSession() || {};
    const eleve = d.students.find((x) => x.id === studentId);
    if (!eleve || eleve.teacherId !== teacherId) return false;
    return role === 'teacher' ? s.role === 'teacher' && s.id === teacherId : s.role === 'student' && s.id === studentId;
  }

  function marquerLus(role, teacherId, studentId) {
    const auteurRecu = role === 'teacher' ? 'eleve' : 'prof';
    if (!loadDB().messages.some((m) => m.teacherId === teacherId && m.studentId === studentId && m.auteur === auteurRecu && !m.lu)) return;
    mutate((d) => { d.messages.forEach((m) => { if (m.teacherId === teacherId && m.studentId === studentId && m.auteur === auteurRecu) m.lu = true; }); });
  }

  const heure = (ts) => new Date(ts).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

  /* Affiche une conversation complète (fil + zone d'écriture) dans container.
     o = { role: 'teacher'|'student', teacherId, studentId, interlocuteur, onEnvoi() } */
  function monter(container, o) {
    if (!autorise(o.role, o.teacherId, o.studentId)) {
      container.innerHTML = '<div class="msg-refus" role="alert">' + esc(o.role === 'teacher'
        ? tr('stats.refus', 'Accès refusé : cet élève n\'est pas dans vos classes.')
        : 'Conversation indisponible : tu n\'es pas encore rattaché(e) à ce professeur.') + '</div>';
      return;
    }
    const eleve = o.role === 'student';
    const MAX = window.SarahModeration.LONGUEUR_MAX;
    container.innerHTML =
      '<div class="msg-box">' +
      '<div class="msg-head"><div class="msg-avatar">' + esc(initials(o.interlocuteur)) + '</div><div class="msg-head-txt"><strong>' + esc(o.interlocuteur) + '</strong>' +
      '<span>' + esc(tr('msg.cadre', eleve ? 'Cette messagerie sert uniquement à parler de tes cours et de tes apprentissages.' : 'Cette messagerie sert uniquement aux échanges pédagogiques.')) + '</span></div></div>' +
      '<div class="msg-thread" role="log" aria-live="polite" aria-label="' + esc(tr('msg.titre', 'Messages')) + '"></div>' +
      '<form class="msg-compose" novalidate>' +
      '<label class="sr-only" for="msgTexte">' + esc(tr('msg.placeholder', 'Votre message')) + '</label>' +
      '<textarea id="msgTexte" rows="3" maxlength="' + MAX + '" placeholder="' + esc(tr('msg.placeholder', eleve ? 'Écris ta question sur tes cours...' : 'Écrivez votre message pédagogique...')) + '"></textarea>' +
      '<div class="msg-erreur" role="alert" hidden></div>' +
      '<div class="msg-info" role="status" hidden></div>' +
      '<div class="msg-compose-foot"><span class="msg-count">0/' + MAX + '</span>' +
      '<span class="tag tag-simule" title="Filtre à règles exécuté dans le navigateur. Dans l\'application, la vérification se fera sur le serveur avec le modèle d\'IA local.">' + esc(tr('msg.demo', 'Vérification de démo (règles locales)')) + '</span>' +
      '<button type="submit" class="msg-send">' + esc(tr('msg.envoyer', 'Envoyer')) + '</button></div>' +
      '</form></div>';

    const zone = container.querySelector('.msg-thread');
    const form = container.querySelector('.msg-compose');
    const ta = form.querySelector('textarea');
    const err = form.querySelector('.msg-erreur');
    const info = form.querySelector('.msg-info');
    const btn = form.querySelector('.msg-send');
    const compteur = form.querySelector('.msg-count');

    function dessiner() {
      const msgs = fil(o.teacherId, o.studentId);
      const moi = eleve ? 'eleve' : 'prof';
      zone.innerHTML = msgs.length ? msgs.map((m) =>
        '<div class="msg-bulle ' + (m.auteur === moi ? 'moi' : 'autre') + '">' +
        (m.drapeau === 'aide' && !eleve ? '<span class="tag tag-retard msg-drapeau">' + esc(tr('msg.aide', 'Demande d\'aide')) + '</span>' : '') +
        '<div class="msg-texte">' + esc(m.texte).replace(/\n/g, '<br>') + '</div>' +
        '<div class="msg-meta">' + heure(m.date) + (m.auteur === moi ? (m.lu ? ' • Lu' : ' • Envoyé') : '') + '</div></div>').join('')
        : '<p class="msg-vide">' + esc(tr('msg.vide', eleve ? 'Pas encore de message. Pose une question sur tes cours à ton professeur.' : 'Aucun message pour le moment.')) + '</p>';
      zone.scrollTop = zone.scrollHeight;
      marquerLus(o.role, o.teacherId, o.studentId);
    }

    ta.addEventListener('input', () => { compteur.textContent = ta.value.length + '/' + MAX; err.hidden = true; });
    ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) form.requestSubmit(); });
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      err.hidden = true; info.hidden = true;
      btn.disabled = true; btn.textContent = tr('msg.verif', 'Vérification...');
      const r = await window.SarahModeration.verifier(ta.value, { role: o.role });
      btn.disabled = false; btn.textContent = tr('msg.envoyer', 'Envoyer');
      if (!r.ok) {
        /* Bloqué : rien n'est enregistré ni transmis. Le texte reste pour être reformulé. */
        err.innerHTML = '<strong>' + esc(tr('msg.bloque.titre', 'Message non envoyé')) + '</strong><span>' + esc(r.message) + '</span>';
        err.hidden = false; ta.focus();
        return;
      }
      mutate((d) => { d.messages.push({ id: uid('m_'), teacherId: o.teacherId, studentId: o.studentId, auteur: eleve ? 'eleve' : 'prof', texte: ta.value.trim(), date: Date.now(), lu: false, drapeau: r.drapeau || null }); });
      ta.value = ''; compteur.textContent = '0/' + MAX;
      if (eleve && r.drapeau === 'aide') {
        info.textContent = 'Ton message a été transmis à ton professeur. Si tu te sens en danger ou très mal, parle aussi dès que possible à un adulte de confiance au lycée (éducateur, infirmier, professeur principal).';
        info.hidden = false;
      }
      dessiner();
      if (o.onEnvoi) o.onEnvoi();
    });

    dessiner();
    /* Autre onglet (l'autre rôle) qui écrit : on rafraîchit le fil. */
    window.addEventListener('storage', (e) => { if (e.key === DB_KEY && container.isConnected) dessiner(); });
  }

  /* ===== Version branchée sur le serveur (partie de JD) =====
     GET /api/messages/?eleve=|?prof=  et  POST /api/messages/ : le SERVEUR vérifie
     l'accès (règle 4), applique les règles puis le modèle d'IA local. Refus = 422 :
     rien n'est enregistré ni transmis. Serveur injoignable : rien n'est envoyé.
     o = { role: 'teacher'|'student', avec: matricule ou e-mail, interlocuteur, onEnvoi() } */
  function monterServeur(container, o) {
    const eleve = o.role === 'student';
    const cle = eleve ? 'prof' : 'eleve';
    const MAX = window.SarahModeration.LONGUEUR_MAX;
    container.innerHTML =
      '<div class="msg-box">' +
      '<div class="msg-head"><div class="msg-avatar">' + esc(initials(o.interlocuteur)) + '</div><div class="msg-head-txt"><strong>' + esc(o.interlocuteur) + '</strong>' +
      '<span>' + esc(tr('msg.cadre', eleve ? 'Cette messagerie sert uniquement à parler de tes cours et de tes apprentissages.' : 'Cette messagerie sert uniquement aux échanges pédagogiques.')) + '</span></div></div>' +
      '<div class="msg-thread" role="log" aria-live="polite" aria-label="' + esc(tr('msg.titre', 'Messages')) + '"><p class="msg-vide">Chargement…</p></div>' +
      '<form class="msg-compose" novalidate>' +
      '<label class="sr-only" for="msgTexte">' + esc(tr('msg.placeholder', 'Votre message')) + '</label>' +
      '<textarea id="msgTexte" rows="3" maxlength="' + MAX + '" placeholder="' + esc(tr('msg.placeholder', eleve ? 'Écris ta question sur tes cours...' : 'Écrivez votre message pédagogique...')) + '"></textarea>' +
      '<div class="msg-erreur" role="alert" hidden></div>' +
      '<div class="msg-info" role="status" hidden></div>' +
      '<div class="msg-compose-foot"><span class="msg-count">0/' + MAX + '</span>' +
      '<span class="tag tag-ia" title="Le serveur applique les règles de sécurité, puis le modèle d\'IA local s\'il est disponible. Seul le texte du message lui est envoyé, jamais ton nom.">' + esc('Vérifié par le serveur (règles + IA locale)') + '</span>' +
      '<button type="submit" class="msg-send">' + esc(tr('msg.envoyer', 'Envoyer')) + '</button></div>' +
      '</form></div>';

    const zone = container.querySelector('.msg-thread');
    const form = container.querySelector('.msg-compose');
    const ta = form.querySelector('textarea');
    const err = form.querySelector('.msg-erreur');
    const info = form.querySelector('.msg-info');
    const btn = form.querySelector('.msg-send');
    const compteur = form.querySelector('.msg-count');
    const moi = eleve ? 'eleve' : 'prof';
    const url = '/api/messages/?' + cle + '=' + encodeURIComponent(o.avec);

    function dessiner(msgs) {
      zone.innerHTML = msgs.length ? msgs.map((m) =>
        '<div class="msg-bulle ' + (m.auteur === moi ? 'moi' : 'autre') + '">' +
        (m.drapeau === 'aide' && !eleve ? '<span class="tag tag-retard msg-drapeau">' + esc(tr('msg.aide', 'Demande d\'aide')) + '</span>' : '') +
        (m.drapeau === 'a_relire' && !eleve ? '<span class="tag tag-simule msg-drapeau" title="L\'IA n\'était pas disponible : seules les règles ont vérifié ce message.">À relire (IA indisponible)</span>' : '') +
        '<div class="msg-texte">' + esc(m.texte).replace(/\n/g, '<br>') + '</div>' +
        '<div class="msg-meta">' + heure(m.date) + (m.auteur === moi ? (m.lu ? ' • Lu' : ' • Envoyé') : '') + '</div></div>').join('')
        : '<p class="msg-vide">' + esc(tr('msg.vide', eleve ? 'Pas encore de message. Pose une question sur tes cours à ton professeur.' : 'Aucun message pour le moment.')) + '</p>';
      zone.scrollTop = zone.scrollHeight;
    }
    function charger() {
      return Serveur.get(url).then((r) => {
        if (r.ok) { dessiner(r.data); return; }
        container.innerHTML = '<div class="msg-refus" role="alert">' + esc(Serveur.erreur(r, 'Conversation indisponible.')) + '</div>';
      });
    }

    ta.addEventListener('input', () => { compteur.textContent = ta.value.length + '/' + MAX; err.hidden = true; });
    ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) form.requestSubmit(); });
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      err.hidden = true; info.hidden = true;
      btn.disabled = true; btn.textContent = tr('msg.verif', 'Vérification...');
      const corps = { texte: ta.value }; corps[cle] = o.avec;
      const r = await Serveur.post('/api/messages/', corps);
      btn.disabled = false; btn.textContent = tr('msg.envoyer', 'Envoyer');
      if (!r.ok) {
        /* Bloqué ou serveur injoignable : rien n'est enregistré ni transmis. Le texte reste pour être reformulé. */
        const msg = r.status === 422 ? r.data.message : r.status === 0 ? 'Serveur injoignable : le message n\'a pas été envoyé.' : Serveur.erreur(r, 'Message non envoyé.');
        err.innerHTML = '<strong>' + esc(tr('msg.bloque.titre', 'Message non envoyé')) + '</strong><span>' + esc(msg) + '</span>';
        err.hidden = false; ta.focus();
        return;
      }
      ta.value = ''; compteur.textContent = '0/' + MAX;
      if (eleve && r.data.drapeau === 'aide') {
        info.textContent = 'Ton message a été transmis à ton professeur. Si tu te sens en danger ou très mal, parle aussi dès que possible à un adulte de confiance au lycée (éducateur, infirmier, professeur principal).';
        info.hidden = false;
      }
      await charger();
      if (o.onEnvoi) o.onEnvoi();
    });

    charger();
    /* Messages de l'autre personne : on relit le fil toutes les 10 s tant qu'il est affiché. */
    const t = setInterval(() => { if (!container.isConnected || !container.contains(form)) { clearInterval(t); return; } if (!ta.value) charger(); }, 10000);
  }

  window.SarahMessagerie = { fil: fil, nonLus: nonLus, autorise: autorise, monter: monter, monterServeur: monterServeur };
})();
