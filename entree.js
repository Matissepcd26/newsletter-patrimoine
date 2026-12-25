// Le Coffre : la page de présentation, vue sans clé. Un seul thème, sombre ; les données viennent des archives et des cours réels.
const Entree = (() => {
  const VALEURS_VUES = ["cac", "nasdaq", "lvmh", "or", "btc"];
  let angle = 0;

  // Le cadran d'acier est une image (rayon 100 dans ce repère) ; l'aiguille et les jours sont posés dessus
  function cadran() {
    const pas = 2 * Math.PI / 7, p = (r, a) => `${(r * Math.sin(a)).toFixed(1)} ${(-r * Math.cos(a)).toFixed(1)}`;
    const jours = JOURS.map((j, i) => {
      const a0 = (i - .5) * pas, a1 = (i + .5) * pas, [x, y] = p(73, i * pas).split(" ");
      return `<g class="e-jour" role="button" tabindex="0" data-jour="${i}" aria-label="${j} : ${THEMES[i]}"><path d="M ${p(92, a0)} A 92 92 0 0 1 ${p(92, a1)} L ${p(50, a1)} A 50 50 0 0 0 ${p(50, a0)} Z"/><text x="${x}" y="${y}">${j.slice(0, 3)}</text></g>`;
    }).join("");
    return `<svg viewBox="-100 -100 200 200" role="group" aria-label="Un thème par jour de la semaine">${jours}<circle class="e-moyeu" r="11.4"/><g class="aiguille"><rect x="-1.8" y="-64" width="3.6" height="13" rx="1.1"/></g></svg>`;
  }
  function regler(i) {
    let cible = i * 360 / 7;
    while (cible - angle > 180) cible -= 360;
    while (angle - cible > 180) cible += 360;
    angle = cible;
    $("#cadran-entree .aiguille").style.transform = `rotate(${angle}deg)`;
    document.querySelectorAll("[data-jour]").forEach(g => g.setAttribute("aria-pressed", +g.dataset.jour === i));
    $("#e-theme").innerHTML = `<span>${JOURS[i]}</span>${THEMES[i]}`;
  }

  async function question() {
    const e = (await (await fetch("archives/index.json")).json()).sort((a, b) => b.date.localeCompare(a.date))[0];
    const {question: q, reponse} = Revision.analyser(e.date, await (await fetch(`archives/${e.date}.html`)).text());
    if (!q || !reponse) return;
    $("#e-fiche").textContent = `${e.theme}, ${dateSimple(e.date)}`; $("#e-enonce").textContent = q.replace(/(\d) (?=\d{3}\b)| (?=[€%?;:!])/g, "$1\u00a0"); $("#e-reponse").innerHTML = reponse;
    $("#e-question").hidden = false;
  }

  let valeurs = [], choix = 0;
  function courbe() {
    const v = valeurs[choix], x = Cours.variation(v), l = 1200, h = 320, t = Cours.tracer(v, l, h, 20);
    $("#e-graphe").innerHTML = `<div class="e-valeurs" role="group" aria-label="Valeur affichée">${valeurs.map((w, i) => { const y = Cours.variation(w);
        return `<button type="button" data-valeur="${i}" aria-pressed="${i === choix}"><span>${echap(w.nom)}</span><strong>${Cours.niveau(w)}</strong><span class="var ${y.sens}">${y.texte}</span></button>`; }).join("")}</div>
      <svg class="${x.sens}" viewBox="0 0 ${l} ${h}" preserveAspectRatio="none" role="img" aria-label="Courbe du jour, ${echap(v.nom)} : ${Cours.niveau(v)}, ${x.texte}"><line class="ref" x1="0" x2="${l}" y1="${t.ref}" y2="${t.ref}"/><path class="aire" d="${t.aire}"/><path class="trace" d="${t.ligne}"/></svg>
      <p class="note">${echap(v.nom)}, dernier cours à ${Cours.heure(v.heure)}. Le pointillé marque la clôture précédente. Sources : Yahoo Finance et CNBC, jusqu'à 15 minutes de retard.</p>`;
  }
  async function cours() {
    valeurs = (await Cours.demander("1j", VALEURS_VUES)).filter(v => v.points.length > 1);
    if (!valeurs.length) throw new Error("aucune courbe");
    courbe();
  }

  function montrer() {
    const g = $("#entree"), acces = $("#acces");
    g.hidden = false;
    $("#cadran-entree").innerHTML = cadran();
    regler(0); requestAnimationFrame(() => requestAnimationFrame(() => regler(jourIndex())));
    g.addEventListener("click", ev => {
      const j = ev.target.closest("[data-jour]"), v = ev.target.closest("[data-valeur]");
      if (j) regler(+j.dataset.jour);
      if (v) { choix = +v.dataset.valeur; courbe(); $(`[data-valeur="${choix}"]`).focus({preventScroll: true}); }
      if (ev.target.closest("[data-acces]")) acces.showModal();
      if (ev.target.closest("[data-fermer-acces]") || ev.target === acces) acces.close();
    });
    g.addEventListener("keydown", ev => { const j = ev.target.closest("[data-jour]"); if (j && /^( |Enter)$/.test(ev.key)) { ev.preventDefault(); regler(+j.dataset.jour); } });
    g.addEventListener("pointerover", ev => { const j = ev.target.closest("[data-jour]"); if (j && ev.pointerType === "mouse") regler(+j.dataset.jour); });
    question().catch(e => console.warn(e.message)); // sans archives, la rubrique reste masquée
    new IntersectionObserver((es, o) => { if (es.some(e => e.isIntersecting)) { o.disconnect(); cours().catch(() => { $("#e-cours").hidden = true; }); } }, {root: g, rootMargin: "600px"}).observe($("#e-cours"));
  }
  return {montrer};
})();
