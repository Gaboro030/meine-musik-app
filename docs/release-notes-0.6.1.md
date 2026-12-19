# Reson 0.6.1

## Behoben
- **Absturz am Handy beim Abspielen:** Bei jedem Titelstart wurde der komplette Song entpackt in den Speicher geladen (rund 85 MB für 4 Minuten). Wurde der Speicher knapp, hat Android die App beendet. Das passiert jetzt nur noch, wenn Wellenform oder DJ-Übergang es brauchen.
- **Stabilere Wiedergabe im Hintergrund (Android):** Die Medien-Benachrichtigung wird nicht mehr alle 5 Sekunden neu gestartet. Fällt die Oberfläche trotzdem einmal aus, startet die App neu, statt einfach zu verschwinden.
- **Songtext:** Die leuchtenden Kanten des Musiklichts liefen quer durch den Text, und die Startseite schien durch. Jetzt leuchtet nur noch der Rand, auch bei offenen Einstellungen.
- **Falsche Songlänge:** Nach einem automatischen Übergang blieb die Länge des vorigen Songs stehen.

## Besser
- **Weniger Arbeitsspeicher am PC:** Songs werden nur noch einmal statt bei jedem Abspielen analysiert.
- **Musiklicht:** Spektrum und Glimmer brauchen deutlich weniger Grafikspeicher.
- **Mithören:** Der Cloudflare-Tunnel startet nur noch, wenn die Direktverbindung nicht klappt.

## Gut zu wissen
- Freunde mit einer Version vor 0.6.0 müssen aktualisieren, um wieder mithören zu können.
- Am Handy wird das Tempo neuer Songs nur noch mit DJ-Übergang oder Wellenform ermittelt. „Tanzbar“ füllt sich dort sonst nicht mehr von selbst.
