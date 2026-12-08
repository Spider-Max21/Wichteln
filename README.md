# 🎁 Wichteln – Preise Christmas Party

Minimalistische, weihnachtliche Wichtel-Web-App – statisch, kostenlos auf GitHub Pages, ohne Benutzerkonten und ohne Server.

- **Teilnehmer-Seite:** `index.html` – Name + persönlicher Geheimcode → zeigt nur den eigenen Wichtelpartner.
- **Verwaltung:** `admin.html` – Teilnehmer eintragen, einmalig auslosen, Codes per WhatsApp verschicken.

## So funktioniert's

1. `admin.html` öffnen, Namen eintragen (einer pro Zeile), **Auslosen**.
2. **Auf GitHub speichern** → bei GitHub „Commit changes“ tippen. Damit wird `data.json` im Repository angelegt.
3. Nach ca. 1 Minute zeigt die Verwaltung die Geheimcodes. Jedem per **WhatsApp**-Knopf seine eigene Nachricht schicken.

## Sicherheit

- Die Auslosung passiert im Browser des Admins mit kryptografischem Zufall (`crypto.getRandomValues`), gleichverteilt über alle gültigen Zuordnungen: jeder zieht genau eine andere Person, niemand sich selbst, niemand doppelt.
- `data.json` enthält **keine Klarnamen**. Jeder Eintrag ist mit AES-256-GCM verschlüsselt; der Schlüssel wird per PBKDF2 (400.000 Runden) aus *Name + Geheimcode* abgeleitet. Ohne den eigenen Code ist nichts lesbar.
- Die Codes (8 Zeichen, ~40 Bit) werden nie gespeichert oder hochgeladen – nur lokal auf dem Gerät des Admins.
- **Keine erneute Auslosung:** Sobald `data.json` existiert, sperrt die Verwaltung. Speichern kann ohnehin nur, wer Schreibrechte am GitHub-Repository hat – das ist der eigentliche Admin-Schutz.
- Hinweis: Der Admin kennt alle Codes (er verschickt sie). Er sieht die Paare aber nicht, solange er sich nicht mit fremden Codes anmeldet.

## Neue Runde (z. B. nächstes Jahr)

`data.json` im Repository löschen → Verwaltung ist wieder offen.

## Tests

```bash
npm test              # Auslosung + Verschlüsselung (Node ≥ 20)
python3 tests/e2e.py  # kompletter Ablauf im Browser (Playwright)
```

Schriften: Mountains of Christmas & Nunito (SIL Open Font License, lokal eingebunden – keine Google-Server).
