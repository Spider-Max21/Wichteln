"""End-to-End-Test im echten Browser (Chromium, iPhone-Größe).
Ablauf: Admin lost aus -> data.json wird "veröffentlicht" -> jeder Teilnehmer meldet sich an.
Ausführen: python3 tests/e2e.py   (benötigt: pip install playwright && playwright install chromium)
"""
import json, os, shutil, subprocess, sys, tempfile, time
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS = os.environ.get("SHOTS", os.path.join(tempfile.gettempdir(), "wichteln-shots"))
NAMES = ["Max", "Anna", "Ben", "Clara", "Jürgen", "Lisa M.", "Lisa K."]

site = tempfile.mkdtemp()
shutil.copytree(ROOT, site, dirs_exist_ok=True, ignore=shutil.ignore_patterns(".git", "tests", "data.json"))
os.makedirs(SHOTS, exist_ok=True)
srv = subprocess.Popen([sys.executable, "-m", "http.server", "8799"], cwd=site,
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
BASE = "http://localhost:8799/"
errors = []

def check(cond, msg):
    print(("  ok   " if cond else "  FAIL ") + msg)
    if not cond: errors.append(msg)

try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        iphone = p.devices["iPhone 13"]
        admin = b.new_context(**iphone)
        pg = admin.new_page()
        pg.on("pageerror", lambda e: errors.append(f"JS-Fehler: {e}"))

        print("Teilnehmer-Seite vor der Auslosung")
        pg.goto(BASE); pg.wait_for_selector("#not-ready:not(.hidden)")
        check(True, "zeigt 'noch nicht ausgelost'")
        pg.screenshot(path=f"{SHOTS}/1-vorher.png")

        print("Admin: Validierung")
        pg.goto(BASE + "admin.html"); pg.wait_for_selector("#setup:not(.hidden)")
        pg.fill("#names", "Anna\nanna")
        pg.click("#draw-btn")
        check(pg.is_visible("#setup-error"), "Fehler bei zu wenigen/doppelten Namen")

        print("Admin: Auslosung")
        pg.fill("#names", "\n".join(NAMES) + "\n")
        check(pg.inner_text("#count") == str(len(NAMES)), "Zähler stimmt")
        pg.screenshot(path=f"{SHOTS}/2-admin-namen.png")
        pg.click("#draw-btn"); pg.click("#confirm-yes")
        pg.wait_for_selector("#pending:not(.hidden)", timeout=60000)
        pg.screenshot(path=f"{SHOTS}/3-admin-speichern.png")
        local = json.loads(pg.evaluate("localStorage.getItem('wichteln.admin')"))
        href = pg.get_attribute("#gh-link", "href")
        check(href.startswith("https://github.com/Spider-Max21/Wichteln/new/main?filename=data.json&value="), "GitHub-Speicherlink korrekt")
        check(len(href) < 8000, f"Link-Länge ok ({len(href)})")
        page_text = pg.inner_text("body")
        check(not any(c["code"] in page_text for c in local["codes"]), "Codes vor dem Speichern nicht angezeigt")

        # Reload: ausstehende Auslosung bleibt erhalten (kein Neu-Auslosen)
        pg.reload(); pg.wait_for_selector("#pending:not(.hidden)")
        check(json.loads(pg.evaluate("localStorage.getItem('wichteln.admin')"))["id"] == local["id"], "Ausstehende Auslosung bleibt nach Reload gleich")

        # "Commit" simulieren: data.json aus dem Link veröffentlichen
        from urllib.parse import urlparse, parse_qs
        content = parse_qs(urlparse(href).query)["value"][0]
        data = json.loads(content)
        open(os.path.join(site, "data.json"), "w").write(content)
        raw = content
        check(not any(n in raw for n in NAMES), "data.json enthält keine Klarnamen")
        pg.click("#check-btn"); pg.wait_for_selector("#done:not(.hidden)")
        items = pg.locator("#code-list li")
        check(items.count() == len(NAMES), "alle Codes werden angezeigt")
        wa = pg.get_attribute("#code-list li >> nth=0 >> a", "href")
        check(wa.startswith("https://wa.me/?text="), "WhatsApp-Link vorhanden")
        pg.screenshot(path=f"{SHOTS}/4-admin-codes.png", full_page=True)

        print("Admin: erneutes Auslosen gesperrt")
        other = b.new_context(**iphone).new_page()
        other.goto(BASE + "admin.html"); other.wait_for_selector("#done:not(.hidden)")
        check(other.is_hidden("#setup") and other.is_visible("#no-codes"), "fremdes Gerät: keine Auslosung, keine Codes")

        print("Teilnehmer: Anmeldung")
        codes = {c["name"]: c["code"] for c in local["codes"]}
        results = {}
        for i, name in enumerate(NAMES):
            ctx = b.new_context(**iphone); tp = ctx.new_page()
            tp.on("pageerror", lambda e: errors.append(f"JS-Fehler: {e}"))
            tp.goto(BASE); tp.wait_for_selector("#login:not(.hidden)")
            if i == 0:
                tp.fill("#name", name); tp.fill("#code", "AAAA-AAAA"); tp.click("#login-btn")
                tp.wait_for_selector("#login-error:not(.hidden)")
                check(True, "falscher Code wird abgelehnt")
                other_code = codes[NAMES[1]]
                tp.fill("#code", other_code); tp.click("#login-btn")
                tp.wait_for_function("document.querySelector('#login-btn').disabled===false")
                check(tp.is_visible("#login-error") and tp.is_hidden("#result"), "Code einer anderen Person wird abgelehnt")
                tp.screenshot(path=f"{SHOTS}/5-falscher-code.png")
            # Eingabe mit anderer Schreibweise
            tp.fill("#name", name.upper() if i % 2 else name)
            tp.fill("#code", codes[name].replace("-", "").lower())
            tp.click("#login-btn"); tp.wait_for_selector("#result:not(.hidden)", timeout=20000)
            results[name] = tp.inner_text("#partner")
            if i == 0:
                tp.wait_for_timeout(1200); tp.screenshot(path=f"{SHOTS}/6-ergebnis.png")
                tp.reload(); tp.wait_for_selector("#result:not(.hidden)", timeout=20000)
                check(tp.inner_text("#partner") == results[name], "bleibt nach Neuladen angemeldet")
                tp.click("#logout"); check(tp.is_visible("#login"), "Abmelden funktioniert")
            ctx.close()
        check(sorted(results.values()) == sorted(NAMES), "jeder wird genau einmal gezogen")
        check(all(k != v for k, v in results.items()), "niemand zieht sich selbst")

        print("Teilnehmer: persönlicher Direkt-Link")
        msg = __import__("urllib.parse").parse.unquote(wa.split("text=", 1)[1])
        first = sorted(NAMES, key=lambda s: s.lower())[0]
        direct = [l for l in msg.splitlines() if "#n=" in l][0].replace("http://localhost:8799/", BASE)
        tp = b.new_context(**iphone).new_page()
        tp.goto(direct); tp.wait_for_selector("#login:not(.hidden)")
        check("#" not in tp.url, "Code wird aus der Adresszeile entfernt")
        tp.click("#login-btn"); tp.wait_for_selector("#result:not(.hidden)", timeout=20000)
        check(tp.inner_text("#partner") == results[first], "Direkt-Link führt zum richtigen Partner")
        b.close()
finally:
    srv.terminate()
    shutil.rmtree(site, ignore_errors=True)

print("\nScreenshots:", SHOTS)
if errors:
    print("FEHLER:\n - " + "\n - ".join(errors)); sys.exit(1)
print("Alle E2E-Tests bestanden.")
