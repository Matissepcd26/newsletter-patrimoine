// Le Coffre : archives de la newsletter. Application d'une page, navigation par #/vue. Le cadran du coffre sert de repère partout.
const THEMES = ["Fiscalité IR", "IS et sociétés", "Immobilier", "Gestion de portefeuille", "Transmission", "Cas pratique", "Marchés et macro"];
const JOURS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];
const EMPREINTE = "69fb66e50d0ebcb3350968790b452813613beddeeebb4e0e8ccb781b70da07f7"; // SHA-256 de la clé, en majuscules
const PROFIL = "coffre-profil";
const ANGLES = {aujourdhui: 0, archives: 90, reviser: 180, modele: 270, "a-propos": 315}; // l'aiguille du rail indique la section ouverte
let entrees = null, erreur = false, profil = null, focusRecherche = false; // cleSession est déclarée dans modele.js
const filtre = {theme: "Tous", q: ""};
const reduit = matchMedia("(prefers-reduced-motion: reduce)");

const $ = s => document.querySelector(s);
const echap = s => String(s ?? "").replace(/[&<>"]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]));
const sansAccents = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const titreEdito = e => echap((e.objet.split(" : ").slice(1).join(" : ") || e.objet).trim());
const jourLong = e => echap(e.jour.charAt(0).toUpperCase() + e.jour.slice(1));
const dateCourte = d => new Date(d + "T12:00:00").toLocaleDateString("fr-FR", {day: "numeric", month: "short"});
const dateSimple = d => new Date(d + "T12:00:00").toLocaleDateString("fr-FR", {day: "numeric", month: "long", year: "numeric"});
const nomMois = m => { const s = new Date(m + "-15T12:00:00").toLocaleDateString("fr-FR", {month: "long", year: "numeric"}); return s[0].toUpperCase() + s.slice(1); };
const isoLocal = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const jourIndex = (d = new Date()) => (d.getDay() + 6) % 7;
const compte = t => entrees.filter(e => e.theme === t).length;
const perimee = e => +e.date.slice(0, 4) < new Date().getFullYear(); // une loi de finances est passée depuis
const pluriel = (n, un, plusieurs = un + "s") => `${n} ${n > 1 ? plusieurs : un}`;
const icone = nom => `<svg class="i" aria-hidden="true"><use href="#i-${nom}"/></svg>`;
const trait = (r1, r2, a, cls) => `<line class="${cls}" x1="${(r1 * Math.sin(a)).toFixed(1)}" y1="${(-r1 * Math.cos(a)).toFixed(1)}" x2="${(r2 * Math.sin(a)).toFixed(1)}" y2="${(-r2 * Math.cos(a)).toFixed(1)}"/>`;

// Le cadran du logo, en petit : son aiguille tourne d'une section à l'autre
const cadranRail = () => `<svg viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#0b0b0d"/><circle cx="32" cy="32" r="20" fill="none" stroke="#f5f5f4" stroke-opacity=".28" stroke-width="2"/>
  <circle cx="32" cy="32" r="12.5" fill="none" stroke="#f5f5f4" stroke-width="3"/><path class="aiguille-rail" d="M32 12v8" stroke="#ffb547" stroke-width="3.5" stroke-linecap="round"/><circle cx="32" cy="32" r="3.5" fill="#ffb547"/></svg>`;

// Le cadran de l'entrée, en grand : il fait un tour complet quand la clé est juste
function cadranEntree() {
  const graduations = Array.from({length: 100}, (_, k) => trait(k % 10 ? 166 : 156, 178, k * Math.PI / 50, `graduation${k % 10 ? "" : " majeure"}`)).join("");
  return `<svg viewBox="-200 -200 400 400"><circle class="anneau" r="190"/>${graduations}<circle class="anneau" r="148" fill="#121215"/><circle class="anneau fort" r="98"/>
    <g class="aiguille-refus"><g class="aiguille" style="transform: rotate(-36deg)"><line x1="0" y1="-142" x2="0" y2="-104"/></g></g><circle class="moyeu" r="17"/></svg>`;
}

const MODES = ["auto", "light", "dark"], NOMS_MODES = {auto: "automatique", light: "clair", dark: "sombre"};
function appliquerTheme(m) {
  m === "auto" ? delete document.documentElement.dataset.theme : document.documentElement.dataset.theme = m;
  try { localStorage.setItem("coffre-theme", m); } catch {}
  const b = $("#theme"); b.title = `Thème ${NOMS_MODES[m]}`; b.setAttribute("aria-label", `Thème ${NOMS_MODES[m]}, changer de thème`);
}
const changerTheme = () => appliquerTheme(MODES[(MODES.indexOf(document.documentElement.dataset.theme || "auto") + 1) % 3]);

async function init() {
  let m = "auto"; try { m = localStorage.getItem("coffre-theme") || "auto"; } catch {}
  appliquerTheme(m);
  try { if ("serviceWorker" in navigator && !window.DEMO_PUBLIQUE) navigator.serviceWorker.register("sw.js").catch(() => {}); } catch {} // dans un cadre isolé, lire navigator.serviceWorker peut lever
  $("#cadran-rail").innerHTML = cadranRail();
  $("#cadran-entree").innerHTML = cadranEntree();
  addEventListener("hashchange", route);
  document.addEventListener("click", clic);
  document.addEventListener("input", saisie);
  document.addEventListener("keydown", touche);
  $("#formulaire").addEventListener("submit", ouvrir);
  try { profil = JSON.parse(localStorage.getItem(PROFIL) || sessionStorage.getItem(PROFIL)); } catch { profil = null; }
  if (!window.DEMO_PUBLIQUE) profil ? afficherProfil() : ($("#entree").hidden = false); // /demo : pas de clé, éditions d'exemple
  try { entrees = await (await fetch("archives/index.json", {cache: "no-store"})).json(); } catch { entrees = []; erreur = true; }
  entrees.sort((a, b) => b.date.localeCompare(a.date));
  route();
}

function route() {
  const [vue = "", arg, ancre] = location.hash.replace(/^#\/?/, "").split("/");
  const section = {fiches: "archives", historique: "archives", n: "archives"}[vue] || (vue in ANGLES ? vue : "aujourdhui");
  document.querySelectorAll("[data-vue]").forEach(a => a.dataset.vue === section ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
  const aiguille = $(".aiguille-rail"); if (aiguille) aiguille.style.transform = `rotate(${ANGLES[section]}deg)`;
  if (entrees === null) return;
  const vues = {archives, fiches: archives, historique: archives, reviser: () => Revision.vue(), modele: vueModele, "a-propos": aPropos, n: () => lecteur(arg)};
  $("#contenu").innerHTML = `<div class="vue">${(vues[vue] || aujourdhui)()}</div>`;
  ({"": initJour, archives: majArchives, fiches: majArchives, historique: majArchives, reviser: () => Revision.demarrer(entrees, arg),
    modele: initModele, n: () => chargerEdition(arg, ancre)}[vue in vues ? vue : ""])?.();
  document.title = `${$("#contenu h1")?.textContent || "Archives"} | Le Coffre`;
  if (focusRecherche) { focusRecherche = false; $("#q")?.focus(); } else window.scrollTo(0, 0);
}

function clic(ev) {
  const t = ev.target, r = t.closest("[data-theme-revision]");
  if (r) Revision.filtrer(r.dataset.themeRevision); // le lien ouvre ensuite Réviser sur ce thème
  if (t.closest("#oublier")) return oublier();
  if (t.closest("#theme")) return changerTheme();
  if (t.closest("#signaler")) return formulaireSignalement();
  if (t.closest("#annuler-signalement")) return $("#form-signalement")?.remove();
  if (t.closest("#imprimer")) return imprimerFiche();
  if (t.closest("#reessayer")) return route();
  if (t.closest("#effacer")) { filtre.q = ""; filtre.theme = "Tous"; $("#q").value = ""; return majArchives(); }
  const el = t.closest("[data-filtre], [data-ancre], [data-mois]");
  if (!el || el.disabled) return;
  if (el.dataset.ancre) {
    ev.preventDefault();
    document.getElementById(el.dataset.ancre)?.scrollIntoView({block: "start", behavior: reduit.matches ? "auto" : "smooth"});
  } else if (el.dataset.mois) {
    moisCal = el.dataset.mois; $("#calendrier").innerHTML = calendrier();
  } else {
    filtre.theme = el.dataset.filtre; filtre.q = "";
    if ($("#liste")) { $("#q").value = ""; majArchives(); } else { ev.preventDefault(); location.hash = "#/archives"; }
  }
}

function saisie(ev) {
  if (ev.target.id !== "q") return;
  filtre.q = ev.target.value;
  chargerRecherche();
  majArchives();
}

// Raccourcis : / pour chercher, flèches pour changer d'édition, espace, 1 et 2 pour réviser
function touche(ev) {
  if (ev.metaKey || ev.ctrlKey || ev.altKey || !$("#entree").hidden) return;
  const actif = document.activeElement, enSaisie = /^(INPUT|TEXTAREA|SELECT)$/.test(actif?.tagName);
  if (ev.key === "Escape" && actif?.id === "q") return actif.blur();
  if (enSaisie) return;
  const vue = location.hash.replace(/^#\/?/, "").split("/")[0];
  if (ev.key === "/") {
    ev.preventDefault();
    if ($("#q")) $("#q").focus(); else { focusRecherche = true; location.hash = "#/archives"; }
  } else if (vue === "n" && (ev.key === "ArrowLeft" || ev.key === "ArrowRight")) {
    $(ev.key === "ArrowLeft" ? "#precedente" : "#suivante")?.click();
  } else if (vue === "reviser") Revision.touche(ev);
}

async function empreinte(s) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
}

async function ouvrir(ev) {
  ev.preventDefault();
  const nom = $("#nom").value.trim(), email = $("#email").value.trim(), cle = $("#cle").value.trim();
  if (!nom || !/^\S+@\S+\.\S+$/.test(email)) return refus("Indique ton prénom et une adresse email valide.");
  if (await empreinte(cle.toUpperCase()) !== EMPREINTE) return refus("Clé d'accès incorrecte.");
  profil = {nom, email}; cleSession = cle;
  try { ($("#souvenir").checked ? localStorage : sessionStorage).setItem(PROFIL, JSON.stringify(profil)); } catch {}
  $("#erreur").textContent = "";
  afficherProfil();
  route();
  const g = $("#entree");
  if (!reduit.matches) { g.classList.add("ouverture"); await new Promise(r => setTimeout(r, 720)); }
  g.hidden = true; g.classList.remove("ouverture", "refus");
  $("#contenu").focus({preventScroll: true});
}

function refus(message) {
  $("#erreur").textContent = message;
  const g = $("#entree"); g.classList.remove("refus"); void g.offsetWidth; g.classList.add("refus");
}

function oublier() {
  if (!confirm("Oublier cet appareil ? Il faudra saisir à nouveau la clé d'accès.")) return;
  try { localStorage.removeItem(PROFIL); sessionStorage.removeItem(PROFIL); } catch {}
  location.reload();
}

function afficherProfil() {
  const b = $("#oublier"); b.hidden = false; b.title = `${profil.nom} : oublier cet appareil`;
}

// Une ligne du registre ; avec une recherche, le mot trouvé est surligné, ou montré dans un extrait de la fiche
function surligne(texte, q) {
  const i = q ? sansAccents(texte).indexOf(q) : -1;
  return i < 0 ? echap(texte) : `${echap(texte.slice(0, i))}<mark>${echap(texte.slice(i, i + q.length))}</mark>${echap(texte.slice(i + q.length))}`;
}
function extrait(texte, q) {
  const i = sansAccents(texte).indexOf(q);
  if (i < 0) return "";
  const debut = Math.max(0, texte.lastIndexOf(" ", Math.max(0, i - 48)));
  return `${debut ? "… " : ""}${surligne(texte.slice(debut, i + q.length + 72).trim(), q)} …`;
}
function ligne(e, q = "") {
  const plein = q && !sansAccents(`${e.focus} ${e.objet}`).includes(q) ? extrait(textesRecherche?.[e.date] || "", q) : "";
  const second = plein || (perimee(e) ? `<span class="a-reverifier">Règles vérifiées en ${e.date.slice(0, 4)}, à revérifier</span>` : titreEdito(e));
  return `<li><a href="#/n/${e.date}"><span class="quand">${dateCourte(e.date)}</span>
    <span class="quoi"><strong>${surligne(e.focus, q)}</strong><span>${second}</span></span><span class="theme">${echap(e.theme)}</span></a></li>`;
}

// Aujourd'hui : les questions du matin. Qu'y a-t-il de neuf, que retenir, que réviser, qu'est-ce qui a bougé ?
function aujourdhui() {
  if (!entrees.length) return `<div class="entete"><h1>${erreur ? "Archives indisponibles" : "Le Coffre est prêt"}</h1>
    <p class="intro">${erreur ? "Les archives n'ont pas pu être chargées. Vérifie la connexion, puis réessaie." : "La première édition arrivera demain matin et apparaîtra ici, avec sa fiche Focus."}</p></div>
    ${erreur ? `<button class="btn" type="button" id="reessayer">Réessayer</button>` : ""}`;
  const e = entrees[0], ecart = Math.round((new Date(isoLocal() + "T12:00:00") - new Date(e.date + "T12:00:00")) / 864e5);
  const fraicheur = window.DEMO_PUBLIQUE ? "" : ecart <= 0 ? ", édition du jour" : ecart === 1 ? ", édition d'hier" : `, il y a ${ecart} jours`;
  const b = Revision.bilan(entrees), total = b.revoir + b.sues + b.nouvelles || 1;
  const compteurs = [["revoir", "À revoir", b.revoir], ["su", "Je savais", b.sues], ["nouvelles", "Nouvelles", b.nouvelles]];
  return `<div class="jour">
    <section class="jour-edition" aria-labelledby="titre-jour">
      <p class="date">${jourLong(e)}${fraicheur}</p>
      <h1 id="titre-jour">${titreEdito(e)}</h1>
      <ul class="essentiel" id="essentiel" aria-label="L'essentiel"></ul>
      <div class="actions"><a class="btn primaire" href="#/n/${e.date}">Lire l'édition</a><a class="lien preuves" id="preuves-jour" href="#/n/${e.date}/verifs" hidden></a></div>
    </section>
    <aside class="jour-cote" aria-label="Fiche Focus et révision">
      <div class="focus-jour"><p class="etiquette">Focus${ecart <= 0 ? " du jour" : ""} : ${echap(e.theme)}</p><h2>${echap(e.focus)}</h2>
        <p class="question" id="question-jour">Principe, texte de référence, exemple chiffré et piège d'examen.</p>
        <div class="actions"><a class="btn primaire" href="#/n/${e.date}/focus">Lire la fiche</a><a class="btn" id="reviser-jour" href="#/reviser/${e.date}" hidden>Réviser la question</a></div></div>
      <section class="revision-jour" aria-labelledby="titre-revision">
        <div class="tete"><h2 id="titre-revision">Révision</h2><a class="btn" href="#/reviser">${b.revoir + b.sues ? "Reprendre" : "Commencer"}</a></div>
        <div class="compteurs">${compteurs.map(([c, l, n]) => `<p class="${c}"><span>${l}</span><strong>${n}</strong></p>`).join("")}</div>
        <div class="repartition" role="img" aria-label="${b.revoir} à revoir, ${b.sues} sues, ${b.nouvelles} nouvelles">${compteurs.slice(0, 2).map(([c, , n]) => `<i class="${c}" style="width: ${(n / total * 100).toFixed(1)}%"></i>`).join("")}</div>
        ${b.faibles.length ? `<div class="faibles"><p class="note">À reprendre en priorité</p><ul>${b.faibles.map(f => `<li><a href="#/reviser" data-theme-revision="${echap(f.theme)}"><span>${echap(f.theme)}</span><span class="mono">${f.revoir} à revoir</span></a></li>`).join("")}</ul></div>` : ""}
      </section>
    </aside>
    <section class="marches-jour" id="marches-jour" aria-labelledby="titre-marches" hidden></section>
    ${entrees.length > 1 ? `<section class="recentes" aria-labelledby="titre-recentes"><div class="tete"><h2 id="titre-recentes">Éditions précédentes</h2><a class="lien" href="#/archives">Toutes les archives</a></div>
      <ul class="registre">${entrees.slice(1, 6).map(x => ligne(x)).join("")}</ul></section>` : ""}
    <section class="programme-jour" aria-labelledby="titre-programme"><div class="tete"><h2 id="titre-programme">Programme de la semaine</h2></div>
      <p class="note">Un thème par jour. Le chiffre sous chaque jour compte ses fiches parues ; choisis un jour pour les voir.</p>
      <div class="cadran-semaine" id="cadran-semaine">${cadranSemaine()}<div class="cadran-centre" id="cadran-centre" aria-live="polite"></div></div></section>
  </div>`;
}

async function initJour() {
  if (!entrees.length) return;
  initCadran();
  const e = entrees[0];
  try {
    const ed = await lireEdition(e.date);
    const essentiel = ed.sections.find(s => /^L.essentiel/.test(s.titre));
    const t = document.createElement("template"); t.innerHTML = essentiel?.html || "";
    const puces = [...t.content.querySelectorAll("li")].map(li => `<li${/^Rectificatif/.test(li.textContent) ? ' class="rectif"' : ""}>${li.innerHTML}</li>`);
    if (!puces.length) { t.innerHTML = ed.sections.find(s => /^L.édito/.test(s.titre))?.html || ""; const p = t.content.querySelector("p"); if (p) puces.push(`<li>${echap(p.textContent.slice(0, 260))}${p.textContent.length > 260 ? " …" : ""}</li>`); }
    if ($("#essentiel")) { $("#essentiel").innerHTML = puces.join(""); typographie($("#essentiel")); }
    if (ed.question && $("#question-jour")) { $("#question-jour").textContent = insecables(`Question d'examen : ${ed.question}`); $("#reviser-jour").hidden = false; }
    const k = ed.sections.findIndex(s => /^Les marchés/.test(s.titre));
    if (k >= 0) remplirMarches(e.date, ed.sections[k].html, `s${k}`); // même ancre que la rubrique dans le lecteur
  } catch { $("#essentiel")?.remove(); }
  Cours.demarrer();
  try {
    const f = await (await fetch(`archives/${e.date}.faits.json`)).json(), p = $("#preuves-jour");
    if (p && f.length) { p.innerHTML = `${icone("check")}<span>${pluriel(f.length, "fait vérifié", "faits vérifiés")}</span>`; p.hidden = false; }
  } catch {}
}

// Le cadran de la semaine : sept secteurs, un thème de fiche par jour ; l'aiguille indique le secteur choisi
function cadranSemaine() {
  const pas = 2 * Math.PI / 7, auj = jourIndex(), p = (r, a) => `${(r * Math.sin(a)).toFixed(1)} ${(-r * Math.cos(a)).toFixed(1)}`;
  const graduations = Array.from({length: 70}, (_, k) => k % 10 === 5 ? trait(118, 186, k * pas / 10, "graduation majeure") : trait(176, 186, k * pas / 10, "graduation")).join("");
  const secteurs = THEMES.map((t, i) => {
    const a0 = (i - .5) * pas, a1 = (i + .5) * pas, n = compte(t), x = (142 * Math.sin(i * pas)).toFixed(1), y = -142 * Math.cos(i * pas);
    return `<g class="secteur${i === auj ? " aujourdhui" : ""}" role="button" tabindex="${i === auj ? 0 : -1}" data-i="${i}" aria-pressed="${i === auj}" aria-label="${JOURS[i]} : ${t}, ${pluriel(n, "fiche")}">
      <path d="M ${p(166, a0)} A 166 166 0 0 1 ${p(166, a1)} L ${p(118, a1)} A 118 118 0 0 0 ${p(118, a0)} Z"/>
      <text class="jr" x="${x}" y="${(y - 8).toFixed(1)}">${JOURS[i].slice(0, 3)}</text><text class="nb" x="${x}" y="${(y + 10).toFixed(1)}">${n}</text></g>`;
  }).join("");
  return `<svg viewBox="-200 -200 400 400" role="group" aria-label="Cadran de la semaine : un thème de fiche par jour"><circle class="anneau" r="192"/>${graduations}${secteurs}
    <g class="aiguille" id="aiguille-semaine" style="transform: rotate(${auj * 360 / 7}deg)"><line x1="0" y1="-168" x2="0" y2="-196"/></g></svg>`;
}

function initCadran() {
  const svg = $("#cadran-semaine svg"); if (!svg) return;
  let choisi = jourIndex(), angle = choisi * 360 / 7;
  const centre = i => {
    const t = THEMES[i], n = compte(t);
    $("#cadran-centre").innerHTML = `<span class="jr-centre">${JOURS[i]}${i === jourIndex() ? ", aujourd'hui" : ""}</span><strong>${t}</strong>
      ${n ? `<a class="lien" href="#/archives" data-filtre="${t}">${n > 1 ? `Voir les ${n} fiches` : "Voir la fiche"}</a>` : `<span class="jr-centre">Aucune fiche encore</span>`}`;
  };
  const tourner = i => {
    let cible = i * 360 / 7;
    while (cible - angle > 180) cible -= 360;
    while (angle - cible > 180) cible += 360;
    angle = cible; $("#aiguille-semaine").style.transform = `rotate(${angle}deg)`; centre(i);
  };
  const choisir = i => {
    choisi = i;
    svg.querySelectorAll(".secteur").forEach(g => { const oui = +g.dataset.i === i; g.setAttribute("aria-pressed", oui); g.setAttribute("tabindex", oui ? 0 : -1); });
    tourner(i);
  };
  svg.addEventListener("click", ev => { const g = ev.target.closest(".secteur"); if (g) choisir(+g.dataset.i); });
  svg.addEventListener("keydown", ev => {
    const g = ev.target.closest(".secteur"); if (!g) return;
    const fleche = {ArrowRight: 1, ArrowDown: 1, ArrowLeft: 6, ArrowUp: 6}[ev.key];
    if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); choisir(+g.dataset.i); }
    else if (fleche) { ev.preventDefault(); const i = (+g.dataset.i + fleche) % 7; choisir(i); svg.querySelector(`[data-i="${i}"]`).focus(); }
  });
  svg.addEventListener("pointerover", ev => { const g = ev.target.closest(".secteur"); if (g && ev.pointerType === "mouse") tourner(+g.dataset.i); });
  svg.addEventListener("pointerleave", ev => { if (ev.pointerType === "mouse") tourner(choisi); });
  centre(choisi);
}

// Archives : une recherche immédiate sur les titres et le texte des fiches, les thèmes, et le calendrier à côté
let moisCal = null, textesRecherche = null;
function archives() {
  if (!entrees.length) return `<div class="entete"><h1>Archives</h1></div><div class="vide"><strong>Aucune édition pour l'instant</strong><p>Les éditions apparaîtront ici chaque matin, avec leur fiche Focus.</p></div>`;
  return `<div class="entete"><h1>Archives</h1><p class="intro">${pluriel(entrees.length, "édition")} depuis le ${dateSimple(entrees[entrees.length - 1].date)}, une fiche Focus par jour.</p></div>
    <div class="archives"><div>
      <div class="recherche" role="search">${icone("magnifying-glass")}<input id="q" type="search" autocomplete="off" spellcheck="false" placeholder="Rechercher une notion" aria-label="Rechercher une notion, un article de loi ou un sujet" value="${echap(filtre.q)}"><kbd aria-hidden="true">/</kbd></div>
      <div class="filtres" role="group" aria-label="Filtrer par thème">${["Tous", ...THEMES].map(t =>
        `<button type="button" data-filtre="${t}" aria-pressed="${filtre.theme === t}">${t}<span>${t === "Tous" ? entrees.length : compte(t)}</span></button>`).join("")}</div>
      <p class="resultat" id="resultat" aria-live="polite"></p><div id="liste"></div></div>
      <aside class="calendrier" id="calendrier" aria-label="Calendrier des éditions">${calendrier()}</aside></div>`;
}

function majArchives() {
  const zone = $("#liste"); if (!zone) return;
  document.querySelectorAll(".filtres [data-filtre]").forEach(b => b.setAttribute("aria-pressed", b.dataset.filtre === filtre.theme));
  const q = sansAccents(filtre.q.trim());
  const res = entrees.filter(e => (filtre.theme === "Tous" || e.theme === filtre.theme)
    && (!q || sansAccents(`${e.focus} ${e.objet} ${e.jour} ${e.theme} ${textesRecherche?.[e.date] || ""}`).includes(q)));
  $("#resultat").textContent = q || filtre.theme !== "Tous"
    ? `${res.length ? pluriel(res.length, "édition") : "Aucune édition"}${q ? ` pour « ${filtre.q.trim()} »` : ""}${filtre.theme !== "Tous" ? ` en ${filtre.theme}` : ""}` : "";
  if (!res.length) {
    zone.innerHTML = `<div class="vide"><p>Essaie un mot plus court, un autre thème, ou un numéro d'article seul, par exemple 150 VC.</p><button class="btn" type="button" id="effacer">Effacer la recherche</button></div>`;
    return;
  }
  let html = "", mois = "";
  for (const e of res) {
    const m = e.date.slice(0, 7);
    if (m !== mois) { html += `${mois ? "</ul>" : ""}<h2 class="mois">${nomMois(m)}</h2><ul class="registre">`; mois = m; }
    html += ligne(e, q);
  }
  zone.innerHTML = html + "</ul>";
}

async function chargerRecherche() {
  if (textesRecherche) return;
  textesRecherche = {};
  try { textesRecherche = await (await fetch("archives/recherche.json", {cache: "no-store"})).json(); majArchives(); } catch {}
}

function calendrier() {
  const jours = new Set(entrees.map(e => e.date)), auj = isoLocal();
  const m = moisCal ||= entrees[0].date.slice(0, 7), [a, mo] = m.split("-").map(Number);
  const prec = isoLocal(new Date(a, mo - 2, 15)).slice(0, 7), suiv = isoLocal(new Date(a, mo, 15)).slice(0, 7);
  const cases = Array.from({length: new Date(a, mo, 0).getDate()}, (_, i) => {
    const iso = `${m}-${String(i + 1).padStart(2, "0")}`, cls = iso === auj ? ' class="auj"' : "";
    return jours.has(iso) ? `<a href="#/n/${iso}"${cls} aria-label="${dateSimple(iso)}">${i + 1}</a>` : `<span${cls}>${i + 1}</span>`;
  }).join("");
  return `<div class="tete"><button class="btn discret" type="button" data-mois="${prec}" aria-label="Mois précédent"${m <= entrees.at(-1).date.slice(0, 7) ? " disabled" : ""}>${icone("caret-left")}</button>
    <strong>${nomMois(m)}</strong><button class="btn discret" type="button" data-mois="${suiv}" aria-label="Mois suivant"${m >= entrees[0].date.slice(0, 7) ? " disabled" : ""}>${icone("caret-right")}</button></div>
    <div class="cal-grille">${["L", "M", "M", "J", "V", "S", "D"].map(j => `<span class="jd" aria-hidden="true">${j}</span>`).join("")}${"<span></span>".repeat((new Date(a, mo - 1, 1).getDay() + 6) % 7)}${cases}</div>
    <p class="note">Un point sous le jour : une édition à lire.</p>`;
}

// Lecteur : la fiche Focus en carte avec sa question et sa réponse, les marchés en tableau, les vérifications repliées
const editions = {};
async function lireEdition(date) {
  if (editions[date]) return editions[date];
  const r = await fetch(`archives/${date}.html`);
  if (!r.ok) throw new Error(`Édition ${date} : ${r.status}`); // une page d'erreur ne doit pas être lue comme une édition sans question
  return editions[date] = Revision.analyser(date, await r.text());
}

function lecteur(date) {
  const i = entrees.findIndex(e => e.date === date);
  if (i < 0) return `<div class="entete"><h1>Édition introuvable</h1></div><div class="vide"><strong>Aucune édition à cette date</strong><p>Elle n'existe pas encore, ou l'adresse est incomplète.</p><a class="btn" href="#/archives">Voir les archives</a></div>`;
  const e = entrees[i], prec = entrees[i + 1], suiv = entrees[i - 1];
  return `<nav class="fil" aria-label="Édition">
      <a class="btn discret" href="#/archives">${icone("arrow-left")}<span>Archives</span></a>
      <div class="outils">
        ${prec ? `<a class="btn discret" id="precedente" href="#/n/${prec.date}" aria-label="Édition précédente" title="Édition précédente (flèche gauche)">${icone("caret-left")}<span>Précédente</span></a>` : ""}
        ${suiv ? `<a class="btn discret" id="suivante" href="#/n/${suiv.date}" aria-label="Édition suivante" title="Édition suivante (flèche droite)"><span>Suivante</span>${icone("caret-right")}</a>` : ""}
        <button class="btn discret" type="button" id="imprimer" aria-label="Imprimer la fiche Focus">${icone("printer")}<span>Imprimer la fiche</span></button>
        <button class="btn discret" type="button" id="signaler" aria-label="Signaler une erreur">${icone("flag")}<span>Signaler une erreur</span></button>
      </div></nav>
    <header class="lecteur-tete"><p class="date">${jourLong(e)}, ${echap(e.theme)}</p><h1>${titreEdito(e)}</h1>
      <p class="focus-lien">Focus : <a href="#/n/${e.date}/focus" data-ancre="focus">${echap(e.focus)}</a></p>
      ${perimee(e) ? `<p class="avertissement">Fiche de ${e.date.slice(0, 4)} : une loi de finances est passée depuis. Les seuils, taux et barèmes ont pu changer, revérifie-les avant un examen.</p>` : ""}</header>
    <div class="rectifs" id="rectifs"></div>
    <div class="lecture" id="lecture"><div class="squelette"><span></span><span></span><span></span></div></div>`;
}

async function chargerEdition(date, ancre) {
  const zone = $("#lecture");
  if (!zone) return; // date inconnue : la vue « Édition introuvable » est déjà affichée
  try {
    const ed = await lireEdition(date);
    let faits = []; try { faits = await (await fetch(`archives/${date}.faits.json`)).json(); } catch {}
    const id = (s, k) => /^Focus/.test(s.titre) ? "focus" : `s${k}`;
    zone.innerHTML = `<nav class="sommaire" aria-label="Sommaire">${ed.sections.map((s, k) => `<a href="#/n/${date}" data-ancre="${id(s, k)}">${echap(s.titre)}</a>`).join("")}<a href="#/n/${date}" data-ancre="verifs">Vérifications</a></nav>
      <div class="article">${ed.sections.map((s, k) => {
        let html = /^Les (marchés|repères)/.test(s.titre) ? marches(s.html) : s.html;
        if (id(s, k) === "focus" && ed.reponse) html += `<details class="reponse"><summary>Voir la réponse</summary><div class="reponse-corps">${ed.reponse}</div></details>`;
        return `<section id="${id(s, k)}"${id(s, k) === "focus" ? ' class="fiche"' : ""}><h2>${echap(s.titre)}</h2>${html}</section>`;
      }).join("")}${verifications(faits)}</div>`;
    rectificatifs(date);
    observerSommaire();
    typographie(zone);
    if (ancre) document.getElementById(ancre)?.scrollIntoView({block: "start"});
  } catch {
    zone.innerHTML = `<div class="vide"><strong>Cette édition n'a pas pu être chargée</strong><p>Vérifie la connexion, puis réessaie.</p><button class="btn" type="button" id="reessayer">Réessayer</button></div>`;
  }
}

// Typographie française à l'affichage : les archives n'ont que des espaces simples, d'où des « ? », « : » ou « % » seuls en début de ligne
const insecables = t => t.replace(/ ([?!;])/g, "\u202f$1").replace(/ :/g, "\u00a0:").replace(/(\d) (?=\d{3}(?!\d)|%|€)/g, "$1\u202f");
function typographie(racine) { const w = document.createTreeWalker(racine, NodeFilter.SHOW_TEXT); for (let n; (n = w.nextNode());) n.data = insecables(n.data); }
const colorerVariations = s => s.replace(/(^|[\s(])([+\u2212\u2013-]\s?\d[\d\u202f\u00a0 ]*(?:,\d+)?\s?(?:%|pb))/g, (_, avant, v) => `${avant}<span class="${v[0] === "+" ? "hausse" : "baisse"}">${v}</span>`);
function marches(html) {
  const t = document.createElement("template"); t.innerHTML = html;
  const ul = t.content.querySelector("ul"); if (!ul) return html;
  const table = document.createElement("table"); table.className = "marches";
  table.innerHTML = `<tbody>${[...ul.children].map(li => {
    const k = li.innerHTML.indexOf(" : ");
    return k < 0 ? `<tr><td colspan="2">${colorerVariations(li.innerHTML)}</td></tr>` : `<tr><th scope="row">${li.innerHTML.slice(0, k)}</th><td>${colorerVariations(li.innerHTML.slice(k + 3))}</td></tr>`;
  }).join("")}</tbody>`;
  ul.replaceWith(table);
  return t.innerHTML;
}

// Les marchés du jour en chiffres, pour l'accueil. Lignes de la forme « CAC 40 : 8 355,68 pts, +1,07 % (clôture du 23/12) … »
const sens = v => /^\+/.test(v) ? "hausse" : /^[\u2212\u2013-]/.test(v) ? "baisse" : "neutre";
function chiffresMarches(html) {
  const t = document.createElement("template"); t.innerHTML = html;
  const lignes = [...t.content.querySelectorAll("li")].map(li => {
    const s = li.textContent, k = s.indexOf(" : "), reste = s.slice(k + 3);
    const niveau = k > 0 && reste.match(/^\s*\d[\d\u202f\u00a0 ]*(?:,\d+)?(?:\s?(?:pts|%|\$\/once|\$|€|£|¥))?/)?.[0].trim();
    if (!niveau) return null;
    const variation = reste.slice(reste.indexOf(niveau) + niveau.length).match(/[+\u2212\u2013-]?\s?\d[\d\u202f\u00a0]*(?:,\d+)?\s?(?:%|pb)/)?.[0].trim() || "";
    return {nom: s.slice(0, k).trim(), niveau, variation};
  }).filter(Boolean);
  return {lignes, quand: t.content.textContent.match(/clôture (?:du )?(\d{1,2}(?:\/\d{1,2}| [a-zéû]+))/)?.[1], lecture: t.content.querySelector("ul ~ p")?.textContent.trim() || ""};
}
function remplirMarches(date, html, ancre) {
  const m = chiffresMarches(html), zone = $("#marches-jour");
  if (!zone || !m.lignes.length) return;
  zone.innerHTML = `<div class="tete"><h2 id="titre-marches">Marchés${m.quand ? `<span class="date">, clôture du ${m.quand}</span>` : ""}</h2>
      <a class="lien" href="#/n/${date}/${ancre}">${m.lignes.length > 6 ? `Les ${m.lignes.length} valeurs` : "Le détail"}</a></div>
    <ul class="tuiles">${m.lignes.slice(0, 6).map(l => `<li><span class="nom">${echap(l.nom)}</span><strong>${echap(l.niveau)}</strong>${l.variation ? `<span class="var ${sens(l.variation)}">${echap(l.variation)}</span>` : ""}</li>`).join("")}</ul>
    ${m.lecture ? `<p class="lecture-marches">${echap(m.lecture)}</p>` : ""}`;
  zone.hidden = false; zone.closest(".jour")?.classList.add("avec-marches");
}

function verifications(f) {
  if (!f.length) return `<section id="verifs"><h2>Vérifications</h2><p class="note">Le détail des sources accompagne chaque édition archivée par la routine.</p></section>`;
  const pages = new Set(f.map(x => x.url).filter(Boolean)).size, calculs = f.filter(x => /calcul/i.test(x.media)).length;
  const officielles = f.filter(x => /gouv\.fr|europa\.eu|legifrance|bofip|insee|banque-france|federalreserve|amf-france/i.test(x.url || "")).length;
  return `<section id="verifs"><h2>Vérifications</h2>
    <p>${pluriel(f.length, "fait sourcé", "faits sourcés")}, ${pluriel(pages, "page consultée", "pages consultées")} dont ${pluriel(officielles, "source officielle", "sources officielles")}, et ${pluriel(calculs, "calcul refait", "calculs refaits")}.</p>
    <details class="verifs"><summary>Voir le détail des faits</summary><ul class="faits">${f.map(x => `<li><strong>${echap(x.affirmation)}</strong> : <span class="mono">${echap(x.valeur)}</span>
      ${/^https?:\/\//.test(x.url || "") ? `<a href="${encodeURI(x.url)}" target="_blank" rel="noopener">${echap(x.media || "source")}</a>` : `<span class="note">${echap(x.media || "")}</span>`}
      ${x.extrait && !/^calcul$/i.test(x.extrait) ? `<span class="extrait">« ${echap(x.extrait)} »</span>` : ""}</li>`).join("")}</ul></details></section>`;
}

let observateur = null;
function observerSommaire() {
  observateur?.disconnect();
  const liens = new Map([...document.querySelectorAll(".sommaire a")].map(a => [a.dataset.ancre, a]));
  observateur = new IntersectionObserver(vus => vus.forEach(v => {
    if (v.isIntersecting) { liens.forEach(a => a.classList.remove("actif")); liens.get(v.target.id)?.classList.add("actif"); }
  }), {rootMargin: "0px 0px -70% 0px"});
  document.querySelectorAll(".article section").forEach(s => observateur.observe(s));
}

// Rectificatifs : un signalement de Mathéo, vérifié par la routine le lendemain matin
async function rectificatifs(date) {
  try {
    const liste = (await (await fetch("archives/rectificatifs.json", {cache: "no-store"})).json()).filter(r => r.edition === date);
    $("#rectifs").innerHTML = liste.map(r => r.verdict === "confirmé"
      ? `<p><strong>Rectificatif (${echap(r.rubrique || "édition")}) :</strong> ${echap(r.rectificatif)}</p>`
      : `<p class="verifie">Signalement vérifié le ${dateCourte(r.traite)} : pas d'erreur trouvée (« ${echap(r.signalement)} »).</p>`).join("");
  } catch {}
}

function formulaireSignalement() {
  if ($("#form-signalement")) return $("#form-signalement").remove();
  const rubriques = [...document.querySelectorAll(".article h2")].map(h => h.textContent).filter(t => t !== "Vérifications" && !/^Sources/.test(t));
  $(".fil").insertAdjacentHTML("afterend", `<form class="signalement" id="form-signalement" novalidate>
    <h2>Signaler une erreur</h2><p class="note">La routine vérifie ton signalement demain matin. Si l'erreur est confirmée, un rectificatif paraît dans le mail et dans cette édition.</p>
    <label class="champ">Rubrique<select name="rubrique">${rubriques.map(t => `<option>${echap(t)}</option>`).join("") || "<option>Édition</option>"}</select></label>
    <label class="champ">Ce qui est faux, et la bonne information<textarea name="texte" rows="3" maxlength="600" required></textarea></label>
    <label class="champ">Source (lien, facultatif)<input name="source" type="url" placeholder="https://"></label>
    <label class="champ">Clé d'accès<input name="cle" type="password" autocomplete="current-password" value="${echap(cleSession)}"></label>
    <div class="actions"><button class="btn primaire" type="submit">Envoyer le signalement</button><button class="btn discret" type="button" id="annuler-signalement">Annuler</button></div>
    <p class="note" id="etat-signalement" role="status"></p></form>`);
  $("#form-signalement textarea").focus();
  $("#form-signalement").addEventListener("submit", async ev => {
    ev.preventDefault();
    const f = ev.target, etat = $("#etat-signalement"), date = location.hash.split("/")[2];
    if (f.elements.texte.value.trim().length < 10) return void (etat.textContent = "Décris l'erreur en une phrase au moins.");
    etat.textContent = "Envoi en cours";
    try {
      const r = await fetch("api/signalement", {method: "POST", headers: {"content-type": "application/json"},
        body: JSON.stringify({cle: f.elements.cle.value.trim(), signalement: {date, rubrique: f.elements.rubrique.value, texte: f.elements.texte.value, source: f.elements.source.value.trim()}})});
      const d = await r.json();
      if (!r.ok) return void (etat.textContent = d.erreur || "Envoi impossible.");
      cleSession = f.elements.cle.value.trim();
      etat.textContent = "Signalement reçu. Il sera vérifié demain matin.";
      f.elements.texte.value = "";
    } catch { etat.textContent = "Connexion impossible. Réessaie dans un instant."; }
  });
}

function imprimerFiche() {
  document.querySelectorAll(".article details").forEach(d => d.open = true);
  document.body.dataset.impression = "fiche";
  print();
  delete document.body.dataset.impression;
}

function aPropos() {
  return `<div class="entete"><h1>À propos</h1>
    <p class="intro">Le Coffre est une newsletter quotidienne pour suivre l'actualité patrimoniale et réviser le M2 Gestion de patrimoine. Elle arrive chaque matin, à l'heure choisie dans le modèle du mail.</p></div>
    <div class="texte"><h2>Une fiche par jour, un thème par jour</h2>
    <ul class="programme">${JOURS.map((j, i) => `<li><span>${j}</span><span>${THEMES[i]}</span></li>`).join("")}</ul>
    <h2>Comment elle est préparée</h2>
    <p>Chaque édition s'appuie sur des recherches faites le matin même et sur des sources primaires (BCE, INSEE, Légifrance, BOFiP). Les chiffres sont recoupés avant l'envoi, et le détail de chaque vérification reste consultable sous l'édition.</p>
    <h2>Raccourcis clavier</h2>
    <p><kbd>/</kbd> chercher dans les archives, <kbd>←</kbd> <kbd>→</kbd> changer d'édition, <kbd>Espace</kbd> voir la réponse, <kbd>1</kbd> à revoir, <kbd>2</kbd> je savais.</p>
    <p class="note">Contenu informatif et pédagogique. Il ne constitue ni un conseil en investissement, ni un conseil fiscal ou juridique personnalisé.</p></div>`;
}

init();
