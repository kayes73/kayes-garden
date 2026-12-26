# 🌿 Elisabeth's Garten

Ein Match-3-Gartenspiel für den Browser, inspiriert vom Spielprinzip von Gardenscapes:
Level spielen → Sterne verdienen → den verwilderten Garten Stück für Stück wieder herrichten.

## Spielen

Einfach `index.html` im Browser öffnen – keine Installation, kein Build.
Läuft auch auf dem Handy (Wischen oder Antippen).

Über GitHub Pages online stellen: **Settings → Pages → Source: „Deploy from a branch“ → Branch `main` / `(root)`**.
Danach ist das Spiel unter `https://kayes73.github.io/kayes-garden/` erreichbar.

## Regeln

- Tausche zwei benachbarte Steine, sodass 3 oder mehr gleiche in einer Reihe liegen.
- Erfülle die Levelziele, bevor die Züge ausgehen.
- 📦 Kisten gehen kaputt, wenn direkt daneben etwas abgeräumt wird (ab Level 12 gibt es doppelte Kisten 🔗).

| Kombination | Ergebnis |
|---|---|
| 4 in einer Reihe | Rakete ↔ / ↕ – räumt eine Reihe oder Spalte ab |
| L- oder T-Form | 💣 Bombe – räumt die Umgebung ab |
| 5 in einer Reihe | 🌈 Regenbogen – räumt alle Steine einer Farbe ab |
| Regenbogen + Spezialstein | Alle Steine dieser Farbe werden zu Spezialsteinen |
| Regenbogen + Regenbogen | Ganzes Spielfeld |

Jedes gewonnene Level bringt ⭐ 1 Stern. Mit Sternen erledigst du Aufgaben in vier Bereichen:
Hauptgarten, Vorgarten, Gewächshaus und Wintergarten (zusammen 42 Aufgaben, 60 Sterne).
Ein neuer Bereich wird frei, sobald der vorige fertig ist. Die Level gehen endlos weiter und werden langsam schwerer.

### Ernte, Markt & Quests

- Blumenbeet, Apfelbaum, Gemüsebeet, Tomaten, Erdbeeren, Kräuter, Team Sum-Sum (Bienenstock) und Zitronen liefern nach Erledigung ihrer Aufgabe regelmäßig Ernte (echte Zeit, läuft auch, wenn das Spiel zu ist). Reife Pflanzen wackeln im Garten und lassen sich antippen.
- Nachbarn schicken Bestellungen: Ernte liefern → Münzen 🪙, manchmal +1 ⭐.
- Quests für zwischendurch (z. B. „Räume 40 🌸 ab“) werden beim Spielen erfüllt.
- Im Laden gibt es Erweiterungen: Hühnerstall, Kirschbaum, Ziege, Kuh, Saftpresse, Flamingo, Kaninchen, Sonnenschirm, Klavier, Dünger, Gewächshaus-Heizung, Erntekorb, Marktstand, Sternenregen, Glücksklee (+2 Züge), Startbombe.
- Jedes gewonnene Level bringt zusätzlich 15 🪙, und bis zu 100 ✨ aufs Punktekonto.
- Mit ✨ lässt sich die Ernte beschleunigen (⚡, 100 ✨ pro restlicher Minute).

Der Fortschritt wird im Browser gespeichert (localStorage).

## v2: Minispiel „Erntelauf“ 🥕

Über den Knopf **Erntelauf** im Garten: Tippe aufs Feld, Elisabeth läuft hin. Auf reifen Beeten erntet sie.
Am **Marktstand** oben wird die Ernte gegen Taler 💶 verkauft.
Reifes Gemüse, das zu lange liegt, blinkt erst und **verfault** dann – das Beet ist danach 8 Sekunden gesperrt.
Helfer ernten zuerst, was bald verfaulen würde. Im Laden gibt es:

- Erntewerkzeug (Hände → Handschuhe → Schere → Sichel → Goldene Sichel)
- Korb (5 → 8 → 12 → Schubkarre 20 → Traktor-Anhänger 35)
- Schuhe (schneller laufen) und Dünger (schneller wachsen)
- Neue Beete: Salat, Tomaten, Kürbisse, Erdbeeren
- Helfer aus der Familie: Enkel Leo, Enkelin Mira, Sohn Klaus, Schwiegertochter Nicole

- Gartenzaun gegen Ziege Angelika

Vorsicht vor **Ziege Angelika** 🐐: Sie schleicht sich aufs Feld und frisst reifes Gemüse. Antippen (oder hinlaufen) verjagt sie.
Alle 2–3 Minuten kommt **Angelika XXL** 😎 – sie frisst ganze Beete auf einmal und muss dreimal verjagt werden (Belohnung: „Ziegenbändigerin“).
**Kater Carlo** 🐈 streunt übers Feld – Streicheln bringt alle 30 Sekunden ein paar Taler.

Gestreichelt geht Carlo auf **Ziegenjagd** und verjagt Angelika, ab und zu bringt er eine 🐭 Maus zum Marktstand (Taler).
**Team Sum-Sum** 🐝 schwärmt aus: alles, worüber der Schwarm fliegt, wird sofort reif – wer zu nah kommt, wird gestochen und ist kurz langsamer.
**Wetter:** Regen ☂️ (alles wächst doppelt so schnell, Elisabeth läuft langsamer) und Hagel 🌨️ (Beete antippen, um sie abzudecken).

Ist alles gekauft, beginnt eine **neue Saison** (Frühling → Sommer → Herbst → Winter → nächstes Jahr):
alles fängt von vorne an, aber jeder Verkauf bringt dauerhaft +50 % mehr Taler, und es gibt 2 ⭐.

Bei 100, 500, 2000, 5000 und 10 000 verdienten Talern gibt es je einen ⭐ für den Garten.
Version 1 ohne Minispiel liegt im Branch `v1`.

## Leo & Fotoalbum

Ehemann **Leo** nickt ab und zu auf der Gartenbank (oder dem Sofa im Wintergarten) ein und schnarcht – antippen weckt ihn,
er gibt Trinkgeld, damit man es keinem erzählt. Im **Fotoalbum** 📸 sammeln sich 13 Polaroids für besondere Momente (beim Zurücksetzen wird es mit geleert).

## Hilfe

Unter **❓ Hilfe** (im Garten, im Markt, im Erntelauf und unter den Leveln) gibt es Erklärungen zu allen Spielteilen.

## Musik & Töne

Musik und Geräusche werden live im Browser erzeugt (Web Audio, keine Audiodateien):
eine eigene Gartenmelodie (im Erntelauf etwas schneller), Tierlaute (Carlo miaut, Angelika meckert,
Ente, Vögel, Hühner, Kuh, Ziege, Flamingo, Kaninchen, Igel, Bienen, Taube – Tiere im Garten antippen)
und Spielgeräusche. alle Tiere (Katze, Ente, Vögel, Ziege/Schaf, Huhn, Küken, Tauben, Biene, Kuh, Gans/Flamingo, Igel, Kaninchen, Schwein, Pony)
sowie Schnarchen, Fauchen, Regen, Mäusepiepsen und Kamera nutzen echte Aufnahmen von Pixabay (in `sounds.js` eingebettet). Musik und Töne lassen sich unten im Garten getrennt ein- und ausschalten.

## Dateien

- `index.html` – Aufbau der Seite
- `style.css` – Aussehen und Animationen
- `game.js` – Spiellogik (Match-3, Level, Garten, Speicherstand)
- `minigame.js` – Minispiel Erntelauf
- `audio.js` – Musik und Geräusche
- `sounds.js` – eingebettete Tieraufnahmen

## Android-App (APK)

Bei jedem Push auf `main` baut GitHub Actions (`.github/workflows/apk.yml`) automatisch eine APK.
Sie liegt danach im Branch `apk` als `ElisabethsGarten.apk` und zusätzlich als Artefakt im jeweiligen Actions-Lauf.
Das Android-Projekt (eine WebView um das Spiel) liegt im Ordner `android/`.
