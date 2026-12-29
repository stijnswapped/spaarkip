# Website van Spaarkip

Drie gewone pagina's: `index.html`, `privacy.html` en `hulp.html`. Geen bouwstap, geen JavaScript, geen cookies en niets van andere websites. Alle links zijn relatief, dus de site werkt ook in een submap zoals `/spaarkip/`.

## Nog invullen

- `MAKER_NAAM` in `privacy.html`

Zoeken: `grep -n MAKER_NAAM *.html`

## Schermfoto's vervangen

`tools/schermen.sh <map>` maakt de vijf plaatjes in `assets/schermen/` opnieuw. Of vervang daar zelf een bestand met dezelfde naam. Verandert er iets op een scherm, kijk dan ook naar de `alt`-tekst in `index.html`.

## Lokaal bekijken

`python3 -m http.server 8000 --bind 127.0.0.1`, daarna http://127.0.0.1:8000/

## Lettertypes

Bagel Fat One en Gabarito vallen onder de SIL Open Font License 1.1. De licenties staan in `assets/fonts/`. De bestanden bevatten alleen de tekens die de site nodig heeft.
