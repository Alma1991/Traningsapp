# Permanenta projektregler för FORMA

Reglerna gäller hela projektet och all vidareutveckling.

- Använd React, TypeScript och Vite. Behåll en mobilanpassad PWA med lokala appresurser och offlinefunktion.
- Lagra all träningsdata lokalt i IndexedDB. Använd inte localStorage, sessionStorage eller cookies för träningsdata.
- Använd inga externa API:er, externa databaser, molntjänster eller inloggning.
- Skicka aldrig användardata till externa servrar. Ingen analytics, telemetri, spårning eller fjärrloggning får införas.
- Använd inga externa CDN, typsnitt eller bildresurser. Alla resurser som appen använder ska ingå lokalt.
- Fråga användaren innan nya npm-paket installeras, även utvecklingspaket. Föredra befintliga verktyg och webbläsarens inbyggda API:er.
- Behåll befintliga funktioner vid vidareutveckling: pass, övningar, scheman, set, historik, rekord, backup och lokal lagring.
- Kör `npm test` och `npm run build` efter ändringar som påverkar appen eller granskningen. Åtgärda fel; kringgå inte granskningen för att få bygget att lyckas.
- Håll granskningen lokal. Använd inga externa granskningstjänster.
- Normal nätverksanvändning av utvecklingsverktyg (npm, Vite och pakethämtning) är tillåten, men den får inte byggas in som extern kommunikation i appen. Regeln om godkännande av nya paket gäller fortfarande.
- `node_modules` och `dist` ska undantas från källkodsgranskningen.
- När kontrollen ändras ska tester omfatta både förbjudna integrationer och tillåtna lokala resurser. Dokumentera kontrollens begränsningar; ett godkänt resultat är inte bevis på fullständig säkerhet.

## Versionshantering inför publicering

- Samla mindre ändringar i en gemensam uppdatering. Höj versionsnumret en gång för varje ny publicering av appen. Flera commits kan ingå i samma version.
- Följ formatet `MAJOR.MINOR.PATCH`. Höj PATCH för rättningar och mindre förbättringar, MINOR för nya funktioner och MAJOR för en ny huvudversion eller inkompatibla ändringar. Nollställ lägre delar vid höjning av MINOR eller MAJOR.
- Uppdatera `version` i `package.json`, båda posterna för appen i `package-lock.json` och rubriken i `README.md`. Vite hämtar appens version från `package.json`. En ny appversion ska inte i sig ändra formatversionen i IndexedDB eller säkerhetskopior.
- Lägg den nya versionen först i `CHANGELOG.md` under dokumentrubriken. Använd rubriken `## vX.Y.Z – Kort titel` och en rad per ändring med `- ` följt av svensk klartext. Sammanfatta nyttan för användaren och behåll äldre versioner. Appen visar samma historik under **Mer → Om FORMA**.
- Kör `npm test`, `npm run audit:local` och `npm run build` före publicering. Kontrollera versionsnumret och historiken i mobilvy och offline. Verifiera med testdata att sparade och pågående pass finns kvar efter uppdateringen.
- En merge till `main` startar publicering på GitHub Pages. Invänta användarens godkännande innan merge eller direkt publicering.

## Lokal verifiering

`npm run audit:local` granskar appkällor och körningsberoenden. `npm run build` kör granskningen först och stoppar vid fynd. `npm test` testar själva granskningen med Node.js inbyggda testverktyg. Inga av dessa kontroller behöver externa tjänster.
