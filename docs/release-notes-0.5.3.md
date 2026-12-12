# Reson 0.5.3

## Behoben
- **Freundes-Party**: Beim Mithören blieb die Musik beim Empfänger am Ende jedes Titels stehen. Ursachen: Android erlaubte den nächsten Titel nur nach Antippen, der Gastgeber meldete am Titelende kurz „pausiert" und den neuen Titel erst Sekunden später, und der Empfänger fing teils den alten Song von vorne an. Alles behoben; falls ein System doch blockiert, erscheint „Tippen zum Weiterhören".
- **Freundes-Party**: Das Cover geht nur noch bei Titelwechsel über die Leitung statt alle 2 Sekunden – deutlich weniger Daten beim Mithören über mobile Daten.
- **Im Takt leuchten** sprang kaum an. Jetzt mit eigener, feiner Bass-Erkennung: Linie und Punkt leuchten sichtbar zum Beat.

## Neu
- **Spitzen im Takt** (Einstellungen > Wiedergabe): Der gespielte Teil der Fortschrittslinie und die Striche sind ein einziger, nahtloser Umriss. Die Striche wachsen nach oben, unterschiedlich hoch, federn weich nach, bei jedem Schlag läuft eine Welle bis zum Punkt, und die Spitzen leuchten im Takt in der Akzentfarbe. Als Vektorgrafik gestochen scharf. Unabhängig vom Leuchten ein- und ausschaltbar.
- Leuchten und Spitzen laufen nach Zeit statt pro Bild – auf 144/240-Hz-Bildschirmen gleich schnell wie auf 60 Hz.
