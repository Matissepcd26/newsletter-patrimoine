// Le Coffre : les cours et leur courbe, relus chaque minute tant que l'accueil est affiché (vercel/api/cours.js).
// Si le relais ne répond pas, les clôtures de l'édition restent affichées.
const Cours = (() => {
  const API = "/api/cours", PLAGES = [["1j", "1 jour"], ["1m", "1 mois"], ["1a", "1 an"]];
  let donnees = {}, choisi = "cac", plage = "1j", minuteur = null, attente = null, largeur = 0;

  const nombre = (x, d) => x.toLocaleString("fr-FR", {minimumFractionDigits: d, maximumFractionDigits: d});
  const niveau = (v, x = v.prix) => `${nombre(x, v.decimales)}${/^[$%€£¥]/.test(v.unite) ? `\u202f${v.unite[0]}` : ""}`;
  // Taux : variation en points de base ; le reste en %
  function variation(v) {
    const brut = v.unite === "%" ? (v.prix - v.reference) * 100 : (v.prix / v.reference - 1) * 100;
    const d = v.unite === "%" ? 1 : 2, x = Math.abs(brut) < .5 / 10 ** d ? 0 : brut;
    return {texte: `${x > 0 ? "+" : x < 0 ? "-" : ""}${nombre(Math.abs(x), d)}\u202f${v.unite === "%" ? "pb" : "%"}`, sens: x > 0 ? "hausse" : x < 0 ? "baisse" : "neutre"};
  }
  const heure = t => new Date(t).toLocaleTimeString("fr-FR", {hour: "numeric", minute: "2-digit", timeZone: "Europe/Paris"}).replace(":", " h ");
  const jour = (t, annee) => new Date(t).toLocaleDateString("fr-FR", {day: "numeric", month: "short", ...(annee && {year: "numeric"}), timeZone: "Europe/Paris"});

  // Points à l'écran ; la référence entre dans l'échelle pour que la courbe se lise au-dessus ou au-dessous d'elle
  function tracer(v, l, h, marge) {
    const c = v.points.map(p => p[1]), bas = Math.min(...c, v.reference), haut = Math.max(...c, v.reference), e = haut - bas || 1;
    const y = x => marge + (haut - x) / e * (h - 2 * marge);
    const xy = c.map((x, i) => [i / (c.length - 1) * l, y(x)]);
    const ligne = "M" + xy.map(([a, b]) => `${a.toFixed(1)} ${b.toFixed(1)}`).join("L");
    return {xy, ligne, aire: `${ligne}L${l} ${h}L0 ${h}Z`, ref: y(v.reference)};
  }
  function mini(v) {
    if (v.points.length < 2) return `<span class="mini sans">Courbe du jour indisponible</span>`;
    const t = tracer(v, 100, 36, 3);
    return `<svg class="mini" viewBox="0 0 100 36" preserveAspectRatio="none" aria-hidden="true"><line class="ref" x1="0" x2="100" y1="${t.ref}" y2="${t.ref}"/><path class="aire" d="${t.aire}"/><path class="trace" d="${t.ligne}"/></svg>`;
  }
  const tuile = v => {
    const x = variation(v);
    return `<li><button type="button" class="${x.sens}" data-cours="${v.id}" aria-pressed="${v.id === choisi}">
      <span class="nom">${echap(v.nom)}${v.ouvert ? `<i class="ouvert" title="Séance en cours"></i><span class="lu">, séance en cours</span>` : ""}</span>
      <strong data-prix="${v.prix}">${niveau(v)}</strong><span class="var ${x.sens}">${x.texte}</span>${mini(v)}</button></li>`;
  };

  // Une courbe se trace quand elle arrive à l'écran ; un rafraîchissement ne la redessine pas, sauf si elle n'a pas encore été vue
  const vue = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("vu"); vue.unobserve(e.target); } }), {threshold: .3});
  const aTracer = el => !!el?.matches(".arrive:not(.vu)");

  // Un cours qui change défile jusqu'à sa nouvelle valeur, sur un fond vert ou rouge bref
  function animer(el, v, avant) {
    const vers = v.prix;
    if (!avant || avant === vers) return;
    el.closest("button").animate([{backgroundColor: `var(--${vers > avant ? "hausse" : "baisse"}-fond)`}, {}], {duration: 900, easing: "ease-out"});
    if (reduit.matches) return;
    const debut = performance.now();
    (function pas(t) {
      const k = Math.min(1, Math.max(0, (t - debut) / 500));
      el.textContent = niveau(v, avant + (vers - avant) * k);
      if (k < 1 && el.isConnected) requestAnimationFrame(pas);
    })(debut);
  }

  function afficher(premier) {
    const zone = $("#marches-jour"), d = donnees["1j"];
    if (!zone || !d) return;
    if (!d.valeurs.some(v => v.id === choisi)) choisi = d.valeurs[0].id;
    if (!zone.querySelector(".direct")) {
      const lien = zone.querySelector(".tete .lien")?.outerHTML.replace(/>[^<]*</, ">L'analyse du jour<") || "", lecture = zone.querySelector(".lecture-marches")?.outerHTML || "";
      zone.innerHTML = `<div class="tete"><h2 id="titre-marches">Marchés<span class="date" id="maj-cours"></span></h2><div class="outils"><button class="btn" type="button" data-choisir-valeurs>Choisir mes valeurs</button>${lien}</div></div>
        <ul class="tuiles direct"></ul><div class="courbe" id="courbe"></div>${lecture}
        <p class="note">Cours Yahoo Finance et CNBC, relus chaque minute, avec jusqu'à 15 minutes de retard. Le point vert signale une séance en cours. <span id="manque-cours"></span></p>`;
      zone.hidden = false; zone.closest(".jour")?.classList.add("avec-marches");
    }
    $("#maj-cours").textContent = `, relevés à ${heure(d.lu)}`;
    const manque = d.demandees ? Math.max(0, d.demandees - d.valeurs.length) : 0;
    $("#manque-cours").textContent = manque ? `${pluriel(manque, "valeur indisponible", "valeurs indisponibles")} pour l'instant.` : "";
    const ul = zone.querySelector(".direct"), focus = document.activeElement?.dataset?.cours;
    const avant = Object.fromEntries([...ul.querySelectorAll("[data-cours]")].map(b => [b.dataset.cours, +b.querySelector("strong").dataset.prix]));
    if (premier) { ul.classList.add("arrive"); vue.observe(ul); } else if (!aTracer(ul)) ul.classList.remove("arrive");
    ul.innerHTML = d.valeurs.map(tuile).join("") + (d.attendues || []).map(n => `<li class="attendue"><span class="nom">${echap(n)}</span><span class="note">Chargement</span></li>`).join("");
    if (focus) ul.querySelector(`[data-cours="${focus}"]`)?.focus({preventScroll: true});
    d.valeurs.forEach(v => animer(ul.querySelector(`[data-cours="${v.id}"] strong`), v, avant[v.id]));
    panneau(premier);
  }

  // Le grand graphique : une valeur, trois durées, lecture au survol, au doigt ou aux flèches
  function panneau(arrive) {
    const zone = $("#courbe"), v = donnees[plage]?.valeurs.find(x => x.id === choisi), focus = document.activeElement?.dataset?.plage;
    if (!zone) return;
    arrive ||= aTracer($("#graphe"));
    const base = v || donnees["1j"].valeurs.find(x => x.id === choisi), x = v && variation(v);
    const depuis = {"1j": "depuis la clôture précédente", "1m": "sur un mois", "1a": "sur un an"}[plage];
    zone.innerHTML = `<div class="courbe-tete"><div><h3>${echap(base.nom)}${base.echeance ? `<span class="date">, contrat ${echap(base.echeance)}</span>` : ""}</h3>
        <p class="courbe-prix"><strong>${niveau(base)}</strong>${x ? `<span class="var ${x.sens}">${x.texte}</span> <span class="note">${depuis}</span>` : ""}</p></div>
      <div class="durees" role="group" aria-label="Durée affichée">${PLAGES.map(([p, l]) => `<button type="button" data-plage="${p}" aria-pressed="${p === plage}">${l}</button>`).join("")}</div></div>
      <div class="graphe${arrive ? " arrive" : ""}" id="graphe"></div>
      <p class="courbe-def">${echap(base.def || "")}</p>
      <p class="note">Dernier cours ${jour(base.heure)} à ${heure(base.heure)}, ${base.ouvert ? "séance en cours" : "séance terminée"}.${base.echeance ? " L'édition donne le prix officiel de règlement, qui peut différer un peu du dernier échange." : ""}</p>`;
    if (focus) zone.querySelector(`[data-plage="${focus}"]`)?.focus({preventScroll: true});
    graphe(v);
    if (arrive) vue.observe($("#graphe"));
  }

  function graphe(v) {
    const g = $("#graphe");
    largeur = g.clientWidth;
    if (!v) return void (g.innerHTML = `<p class="note">${donnees[plage]?.valeurs ? "Courbe indisponible pour cette durée." : "Chargement de la courbe"}</p>`);
    if (v.points.length < 2) return void (g.innerHTML = `<p class="note">Courbe du jour indisponible. Essaie 1 mois ou 1 an.</p>`);
    const h = 200, t = tracer(v, largeur, h, 14), c = v.points.map(p => p[1]), deuxJours = jour(v.points[0][0]) !== jour(v.heure);
    const quand = ([d]) => plage !== "1j" ? jour(d, plage === "1a") : `${deuxJours ? `${jour(d)}, ` : ""}${heure(d)}`;
    const [bas, haut] = [Math.min(...c), Math.max(...c)], [fx, fy] = t.xy.at(-1);
    g.innerHTML = `<svg class="${variation(v).sens}" width="${largeur}" height="${h}" tabindex="0" role="img" aria-label="Courbe ${echap(v.nom)} : de ${niveau(v, c[0])} à ${niveau(v)}, plus bas ${niveau(v, bas)}, plus haut ${niveau(v, haut)}. Flèches gauche et droite pour lire chaque point.">
        <line class="ref" x1="0" x2="${largeur}" y1="${t.ref}" y2="${t.ref}"/><g class="dessin"><path class="aire" d="${t.aire}"/><path class="trace" d="${t.ligne}"/></g>
        <circle class="fin" cx="${fx - 6}" cy="${fy}" r="4"/><g class="viseur" hidden><line y1="0" y2="${h}"/><circle r="4"/></g></svg>
      <p class="lecture-point" aria-live="polite" hidden></p>
      <div class="axe"><span>${quand(v.points[0])}</span><span>${quand(v.points.at(-1))}</span></div>
      <dl class="bornes"><div><dt>Plus haut</dt><dd>${niveau(v, haut)}</dd></div><div><dt>Plus bas</dt><dd>${niveau(v, bas)}</dd></div><div><dt>${plage === "1j" ? "Clôture précédente" : "Au départ"} (pointillé)</dt><dd>${niveau(v, v.reference)}</dd></div></dl>`;
    const svg = g.querySelector("svg"), viseur = g.querySelector(".viseur"), bulle = g.querySelector(".lecture-point");
    let k = v.points.length - 1;
    const viser = i => {
      k = Math.max(0, Math.min(v.points.length - 1, i));
      const [px, py] = t.xy[k];
      viseur.removeAttribute("hidden"); bulle.hidden = false;
      viseur.querySelector("line").setAttribute("x1", px); viseur.querySelector("line").setAttribute("x2", px);
      viseur.querySelector("circle").setAttribute("cx", px); viseur.querySelector("circle").setAttribute("cy", py);
      bulle.innerHTML = `<strong>${niveau(v, v.points[k][1])}</strong> ${quand(v.points[k])}`;
      bulle.style.transform = `translateX(${Math.max(0, Math.min(largeur - bulle.offsetWidth, px - bulle.offsetWidth / 2))}px)`;
    };
    const cacher = () => { viseur.setAttribute("hidden", ""); bulle.hidden = true; };
    const suivre = ev => viser(Math.round((ev.clientX - svg.getBoundingClientRect().left) / largeur * (v.points.length - 1)));
    svg.addEventListener("pointermove", suivre); svg.addEventListener("pointerdown", suivre);
    svg.addEventListener("pointerleave", cacher); svg.addEventListener("blur", cacher);
    svg.addEventListener("keydown", ev => { const s = {ArrowLeft: -1, ArrowRight: 1}[ev.key]; if (s) { ev.preventDefault(); viser(k + s); } });
  }

  async function demander(p, ids) {
    const r = await fetch(`${API}?plage=${p}${ids ? `&ids=${ids.join(",")}` : ""}`);
    if (!r.ok) throw new Error(`cours ${p} : ${r.status}`);
    const d = await r.json();
    if (!d.valeurs?.length) throw new Error(`cours ${p} : réponse vide`);
    return d.valeurs;
  }
  async function lire(p) {
    const ids = Valeurs.lire(), valeurs = await demander(p, ids);
    if (String(ids) === String(Valeurs.lire())) donnees[p] = {valeurs, demandees: ids?.length, lu: Date.now()}; // la sélection a pu changer entre-temps
  }
  async function actualiser(premier = false) {
    if (!$("#marches-jour")) return arreter();
    if (document.hidden) return;
    try { await lire("1j"); if (plage !== "1j") await lire(plage); afficher(premier); } catch (e) { console.warn(e.message); }
  }
  const arreter = () => { clearInterval(minuteur); minuteur = null; };
  function demarrer() {
    arreter(); plage = "1j";
    minuteur = setInterval(actualiser, 60e3);
    return actualiser(true);
  }

  // Une nouvelle sélection : retraits et ordre s'affichent aussitôt, puis un seul appel pour les valeurs ajoutées
  let connues = {};
  async function changer() {
    const d = donnees["1j"]; if (!d) return;
    for (const v of d.valeurs) connues[v.id] = v;
    const {valeurs: liste, defaut} = await Valeurs.catalogue(), nom = Object.fromEntries(liste.map(v => [v.id, v.nom]));
    const poser = () => { const ids = Valeurs.lire() || defaut; Object.assign(d, {demandees: 0, valeurs: ids.map(id => connues[id]).filter(Boolean), attendues: ids.filter(id => !connues[id]).map(id => nom[id])}); donnees = {"1j": d}; if (d.valeurs.length) afficher(); return ids.filter(id => !connues[id]); };
    poser();
    clearTimeout(attente);
    attente = setTimeout(async () => {
      const ids = poser();
      if (ids.length) try { for (const v of await demander("1j", ids)) connues[v.id] = v; } catch (e) { console.warn(e.message); }
      poser(); d.attendues = []; d.demandees = (Valeurs.lire() || defaut).length; afficher();
      if (plage !== "1j") { try { await lire(plage); } catch (e) { console.warn(e.message); } panneau(false); }
    }, 350);
  }

  document.addEventListener("click", async ev => {
    if (ev.target.closest("[data-choisir-valeurs]")) return Valeurs.ouvrir(changer);
    const c = ev.target.closest("[data-cours]"), p = ev.target.closest("[data-plage]");
    if (c) {
      choisi = c.dataset.cours;
      document.querySelectorAll("[data-cours]").forEach(b => b.setAttribute("aria-pressed", b === c));
      panneau(true);
      $("#courbe").scrollIntoView({block: "nearest", behavior: reduit.matches ? "auto" : "smooth"});
    } else if (p) {
      const voulue = plage = p.dataset.plage;
      panneau(true);
      if (donnees[voulue]) return;
      try { await lire(voulue); } catch (e) { console.warn(e.message); donnees[voulue] ||= {valeurs: []}; }
      if (plage === voulue && $("#courbe")) panneau(true);
      if (!donnees[voulue].valeurs.length) delete donnees[voulue]; // un nouvel essai reste possible
    }
  });
  document.addEventListener("visibilitychange", () => { if (minuteur && !document.hidden) actualiser(); });
  addEventListener("resize", () => { const g = $("#graphe"); if (g && g.clientWidth !== largeur) panneau(false); });
  return {demarrer, API, demander, tracer, variation, niveau, heure, ligne: v => `${echap(v.nom)} : ${niveau(v)} ; ${variation(v).texte}`};
})();
