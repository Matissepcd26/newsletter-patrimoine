"""Relevé du matin, avant toute recherche : ce que les institutions et la presse patrimoniale ont publié dans la fenêtre,
et les derniers repères officiels. Aucune clé, seulement des domaines déjà autorisés (routine/domaines-autorises.txt).

python3 routine/sources.py        -> REPERE=… (série, dernière valeur, valeur précédente) puis ACTU=… (source, date, titre, lien)
python3 routine/sources.py test   -> contrôle de la lecture des flux, sans réseau
"""
import csv
import html
import io
import re
import sys
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from zoneinfo import ZoneInfo

from outils import recul

PARIS = ZoneInfo("Europe/Paris")
FLUX = [("BCE", "https://www.ecb.europa.eu/rss/press.html"),
        ("Fed, communiqués", "https://www.federalreserve.gov/feeds/press_all.xml"),
        ("Fed, discours", "https://www.federalreserve.gov/feeds/speeches.xml"),
        ("INSEE", "https://www.insee.fr/fr/flux/1"),
        ("BOFiP", "https://bofip.impots.gouv.fr/rss.xml"),
        ("Sénat", "https://www.senat.fr/rss/presse.xml"),
        ("Assemblée nationale", "https://www2.assemblee-nationale.fr/feeds/detail/documents-parlementaires"),
        ("BRI, discours de banquiers centraux", "https://www.bis.org/doclist/cbspeeches.rss"),
        ("MoneyVox", "https://www.moneyvox.fr/actu/rss.php"),
        ("Le Monde Argent", "https://www.lemonde.fr/argent/rss_full.xml"),
        ("Le Monde Économie", "https://www.lemonde.fr/economie/rss_full.xml"),
        ("CNBC", "https://www.cnbc.com/id/20910258/device/rss/rss.html")]
MAX = 15  # titres par source, les plus récents
BCE = [("Taux de dépôt de la BCE (%)", "FM/D.U2.EUR.4F.KR.DFR.LEV"), ("Inflation zone euro, sur un an (%)", "HICP/M.U2.N.000000.4D0.ANR"),
       ("€STR, taux au jour le jour (%)", "EST/B.EU000A2X2A25.WT")]
INSEE = [("Taux de chômage, France (%)", "001688527"), ("Indice de référence des loyers (IRL)", "001515333"),
         ("Prix des logements anciens, France (indice, base 100 en 2015)", "010567059")]


def lire(url):
    requete = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    return urllib.request.urlopen(requete, timeout=25).read().decode("utf-8", "replace")


def quand(s):
    """Date d'un flux : RSS (Thu, 24 Dec 2026 08:00:00 +0100) ou ISO ; None si elle est illisible."""
    try:
        d = parsedate_to_datetime(s)
    except (TypeError, ValueError):
        try:
            d = datetime.fromisoformat(s.replace("Z", "+00:00"))
        except ValueError:
            return None
    return d if d.tzinfo else d.replace(tzinfo=timezone.utc)


def articles(xml, debut):
    """(date, titre, lien) des entrées publiées depuis debut, la plus récente d'abord."""
    res = []
    for bloc in re.findall(r"<(?:item|entry)[ >].*?</(?:item|entry)>", xml, re.S):
        champ = lambda n: next((" ".join(html.unescape(re.sub(r"<!\[CDATA\[|\]\]>|<[^>]+>", "", m)).split())
                                for m in re.findall(rf"<(?:{n})(?:\s[^>]*)?>(.*?)</(?:{n})>", bloc, re.S)), "")
        d = quand(champ("pubDate|dc:date|published|updated"))
        lien = champ("link") or next(iter(re.findall(r'<link[^>]*href="([^"]+)"', bloc)), "")
        if d and d >= debut and champ("title"):
            res.append((d, champ("title"), lien))
    return sorted(res, key=lambda a: a[0], reverse=True)


def flux(source, debut):
    nom, url = source
    try:
        xml = lire(url)
        trouves = articles(xml, debut)
        lignes = [f"ACTU={nom} | {d.astimezone(PARIS):%Y-%m-%d %H:%M} | {t} | {l}" for d, t, l in trouves[:MAX]]
        if len(trouves) > MAX:
            lignes.append(f"ACTU_RESTE={nom} | {len(trouves) - MAX} titre(s) plus ancien(s) non affiché(s)")
        return lignes or [f"ACTU_AUCUNE={nom} | rien dans la fenêtre"]
    except Exception as e:
        return [f"SOURCE_INDISPONIBLE={nom} | {type(e).__name__} : {e}"]


def bce(nom, serie):
    url = f"https://data-api.ecb.europa.eu/service/data/{serie}?lastNObservations=2&format=csvdata"
    avant, dernier = list(csv.DictReader(io.StringIO(lire(url))))[-2:]
    return f"REPERE={nom} | {dernier['OBS_VALUE']} ({dernier['TIME_PERIOD']}) | précédent {avant['OBS_VALUE']} ({avant['TIME_PERIOD']}) | BCE | {url}"


def insee(nom, serie):
    xml = lire(f"https://bdm.insee.fr/series/sdmx/data/SERIES_BDM/{serie}?lastNObservations=2")
    (p, v), (p0, v0) = sorted(re.findall(r'TIME_PERIOD="(.*?)" OBS_VALUE="(.*?)"', xml), reverse=True)
    return f"REPERE={nom} | {v} ({p}) | précédent {v0} ({p0}) | INSEE | https://www.insee.fr/fr/statistiques/serie/{serie}"


def repere(args):
    f, nom, serie = args
    try:
        return f(nom, serie)
    except Exception as e:
        return f"REPERE_INDISPONIBLE={nom} | {type(e).__name__} : cherche-le sur le site de l'institution"


def test():
    debut = datetime(2026, 12, 24, tzinfo=PARIS)
    rss = ("<item><title><![CDATA[Taux &amp; prix]]></title><link>https://a.fr/1</link><pubDate>Thu, 24 Dec 2026 08:00:00 +0100</pubDate></item>"
           "<item><title>Vieux</title><link>https://a.fr/2</link><pubDate>Tue, 22 Dec 2026 08:00:00 +0100</pubDate></item>"
           '<item rdf:about="x"><title>ISO</title><link>https://a.fr/3</link><dc:date>2026-12-25T07:00:00Z</dc:date></item>'
           "<item><title>Sans date</title><link>https://a.fr/4</link></item>")
    assert [(t, l) for _, t, l in articles(rss, debut)] == [("ISO", "https://a.fr/3"), ("Taux & prix", "https://a.fr/1")]
    assert quand("n'importe quoi") is None and quand("2026-12-25").tzinfo
    print("sources : ok")


if __name__ == "__main__":
    if sys.argv[1:] == ["test"]:
        test()
        sys.exit()
    maintenant = datetime.now(PARIS)
    debut = (maintenant - timedelta(days=recul(maintenant))).replace(hour=0, minute=0, second=0, microsecond=0)
    with ThreadPoolExecutor(2) as peu, ThreadPoolExecutor(6) as p:  # l'API de la BCE refuse les rafales
        reperes = peu.map(repere, [(bce, *x) for x in BCE] + [(insee, *x) for x in INSEE])
        actus = p.map(lambda s: flux(s, debut), FLUX)
        print("\n".join([*reperes, *(l for groupe in actus for l in groupe)]))
