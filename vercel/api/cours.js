// Le Coffre : cours des valeurs choisies et leur courbe. GET ?plage=1j|1m|1a&ids=cac,or (dix valeurs par défaut) ; GET ?catalogue=1 : la liste proposée.
// Même sources que routine/marches.py (Yahoo Finance, CNBC), relayées ici parce qu'elles refusent les appels directs d'un navigateur.
import CATALOGUE from "../valeurs.json" with {type: "json"}; // import standard : Vercel n'embarque pas un fichier lu autrement
export { CATALOGUE }; // liste unique, lue aussi par api/modele.js et la routine
export const DEFAUT = ["cac", "sp500", "nasdaq", "stoxx", "eurusd", "oat", "bund", "or", "brent", "btc"];
export const MIN = 4, MAX = 12;
// Seules les valeurs du catalogue passent, sans doublon ; moins de min ou plus de MAX : la sélection par défaut
export function choisir(ids, min = MIN) {
  const v = [...new Set(Array.isArray(ids) ? ids : [])].filter(id => CATALOGUE.some(x => x.id === id));
  return v.length >= min && v.length <= MAX ? v : DEFAUT;
}
const PLAGES = {"1j": ["5d", "5m", "1D"], "1m": ["1mo", "1d", "1M"], "1a": ["1y", "1d", "1Y"]};
// Contrats à terme, même règle que marches.py : l'échéance la plus échangée pour l'or, la plus proche encore cotée pour le Brent.
// Les symboles continus de Yahoo (GC=F, BZ=F) sautent d'un contrat à l'autre et faussent la variation.
const CONTRATS = {SI: {place: "CMX", cote: m => [3, 5, 7, 9, 12].includes(m), actif: true}, GC: {place: "CMX", cote: m => m % 2 === 0, actif: true}, BZ: {place: "NYM", cote: () => true, actif: false}};
const DUREES = {"1m": 31 * 864e5, "1a": 366 * 864e5};
const OUVERT = 30 * 60e3; // un cours de moins de 30 minutes : la séance est en cours (certains indices ont 15 minutes de retard)

async function lire(url) {
  const r = await fetch(url, {headers: {"User-Agent": "Mozilla/5.0"}, signal: AbortSignal.timeout(7000)});
  if (!r.ok) throw new Error(`${r.status} ${new URL(url).host}`);
  return r.json();
}
const jourDe = (ms, fuseau) => new Date(ms).toLocaleDateString("en-CA", {timeZone: fuseau});

// Garde au plus 150 points, le dernier compris
export function alleger(points, max = 150) {
  const pas = Math.ceil(points.length / max);
  return points.filter((_, i) => (points.length - 1 - i) % pas === 0);
}

// La dernière séance et sa référence, la clôture de la séance précédente. Si elle a moins de 8 points, on montre aussi la veille
export function seance(points, clotures, heure, fuseau) {
  const jour = jourDe(heure, fuseau), avant = points.filter(([t]) => jourDe(t, fuseau) < jour), du = points.filter(([t]) => jourDe(t, fuseau) === jour);
  const veille = avant.length ? jourDe(avant.at(-1)[0], fuseau) : "";
  return {points: du.length < 8 ? [...avant.filter(([t]) => jourDe(t, fuseau) === veille), ...du] : du, reference: clotures.filter(([t]) => jourDe(t, fuseau) < jour).at(-1)?.[1]};
}

async function graphe(symbole, range, interval) {
  const r = (await lire(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbole)}?range=${range}&interval=${interval}`)).chart.result[0];
  const {close, volume} = r.indicators.quote[0];
  return {meta: r.meta, volume: Math.max(0, ...(volume || []).slice(-3)), points: (r.timestamp || []).map((t, i) => [t * 1000, close[i]]).filter(p => p[1] != null)};
}

async function contrat(racine) {
  const {place, cote, actif} = CONTRATS[racine], auj = new Date();
  const mois = [0, 1, 2, 3].map(i => new Date(Date.UTC(auj.getUTCFullYear(), auj.getUTCMonth() + i, 1))).filter(d => cote(d.getUTCMonth() + 1));
  const lus = await Promise.allSettled(mois.map(async d => {
    const symbole = `${racine}${"FGHJKMNQUVXZ"[d.getUTCMonth()]}${String(d.getUTCFullYear()).slice(2)}.${place}`, g = await graphe(symbole, "15d", "1d");
    return {symbole, volume: g.volume, dernier: g.points.at(-1)[0], echeance: d.toLocaleDateString("fr-FR", {month: "short", year: "numeric", timeZone: "UTC"})};
  }));
  const cotes = lus.filter(r => r.status === "fulfilled" && r.value.dernier > Date.now() - 5 * 864e5).map(r => r.value);
  if (!cotes.length) throw new Error(`aucune échéance ${racine}`);
  return actif ? cotes.reduce((a, b) => b.volume > a.volume ? b : a) : cotes[0];
}

async function yahoo(symbole, plage) {
  const c = CONTRATS[symbole] ? await contrat(symbole) : {symbole}, [range, interval] = PLAGES[plage];
  const [g, jours] = await Promise.all([graphe(c.symbole, range, interval), plage === "1j" ? graphe(c.symbole, "1mo", "1d") : null]);
  const prix = g.meta.regularMarketPrice, heure = g.meta.regularMarketTime * 1000;
  // Change : la « clôture » quotidienne de Yahoo est un cours d'ouverture, on prend le dernier cours de la veille
  const s = jours ? seance(g.points, /^EUR.*=X$/.test(symbole) ? g.points : jours.points, heure, g.meta.exchangeTimezoneName) : {points: g.points, reference: g.points[0]?.[1]};
  return {prix, heure, echeance: c.echeance, ...s};
}

async function cnbc(symbole, plage) {
  const [q, g] = await Promise.all([
    lire(`https://quote.cnbc.com/quote-html-webservice/restQuote/symbolType/symbol?symbols=${symbole}&requestMethod=itv&noform=1&partnerId=2&fund=1&exthrs=1&output=json`),
    lire(`https://ts-api.cnbc.com/harmony/app/charts/${PLAGES[plage][2]}.json?symbol=${symbole}`)]);
  const c = q.FormattedQuoteResult.FormattedQuote[0], heure = Date.parse(c.last_time.replace(/([+-]\d\d)(\d\d)$/, "$1:$2"));
  const points = g.barData.priceBars.map(b => [+b.tradeTimeinMills, parseFloat(b.close)]);
  if (plage !== "1j") { // CNBC renvoie plus long que demandé
    const p = points.filter(([t]) => t >= heure - DUREES[plage]);
    return {prix: parseFloat(c.last), heure, points: p, reference: p[0]?.[1]};
  }
  return {prix: parseFloat(c.last), heure, points: seance(points, [], heure, "Europe/Paris").points, reference: parseFloat(c.previous_day_closing)};
}

export default async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).json({erreur: "Méthode non permise."});
  if (req.query.catalogue) {
    res.setHeader("Cache-Control", "public, max-age=0, s-maxage=3600");
    return res.status(200).json({defaut: DEFAUT, min: MIN, max: MAX, valeurs: CATALOGUE.map(({id, nom, groupe}) => ({id, nom, groupe}))});
  }
  const plage = req.query.plage || "1j";
  if (!Object.hasOwn(PLAGES, plage)) return res.status(400).json({erreur: "Plage inconnue : 1j, 1m ou 1a."});
  const actifs = choisir(String(req.query.ids || "").split(","), 1).map(id => CATALOGUE.find(v => v.id === id));
  const lus = await Promise.allSettled(actifs.map(v => (v.source === "cnbc" ? cnbc : yahoo)(v.symbole, plage)));
  const valeurs = actifs.flatMap(({id, nom, unite, groupe, def}, i) => {
    const v = lus[i].value;
    if (lus[i].status === "rejected") console.error(`cours ${id} : ${lus[i].reason?.message}`);
    // Une valeur sans cours, sans heure ou sans référence est retirée : jamais de variation inventée
    if (!v || ![v.prix, v.heure, v.reference].every(Number.isFinite) || !v.reference) return [];
    return [{id, nom, unite, def, decimales: groupe === "Devises" && unite !== "¥" ? 4 : 2, echeance: v.echeance, prix: v.prix, reference: v.reference, heure: v.heure, ouvert: Date.now() - v.heure < OUVERT,
      points: alleger([...v.points.filter(p => p[0] < v.heure), [v.heure, v.prix]])}];
  });
  if (!valeurs.length) { res.setHeader("Cache-Control", "no-store"); return res.status(502).json({erreur: "Cours indisponibles."}); }
  res.setHeader("Cache-Control", `public, max-age=0, s-maxage=${plage === "1j" ? 60 : 900}, stale-while-revalidate=300`);
  return res.status(200).json({plage, valeurs});
}
