# FORMA v0.3.0

Fristående, mobilanpassad träningsapp med React, TypeScript och Vite. All användardata lagras i IndexedDB. Inga externa API:er, konton, molntjänster, webbtypsnitt eller analysverktyg används.

## Kör lokalt

```sh
npm install
npm run dev
```

Öppna adressen som Vite visar. Produktionsbygge: `npm run build`. Lokal kontroll av produktionsversionen: `npm run preview`.

## Funktioner

- Egna övningar, träningsmallar och veckodagar för schemaläggning.
- Fritt pass eller start från mall. Registrera och ta bort set med vikt och repetitioner.
- Pågående pass med timer, markerad övning och framsteg. Registrerade set och vald övning sparas lokalt.
- Löpning med distans, tid och automatiskt beräknat snittempo.
- Bekräftelse innan ett pass avslutas, avbryts eller tas bort. Välj **Fortsätt träna** för att gå tillbaka till passet med timern och registreringarna kvar.
- Historik, träningsvolym och tyngsta registrerade vikt per övning.
- JSON-export och validerad import under Inställningar. Import ersätter nuvarande data efter bekräftelse.

Startsidan visar verklig data, utan påhittade träningsresultat. Ett litet övningsbibliotek finns från början. Data hör till webbläsarens origin: samma adress och port krävs för att se samma data. Exportera innan adress, webbläsare eller enhet byts.

## Versionshistorik

Öppna **Mer → Om FORMA** på mobilen eller **Inställningar → Om FORMA** på en större skärm. Den aktuella versionen visas först. Tryck på en äldre version för att läsa vad som ändrades.

Vite hämtar versionsnumret från `package.json` och bygger in [versionshistoriken](CHANGELOG.md) i appen så att den kan läsas offline. Bygget avbryts om den senaste posten inte stämmer med versionsnumret. Rutinen för nya versioner finns i [AGENTS.md](AGENTS.md#versionshantering-inför-publicering).

## Registrera och hantera pass

### FORMA Strength & WOD

Välj **Program → FORMA Strength & WOD**. Programmet har åtta veckor med fyra pass om cirka 45–60 minuter. Välj en vecka och öppna **Visa övningar och upplägg** för uppvärmning, set, vila, intensitet och enklare alternativ. Du kan även förhandsgranska upplägget i startdialogen. När du startar ett pass direkt från ett program som du ännu inte följer börjar du följa det vid bekräftelsen.

Växla mellan styrka eller kondition och WOD i det pågående passet. Hela passets timer fortsätter medan blockets separata klocka går. Blockstart och räknade varv sparas lokalt. Välj **Starta WOD** och registrera utfört arbete.

- **AMRAP** räknar ned. Tryck på +1 varv för varje helt varv.
- **EMOM** visar minut, aktuell och kommande övning. Markera avklarade minuter. **Intervaller** växlar mellan arbete och vila.
- **For Time** mäter tiden till målgång eller låter dig ange tiden manuellt. Om du når tidsgränsen anger du antalet hela varv.
- **Rounds** visar tiden och antalet genomförda varv mot målet.

Spara blockets resultat och avsluta sedan hela passet med bekräftelse. Anteckna gärna vikter och anpassningar när du sparar. Tidigare resultat för samma block visas i WOD-vyn och historiken. Upprepa Baslinjen och Tre steg i vecka 1, 5 och 8 under liknande förhållanden.

### Registrera löpning

Välj **Starta ett pass → Registrera löpning** eller **Historik → Registrera löpning**. Ange kilometer med komma eller punkt och tid i hela timmar, minuter och sekunder. Tomma tidsfält räknas som noll. Minuter och sekunder ska vara 0–59. Snittempot visas i min/km, avrundat till närmaste sekund. Exempelvis ger 12,5 km på 01:02:30 ett tempo på 5:00 min/km.

När du sparar räknas klockslaget som sluttid. Löpningen visas i historiken, bland de senaste passen och i veckans statistik. Styrkerekord och viktvolym påverkas inte. Du kan registrera en löpning via Historik även under ett pågående styrkepass.

### Promenader, intervaller och statiska övningar

I FORMA Hybrid, vecka 1 pass 4, kan du använda passets timer och bekräfta när du är klar med promenaden. Distans i km är valfri. Avmarkera **Använd passets tid** om du vill ange tiden själv. Detta gäller även löpningen i vecka 6.

- För promenad, löpning, roddmaskin och sicksack-sprint kan du registrera tid, distans eller båda. Promenad och löpning visar även snittempo när båda finns.
- Hängande L-sit och statiskt håll i ringar registreras på tid. Farmers walk och Waiters walk med kettlebell registreras med tid eller distans och valfri vikt.
- Vid flera intervaller eller blandade pass registrerar du varje moment för sig. Passets totala tid används då inte som intervalltid.

Appen känner igen övningsnamnen ovan även i tidigare sparade program och pågående pass. Versaler och gemener spelar ingen roll. Andra namn använder det vanliga setformuläret. Aktiviteter sparas i det valfria fältet `activities` i passet och påverkar inte styrkerekord eller lyftvolym. Tidigare registrerade set bevaras.

### Följ och avbryt ett pass

Välj övning i menyn eller tryck på den i listan. **Övning 3 av 7** visar din position. Stapeln visar registrerade set upp till varje övnings mål. För övningar utan setmål räknas det första setet. I ett fritt pass ingår bara övningar som valts för passet eller har registrerade set. Timern räknar från den sparade starttiden och inkluderar tid i bakgrunden. Välj **Fortsätt passet** efter omladdning.

Välj **Avbryt pass** för att kasta ett pågående pass. För ett sparat resultat väljer du **Historik → öppna passet → Ta bort pass**. Båda åtgärderna kräver bekräftelse och går inte att ångra. Mallar och övningar finns kvar. Statistik och rekord uppdateras. Ett programpass blir ogjort först när sista resultatet för samma pass i den omgången tas bort.

IndexedDB och säkerhetskopior behåller formatversion 1. Löpning lagras i ett valfritt fält `running` med `distanceKm` och `durationSeconds`. Vald övning lagras i `currentExerciseId`. Äldre pass och säkerhetskopior fungerar utan de nya fälten.

## PWA-förberedelser

Manifest, SVG-ikon och egen service worker ingår utan extra paket. Service worker aktiveras bara i produktionsbygget på HTTPS eller localhost. Vite lägger in de byggda JavaScript- och CSS-filernas namn i service workern. Vid installation cachas de tillsammans med startsida, manifest och ikon för offlineanvändning. Kör `npm run build` och `npm run preview`, öppna appen och vänta på service worker-aktivering innan offlinekontroll. Installerbarhet på Android och offlinefunktion behöver verifieras på fysisk enhet; komplettera med 192×192 och 512×512 PNG-ikoner för bredare installationsstöd. Det här är förberedelse, inte en verifierad Android-PWA.

Rensad webbläsardata kan radera träningshistoriken. Exportera säkerhetskopior regelbundet. Säkerhetskopior innehåller träningsdata i klartext.

Node.js 18.20.4 stöds av de valda grundversionerna. Inga andra körningsberoenden har lagts till. `presentation.html` är den fristående konceptpresentationen.

## Projektregler och lokal granskning

Permanenta regler finns i `AGENTS.md`. Kör `npm run audit:local` för lokal källkodsgranskning och `npm test` för tester av granskning, träningsprogram och pass. `npm run build` kör granskningen före TypeScript och Vite och avbryter vid fynd eller granskningsfel. Resultatet anger filnamn, radnummer och regel. Inga nya paket eller externa granskningstjänster används; TypeScript som redan finns i projektet används för att läsa JavaScript/TypeScript.

Granskningen söker efter externa URL:er, fjärrresurser, vanliga nätverkskanaler, dynamiska fetch-anrop, integrationsimporter, alternativ webbläsarlagring och dynamisk kod. Körningsberoenden har en uttrycklig tillåtelselista med React och React DOM. Andra körningspaket stoppas tills de har godkänts och granskats. SVG-namnrymder och relativa resurssökvägar är tillåtna. Appens befintliga service worker har ett begränsat undantag för cache av samma origins Request-objekt.

`node_modules`, `dist`, `.git`, `coverage`, `scripts` och `tests` undantas, liksom Vites utvecklingskonfiguration, TypeScript-konfiguration och låsfil. Paketmanifestets beroenden granskas separat. Utvecklingsverktygens normala nätverksanvändning blockeras inte. Lägg inte appkod i undantagna mappar och importera inte utvecklingsskript från appen.

### Begränsningar

Det här är en konservativ statisk kontroll, inte en säkerhetsgaranti eller en nätverksbrandvägg. Den kan ge falska positiva fynd, exempelvis en extern URL som bara visas som text. Relativa fetch-anrop tillåts som resurshämtning, så kontrollen kan inte avgöra om en relativ adress i verkligheten går till ett API. Den kan inte säkert upptäcka alias till nätverksfunktioner, sammansatta eller kodade adresser, indirekt exekvering, service worker-logik som flyttats runt, alla möjliga HTML-attribut eller skadligt beteende i tredjepartspaket. Undantaget för service worker bygger på ett identifierat kodmönster och bevisar inte att alla kodvägar skyddas. Importer över granskningsgränsen och symboliska länkar följs inte.

Kontrollen analyserar inte paketens innehåll eller produktionsbundlen, verifierar inte manuellt paketgodkännande och kan inte bevisa att träningsdata faktiskt sparas korrekt i IndexedDB. Mobilanpassning, installation, offlinebeteende och bevarande av befintliga funktioner kräver egna funktionskontroller. Ändrade regler och undantag ska alltid granskas tillsammans med appändringen.

## Träningsprogram

Du kan välja valfri vecka och starta vilket pass som helst, även efter avslutad omgång. Nästa rekommendation är det första pass som saknar ett sparat resultat. Varje försök får en egen historikpost. Varje kombination av omgång, vecka och pass har högst en post i `completed`. Om det resultatet tas bort länkas posten till ett kvarvarande försök.

Det nya inbyggda programmet finns i [FORMA_Strength_WOD_8_veckor.json](programs/FORMA_Strength_WOD_8_veckor.json). Veckor kan ha ett `focus`, pass en `guide` och ett `wod`-block och övningar en `cue`. Se `src/wod.ts` för format och validering. Fälten är valfria och både äldre programformat och säkerhetskopior med formatversion 1 stöds.

Program använder samma IndexedDB-tillstånd och träningslogg som fria pass. Definitioner finns i `programs`, omgångar i `runs` och följda omgångar i `followedRunIds`. Vid läsning av äldre data blir omgången i `activeRunId` ett följt program. Pågående pass innehåller en kopia av planeringen och en referens till omgång, vecka och pass. Avslut sparar historik och progression i samma IndexedDB-transaktion.

Programmen i projektets mapp `programs/` visas direkt under **Program → Välj program**. PPLUL (6 veckor, 30 pass) och FORMA Hybrid (6 veckor, 24 pass) ingår tillsammans med FORMA Strength & WOD (8 veckor, 32 pass). Använd **Följ program** för att lägga till ett program under **Mina träningsprogram** på Översikt. Varje följt program har egen progression. Om du slutar följa ett program sparas omgången och återupptas när du följer det igen. Efter sista passet kan du välja att starta en ny omgång. Första gången du följer ett katalogprogram sparas dess definition tillsammans med omgången. Om katalogen har samma id eller innehåll visas den sparade versionen.

Lägg till ett program i VS Code genom att skapa en JSON-fil direkt i `programs/`. Använd `examples/program.json` som mall. Exempelfilen ligger utanför katalogen och visas först om den kopieras dit. Ge programmet ett unikt och stabilt `id`, ett `name` och en ordnad lista `weeks`. Varje vecka har `name` och `sessions`, varje pass har `name` och `exercises`. Övningar har `name`, `sets`, `totalReps` och valfritt `repsPerSet`. Den uttryckliga fördelningen måste ha rätt antal set och summera till totalmålet. Gränserna är 104 veckor, 100 pass per vecka och 100 övningar per pass.

PPLUL-filen använder också det stödda platta formatet med numeriska `weeks`, `sessionsPerWeek` och `workouts` med `week`, `session`, `focus` och `exercises`. Alla pass måste finnas exakt en gång. Numeriska `repsPerSet` blir uttryckliga setmål och `null` lämnas ospecificerat. Alla 30 passen verifieras mot källfilen i testerna. Program kan exporteras från programdetaljen.

Säkerhetskopior innehåller program, alla omgångar och pågående pass. Äldre version 1-kopior utan programfält får tomma programlistor vid återställning. Återställning av backup har fortsatt sin befintliga funktion: den ersätter tillståndet efter bekräftelse. Exportera först om aktuell historik ska behållas.

Manuell kontroll:
1. Öppna Program med en tom profil. Kontrollera att PPLUL visas direkt under Välj program med 6 veckor och 30 pass.
2. Välj program, starta program och starta pass. Registrera vikt och faktiska reps med Markera set klart. Stäng och öppna appen: Fortsätt pass ska visa sparade set. Fält som ännu inte registrerats som set sparas inte.
3. Tryck på Avsluta och spara passet. Välj Fortsätt träna och kontrollera att seten finns kvar. Avsluta igen och bekräfta. Kontrollera datum och nästa pass i vecka 2, samt resultatet i Historik och Utveckling.
4. Avsluta sista passet. Kontrollera färdigmarkering; starta ny omgång och verifiera att gamla resultat finns kvar.
5. Följ PPLUL och FORMA Hybrid samtidigt. Kontrollera att framsteg bara ändras för programmet vars pass avslutas. Sluta följa ett program, bekräfta och följ det igen för att kontrollera att progressionen finns kvar.
6. Exportera backup med pågående pass. Återställ den och kontrollera set, program och framsteg. Prova också en äldre backup på en separat webbläsarprofil.
7. Testa mobilvy och offline efter första laddningen av produktionsbygget. Ladda om utan nät och kontrollera att aktiv övning och tid stämmer. Registrera en löpning och kontrollera tempo och historik.
8. Testa att neka och godkänna borttagning av pågående pass, löpning och avslutat programpass. Kontrollera historik och program efter omladdning.

`npm test` testar versionshistorik, lokal granskning, träningsprogram, löpning, borttagning, timer, övningsprogression och säkerhetskopior utan nya paket. Lagringstestet använder en liten IndexedDB-testdubbel. Verklig beständighet, mobil interaktion och service worker behöver även manuell webbläsarkontroll. Godkänd lokal källkodsgranskning är inte bevis på fullständig säkerhet.
