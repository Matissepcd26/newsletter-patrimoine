// Le Coffre : réglage du modèle du mail. L'aperçu reprend routine/outils.py (styles, mail) : garder les deux alignés.
const API_MODELE = "api/modele", SITE = "https://le-coffre-patrimoine.vercel.app";
const OPTIONNELLES = ["Les marchés en un coup d'œil", "Banques centrales et macro", "Monde et sujets sensibles", "Le chiffre du jour", "À surveiller aujourd'hui"];
const RUBRIQUES = ["L'édito", OPTIONNELLES[0], OPTIONNELLES[1], "France : épargne, fiscalité, immobilier", OPTIONNELLES[2], "Focus M2", OPTIONNELLES[3], OPTIONNELLES[4]];
const POLICES_MAIL = {serif: "Georgia,'Times New Roman',serif", sans: "'Helvetica Neue',Helvetica,Arial,sans-serif",
  systeme: "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif"};
const PALETTES = {Coffre: ["#111113", "#9a5b00", "#f2f2f3", "#ffffff"], Marine: ["#14213d", "#1a5fb4", "#eef1f6", "#ffffff"],
  Forêt: ["#1f4d3a", "#1f6f8b", "#eef2ec", "#ffffff"], Bordeaux: ["#6b1d2a", "#8a2a3a", "#f6f0ee", "#ffffff"], Nuit: ["#ffb547", "#7cb4ff", "#0b0b0d", "#16161a"],
  Ardoise: ["#334155", "#0f766e", "#f1f5f9", "#ffffff"], Terre: ["#4a3428", "#a3481c", "#f4f1ed", "#ffffff"], Minuit: ["#1e293b", "#5eead4", "#0f1115", "#1a1d23"]};
const REPERES_MAIL = ["Livret A", "LEP", "PEL", "Crédit immobilier", "Taux d'usure", "Taux de dépôt de la BCE", "Inflation en France", "Inflation en zone euro",
  "Fonds en euros", "Indice de référence des loyers", "Prix des logements", "Chômage"];
// Longueurs : mêmes règles que routine/outils.py (longueurs), pour annoncer un volume juste
const BASES = {"L'édito": [250, 300], "Les marchés en un coup d'œil": [250, 300, 160], "Banques centrales et macro": [300, 350], "France : épargne, fiscalité, immobilier": [350, 400],
  "Monde et sujets sensibles": [300, 350], "Focus M2": [500, 600], "Le chiffre du jour": [80, 120, 60], "À surveiller aujourd'hui": [120, 150, 70]};
const PARTS = {condense: .5, standard: .75, complet: 1}, POIDS_MAIL = {court: .7, long: 1.35};
// Points de départ : ils ne règlent que le contenu, jamais les couleurs, les envois ni les valeurs
const PRETS = {
  "Équilibré": ["Tout, à longueur moyenne", {format: "standard", niveau: "simple", masquees: [], longueurs: {}, essentiel: true, question: true, reperes: true, mots: true}],
  Express: ["Le strict nécessaire", {format: "condense", niveau: "simple", masquees: ["Monde et sujets sensibles", "Le chiffre du jour"], longueurs: {}, essentiel: true, question: false, reperes: true, mots: false}],
  Approfondi: ["Tout, en détail", {format: "complet", niveau: "etudiant", masquees: [], longueurs: {}, essentiel: true, question: true, reperes: true, mots: true}],
  Examens: ["Le Focus d'abord", {format: "standard", niveau: "etudiant", masquees: ["Monde et sujets sensibles"], longueurs: {"Focus M2": "long", "L'édito": "court"}, essentiel: true, question: true, reperes: true, mots: true}]};
const ORIGINE = {style: {accent: "#111113", lien: "#9a5b00", fond: "#f2f2f3", carte: "#ffffff", police: "sans", taille: 16, largeur: 680, titres: "numero",
    entete: "plein", arrondis: 12, densite: "aere", encadres: true, marches: "tableau"},
  contenu: {format: "standard", essentiel: true, bouton: true, ordre: RUBRIQUES, masquees: [], ajouts: [], suivre: [], note: "",
    jours: [0, 1, 2, 3, 4, 5, 6], heure: "09:00", pause_du: "", pause_au: "", question: true,
    valeurs: ["cac", "sp500", "nasdaq", "stoxx", "eurusd", "oat", "bund", "or", "brent", "btc"], longueurs: {}, niveau: "simple", reperes: true, mots: true, reperes_choix: []}};
const EXEMPLES = {
  "L'essentiel": "<ul><li>La Fed garde ses taux, mais deux membres voulaient déjà les relever.</li><li>À Paris, le CAC 40 finit stable avant la BCE.</li><li>Focus : la duration, ou pourquoi une obligation perd quand les taux montent.</li></ul>",
  "L'édito": "<p><strong>Texte d'exemple.</strong> L'édito dit en quelques lignes ce qui compte ce matin pour l'épargne, les marchés et les révisions.</p>",
  "Les marchés en un coup d'œil": "<ul><li>CAC 40 : 7 886,96 pts ; 0,00 % ; stable avant la Fed</li><li>S&amp;P 500 : 7 743,98 pts ; +0,28 %</li><li>OAT 10 ans : 4,93 % ; +1,0 pb</li><li>Brent : 114,19 $/baril ; -0,52 %</li></ul><p>Chaque mouvement est expliqué et daté.</p>",
  "Banques centrales et macro": "<p>Décisions de la BCE et de la Fed, inflation, emploi : les chiffres viennent des sites des institutions.</p>",
  "France : épargne, fiscalité, immobilier": "<p>Livret A, PER, assurance vie, crédit immobilier, budget : chaque mesure indique son stade.</p>",
  "Monde et sujets sensibles": "<p>Les sujets disputés sont présentés avec chaque lecture et son auteur.</p>",
  "Focus M2": "<p><strong>Principe, texte de référence, exemple chiffré et piège d'examen</strong>, avec les liens Légifrance et BOFiP.</p>",
  "Le chiffre du jour": "<p><strong>3,8 %</strong> : l'inflation de la zone euro en septembre, son plus haut depuis deux ans.</p>",
  "À surveiller aujourd'hui": "<ul><li>14 h 15 : décision de la BCE, conférence de presse à 14 h 45</li></ul>",
};
const AJOUTEES = {
  "Les repères de l'épargnant": "<ul><li>Livret A : taux en vigueur ; date du dernier changement</li><li>Crédit immobilier : taux moyen ; mois de la mesure</li></ul>",
  "Les mots du jour": "<ul><li><strong>Point de base</strong> : un centième de point. Un taux qui passe de 3,00 % à 3,25 % monte de 25 points de base.</li></ul>"};
let modele = null, modeleDate = null, cleSession = "", enregistre = "", valeursMail = [], choixValeurs = null, onglet = "contenu", largeurApercu = "ordinateur";
let derniere = null, lignesMarches = null; // aperçu : la dernière édition et les cours des valeurs choisies

const melange = (h, t) => "#" + [1, 3, 5].map(i => { const v = parseInt(h.slice(i, i + 2), 16); return Math.round(v + (255 - v) * t).toString(16).padStart(2, "0"); }).join("");
const luminance = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)
  .reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0);
const contraste = (a, b) => { const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
const clair = h => { const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); return .299 * r + .587 * g + .114 * b > 140; };
const texteMail = st => clair(st.carte) ? "#1f1f22" : "#ececec";
const sansBalises = s => s.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();

function stylesMail(st) {
  const police = `font-family:${POLICES_MAIL[st.police]};`, t = st.taille, texte = texteMail(st);
  const titre = {filet: `padding-bottom:6px;border-bottom:2px solid ${melange(st.accent, .75)};color:${st.accent};`,
    bandeau: `padding:8px 12px;border-radius:4px;background:${st.accent};color:${st.carte};`, simple: `color:${st.accent};`, numero: `color:${st.accent};`}[st.titres];
  return {h2: police + `margin:32px 0 12px;font-size:${t + 5}px;line-height:1.3;` + titre,
    p: police + `margin:0 0 14px;font-size:${t}px;line-height:1.65;color:${texte};`, ul: "margin:0 0 16px;padding-left:20px;",
    li: police + `margin:0 0 8px;font-size:${t}px;line-height:1.6;color:${texte};`, a: `color:${st.lien};text-decoration:underline;`,
    strong: `color:${clair(st.carte) ? st.accent : texte};`};
}
const habiller = (s, st) => Object.entries(stylesMail(st)).reduce((h, [tag, css]) => h.replace(new RegExp(`<${tag}(\\s[^>]*)?>`, "g"), (_, at) => `<${tag} style="${css}"${at || ""}>`), s);
const colorer = (s, sombre) => s.replace(/(^|[^\w,/])([+−–-]\s?\d[\d  ]*(?:,\d+)?\s?(?:%|pb))/g, (_, a, v) => `${a}<b style="color:${v[0] === "+" ? (sombre ? "#4ade80" : "#0f7b3e") : (sombre ? "#f87171" : "#b42318")};white-space:nowrap;">${v}</b>`);

function titreMail(titre, n, st) {
  const police = `font-family:${POLICES_MAIL[st.police]};`, a = clair(st.carte) ? st.accent : "#f2f2f2";
  return st.titres === "numero" ? `<div style="${police}font-size:12px;font-weight:700;letter-spacing:2px;color:${st.lien};margin:0 0 4px;">${String(n).padStart(2, "0")}</div>
    <h2 style="${police}margin:0 0 12px;font-size:${st.taille + 6}px;line-height:1.25;color:${a};">${titre}</h2>` : habiller(`<h2>${titre}</h2>`, st);
}

function cartesMail(corps, st) {
  const texte = texteMail(st), sombre = !clair(st.carte), police = `font-family:${POLICES_MAIL[st.police]};color:${texte};`;
  const c = [...corps.matchAll(/<li[^>]*>(.*?)<\/li>/gs)].map(([, l]) => {
    const [nom, ...r] = l.split(" : "), [, niveau, suite = ""] = r.join(" : ").match(/^(.*?)(?:\s*;\s*|,\s+)([\s\S]*)$/) || [0, r.join(" : ")];
    return `<td width="50%" style="padding:12px 14px;border:4px solid ${st.carte};border-radius:${st.arrondis + 4}px;background:${sombre ? "#232328" : melange(st.lien, .92)};vertical-align:top;"><div style="${police}font-size:13px;opacity:.75;">${sansBalises(nom)}</div>
      <div style="${police}font-size:${st.taille + 3}px;font-weight:700;line-height:1.4;">${sansBalises(niveau)}</div><div style="${police}font-size:13px;line-height:1.45;">${colorer(habiller(suite, st), sombre)}</div></td>`;
  });
  if (c.length % 2) c.push('<td width="50%"></td>');
  return c.map((x, i) => i % 2 ? "" : `<tr>${x}${c[i + 1]}</tr>`).join("");
}

function sectionMail(titre, corps, n, st) {
  const texte = texteMail(st), r = st.arrondis, police = POLICES_MAIL[st.police], ligne = clair(st.carte) ? melange(texte, .85) : "#333";
  if (titre === "L'essentiel") return `<div style="background:${clair(st.carte) ? melange(st.lien, .9) : "#232328"};border-left:4px solid ${st.lien};border-radius:${r}px;padding:16px 18px;">
    <div style="font-family:${police};font-size:12px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:${clair(st.carte) ? st.accent : texte};margin-bottom:8px;">L'essentiel</div>${habiller(corps, st)}</div>`;
  let html;
  if (titre.startsWith("Les marchés") && st.marches !== "liste" || titre.startsWith("Les repères")) {
    const cartes = st.marches === "cartes" && !titre.startsWith("Les repères");
    const rangs = cartes ? cartesMail(corps, st) : [...corps.matchAll(/<li[^>]*>(.*?)<\/li>/gs)].map(([, l]) => `<tr><td style="padding:9px 10px 9px 0;border-bottom:1px solid ${ligne};font-family:${police};font-size:${st.taille - 1}px;font-weight:700;color:${texte};vertical-align:top;width:32%;">${sansBalises(l).split(" : ")[0]}</td>
      <td style="padding:9px 0;border-bottom:1px solid ${ligne};font-family:${police};font-size:${st.taille - 1}px;line-height:1.5;color:${texte};">${colorer(habiller(l.split(" : ").slice(1).join(" : ") || l, st), !clair(st.carte))}</td></tr>`).join("");
    html = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 14px;">${rangs}</table>${habiller(corps.replace(/<ul[^>]*>.*?<\/ul>/s, ""), st)}`;
  } else html = habiller(titre.startsWith("Les marchés") ? colorer(corps, !clair(st.carte)) : corps, st);
  let bloc = titreMail(titre, n, st) + html;
  const fort = corps.match(/<strong[^>]*>(.*?)<\/strong>/s);
  if (st.encadres && titre.startsWith("Le chiffre du jour") && fort)
    bloc = titreMail(titre, n, st) + `<div style="font-family:${police};font-size:40px;font-weight:800;line-height:1.1;color:${st.lien};margin:4px 0 10px;">${sansBalises(fort[1])}</div>` + habiller(corps.replace(fort[0], fort[1]), st);
  if (st.encadres && (titre.startsWith("Focus M2") || titre.startsWith("Le chiffre du jour")))
    bloc = `<div style="border:1px solid ${clair(st.carte) ? melange(st.accent, .8) : "#3a3a3a"};border-radius:${r}px;padding:18px 18px 4px;">${bloc}</div>`;
  return bloc;
}

function mailApercu(m) {
  const st = m.style, c = m.contenu, police = `font-family:${POLICES_MAIL[st.police]};`, texte = texteMail(st), plein = st.entete === "plein";
  const [marge, pad] = st.densite === "aere" ? [34, 28] : [22, 20];
  const [fondTete, texteTete] = plein ? [st.accent, clair(st.accent) ? "#111113" : "#ffffff"] : [st.carte, clair(st.carte) ? st.accent : texte];
  const liste = [...(c.essentiel ? ["L'essentiel"] : []), ...c.ordre.filter(t => !c.masquees.includes(t))];
  let n = 0;
  const titreReel = t => derniere?.sections.find(s => s.titre.startsWith(t));
  const base = t => {
    if (t === "Les marchés en un coup d'œil" && lignesMarches) return `<ul>${lignesMarches.map(l => `<li>${l}</li>`).join("")}</ul>${titreReel(t)?.html.replace(/^[\s\S]*<\/ul>/, "") || ""}`;
    return titreReel(t)?.html.replace(/ style="[^"]*"/g, "") || EXEMPLES[t] || AJOUTEES[t];
  };
  const exemple = t => t === "Focus M2" && c.question && !derniere ? EXEMPLES[t] + "<p><strong>Question d'examen :</strong> pourquoi une obligation à duration longue perd-elle plus quand les taux montent ?</p>" : base(t);
  const [reperes, mots] = Object.keys(AJOUTEES).map(t => [t, base(t)]);
  if (c.reperes_choix.length && !titreReel(reperes[0])) reperes[1] = `<ul>${c.reperes_choix.map(r => `<li>${r} : valeur du jour ; date ; évolution</li>`).join("")}</ul>`;
  const rubriques = [...liste.flatMap(t => t.startsWith("France") && c.reperes ? [[t, exemple(t)], reperes] : [[t, exemple(t)]]), ...c.ajouts.filter(a => a.titre).map(a => [echap(a.titre), `<p>Environ ${a.mots} mots. ${echap(a.consigne || "Consigne à préciser.")}</p>`]), ...(c.mots ? [mots] : [])]
    .map(([t, corps], i) => `<tr><td style="padding:${i ? marge : pad}px ${pad}px 0;">${sectionMail(t === "Focus M2" && derniere ? titreReel(t)?.titre || t : t, corps, t === "L'essentiel" ? 0 : ++n, st)}</td></tr>`).join("");
  const pied = clair(st.carte) ? "#6b6b70" : "#a1a1aa";
  const question = c.question ? `<tr><td style="padding:${marge}px ${pad}px 0;"><div style="${police}font-size:${st.taille - 1}px;line-height:1.5;color:${texte};padding:14px 16px;border:1px dashed ${clair(st.carte) ? melange(texte, .7) : "#444"};border-radius:${st.arrondis}px;"><b>Question d'examen :</b> la réponse et le raisonnement sont sur le Coffre. <a href="#" style="color:${st.lien};">Voir la réponse</a></div></td></tr>` : "";
  const bouton = c.bouton ? `<tr><td style="padding:${marge}px ${pad}px 0;" align="center"><a href="#" style="display:inline-block;padding:13px 22px;border-radius:999px;background:${st.accent};color:${clair(st.accent) ? "#111113" : "#ffffff"};${police}font-size:15px;font-weight:700;text-decoration:none;">Lire l'édition complète et ses sources</a></td></tr>` : "";
  return `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><base target="_blank"></head><body style="margin:0;padding:0;background:${st.fond};">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${st.fond};"><tr><td align="center" style="padding:20px 8px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:${st.largeur}px;background:${st.carte};border-radius:${st.arrondis}px;overflow:hidden;">
<tr><td style="padding:${pad + 4}px ${pad}px ${pad}px;background:${fondTete};${plein ? "" : `border-bottom:1px solid ${melange(texte, .85)};`}${police}">
<div style="font-size:13px;font-weight:800;letter-spacing:3px;text-transform:uppercase;color:${texteTete};"><span style="color:${plein ? "#ffb547" : st.lien};">◆</span> Le Coffre</div>
<div style="font-size:14px;color:${texteTete};opacity:.75;margin-top:6px;">${derniere?.jour || "Jeudi 29 octobre 2026"}</div>
<div style="display:inline-block;margin-top:12px;padding:6px 12px;border-radius:999px;background:${plein && !clair(st.accent) ? "rgba(255,255,255,.12)" : !plein && !clair(st.carte) ? "#232328" : melange(st.lien, .88)};color:${texteTete};font-size:13px;font-weight:600;">Focus du jour : ${echap(derniere?.focus || "la duration d'une obligation")}</div></td></tr>
${rubriques}${question}${bouton}
<tr><td style="padding:${marge}px ${pad}px ${pad}px;${police}font-size:12px;line-height:1.6;color:${pied};">Cette newsletter est fournie à titre informatif et pédagogique. Elle ne constitue ni un conseil en investissement, ni un conseil fiscal ou juridique personnalisé.<br>
<a href="#" style="color:${pied};">Modifier le modèle du mail</a> · <a href="#" style="color:${pied};">Sources et vérifications</a></td></tr></table></td></tr></table></body></html>`;
}

const curseur = (nom, min, max, pas, libelle) => `<label class="champ">${libelle} <output id="v-${nom}"></output><input type="range" name="${nom}" min="${min}" max="${max}" step="${pas}"></label>`;
const segments = (nom, libelle, options) => `<div class="champ">${libelle}<div class="segments" style="grid-template-columns:repeat(${options.length},1fr)">${options.map(([v, l]) =>
  `<label><input type="radio" name="${nom}" value="${v}">${l}</label>`).join("")}</div></div>`;
const caseACocher = (nom, libelle) => `<label class="check"><input type="checkbox" name="${nom}">${libelle}</label>`;
const ligneOrdre = t => `<li data-r="${echap(t)}" draggable="true"><span class="poignee" aria-hidden="true"></span><label class="check"><input type="checkbox" name="rubrique" value="${echap(t)}" ${OPTIONNELLES.includes(t) ? "" : "checked disabled"}>${t}</label>
  <select name="longueur" aria-label="Longueur : ${echap(t)}"><option value="court">Courte</option><option value="">Normale</option><option value="long">Longue</option></select>${Valeurs.fleches(t)}</li>`;
const ONGLETS = [["contenu", "Contenu"], ["valeurs", "Valeurs"], ["apparence", "Apparence"], ["envoi", "Envoi"]];

function vueModele() {
  return `<div class="entete"><h1>Ton mail</h1><p class="intro">Compose la newsletter à ton goût : l'aperçu suit chaque réglage. Une fois enregistré, ton choix s'applique à l'édition suivante, préparée chaque matin à 6 h 30.</p></div>
  <div class="atelier" id="atelier"><form class="reglages" id="reglages" novalidate>
    <div class="onglets" role="tablist" aria-label="Réglages du mail">${ONGLETS.map(([k, l]) => `<button type="button" role="tab" id="o-${k}" data-onglet="${k}" aria-controls="p-${k}">${l}</button>`).join("")}</div>

    <div class="panneau" id="p-contenu" role="tabpanel" aria-labelledby="o-contenu">
      <fieldset><legend>Partir d'un modèle</legend><div class="prets">${Object.entries(PRETS).map(([n, [d]]) => `<button type="button" data-pret="${n}"><strong>${n}</strong><span>${d}</span></button>`).join("")}</div></fieldset>
      <fieldset><legend>Longueur et niveau</legend>
        ${segments("format", "Longueur du mail", [["condense", "Condensé"], ["standard", "Standard"], ["complet", "Complet"]])}
        <p class="volume" id="v-format" aria-live="polite"></p>
        ${segments("niveau", "Vocabulaire", [["simple", "Simple"], ["etudiant", "Étudiant"], ["expert", "Expert"]])}
        <p class="meta" id="v-niveau"></p></fieldset>
      <fieldset><legend>Rubriques</legend>
        <p class="meta">Coche celles à garder, fais-les glisser pour les ordonner et choisis leur longueur. L'édito, la France et le Focus M2 restent toujours.</p>
        <ol class="ordre" id="ordre"></ol>
        ${caseACocher("essentiel", "L'essentiel : trois faits à retenir, en tête")}${caseACocher("reperes", "Les repères de l'épargnant : les taux et chiffres utiles")}${caseACocher("mots", "Les mots du jour : trois ou quatre définitions simples")}${caseACocher("question", "Question d'examen à la fin du Focus")}${caseACocher("bouton", "Bouton vers l'édition complète et ses sources")}</fieldset>
      <fieldset id="choix-reperes"><legend>Repères à afficher</legend><p class="meta" id="v-reperes"></p>
        <div class="puces">${REPERES_MAIL.map(r => `<label class="puce"><input type="checkbox" name="repere" value="${echap(r)}">${r}</label>`).join("")}</div></fieldset>
      <fieldset><legend>Tes rubriques à toi</legend>${[0, 1].map(i => `<div class="ajout"><input name="titre${i}" maxlength="60" aria-label="Titre de la rubrique ${i + 1}" placeholder="Titre, par exemple « Point SCPI »">
        <textarea name="consigne${i}" rows="2" maxlength="400" aria-label="Contenu de la rubrique ${i + 1}" placeholder="Ce que la rubrique doit couvrir"></textarea>${curseur("mots" + i, 60, 250, 10, "Longueur")}</div>`).join("")}</fieldset>
      <fieldset><legend>Demandes à la rédaction</legend>
        <label class="champ">Sujets à suivre<input name="suivre" maxlength="300" placeholder="SCPI, PER, crypto, séparés par des virgules"></label>
        <label class="champ">Note<textarea name="note" rows="3" maxlength="500" placeholder="Par exemple : plus d'exemples chiffrés, un ton plus direct"></textarea></label></fieldset>
    </div>

    <div class="panneau" id="p-valeurs" role="tabpanel" aria-labelledby="o-valeurs">
      <fieldset><legend>Valeurs de la rubrique marchés</legend><p class="meta" id="v-valeurs"></p>
        <div class="selecteur" id="valeurs-mail"></div>
        <div class="actions"><button class="btn" type="button" data-accueil hidden>Reprendre celles de l'accueil</button><button class="btn" type="button" data-valeurs-origine>Sélection d'origine</button></div></fieldset>
      <fieldset><legend>Présentation</legend>${segments("marches", "Affichage des marchés", [["tableau", "Tableau"], ["cartes", "Cartes"], ["liste", "Liste"]])}</fieldset>
    </div>

    <div class="panneau" id="p-apparence" role="tabpanel" aria-labelledby="o-apparence">
      <fieldset><legend>Couleurs</legend>
        <div class="palettes">${Object.entries(PALETTES).map(([n, c]) => `<button type="button" data-palette="${n}"><span style="background:linear-gradient(90deg, ${c[0]} 50%, ${c[1]} 50%)"></span>${n}</button>`).join("")}</div>
        <div class="couleurs">${[["accent", "En-tête"], ["lien", "Accent"], ["fond", "Fond"], ["carte", "Carte"]].map(([k, l]) => `<label><input type="color" name="${k}">${l}</label>`).join("")}</div>
        <p class="meta" id="lisibilite"></p></fieldset>
      <fieldset><legend>Mise en page</legend>
        ${segments("entete", "En-tête", [["plein", "Plein"], ["sobre", "Sobre"]])}
        ${segments("titres", "Titres de rubrique", [["numero", "Numérotés"], ["filet", "Filet"], ["bandeau", "Bandeau"], ["simple", "Simple"]])}
        ${segments("densite", "Espacement", [["aere", "Aéré"], ["compact", "Compact"]])}
        ${caseACocher("encadres", "Focus M2 et chiffre du jour mis en valeur")}</fieldset>
      <fieldset><legend>Texte</legend>
        ${segments("police", "Police", [["sans", "Moderne"], ["serif", "Classique"], ["systeme", "Système"]])}
        ${curseur("taille", 15, 18, 1, "Taille du texte")}${curseur("largeur", 560, 720, 20, "Largeur sur ordinateur")}${curseur("arrondis", 0, 20, 2, "Arrondis")}</fieldset>
    </div>

    <div class="panneau" id="p-envoi" role="tabpanel" aria-labelledby="o-envoi">
      <fieldset><legend>Jours et heure</legend>
        <div class="champ">Jours de réception<div class="jours">${["L", "M", "M", "J", "V", "S", "D"].map((j, i) => `<label title="${JOURS[i]}"><input type="checkbox" name="jour" value="${i}" aria-label="${JOURS[i]}">${j}</label>`).join("")}</div></div>
        ${segments("heure", "Heure de réception", [["08:00", "8 h"], ["08:30", "8 h 30"], ["09:00", "9 h"], ["09:30", "9 h 30"]])}
        <div class="champ">Pause (vacances, examens)<div class="pause"><input type="date" name="pause_du" aria-label="Début de la pause"><span>au</span><input type="date" name="pause_au" aria-label="Fin de la pause"></div></div>
        <p class="meta" id="v-envois"></p></fieldset>
    </div>

    <div class="enregistrer"><div class="enregistrer-action" id="a-enregistrer" hidden><input name="cle" type="password" autocomplete="current-password" aria-label="Clé d'accès" placeholder="Clé d'accès"><button class="btn primaire" type="submit">Enregistrer</button><button class="btn" type="button" id="annuler">Annuler</button></div>
      <p class="meta" id="etat-modele" role="status"></p><button class="lien" type="button" id="origine">Tout remettre d'origine</button></div>
  </form>
  <div class="apercu"><div class="apercu-tete"><span id="apercu-source">Aperçu</span><div class="durees" role="group" aria-label="Taille de l'aperçu">${[["ordinateur", "Ordinateur"], ["telephone", "Téléphone"]].map(([k, l]) => `<button type="button" data-ecran="${k}">${l}</button>`).join("")}</div></div>
    <div class="apercu-corps"><iframe id="apercu" title="Aperçu du mail"></iframe></div></div></div>`;
}

function lireForm() {
  const f = $("#reglages"), v = n => f.elements[n].value, coche = n => f.elements[n].checked, radio = n => f.querySelector(`[name=${n}]:checked`)?.value;
  modele = {style: {accent: v("accent"), lien: v("lien"), fond: v("fond"), carte: v("carte"), police: radio("police"), taille: +v("taille"), largeur: +v("largeur"),
      arrondis: +v("arrondis"), titres: radio("titres"), entete: radio("entete"), marches: radio("marches"), densite: radio("densite"), encadres: coche("encadres")},
    contenu: {format: radio("format"), niveau: radio("niveau"), essentiel: coche("essentiel"), bouton: coche("bouton"), question: coche("question"), reperes: coche("reperes"), mots: coche("mots"),
      ordre: [...f.querySelectorAll("#ordre li")].map(li => li.dataset.r),
      masquees: OPTIONNELLES.filter(t => !f.querySelector(`[name=rubrique][value="${t}"]`).checked),
      longueurs: Object.fromEntries([...f.querySelectorAll("#ordre li")].map(li => [li.dataset.r, li.querySelector("select").value]).filter(([, l]) => l)),
      reperes_choix: [...f.querySelectorAll("[name=repere]:checked")].map(x => x.value), valeurs: [...valeursMail],
      ajouts: [0, 1].map(i => ({titre: v("titre" + i).trim(), consigne: v("consigne" + i).trim(), mots: +v("mots" + i)})).filter(a => a.titre),
      suivre: v("suivre").split(",").map(s => s.trim()).filter(Boolean), note: v("note").trim(),
      jours: [...f.querySelectorAll("[name=jour]:checked")].map(x => +x.value), heure: radio("heure"), pause_du: v("pause_du"), pause_au: v("pause_au")}};
}

// Volume annoncé, sources exclues : [minimum, maximum] de mots
function volume(c) {
  let bas = 0, haut = 0;
  const plus = (a, b) => { bas += a; haut += b; };
  for (const t of c.ordre.filter(t => !c.masquees.includes(t))) {
    const n = t.startsWith("Les marchés") ? c.valeurs.length / 10 : 1, k = PARTS[c.format] * (POIDS_MAIL[c.longueurs[t]] || 1) * n, [a, b, plancher = 0] = BASES[t];
    const x = Math.max(Math.round(a * k), Math.round(plancher * n));
    plus(x, Math.max(Math.round(b * k), x + 40));
  }
  if (c.essentiel) plus(45, 130);
  if (c.reperes) plus(90, 180);
  if (c.mots) plus(70, 140);
  c.ajouts.filter(a => a.consigne).forEach(a => plus(Math.round(a.mots * .85), Math.round(a.mots * 1.15)));
  return [bas, haut];
}
const NIVEAUX_MAIL = {simple: "Des mots de tous les jours, chaque terme technique est expliqué.", etudiant: "Le vocabulaire du M2, les termes les plus pointus sont expliqués.", expert: "Le vocabulaire professionnel, avec plus de mécanismes et de textes."};
// Ordre des champs indifférent : le relais et le formulaire ne les rangent pas pareil
const signature = m => JSON.stringify(m, (k, v) => v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a < b ? -1 : 1)) : v);
const modifie = () => !!modele && !!enregistre && signature(modele) !== enregistre;

function viserMarches() {
  const h = [...$("#apercu").contentDocument.querySelectorAll("h2")].find(x => x.textContent.startsWith("Les marchés"));
  if (h) $("#apercu").contentWindow.scrollTo(0, h.getBoundingClientRect().top + $("#apercu").contentWindow.scrollY - 40);
}
function dessinerApercu() {
  const cadre = $("#apercu"); if (!cadre) return;
  const y = cadre.contentWindow?.scrollY || 0;
  cadre.onload = () => onglet === "valeurs" ? viserMarches() : cadre.contentWindow.scrollTo(0, y); // l'aperçu garde sa place quand un réglage change
  cadre.srcdoc = mailApercu(modele);
}

function majApercu() {
  lireForm();
  const s = modele.style, c = modele.contenu, f = $("#reglages"), milliers = n => (Math.round(n / 100) * 100).toLocaleString("fr-FR");
  $("#v-taille").textContent = `${s.taille} px`; $("#v-largeur").textContent = `${s.largeur} px`; $("#v-arrondis").textContent = `${s.arrondis} px`;
  const [bas, haut] = volume(c);
  $("#v-format").innerHTML = `<strong>${Math.round((bas + haut) / 2 / 220)} min</strong> de lecture, ${milliers(bas)} à ${milliers(haut)} mots`;
  $("#v-niveau").textContent = NIVEAUX_MAIL[c.niveau];
  $("#choix-reperes").hidden = !c.reperes;
  const plein = c.reperes_choix.length >= 9;
  $("#v-reperes").textContent = plein ? "C'est le maximum : neuf repères." : c.reperes_choix.length ? `${pluriel(c.reperes_choix.length, "repère choisi", "repères choisis")}, neuf au maximum.` : "Aucun coché : la rédaction choisit les plus utiles du jour.";
  f.querySelectorAll("[name=repere]").forEach(x => x.disabled = plein && !x.checked);
  f.querySelectorAll("#ordre li").forEach(li => li.classList.toggle("masquee", !li.querySelector("[name=rubrique]").checked));
  const sansMarches = c.masquees.includes("Les marchés en un coup d'œil");
  $("#v-valeurs").textContent = sansMarches ? "La rubrique marchés est décochée dans Contenu : ces valeurs n'apparaîtront pas dans le mail." : "Une ligne par valeur dans le mail, avec sa clôture et la raison du mouvement quand une source la donne.";
  f.querySelectorAll("[data-pret]").forEach(b => { const p = PRETS[b.dataset.pret][1]; b.setAttribute("aria-pressed", Object.keys(p).every(k => signature(p[k]) === signature(c[k]))); });
  f.querySelectorAll("[data-palette]").forEach(b => b.setAttribute("aria-pressed", PALETTES[b.dataset.palette].join() === [s.accent, s.lien, s.fond, s.carte].join()));
  const d = x => new Date(x + "T12:00:00").toLocaleDateString("fr-FR", {day: "numeric", month: "long"});
  $("#v-envois").textContent = !c.jours.length ? "Coche au moins un jour : sans jour coché, la newsletter arrive tous les jours."
    : `${c.jours.length === 7 ? "Tous les jours" : `${c.jours.length} jour${c.jours.length > 1 ? "s" : ""} par semaine`}, à ${c.heure.replace(/^0/, "").replace(":", " h ").replace(" h 00", " h")}.`
      + (c.pause_du && c.pause_au && c.pause_du <= c.pause_au ? ` Pause du ${d(c.pause_du)} au ${d(c.pause_au)}.` : "");
  if ((c.pause_du || c.pause_au) && !(c.pause_du && c.pause_au && c.pause_du <= c.pause_au))
    $("#v-envois").innerHTML += ' <span class="alerte">Pause incomplète : indique une date de début et une date de fin, dans cet ordre.</span>';
  [0, 1].forEach(i => $(`#v-mots${i}`).textContent = `${f.elements["mots" + i].value} mots`);
  const mesures = [["texte", contraste(texteMail(s), s.carte)], ["accent", contraste(s.lien, s.carte)],
    ["en-tête", s.entete === "plein" ? contraste(clair(s.accent) ? "#111113" : "#ffffff", s.accent) : contraste(clair(s.carte) ? s.accent : texteMail(s), s.carte)]];
  const faibles = mesures.filter(([, x]) => x < 4.5).map(([n]) => n);
  $("#lisibilite").innerHTML = faibles.length ? `<span class="alerte">Contraste trop faible (${faibles.join(", ")}) : difficile à lire.</span>` : "Ces couleurs sont bien lisibles.";
  $("#a-enregistrer").hidden = !modifie();
  if (modifie()) $("#etat-modele").textContent = "Modifications non enregistrées."; else if (/^Modif/.test($("#etat-modele").textContent)) afficherEtat();
  dessinerApercu();
}

function remplir() {
  const f = $("#reglages"), s = modele.style, c = modele.contenu;
  for (const k of ["accent", "lien", "fond", "carte", "taille", "largeur", "arrondis"]) f.elements[k].value = s[k];
  for (const [k, v] of [["titres", s.titres], ["entete", s.entete], ["marches", s.marches], ["densite", s.densite], ["police", s.police], ["format", c.format], ["niveau", c.niveau]])
    f.querySelector(`[name=${k}][value=${v}]`).checked = true;
  for (const k of ["essentiel", "bouton", "question", "reperes", "mots"]) f.elements[k].checked = c[k];
  f.elements.encadres.checked = s.encadres;
  $("#ordre").innerHTML = c.ordre.map(ligneOrdre).join("");
  f.querySelectorAll("#ordre li").forEach(li => li.querySelector("select").value = c.longueurs[li.dataset.r] || "");
  f.querySelectorAll("[name=rubrique]:not(:disabled)").forEach(x => x.checked = !c.masquees.includes(x.value));
  f.querySelectorAll("[name=repere]").forEach(x => x.checked = c.reperes_choix.includes(x.value));
  [0, 1].forEach(i => { const a = c.ajouts[i] || {titre: "", consigne: "", mots: 120};
    f.elements["titre" + i].value = a.titre; f.elements["consigne" + i].value = a.consigne; f.elements["mots" + i].value = a.mots; });
  f.elements.suivre.value = c.suivre.join(", "); f.elements.note.value = c.note;
  f.querySelectorAll("[name=jour]").forEach(x => x.checked = c.jours.includes(+x.value));
  f.querySelector(`[name=heure][value="${c.heure}"]`).checked = true; f.elements.pause_du.value = c.pause_du; f.elements.pause_au.value = c.pause_au;
  if (!f.elements.cle.value) f.elements.cle.value = cleSession;
  valeursMail = [...c.valeurs];
  majApercu();
}
// Remplace le modèle affiché, valeurs comprises
function appliquer(m) {
  modele = structuredClone(m); remplir();
  choixValeurs?.remplacer(modele.contenu.valeurs);
}

function afficherEtat(avant = "") {
  $("#etat-modele").textContent = avant + (modeleDate
    ? `En vigueur depuis le ${new Date(modeleDate).toLocaleString("fr-FR", {dateStyle: "long", timeStyle: "short"})}.` : "Modèle d'origine en vigueur.");
  if (!modeleDate) return;
  fetch("https://raw.githubusercontent.com/Matissepcd26/newsletter-patrimoine/main/config/modele.json", {cache: "no-store"}).then(r => r.json())
    .then(copie => { const e = $("#etat-modele"); if (e && !modifie()) e.textContent += copie.date === modeleDate ? " Repris par la routine." : " En attente de reprise par la routine (copie chaque heure)."; })
    .catch(() => {});
}

async function enregistrer(ev) {
  ev.preventDefault(); lireForm();
  const cle = $("#reglages").elements.cle.value.trim(), etat = $("#etat-modele");
  if (!cle) { etat.textContent = "Indique la clé d'accès pour enregistrer."; return void $("#reglages").elements.cle.focus(); }
  etat.textContent = "Enregistrement…";
  try {
    const r = await fetch(API_MODELE, {method: "POST", headers: {"content-type": "application/json"}, body: JSON.stringify({cle, modele})});
    const d = await r.json();
    if (!r.ok) return void (etat.textContent = d.erreur || "Enregistrement impossible.");
    cleSession = cle; modeleDate = d.date; modele = {style: d.style, contenu: d.contenu}; enregistre = signature(modele);
    remplir(); etat.textContent = "Enregistré. La routine le reprend dans l'heure, pour l'édition suivante.";
  } catch { etat.textContent = "Connexion impossible. Réessaie dans un instant."; }
}

function montrerOnglet(k) {
  onglet = k;
  document.querySelectorAll("[data-onglet]").forEach(b => { const oui = b.dataset.onglet === k; b.setAttribute("aria-selected", oui); b.tabIndex = oui ? 0 : -1; });
  ONGLETS.forEach(([x]) => $(`#p-${x}`).hidden = x !== k);
}
function montrerEcran(k) {
  largeurApercu = k;
  document.querySelectorAll("[data-ecran]").forEach(b => b.setAttribute("aria-pressed", b.dataset.ecran === k));
  $(".apercu-corps").classList.toggle("telephone", k === "telephone");
}

// L'aperçu montre la dernière édition, avec les cours des valeurs choisies ; à défaut, des exemples
async function chargerDerniere() {
  if (derniere || !entrees.length) return;
  try {
    const e = entrees[0], ed = await lireEdition(e.date);
    derniere = {sections: ed.sections, focus: e.focus, jour: new Date(e.date + "T12:00:00").toLocaleDateString("fr-FR", {weekday: "long", day: "numeric", month: "long", year: "numeric"}).replace(/^./, x => x.toUpperCase())};
    if ($("#apercu-source")) $("#apercu-source").textContent = "Aperçu avec la dernière édition";
  } catch {}
}
async function chargerLignes() {
  const ids = String(valeursMail);
  try {
    const r = await fetch(`${Cours.API}?plage=1j&ids=${ids}`), d = await r.json();
    if (!r.ok || ids !== String(valeursMail)) return; // la sélection a changé entre-temps
    const t = document.createElement("template"); t.innerHTML = derniere?.sections.find(s => s.titre.startsWith("Les marchés"))?.html || "";
    const ecrites = [...t.content.querySelectorAll("li")].map(li => li.innerHTML);
    lignesMarches = d.valeurs.map(v => ecrites.find(l => l.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").startsWith(v.nom.split(" 10 ans")[0])) || Cours.ligne(v));
    dessinerApercu();
  } catch {}
}

async function initModele() {
  const f = $("#reglages");
  let attente = null;
  montrerOnglet(onglet); montrerEcran(largeurApercu);
  f.addEventListener("input", majApercu);
  f.addEventListener("submit", enregistrer);
  $(".onglets").addEventListener("keydown", ev => {
    const s = {ArrowRight: 1, ArrowLeft: ONGLETS.length - 1}[ev.key]; if (!s) return;
    ev.preventDefault(); montrerOnglet(ONGLETS[(ONGLETS.findIndex(([k]) => k === onglet) + s) % ONGLETS.length][0]); $(`#o-${onglet}`).focus();
  });
  Valeurs.glisser($("#ordre"), majApercu);
  $("#atelier").addEventListener("click", ev => {
    const de = s => ev.target.closest(s), p = de("[data-palette]"), pret = de("[data-pret]");
    if (de("[data-onglet]")) { montrerOnglet(de("[data-onglet]").dataset.onglet); if (onglet === "valeurs") viserMarches(); }
    if (de("[data-ecran]")) montrerEcran(de("[data-ecran]").dataset.ecran);
    if (p) { [modele.style.accent, modele.style.lien, modele.style.fond, modele.style.carte] = PALETTES[p.dataset.palette]; remplir(); }
    if (pret) { Object.assign(modele.contenu, structuredClone(PRETS[pret.dataset.pret][1])); remplir(); }
    if (de("#ordre") && Valeurs.deplacer(ev)) majApercu();
    if (de("[data-accueil]")) choixValeurs?.remplacer(Valeurs.lire());
    if (de("[data-valeurs-origine]")) choixValeurs?.remplacer(null);
    if (de("#annuler")) appliquer(JSON.parse(enregistre));
    if (de("#origine")) appliquer(ORIGINE);
  });
  if (!modifie()) { // un brouillon non enregistré survit à un détour par une autre page
    try {
      const d = await (await fetch(API_MODELE, {cache: "no-store"})).json();
      modele = {style: {...ORIGINE.style, ...d.style}, contenu: {...ORIGINE.contenu, ...d.contenu}}; modeleDate = d.date;
    } catch { modele = structuredClone(ORIGINE); }
    enregistre = signature(modele);
  }
  if (!f.isConnected) return;
  remplir(); if (!modifie()) afficherEtat();
  $("[data-accueil]").hidden = !Valeurs.lire();
  Valeurs.selecteur($("#valeurs-mail"), modele.contenu.valeurs, v => {
    valeursMail = v; majApercu();
    clearTimeout(attente); attente = setTimeout(chargerLignes, 350);
  }).then(s => choixValeurs = s);
  await chargerDerniere();
  dessinerApercu(); chargerLignes();
}
