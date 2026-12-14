# Dangerous Waters: Dutch Harbor, grafikprov 02

Det här är en separat sidoversion. Den använder en egen sparfil i webbläsaren och ansluter inte till spelets multiplayer. Inget har distribuerats till den ordinarie speladressen.

## Öppna på din dator
- Packa upp ZIP-filen.
- Windows: dubbelklicka på `start-preview.cmd` (Python 3 behövs).
- Linux/macOS: kör `python3 -m http.server 8795 --bind 127.0.0.1` i den uppackade mappen.
- Öppna http://127.0.0.1:8795/graphics-review.html i Chrome. Välj Hamn, Kajkant, På däck, Snö & is eller Regn & storm. Växla mellan Nordvind och Icebound via båtlänken. Det är spelets WebGL-renderare med förinställda väder för granskning, inte liveväder. Via länken Spela sidoversionen går det att spela på vanligt sätt i ett eget lokalt testspel.

Blender-källorna finns i GitHub-grenens `scripts/art` och `art/dutch-harbor`. Grafikprov 02 förfinar arbetskajen i Dutch Harbor, Nordvind, Icebounds överbyggnad och den gemensamma animerade besättningen. Resten av flottan och de övriga hamnarna är inte ombyggda. Vattnets utseende, nederbörd och ytis är visuella ändringar. Vågornas höjd och påverkan, geografi och kollisionsregler är oförändrade.
