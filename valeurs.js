// Le Coffre : le choix des valeurs, partagé par l'accueil (gardé dans ce navigateur) et la page Mail (gardé avec le modèle).
// La liste proposée vient du relais (vercel/valeurs.json) : une seule liste pour le site, le mail et la routine.
const Valeurs = (() => {
  const CLE = "coffre-valeurs";
  let promesse = null;
  const catalogue = () => promesse ||= fetch("/api/cours?catalogue=1").then(r => { if (!r.ok) throw new Error(`catalogue : ${r.status}`); return r.json(); })
    .catch(e => { promesse = null; throw e; });
  const lire = () => { try { const v = JSON.parse(localStorage.getItem(CLE)); return Array.isArray(v) && v.length ? v : null; } catch { return null; } };
  const garder = v => { try { v ? localStorage.setItem(CLE, JSON.stringify(v)) : localStorage.removeItem(CLE); } catch {} };

  // Glisser une ligne pour l'ordonner (à la souris ; au doigt et au clavier, les flèches de chaque ligne)
  function glisser(liste, fini) {
    let tenu = null;
    liste.addEventListener("dragstart", e => { tenu = e.target.closest("li"); e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", ""); requestAnimationFrame(() => tenu?.classList.add("tenu")); });
    liste.addEventListener("dragover", e => {
      if (!tenu) return;
      e.preventDefault();
      const li = e.target.closest("li"); if (!li || li === tenu || li.parentNode !== liste) return;
      const r = li.getBoundingClientRect();
      li[e.clientY > r.top + r.height / 2 ? "after" : "before"](tenu);
    });
    liste.addEventListener("drop", e => e.preventDefault());
    liste.addEventListener("dragend", () => { if (!tenu) return; tenu.classList.remove("tenu"); tenu = null; fini(); });
  }
  const fleches = nom => `<span class="fleches"><button type="button" data-monter aria-label="Monter ${echap(nom)}"><svg class="i" style="transform: rotate(90deg)" aria-hidden="true"><use href="#i-caret-left"/></svg></button><button type="button" data-descendre aria-label="Descendre ${echap(nom)}"><svg class="i" style="transform: rotate(90deg)" aria-hidden="true"><use href="#i-caret-right"/></svg></button></span>`;
  // Les flèches d'une liste ordonnée ; renvoie vrai si une ligne a bougé
  function deplacer(ev) {
    const b = ev.target.closest("[data-monter], [data-descendre]"), li = b?.closest("li"); if (!li) return false;
    const monte = b.matches("[data-monter]"), voisin = monte ? li.previousElementSibling : li.nextElementSibling; if (!voisin) return false;
    voisin[monte ? "before" : "after"](li);
    (getComputedStyle(b).visibility === "hidden" ? li.querySelector(monte ? "[data-descendre]" : "[data-monter]") : b).focus();
    return true;
  }

  async function selecteur(zone, depart, change) {
    let c;
    try { c = await catalogue(); } catch { zone.innerHTML = `<p class="note">La liste des valeurs est indisponible pour l'instant. Ta sélection est conservée.</p>`; return; }
    const nom = Object.fromEntries(c.valeurs.map(v => [v.id, v.nom])), groupes = [...new Set(c.valeurs.map(v => v.groupe))];
    let choix = (depart || c.defaut).filter(id => nom[id]);
    zone.innerHTML = `<div class="selecteur-tete"><div class="durees" role="group" aria-label="Étape"><button type="button" data-etape="choisir" aria-pressed="true">Choisir</button><button type="button" data-etape="ordonner" aria-pressed="false">Ordonner</button></div><p class="compte-valeurs" role="status"></p></div>
      <ol class="ordre choisies" aria-label="Valeurs affichées, dans l'ordre" hidden></ol>
      <div class="etape-choisir"><div class="recherche petite"><svg class="i" aria-hidden="true"><use href="#i-magnifying-glass"/></svg><input type="search" autocomplete="off" placeholder="LVMH, or, Nasdaq…" aria-label="Chercher une valeur à ajouter"></div>
      <div class="groupes-valeurs">${groupes.map(g => `<section><h3>${g}</h3><div class="puces">${c.valeurs.filter(v => v.groupe === g).map(v => `<button type="button" class="puce" data-valeur="${v.id}">${echap(v.nom)}</button>`).join("")}</div></section>`).join("")}
      <p class="note" hidden>Aucune valeur de ce nom dans la liste.</p></div></div>`;
    const ol = zone.querySelector("ol"), compte = zone.querySelector(".compte-valeurs"), champ = zone.querySelector("input");
    const dire = (refus = "") => compte.innerHTML = `<strong>${choix.length}</strong> sur ${c.max}${refus ? ` <span class="alerte">${refus}</span>` : ""}`;
    const dessiner = () => {
      ol.innerHTML = choix.map(id => `<li draggable="true" data-v="${id}"><span class="poignee" aria-hidden="true"></span><span class="nom-valeur">${echap(nom[id])}</span>${fleches(nom[id])}<button type="button" class="retirer" data-retirer="${id}" aria-label="Retirer ${echap(nom[id])}"><svg class="i" aria-hidden="true"><use href="#i-x"/></svg></button></li>`).join("");
      zone.querySelectorAll("[data-valeur]").forEach(b => b.setAttribute("aria-pressed", choix.includes(b.dataset.valeur)));
      dire();
    };
    const relever = () => { choix = [...ol.children].map(li => li.dataset.v); change([...choix]); };
    const basculer = id => {
      const dedans = choix.includes(id);
      if (dedans && choix.length <= c.min) return void dire(`Garde au moins ${c.min} valeurs : ajoutes-en une avant d'en retirer.`);
      if (!dedans && choix.length >= c.max) return void dire("C'est le maximum : retires-en une d'abord.");
      choix = dedans ? choix.filter(x => x !== id) : [...choix, id];
      dessiner(); change([...choix]);
    };
    zone.onclick = ev => {
      const b = ev.target.closest("[data-valeur], [data-retirer]"), etape = ev.target.closest("[data-etape]")?.dataset.etape;
      if (etape) {
        zone.querySelectorAll("[data-etape]").forEach(x => x.setAttribute("aria-pressed", x.dataset.etape === etape));
        ol.hidden = etape !== "ordonner"; zone.querySelector(".etape-choisir").hidden = etape !== "choisir";
        return;
      }
      if (b) basculer(b.dataset.valeur || b.dataset.retirer); else if (deplacer(ev)) relever();
    };
    champ.addEventListener("keydown", ev => { if (ev.key === "Enter") { ev.preventDefault(); zone.querySelector(".groupes-valeurs section:not([hidden]) .puce:not([hidden])")?.click(); } });
    champ.addEventListener("input", ev => {
      ev.stopPropagation();
      const q = sansAccents(champ.value.trim());
      zone.querySelectorAll(".puce").forEach(b => b.hidden = !sansAccents(b.textContent).includes(q));
      zone.querySelectorAll(".groupes-valeurs section").forEach(s => s.hidden = !s.querySelector(".puce:not([hidden])"));
      zone.querySelector(".groupes-valeurs > .note").hidden = !!zone.querySelector(".puce:not([hidden])");
    });
    glisser(ol, relever);
    dessiner();
    return {remplacer(v) { choix = (v || c.defaut).filter(id => nom[id]); dessiner(); change([...choix]); }};
  }

  // Le volet de l'accueil : chaque choix s'applique aussitôt à la page derrière
  function ouvrir(change) {
    let d = $("#volet-valeurs");
    if (!d) {
      document.body.insertAdjacentHTML("beforeend", `<dialog class="volet" id="volet-valeurs" aria-labelledby="titre-volet"><div class="volet-tete"><h2 id="titre-volet">Tes valeurs</h2><button class="btn discret" type="button" data-fermer aria-label="Fermer"><svg class="i" aria-hidden="true"><use href="#i-x"/></svg></button></div>
        <p class="note">Touche une valeur pour l'ajouter ou la retirer : la page suit aussitôt. Ton choix reste dans ce navigateur. Le mail a sa propre liste, dans la page Mail.</p>
        <div class="selecteur"></div><div class="volet-pied"><button class="btn" type="button" data-defaut>Sélection d'origine</button><button class="btn primaire" type="button" data-fermer>Terminé</button></div></dialog>`);
      d = $("#volet-valeurs");
      const pret = selecteur(d.querySelector(".selecteur"), lire(), v => { garder(v); change(); });
      d.addEventListener("click", async ev => {
        if (ev.target === d || ev.target.closest("[data-fermer]")) d.close();
        else if (ev.target.closest("[data-defaut]")) { (await pret)?.remplacer(null); garder(null); }
      });
      d.addEventListener("close", async () => { if (!await pret) d.remove(); }); // liste indisponible : un nouvel essai à la prochaine ouverture
    }
    d.showModal();
  }
  return {lire, catalogue, ouvrir, selecteur, glisser, deplacer, fleches};
})();
