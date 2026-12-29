# Website van Spaarkip

Vier gewone pagina's: `index.html`, `privacy.html`, `hulp.html` en `404.html`. Geen bouwstap, geen cookies en niets van andere websites. Eén klein script, `assets/js/site.js`, zorgt voor de beweging. Zonder dat script, of met minder beweging aan, is alles er ook en goed te lezen.

De links zijn relatief, dus de site werkt ook in een submap. Alleen `404.html` gebruikt `/spaarkip/`, omdat GitHub die pagina bij elk adres kan laten zien. Verhuist de site, pas dat daar dan aan.

## Schermfoto's vervangen

`tools/schermen.sh <map>` maakt de vijf plaatjes in `assets/schermen/` opnieuw. Of vervang daar zelf een bestand met dezelfde naam. Verandert er iets op een scherm, kijk dan ook naar de `alt`-tekst en de voorbeelden (melding, bedragen, eitjes) in `index.html`.

## Lokaal bekijken

`python3 -m http.server 8000 --bind 127.0.0.1`, daarna http://127.0.0.1:8000/

## Lettertypes

Bagel Fat One en Gabarito vallen onder de SIL Open Font License 1.1. De licenties staan in `assets/fonts/`. De bestanden bevatten alleen de tekens die de site nodig heeft.
