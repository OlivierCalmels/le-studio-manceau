"""Télécharge dans notices/ les PDF listés dans data/notices.json (champ "fichier").

Lancé par GitHub Actions. Un fichier déjà présent n'est pas retéléchargé,
sauf avec --tout. Le résultat est écrit dans data/notices-archive.json,
que le site lit pour proposer la copie archivée.
"""
import json
import pathlib
import re
import sys
import urllib.request
from datetime import date
from urllib.parse import urljoin

RACINE = pathlib.Path(__file__).resolve().parent.parent
DONNEES = RACINE / "data" / "notices.json"
ARCHIVE = RACINE / "data" / "notices-archive.json"
UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36"


def telecharger(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Language": "fr-FR,fr;q=0.9"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read()


def trouver_pdf(page_url, motif):
    html = telecharger(page_url).decode("utf-8", "replace")
    liens = re.findall(r'https?://[^"\'\s<>]+?\.pdf|/[^"\'\s<>]+?\.pdf', html)
    for lien in liens:
        if motif in lien:
            return urljoin(page_url, lien)
    raise RuntimeError(f"aucun PDF contenant « {motif} » sur {page_url}")


def main():
    tout = "--tout" in sys.argv
    donnees = json.loads(DONNEES.read_text(encoding="utf-8"))
    archive = json.loads(ARCHIVE.read_text(encoding="utf-8")) if ARCHIVE.exists() else {}
    erreurs = []
    for notice in donnees["notices"]:
        for lien in notice["liens"]:
            fichier = lien.get("fichier")
            if not fichier:
                continue
            cible = RACINE / fichier
            if cible.exists() and not tout and fichier in archive:
                continue
            try:
                url = lien["url"]
                if lien.get("chercherPdf"):
                    url = trouver_pdf(url, lien["chercherPdf"])
                contenu = telecharger(url)
                if not contenu.startswith(b"%PDF"):
                    raise RuntimeError("le fichier reçu n'est pas un PDF")
                cible.parent.mkdir(parents=True, exist_ok=True)
                cible.write_bytes(contenu)
                archive[fichier] = {"source": url, "le": date.today().isoformat(), "octets": len(contenu)}
                print(f"OK   {fichier} ({len(contenu) // 1024} Ko)")
            except Exception as e:  # on continue avec les autres notices
                erreurs.append(f"{fichier} : {e}")
                print(f"ÉCHEC {fichier} : {e}")
    ARCHIVE.write_text(json.dumps(archive, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    if erreurs:
        print("\nNotices non archivées :\n- " + "\n- ".join(erreurs))


if __name__ == "__main__":
    main()
