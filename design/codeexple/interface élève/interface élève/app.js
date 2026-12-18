const STORAGE_KEY = "sarah_eleve_zero_v3";

const EXERCISES_BANK = {
  "14": [
    { q: "Calcule : 2/5 + 1/5", choices: ["3/10", "3/5", "1/5"], answer: 1 },
    { q: "Calcule : 4/7 - 1/7", choices: ["3/7", "3/0", "5/7"], answer: 0 },
    { q: "Complète : 1/4 + ... = 3/4", choices: ["1/4", "2/4", "4/4"], answer: 1 },
    { q: "Calcule : 3/8 + 2/8", choices: ["5/16", "5/8", "1/8"], answer: 1 },
    { q: "Simplifie 4/8", choices: ["1/2", "2/3", "3/4"], answer: 0 }
  ],
  "12": [
    { q: "Si x + 3 > 7, alors :", choices: ["x > 4", "x < 4", "x > 10"], answer: 0 },
    { q: "L'intervalle ]1 ; 4] contient :", choices: ["1 mais pas 4", "4 mais pas 1", "ni 1 ni 4"], answer: 1 },
    { q: "Si 2x <= 10, alors :", choices: ["x <= 5", "x >= 5", "x <= 20"], answer: 0 },
    { q: "Quel nombre appartient à [0 ; 3] ?", choices: ["-1", "2", "5"], answer: 1 }
  ],
  "13": [
    { q: "Résous : x + 5 = 12", choices: ["x = 7", "x = 17", "x = 5"], answer: 0 },
    { q: "Résous : 3x = 15", choices: ["x = 3", "x = 5", "x = 45"], answer: 1 },
    { q: "Résous : 2x - 4 = 6", choices: ["x = 1", "x = 5", "x = 10"], answer: 1 },
    { q: "Si x - 2 = 9, alors x vaut :", choices: ["7", "11", "18"], answer: 1 }
  ]
};

const INITIAL_STATE = {
  studentName: "",      // Facultatif : vide par défaut -> affiche "Élève"
  xp: 0,
  startMastery: 0,
  finishedExercises: 0,
  totalExercises: 12,
  completedSubjects: 0,
  totalSubjects: 5,
  todoSubjects: 0,
  s14Done: 0,
  s12Done: false,
  s13Done: false,
  offlineSim: false,
  prefs: {
    audio: false,
    offline: false,
    voice: false
  }
};

function getDisplayName(name) {
  const clean = (name || "").trim();
  return clean.length > 0 ? clean : "Élève";
}

function getInitials(name) {
  const clean = (name || "").trim();
  if (!clean) return "EL";
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function computeLevelInfo(xp) {
  const level = Math.min(5, 1 + Math.floor(xp / 25));
  const titles = {
    1: "Niveau 1 • Débutant",
    2: "Niveau 2 • Apprenti",
    3: "Niveau 3 • Intermédiaire",
    4: "Niveau 4 • Avancé",
    5: "Niveau 5 • Expert"
  };
  const xpInLevel = xp % 25;
  const levelPct = xp >= 125 ? 100 : Math.round((xpInLevel / 25) * 100);
  const nextXp = Math.max(0, 25 - xpInLevel);
  return { level, label: titles[level], levelPct, nextXp };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const fresh = JSON.parse(JSON.stringify(INITIAL_STATE));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
      return fresh;
    }
    return JSON.parse(raw);
  } catch (_) {
    return JSON.parse(JSON.stringify(INITIAL_STATE));
  }
}

function saveState(st) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(st));
  } catch (_) {}
}

function recomputeAll(st) {
  const s14Pct = Math.round((st.s14Done / 5) * 100);
  const s12Pct = st.s12Done ? 100 : 0;
  const s13Pct = st.s13Done ? 100 : 0;

  const doneCount = (st.s14Done >= 5 ? 1 : 0) + (st.s12Done ? 1 : 0) + (st.s13Done ? 1 : 0);
  st.completedSubjects = doneCount;

  const subjectAvg = Math.round((s14Pct + s12Pct + s13Pct) / 3);
  const xpPct = Math.min(100, Math.round((st.xp / 100) * 100));
  const mastery = Math.max(subjectAvg, xpPct);

  return { s14Pct, s12Pct, s13Pct, mastery };
}

function toast(msg) {
  let el = document.getElementById("toast");
  if (!el) {
    el = document.createElement("div");
    el.id = "toast";
    el.className = "toast";
    document.body.appendChild(el);
  }
  el.textContent = msg;
  el.style.display = "block";
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => {
    el.style.display = "none";
  }, 2500);
}

function speakText(text) {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "fr-FR";
  window.speechSynthesis.speak(u);
}

let state = loadState();

function renderUI() {
  const comp = recomputeAll(state);
  const lvl = computeLevelInfo(state.xp);
  const displayName = getDisplayName(state.studentName);
  const initials = getInitials(state.studentName);

  document.querySelectorAll("[data-student='name']").forEach((el) => {
    el.textContent = displayName;
  });
  document.querySelectorAll("[data-student='initials']").forEach((el) => {
    el.textContent = initials;
  });
  document.querySelectorAll("[data-student='mastery']").forEach((el) => {
    el.textContent = `${comp.mastery}%`;
  });
  document.querySelectorAll("[data-student='subjects']").forEach((el) => {
    el.textContent = `${state.completedSubjects}/${state.totalSubjects} sujets complétés`;
  });
  document.querySelectorAll("[data-student='todo-num']").forEach((el) => {
    el.textContent = String(state.todoSubjects);
  });
  document.querySelectorAll("[data-student='finished-num']").forEach((el) => {
    el.textContent = String(state.finishedExercises);
  });
  document.querySelectorAll("[data-student='level-badge']").forEach((el) => {
    el.textContent = lvl.label;
  });
  document.querySelectorAll("[data-student='level-progress-text']").forEach((el) => {
    el.textContent =
      state.xp === 0
        ? "0 XP • Commence un exercice pour monter de niveau"
        : `${state.xp} XP • Encore ${lvl.nextXp} XP pour le niveau suivant`;
  });
  document.querySelectorAll("[data-student='evolution-label']").forEach((el) => {
    const diff = comp.mastery - state.startMastery;
    el.textContent = `Départ : ${state.startMastery}% • Actuel : ${comp.mastery}% (+${diff}%)`;
  });

  const nameInput = document.getElementById("loginNameInput");
  if (nameInput && document.activeElement !== nameInput) {
    nameInput.value = state.studentName || "";
  }

  const levelBar = document.getElementById("levelBar");
  if (levelBar) levelBar.style.width = `${lvl.levelPct}%`;

  document.querySelectorAll("[data-ring]").forEach((ring) => {
    ring.style.background = `conic-gradient(var(--orange) 0% ${comp.mastery}%, var(--bg) ${comp.mastery}% 100%)`;
  });

  document.querySelectorAll("[data-net-status]").forEach((pill) => {
    const off = state.offlineSim || !navigator.onLine;
    pill.textContent = off ? "Hors-ligne" : "En ligne";
    pill.classList.toggle("offline", off);
  });

  // Sujet #14
  const b14 = document.getElementById("barSujet14");
  const c14 = document.getElementById("countSujet14");
  const p14 = document.getElementById("pctSujet14");
  const badge14 = document.getElementById("badgeSujet14");
  const btn14 = document.getElementById("btnSujet14");
  if (b14) b14.style.width = `${comp.s14Pct}%`;
  if (c14) c14.textContent = `${state.s14Done}/5 exercices faits`;
  if (p14) p14.textContent = `${comp.s14Pct}%`;
  if (badge14) badge14.textContent = state.s14Done >= 5 ? "Terminé" : state.s14Done > 0 ? "En cours" : "À faire";
  if (btn14) {
    btn14.textContent =
      state.s14Done >= 5
        ? "Refaire une question du Sujet #14"
        : state.s14Done > 0
        ? `Continuer (${state.s14Done}/5 faits) →`
        : "Commencer le sujet (0/5 faits) →";
  }

  // Sujet #12
  const b12 = document.getElementById("barSujet12");
  const p12 = document.getElementById("pctSujet12");
  const badge12 = document.getElementById("badgeSujet12");
  const btn12 = document.getElementById("btnSujet12");
  if (b12) b12.style.width = `${comp.s12Pct}%`;
  if (p12) p12.textContent = `${comp.s12Pct}%`;
  if (badge12) badge12.textContent = state.s12Done ? "Terminé" : "À faire";
  if (btn12) btn12.textContent = state.s12Done ? "Terminé ✓" : "Commencer le sujet";

  // Sujet #13
  const b13 = document.getElementById("barSujet13");
  const p13 = document.getElementById("pctSujet13");
  const badge13 = document.getElementById("badgeSujet13");
  const sub13 = document.getElementById("subSujet13");
  if (b13) b13.style.width = `${comp.s13Pct}%`;
  if (p13) p13.textContent = `${comp.s13Pct}%`;
  if (badge13) badge13.textContent = state.s13Done ? "Terminé" : "À faire";
  if (sub13) sub13.textContent = state.s13Done ? "100% complet" : "0% complet • Non commencé";

  // Matières E4
  const mats = {
    math: comp.s14Pct,
    physique: comp.s12Pct,
    francais: comp.s13Pct
  };
  Object.keys(mats).forEach((k) => {
    const pct = mats[k];
    const bar = document.getElementById(`barMat_${k}`);
    const pctEl = document.getElementById(`pctMat_${k}`);
    const badgeEl = document.getElementById(`badgeMat_${k}`);
    if (bar) bar.style.width = `${pct}%`;
    if (pctEl) pctEl.textContent = `${pct}% maîtrise`;
    if (badgeEl) badgeEl.textContent = pct === 100 ? "Acquis" : pct > 0 ? "En cours" : "0%";
  });

  // Compétences E2
  const comps = {
    fractions: comp.s14Pct,
    equations: comp.s13Pct,
    inegalites: comp.s12Pct
  };
  const labels = {
    fractions: "Fractions (Base)",
    equations: "Équations 1er d.",
    inegalites: "Inégalités"
  };
  Object.keys(comps).forEach((k) => {
    const pct = comps[k];
    const lbl = document.getElementById(`comp_${k}`);
    const bdg = document.getElementById(`compBadge_${k}`);
    if (lbl) lbl.textContent = `${labels[k]} : ${pct}%`;
    if (bdg) bdg.textContent = pct === 100 ? "Maîtrisé" : pct > 0 ? "En cours" : "0%";
  });

  const tAudio = document.getElementById("toggleAudio");
  const tOff = document.getElementById("toggleOffline");
  const tVoice = document.getElementById("toggleVoice");
  if (tAudio) tAudio.checked = Boolean(state.prefs.audio);
  if (tOff) tOff.checked = Boolean(state.prefs.offline);
  if (tVoice) tVoice.checked = Boolean(state.prefs.voice);
}

/* Connexion avec nom facultatif */
const loginForm = document.getElementById("loginForm");
if (loginForm) {
  loginForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const input = document.getElementById("loginNameInput");
    state.studentName = input ? input.value.trim() : "";
    saveState(state);
    renderUI();
    toast(
      state.studentName
        ? `Connecté en tant que ${state.studentName}.`
        : "Connecté sans nom (affiché : Élève)."
    );
  });
}

const btnClearName = document.getElementById("btnClearName");
if (btnClearName) {
  btnClearName.addEventListener("click", () => {
    state.studentName = "";
    saveState(state);
    renderUI();
    toast("Nom effacé (affiché : Élève).");
  });
}

/* Lecteur de questions sur E3 */
let activeSub = null;
let qIdx = 0;

function openQuiz(subId) {
  const list = EXERCISES_BANK[subId];
  const box = document.getElementById("quizPlayer");
  if (!list || !box) return;
  activeSub = subId;
  qIdx = subId === "14" ? Math.min(state.s14Done, list.length - 1) : 0;
  box.style.display = "block";
  renderQuestion();
}

function renderQuestion() {
  const list = EXERCISES_BANK[activeSub];
  const box = document.getElementById("quizPlayer");
  if (!list || !box) return;
  const item = list[qIdx];

  box.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
      <span class="badge badge-info">Question ${qIdx + 1}/${list.length}</span>
      <button type="button" class="btn btn-secondary btn-sm" id="btnListen">🔊 Audio</button>
    </div>
    <p style="font-size:0.88rem; font-weight:700; margin-bottom:6px;">${item.q}</p>
    <div id="choicesBox"></div>
  `;

  const choicesBox = document.getElementById("choicesBox");
  item.choices.forEach((c, idx) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "choice-btn";
    b.textContent = c;
    b.addEventListener("click", () => checkAnswer(idx === item.answer));
    choicesBox.appendChild(b);
  });

  const btnListen = document.getElementById("btnListen");
  if (btnListen) {
    btnListen.addEventListener("click", () => speakText(`${item.q}. Choix : ${item.choices.join(", ")}`));
  }
}

function checkAnswer(ok) {
  if (!ok) {
    toast("Réponse incorrecte, essaie encore !");
    return;
  }

  state.xp += 10;
  state.finishedExercises += 1;

  if (activeSub === "14" && state.s14Done < 5) state.s14Done += 1;
  if (activeSub === "12") state.s12Done = true;
  if (activeSub === "13") state.s13Done = true;

  saveState(state);
  renderUI();

  const lvl = computeLevelInfo(state.xp);
  toast(`+10 XP • ${lvl.label}`);

  const list = EXERCISES_BANK[activeSub];
  if (qIdx + 1 < list.length) {
    qIdx += 1;
    renderQuestion();
  } else {
    document.getElementById("quizPlayer").innerHTML =
      `<p style="color:#34d399; font-weight:700; font-size:0.85rem;">Sujet terminé ! Tu es maintenant ${lvl.label}.</p>`;
  }
}

document.querySelectorAll("[data-open-subject]").forEach((btn) => {
  btn.addEventListener("click", () => openQuiz(btn.dataset.openSubject));
});

const btnSimExo = document.getElementById("btnSimExo");
if (btnSimExo) {
  btnSimExo.addEventListener("click", () => {
    state.xp += 10;
    state.finishedExercises += 1;
    if (state.s14Done < 5) state.s14Done += 1;
    saveState(state);
    renderUI();
    const lvl = computeLevelInfo(state.xp);
    toast(`+10 XP • ${lvl.label}`);
  });
}

const btnResetZero = document.getElementById("btnResetZero");
if (btnResetZero) {
  btnResetZero.addEventListener("click", () => {
    const savedName = state.studentName;
    state = JSON.parse(JSON.stringify(INITIAL_STATE));
    state.studentName = savedName;
    saveState(state);
    renderUI();
    toast("Toutes les valeurs remises à 0.");
  });
}

document.querySelectorAll("[data-filter]").forEach((pill) => {
  pill.addEventListener("click", () => {
    document.querySelectorAll("[data-filter]").forEach((p) => p.classList.remove("active"));
    pill.classList.add("active");
    const f = pill.dataset.filter;
    document.querySelectorAll(".exo-card").forEach((card) => {
      card.style.display = f === "all" || card.dataset.status === f ? "block" : "none";
    });
  });
});

document.querySelectorAll("[data-toggle-net]").forEach((btn) => {
  btn.addEventListener("click", () => {
    state.offlineSim = !state.offlineSim;
    saveState(state);
    renderUI();
    toast(state.offlineSim ? "Mode hors-ligne activé." : "Mode connecté actif.");
  });
});

const closeBanner = document.getElementById("closeHeroBanner");
if (closeBanner) {
  closeBanner.addEventListener("click", () => {
    closeBanner.closest(".card-hero").style.display = "none";
  });
}

const btnContest = document.getElementById("btnContest");
if (btnContest) {
  btnContest.addEventListener("click", () => toast("Demande de révision transmise au professeur."));
}

["toggleAudio", "toggleOffline", "toggleVoice"].forEach((id) => {
  const el = document.getElementById(id);
  if (el) {
    el.addEventListener("change", () => {
      if (id === "toggleAudio") state.prefs.audio = el.checked;
      if (id === "toggleOffline") state.prefs.offline = el.checked;
      if (id === "toggleVoice") state.prefs.voice = el.checked;
      saveState(state);
      toast("Préférence enregistrée.");
    });
  }
});

document.querySelectorAll("[data-profile-action]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const act = btn.dataset.profileAction;
    if (act === "edit") toast("Édition du profil élève.");
    if (act === "logout") {
      state = JSON.parse(JSON.stringify(INITIAL_STATE));
      saveState(state);
      renderUI();
      toast("Déconnecté • Profil réinitialisé à 0.");
    }
    if (act === "message") toast("Message envoyé au professeur.");
  });
});

window.addEventListener("online", renderUI);
window.addEventListener("offline", renderUI);
renderUI();