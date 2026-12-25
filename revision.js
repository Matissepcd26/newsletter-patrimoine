// Le Coffre : réviser les questions d'examen des fiches Focus, une à la fois.
// Les questions sont lues dans les archives ; « je savais » et « à revoir » restent dans ce navigateur.
const Revision = (() => {
  const CLE_Q = "coffre-questions-v1", CLE_E = "coffre-revision-v1";
  const lire = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch { return d; } };
  const ecrire = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  const questions = lire(CLE_Q, {}), etats = lire(CLE_E, {}); // questions[date] = {q, r}, ou 0 pour une édition sans question
  let liste = [], file = [], pos = 0, montree = false, mode = "toutes", theme = "Tous", chargement = null;

  // Une édition archivée : ses rubriques, sa question d'examen et la réponse (rubrique à part dans l'archive)
  function analyser(date, source) {
    const doc = new DOMParser().parseFromString(source, "text/html"), sections = [];
    let question = "";
    for (const el of doc.querySelector("h2")?.parentElement.children || []) {
      if (el.tagName === "H2") { sections.push({titre: el.textContent.trim(), html: ""}); continue; }
      const s = sections.at(-1); if (!s) continue;
      if (/^Focus/.test(s.titre) && /^\s*Question d.examen/.test(el.textContent)) {
        question = el.textContent.replace(/^\s*Question d.examen\s*:?\s*/, "").trim(); question = question.charAt(0).toUpperCase() + question.slice(1); el.classList.add("fiche-question");
      }
      s.html += el.outerHTML.replace(/ style="[^"]*"/g, "");
    }
    const k = sections.findIndex(s => /^Réponse à la question/.test(s.titre));
    const reponse = k >= 0 ? sections.splice(k, 1)[0].html : "";
    const avant = JSON.stringify(questions[date]);
    questions[date] = question && reponse ? {q: question, r: reponse} : 0;
    if (avant !== JSON.stringify(questions[date])) ecrire(CLE_Q, questions);
    return {sections, question, reponse};
  }

  async function preparer(entrees, progres) {
    const manque = entrees.filter(e => !(e.date in questions)), reste = [...manque], rates = new Set();
    let fait = 0;
    await Promise.all(Array.from({length: Math.min(6, reste.length)}, async () => {
      while (reste.length) {
        const e = reste.shift();
        try { const r = await fetch(`archives/${e.date}.html`); if (r.ok) analyser(e.date, await r.text()); }
        catch { if (!rates.has(e.date)) { rates.add(e.date); reste.push(e); continue; } } // un essai de plus, puis à la prochaine visite
        progres(++fait, manque.length);
      }
    }));
  }

  const vue = () => `<div class="entete"><h1>Réviser</h1><p class="intro">Les questions d'examen des fiches Focus, une à la fois. Réponds de tête, retourne la fiche, puis dis si tu savais.</p></div>
    <div class="revision" id="revision"><div class="preparation" id="preparation"><span class="cadran-mini">${cadranRail()}</span><p>Préparation des questions</p></div></div>`;

  async function demarrer(entrees, date) {
    liste = entrees;
    await (chargement ||= preparer(entrees, (n, total) => {
      const p = $("#preparation"); if (!p) return;
      p.querySelector("p").textContent = `Préparation des questions : ${n} sur ${total}`;
      p.querySelector(".aiguille-rail").style.transform = `rotate(${Math.round(n / total * 360)}deg)`;
    }).finally(() => { chargement = null; }));
    if (!$("#revision")) return;
    construire(date); afficher();
  }

  // Ordre : d'abord les questions à revoir, puis les nouvelles, puis celles déjà sues, les plus anciennes d'abord
  function construire(premiere) {
    const vu = e => etats[e.date]?.vu || "";
    const avec = liste.filter(e => questions[e.date] && (theme === "Tous" || e.theme === theme));
    const revoir = avec.filter(e => etats[e.date]?.etat === "revoir").sort((a, b) => vu(a).localeCompare(vu(b)));
    const nouvelles = avec.filter(e => !etats[e.date]);
    const sues = avec.filter(e => etats[e.date]?.etat === "su").sort((a, b) => vu(a).localeCompare(vu(b)));
    file = mode === "revoir" ? revoir : mode === "nouvelles" ? nouvelles : [...revoir, ...nouvelles, ...sues];
    const e = premiere && liste.find(x => x.date === premiere && questions[x.date]);
    if (e) file = [e, ...file.filter(x => x !== e)];
    pos = 0; montree = false;
  }

  function afficher() {
    const zone = $("#revision"); if (!zone) return;
    const avec = liste.filter(e => questions[e.date] && (theme === "Tous" || e.theme === theme));
    const nb = {toutes: avec.length, revoir: avec.filter(e => etats[e.date]?.etat === "revoir").length, nouvelles: avec.filter(e => !etats[e.date]).length};
    const barre = `<div class="modes filtres" role="group" aria-label="Questions à réviser">${[["toutes", "Toutes"], ["revoir", "À revoir"], ["nouvelles", "Nouvelles"]].map(([m, l]) =>
      `<button type="button" data-mode="${m}" aria-pressed="${mode === m}">${l}<span>${nb[m]}</span></button>`).join("")}
      <select id="theme-revision" aria-label="Thème des questions">${["Tous", ...THEMES].map(t => `<option value="${t}"${t === theme ? " selected" : ""}>${t === "Tous" ? "Tous les thèmes" : t}</option>`).join("")}</select></div>`;
    const e = file[pos];
    if (!liste.some(x => questions[x.date])) {
      zone.innerHTML = `<div class="vide"><strong>Pas encore de question d'examen</strong><p>Les fiches Focus récentes se terminent par une question. Elle apparaîtra ici dès la prochaine édition.</p></div>`;
    } else if (!e) {
      zone.innerHTML = barre + `<div class="vide"><strong>${mode === "revoir" ? "Plus rien à revoir pour l'instant" : "Série terminée"}</strong>
        <p>${nb.revoir ? `${pluriel(nb.revoir, "question reste", "questions restent")} à revoir.` : "Tu as répondu à toutes les questions de cette série."}</p>
        <button class="btn" type="button" data-mode="toutes">Reprendre toutes les questions</button></div>`;
    } else {
      const {q, r} = questions[e.date];
      zone.innerHTML = barre + `<article class="carte-revision">
        <div class="meta-q"><span class="theme">${echap(e.theme)}</span><span class="mono">${dateCourte(e.date)}${etats[e.date]?.etat === "revoir" ? ", à revoir" : ""}</span></div>
        <p class="sujet">${echap(e.focus)}</p><p class="question-texte">${echap(q)}</p>
        ${montree ? `<div class="reponse-texte" tabindex="-1">${r}</div><div class="choix"><button class="btn" type="button" data-verdict="revoir">À revoir <kbd>1</kbd></button>
            <button class="btn primaire" type="button" data-verdict="su">Je savais <kbd>2</kbd></button><a class="lien" href="#/n/${e.date}/focus">Ouvrir la fiche</a></div>`
          : `<div class="choix"><button class="btn primaire" type="button" data-montrer>Voir la réponse <kbd>Espace</kbd></button></div>`}
        </article><p class="avancement">Question ${pos + 1} sur ${file.length}</p>`;
      if (montree) zone.querySelector(".reponse-texte").focus({preventScroll: true});
    }
  }

  function juger(verdict) {
    const e = file[pos]; if (!e) return;
    etats[e.date] = {etat: verdict, vu: new Date().toISOString()}; ecrire(CLE_E, etats);
    pos++; montree = false; afficher();
  }

  document.addEventListener("click", ev => {
    if (!$("#revision")) return;
    const b = ev.target.closest("[data-mode], [data-verdict], [data-montrer]"); if (!b) return;
    if (b.dataset.mode) { mode = b.dataset.mode; construire(); afficher(); }
    else if (b.dataset.verdict) juger(b.dataset.verdict);
    else { montree = true; afficher(); }
  });
  document.addEventListener("change", ev => { if (ev.target.id === "theme-revision") { theme = ev.target.value; construire(); afficher(); } });

  function touche(ev) {
    if (!$("#revision") || !file[pos] || ev.target.closest?.("button, a, select")) return;
    if (ev.key === " " && !montree) { ev.preventDefault(); montree = true; afficher(); }
    else if (montree && (ev.key === "1" || ev.key === "2")) juger(ev.key === "1" ? "revoir" : "su");
  }

  // Pour l'accueil. shortcut : une édition pas encore lue compte comme une question nouvelle (vrai pour le format actuel) ; exact après une visite de Réviser
  // Le point faible : les thèmes qui comptent le plus de questions à revoir, à égalité la plus forte part à revoir
  function bilan(entrees) {
    const avec = entrees.filter(e => questions[e.date] !== 0), n = v => avec.filter(e => etats[e.date]?.etat === v).length, t = {};
    for (const e of avec) { const s = etats[e.date]?.etat; if (s === "su" || s === "revoir") (t[e.theme] ||= {revoir: 0, su: 0})[s]++; }
    const part = c => c.revoir / (c.revoir + c.su);
    const faibles = Object.entries(t).filter(([, c]) => c.revoir).sort(([, a], [, b]) => b.revoir - a.revoir || part(b) - part(a)).slice(0, 3).map(([theme, c]) => ({theme, revoir: c.revoir}));
    return {revoir: n("revoir"), sues: n("su"), nouvelles: avec.filter(e => !etats[e.date]).length, faibles};
  }

  // Depuis l'accueil : ouvrir Réviser sur un thème, les questions à revoir en tête
  const filtrer = t => { theme = THEMES.includes(t) ? t : "Tous"; mode = "toutes"; };

  return {analyser, vue, demarrer, touche, bilan, filtrer, question: d => questions[d] || null};
})();
