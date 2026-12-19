# PIRATE LEGENDS – The Forgotten Seas

**[Spiel als einzelne HTML-Datei herunterladen](https://github.com/bbbbbccvh/Pirate_Legends/raw/refs/heads/main/index.html)**

Öffne die heruntergeladene `index.html` per Doppelklick in Chrome oder Edge. Liegt der Projektordner schon auf deinem Rechner, öffne direkt die `index.html` im Hauptordner. Das Spiel läuft offline. Für deinen bisherigen Spielstand nutze denselben Browser, dasselbe Profil und denselben Dateipfad. Das Spiel speichert automatisch im Browser.

![Am Wrack mit Blick auf Port Azura](release.jpg)

## Online-Koop für zwei Personen

1. Öffnet beide die aktuelle `index.html`. Wählt **Online-Koop** oder drückt während des Spielens **P**.
2. Einer wählt **Raum erstellen** und teilt den achtstelligen Code privat mit der zweiten Person.
3. Die zweite Person gibt den Code ein und klickt auf **Mit Code beitreten**. Ihr könnt über verschiedene Internetanschlüsse spielen.

Der türkise Kristall kennzeichnet deinen Mitspieler. Der Pfeil neben der Entfernung zeigt in seine Richtung. Erreicht gemeinsam die Küsten von Port Azura, Flüsterklippe und Sonnenstufen. Für den ersten Abschluss erhält jeder 150 Gold und 90 EP.

* **P** öffnet das Koop-Menü für Aussehen und Verbindung. Bei gleichem Mantel und Hut bekommt der Gast für die Sitzung einen anderen Look. Die gespeicherte Auswahl bleibt erhalten.
* **M** zeigt den Mitspieler und seinen Wegpunkt in Violett. Über „Crew-Ziel übernehmen“ könnt ihr denselben Kurs setzen.
* **V** heilt den Mitspieler innerhalb von acht Metern um bis zu 35 Lebenspunkte. Nach zwölf Sekunden ist die nächste Heilung möglich.

Ihr seht die Bewegung und die Schiffe des anderen und teilt Tageszeit, Wetter und die Koop-Reise. Gegner, Kämpfe, Hauptgeschichte und Spielstände laufen pro Spieler getrennt. Der Onlinemodus überträgt verschlüsselte Spieldaten über den öffentlichen HiveMQ-Testserver. Seine Verfügbarkeit kann schwanken. Für das Einzelspiel ist kein Internet erforderlich.

## Aufbruch

Öffne die Truhe am Wrack und segle zur Hafenstadt gegenüber. Mira Venn kennt den nächsten Teil der Geschichte. Die Welt umfasst 32 Inseln und sieben Häfen. Im zweiten Akt erwarten dich unter anderem ein Rennen durch acht Tore, Runenrätsel, die Jadewyrmin Syrra und zwei mögliche Enden.

## Bewegung und Fechten

* **Laufen** – Die Stiefel richten sich einzeln am Hang oder am Schiffsdeck aus. Beim Beschleunigen und Abbremsen verlagert die Figur ihr Gewicht.
* **Springen** – Tippe die Leertaste für einen kurzen Sprung an. Halte sie für einen höheren Sprung gedrückt. Das geht auch beim freien Gehen an Deck.
* **Schwimmen** – Mit WASD kraulst du, mit Umschalt schwimmst du schneller. Lass die Bewegungstasten los, um Wasser zu treten.
* **Fechten** – Drücke F kurz vor Ende eines Hiebs für den nächsten Angriff oder halte F für die Folge aus sechs Angriffen. Pariere kurz vor einem Treffer mit X, lass X los und drücke F für einen Konter.

## Entern oder versenken

- **Entern** – Nähere dich einem feindlichen Schiff am Ruder auf unter 20 m und drücke **E**. Auch ein intaktes Schiff lässt sich entern. Bei gewöhnlichen Schiffen hat ein schwer beschädigter Gegner weniger Verteidiger.
- **Plündern** – Besiege die Verteidiger, gehe zu den Vorräten und zur Kapitänstruhe und öffne beide einzeln mit **E**. Mit **G** kehrst du zurück. Nach dem Plündern kannst du das Schiff auch mit **E** versenken.
- **Versenken** – Beim schweren Treffer stoppt das Dauerfeuer. Lass **F** los und feuere erneut, wenn das Schiff sinken soll.
- **Bergen** – Ziehe schwimmende Fässer vom Ruder aus mit **B** heran. Der Haken reicht knapp 33 m. Du kannst auch zu den Fässern schwimmen und sie aus der Nähe mit **B** einsammeln. An Land birgst du so Beutel besiegter Gegner.

## Steuerung

| Taste | Aktion |
| --- | --- |
| WASD, Umschalt, Leertaste | Bewegen oder steuern, sprinten, springen |
| Rechte Maustaste ziehen | Kamera drehen |
| E | Interagieren, an Bord gehen, anlegen, entern |
| G | Zwischen Ruder und Deck wechseln oder vom Gegner zurückkehren |
| F oder Linksklick | Angreifen oder feuern |
| X, Q, R | Parieren oder blocken, ausweichen, heilen |
| T | Außerhalb von Kämpfen und Rennen angeln. Leertaste zum Einholen halten und zum Absenken loslassen |
| M | Seekarte öffnen. Mit dem Mausrad zoomen, zum Verschieben ziehen und per Klick ein Ziel setzen |
| J, I, H, Esc | Logbuch, Inventar, Anzeigen ausblenden, Pause oder zurück |

## Entwicklung

Zum Spielen genügt die Datei oben. Für die Entwicklung brauchst du Node.js und für die Browsertests ein installiertes Chrome. In einer frischen Arbeitskopie installiert `npm ci` die Abhängigkeiten.

- `npm run build` erzeugt die eigenständige `index.html`.
- `npm test` erzeugt die lokale Testversion und prüft Bewegung, Rumpfkollisionen, die Kampagne, Kämpfe, Beute, Kartenfunktionen und Spielstände. Die Tests kürzen einige Reisewege ab.
- `npm run test:release` baut die Spielversion und prüft offline Intro, erste Truhe, Karte und Laden des Spielstands.
