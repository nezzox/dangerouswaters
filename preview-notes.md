# Dangerous Waters: Dutch Harbor, grafikprov 05

Det här är en separat sidoversion. Den använder en egen sparfil i webbläsaren och ansluter inte till spelets multiplayer. Inget har distribuerats till den ordinarie speladressen.

## Öppna på din dator
- Packa upp ZIP-filen.
- Windows: dubbelklicka på `start-preview.cmd` (Python 3 behövs).
- Linux/macOS: kör `python3 -m http.server 8795 --bind 127.0.0.1` i den uppackade mappen.
- Öppna http://127.0.0.1:8795/graphics-review.html i Chrome. Välj Hamn, Kajkranar, Kajkant, På däck, Båtkran i arbete, Tinor & fångst, Vinterdetaljer, Snö & is eller Regn & storm. I Båtkran i arbete kan du pausa och dra reglaget för att granska olika faser av samma lyft. Växla mellan Nordvind och Icebound via båtlänken. Det är spelets WebGL-renderare med förinställda väder för granskning, inte liveväder. Via länken Spela sidoversionen går det att spela på vanligt sätt i ett eget lokalt testspel.

Blender-källorna finns i GitHub-grenens `scripts/art` och `art/dutch-harbor`. Grafikprov 03 bygger vidare på Nordvind, ger Icebound en ny styrhytt, förfinar den gemensamma animerade besättningen och modellerar om de stora kranarna i Dutch Harbor efter bildreferensen. Båtarnas gemensamma kranmodell har en stel huvudbom, vridbara leder, teleskopsektioner och synliga kolvar. Ingen ändring i lyftets tider, krabbtinans bana, vågornas höjd eller kollisionsregler. Alla båtskrov och övriga hamnar är inte ommodellerade.

Grafikprov 04 lämnar kajkranarnas och båtskrovens modeller orörda. Besättningen får mattare arbetskläder, veck och tydligare ansiktsformer. Vinterdetaljer visar uppbyggda snödrivor och istappar på spelarbåten: snön följer kyla och snöfall, isen följer båtens befintliga isvärde. Det är en visuell ändring; den ändrar varken isens spelregler eller båtens rörelse.

Tinor & fångst visar den nya diamantmaskan, betet och flottörerna och hur krabborna ser ut när tinan lyfts och töms. Reglaget stoppar och spelar samma befintliga lyftsekvens; fångstregler och utrustningens spelvärden är oförändrade.

Grafikprov 05 ändrar endast fyra visuella delar från lyftbilden: tinornas ställningar, lampornas armaturer, besättningens utseende och styrhyttens mer speglande glas. Kajkranar, bakgrund, båtens rörelse och hanteringen av fångsten är inte ändrade. I **Tinor & fångst** visar reglaget vid 55 % samma kameravinkel som referensbilden.
