"""Dernières clôtures des valeurs choisies par Mathéo (vercel/valeurs.json), depuis Yahoo Finance (indices, actions, matières
premières, cryptomonnaies), CNBC (taux à 10 ans) et la BCE (devises). Pour l'or, l'argent et le Brent, le contrat suivi est celui
que cite la presse, comparé à lui-même. Une séance encore ouverte est ignorée : on garde la dernière close.

python3 routine/marches.py        -> une ligne par valeur choisie : valeur ; clôture ; variation ; date de clôture ; source
python3 routine/marches.py tout   -> tout le catalogue, pour vérifier les sources
"""
import csv
import io
import json
import sys
import time
import urllib.request
from datetime import datetime, time as heure, timedelta, timezone
from zoneinfo import ZoneInfo

from outils import CATALOGUE, charger_modele

# Futures : racine Yahoo, place, mois d'échéance cotés, unité, règle de la presse (or : échéance la plus
# active ; Brent : échéance la plus proche encore cotée).
CONTRATS = {"GC": ("CMX", (2, 4, 6, 8, 10, 12), "active", (13, 30)), "SI": ("CMX", (3, 5, 7, 9, 12), "active", (13, 25)),
            "BZ": ("NYM", range(1, 13), "proche", (14, 30))}  # heure de règlement à New York
CODES = "FGHJKMNQUVXZ"
MOIS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."]


def fr(x, decimales=2, signe=False):
    if round(x, decimales) == 0:
        x, signe = 0.0, False  # jamais « -0,00 »
    s = f"{x:+,.{decimales}f}" if signe else f"{x:,.{decimales}f}"
    return s.replace(",", " ").replace(".", ",")


def lire(url):
    requete = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    return json.load(urllib.request.urlopen(requete, timeout=20))


def graphe(symbole):
    return lire(f"https://query1.finance.yahoo.com/v8/finance/chart/{symbole}?range=15d&interval=1d")["chart"]["result"][0]


def contrat_actif(racine, place, mois_cotes, regle):
    """Échéance suivie par la presse, comparée à elle-même (pas de saut de contrat)."""
    maintenant, candidats = datetime.now(timezone.utc), []
    for i in range(4):
        mois, annee = (maintenant.month - 1 + i) % 12 + 1, maintenant.year + (maintenant.month - 1 + i) // 12
        if mois in mois_cotes:
            symbole = f"{racine}{CODES[mois - 1]}{annee % 100:02d}.{place}"
            try:
                g = graphe(symbole)
                if g["timestamp"][-1] < time.time() - 5 * 86400:
                    continue  # échéance expirée
                volume = max(v or 0 for v in g["indicators"]["quote"][0]["volume"][-3:])
                candidats.append((volume if regle == "active" else -i, symbole, f"{MOIS[mois - 1]} {annee}"))
            except Exception:
                pass
    return max(candidats)[1:]


def seance_close(r, t, reglement_ny):
    """Vrai si la barre datée t est une séance terminée. Futures : terminée dès le règlement (heure de New York)."""
    if reglement_ny is not None:
        ny = ZoneInfo("America/New_York")
        return datetime.now(ny) >= datetime.combine(datetime.fromtimestamp(t, ny).date(), heure(reglement_ny), ny)
    periode = r["meta"]["currentTradingPeriod"]["regular"]
    return not (periode["start"] <= t and time.time() < periode["end"])


def yahoo(nom, symbole, unite, reglement_ny=None):
    r = graphe(symbole)
    barres = [(t, c) for t, c in zip(r["timestamp"], r["indicators"]["quote"][0]["close"]) if c is not None]
    if not seance_close(r, barres[-1][0], reglement_ny):
        barres = barres[:-1]  # séance encore ouverte
    rt, rp = r["meta"].get("regularMarketTime"), r["meta"].get("regularMarketPrice")
    if (reglement_ny is None and rt and rp and seance_close(r, rt, None)
            and datetime.fromtimestamp(rt, timezone.utc).date() > datetime.fromtimestamp(barres[-1][0], timezone.utc).date()):
        barres.append((rt, rp))  # Yahoo publie parfois la barre du jour en retard : dernier cours de la séance close
    (_, veille), (t, cloture) = barres[-2], barres[-1]
    periode = "la séance"
    if datetime.now(ZoneInfo("Europe/Paris")).weekday() >= 5:  # le week-end : variation sur la semaine
        veille, periode = next(c for tt, c in reversed(barres) if tt <= t - 6.5 * 86400), "la semaine"
    date = datetime.fromtimestamp(t, ZoneInfo("America/New_York") if reglement_ny else timezone.utc).strftime("%d/%m/%Y")
    decimales = 2
    return (f"{nom} ; {fr(cloture, decimales)} {unite} ; {fr(100 * (cloture / veille - 1), 2, True)} % sur {periode} ; clôture du {date} ; "
            f"https://finance.yahoo.com/quote/{symbole.replace('^', '%5E')}/history")


def reglement(nom, symbole, unite, h, mi):
    """Futures : cours à l'heure du règlement (dernière barre de 5 min avant), jamais la séance de nuit qui suit."""
    r = lire(f"https://query1.finance.yahoo.com/v8/finance/chart/{symbole}?range=12d&interval=5m")["chart"]["result"][0]
    ny, maintenant, jours = ZoneInfo("America/New_York"), datetime.now(ZoneInfo("America/New_York")), {}
    for t, c in zip(r["timestamp"], r["indicators"]["quote"][0]["close"]):
        d = datetime.fromtimestamp(t, ny)
        if c is not None and d.time() < heure(h, mi) and maintenant >= datetime.combine(d.date(), heure(h, mi), ny):
            jours[d.date()] = c
    (veille_j, veille), (jour, prix) = sorted(jours.items())[-2:]
    periode = "la séance"
    if datetime.now(ZoneInfo("Europe/Paris")).weekday() >= 5:  # le week-end : variation sur la semaine
        veille, periode = next(c for j, c in sorted(jours.items(), reverse=True) if (jour - j).days >= 7), "la semaine"
    return (f"{nom} ; {fr(prix)} {unite} ; {fr(100 * (prix / veille - 1), 2, True)} % sur {periode} ; "
            f"cours du {jour:%d/%m/%Y} à {h} h {mi:02d} heure de New York (règlement) ; https://finance.yahoo.com/quote/{symbole}/history")


def crypto(nom, symbole):
    """Cryptomonnaie : clôture de la veille à 24 h UTC, lue sur les barres horaires (la barre quotidienne arrive parfois en retard)."""
    r = lire(f"https://query1.finance.yahoo.com/v8/finance/chart/{symbole}?range=10d&interval=1h")["chart"]["result"][0]
    prix = sorted((datetime.fromtimestamp(t, timezone.utc), c) for t, c in zip(r["timestamp"], r["indicators"]["quote"][0]["close"]) if c is not None)
    minuit = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
    avant = lambda t: next(c for h, c in reversed(prix) if h < t)  # la barre commencée juste avant t se clôt à t
    semaine = datetime.now(ZoneInfo("Europe/Paris")).weekday() >= 5
    cloture, ref = avant(minuit), avant(minuit - timedelta(days=7 if semaine else 1))
    return (f"{nom} ; {fr(cloture)} $ ; {fr(100 * (cloture / ref - 1), 2, True)} % sur {'la semaine' if semaine else 'la séance'} ; "
            f"clôture du {minuit - timedelta(days=1):%d/%m/%Y} à 24 h UTC ; https://finance.yahoo.com/quote/{symbole}/history")


def bce(nom, devise):
    """Devise contre euro : taux de référence officiel de la BCE (la « clôture » quotidienne de Yahoo est un cours d'ouverture)."""
    requete = urllib.request.Request(f"https://data-api.ecb.europa.eu/service/data/EXR/D.{devise}.EUR.SP00.A"
                                     "?lastNObservations=6&format=csvdata", headers={"User-Agent": "Mozilla/5.0"})
    try:
        brut = urllib.request.urlopen(requete, timeout=10).read()
    except OSError:  # la BCE laisse parfois une requête sans réponse : un second essai suffit le plus souvent
        time.sleep(2)
        brut = urllib.request.urlopen(requete, timeout=20).read()
    lignes = list(csv.DictReader(io.StringIO(brut.decode())))
    semaine = datetime.now(ZoneInfo("Europe/Paris")).weekday() >= 5
    reference, dernier = lignes[0 if semaine else -2], lignes[-1]
    v, r = float(dernier["OBS_VALUE"]), float(reference["OBS_VALUE"])
    date = datetime.strptime(dernier["TIME_PERIOD"], "%Y-%m-%d").strftime("%d/%m/%Y")
    return (f"{nom} (taux de référence BCE) ; {fr(v, 2 if devise == 'JPY' else 4)} ; {fr(100 * (v / r - 1), 2, True)} % sur "
            f"{'la semaine' if semaine else 'la séance'} ; taux du {date} ; "
            f"https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/eurofxref-graph-{devise.lower()}.fr.html")


def cnbc(nom, symbole):
    q = lire("https://quote.cnbc.com/quote-html-webservice/restQuote/symbolType/symbol?symbols="
             f"{symbole}&requestMethod=itv&noform=1&partnerId=2&fund=1&exthrs=1&output=json")
    q = q["FormattedQuoteResult"]["FormattedQuote"][0]
    dernier, veille = float(q["last"].rstrip("%")), float(q["previous_day_closing"].rstrip("%"))
    return (f"{nom} ; {fr(dernier, 3)} % ; {fr(100 * (dernier - veille), 1, True)} pb ; dernier cours {q['last_time'][:16]} ; "
            f"https://www.cnbc.com/quotes/{symbole}")


def contrat(nom, racine, unite):
    place, mois_cotes, regle, (h, mi) = CONTRATS[racine]
    symbole, echeance = contrat_actif(racine, place, mois_cotes, regle)
    try:
        return reglement(f"{nom} (contrat {echeance})", symbole, unite, h, mi)
    except Exception:
        return yahoo(f"{nom} (contrat {echeance})", symbole, unite, reglement_ny=15)


def ligne(v):
    nom, symbole, unite = v["nom"], v["symbole"], v["unite"]
    try:
        return {"yahoo": lambda: yahoo(nom, symbole.replace("^", "%5E"), unite), "contrat": lambda: contrat(nom, symbole, unite),
                "crypto": lambda: crypto(nom, symbole), "change": lambda: bce(nom, symbole[3:6]), "cnbc": lambda: cnbc(nom, symbole)}[v["source"]]()
    except Exception as e:
        return f"{nom} ; non disponible ({type(e).__name__})"


if __name__ == "__main__":
    ids = [v["id"] for v in CATALOGUE] if sys.argv[1:] == ["tout"] else charger_modele()["contenu"]["valeurs"]
    for i in ids:
        print(ligne(next(v for v in CATALOGUE if v["id"] == i)))
