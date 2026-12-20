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

- Blumenbeet, Apfelbaum, Gemüsebeet, Tomaten, Erdbeeren, Kräuter, Bienen und Zitronen liefern nach Erledigung ihrer Aufgabe regelmäßig Ernte (echte Zeit, läuft auch, wenn das Spiel zu ist). Reife Pflanzen wackeln im Garten und lassen sich antippen.
- Nachbarn schicken Bestellungen: Ernte liefern → Münzen 🪙, manchmal +1 ⭐.
- Quests für zwischendurch (z. B. „Räume 40 🌸 ab“) werden beim Spielen erfüllt.
- Im Laden gibt es Erweiterungen: Hühnerstall, Kirschbaum, Ziege, Kuh, Saftpresse, Flamingo, Kaninchen, Sonnenschirm, Klavier, Dünger, Gewächshaus-Heizung, Erntekorb, Marktstand, Sternenregen, Glücksklee (+2 Züge), Startbombe.
- Jedes gewonnene Level bringt zusätzlich 15 🪙, und ein Fünftel der Level-Punkte kommt aufs ✨-Konto.
- Mit ✨ lässt sich die Ernte beschleunigen (⚡, 100 ✨ pro restlicher Minute).

Der Fortschritt wird im Browser gespeichert (localStorage).

## Dateien

- `index.html` – Aufbau der Seite
- `style.css` – Aussehen und Animationen
- `game.js` – Spiellogik (Match-3, Level, Garten, Speicherstand)

## Android-App (APK)

Bei jedem Push auf `main` baut GitHub Actions (`.github/workflows/apk.yml`) automatisch eine APK.
Sie liegt danach im Branch `apk` als `ElisabethsGarten.apk` und zusätzlich als Artefakt im jeweiligen Actions-Lauf.
Das Android-Projekt (eine WebView um das Spiel) liegt im Ordner `android/`.
