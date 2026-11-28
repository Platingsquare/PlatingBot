# PlatingBot

**[Read this guide in English](./README.en.md).**

PlatingBot är en Discord-bot med små verktyg för matte, gruppindelning, timers, studier och spel. Du använder den genom att skriva `/` i Discord och välja ett kommando. Du behöver inte kunna programmera för att använda botten, men den som sätter upp den behöver följa installationsstegen nedan.

## Vad kan botten göra?

| Kommando | Vad det gör | Exempel |
| --- | --- | --- |
| `/calculate` | Räknar med `+`, `-`, `*`, `/` och parenteser. | `expression: (12 + 4) / 2` ger `8`. |
| `/groups` | Blandar en lista med deltagare i lika stora grupper. Antalet namn måste passa exakt. | 6 namn, `group_count: 3`, `people_per_group: 2`. |
| `/timer` | Skickar ett meddelande när tiden är slut. Välj 1–840 sekunder. | `seconds: 60` |
| `/countdown` | Visar en Discord-klocka som räknar ned och meddelar när den är klar. Välj 1–840 sekunder. | `seconds: 300` |
| `/higher-lower` | Ett knappspel: gissa om nästa tal blir högre eller lägre. Bara personen som startar spelet kan spela. | Starta och tryck på **Higher** eller **Lower**. |
| `/word-of-the-day` | Visar ett svenskt ord och dess engelska betydelse. Ordet väljs ur en inbyggd lista som roterar dagligen enligt UTC. | Skriv `/word-of-the-day`. |
| `/name-picker` | Väljer ett namn slumpmässigt ur din lista. Ange minst två namn, separerade med kommatecken. | `names: Ada, Bo, Cleo` |
| `/password` | Skapar ett slumpat lösenord på 10–25 tecken med versaler, gemener och minst två specialtecken. Bokstäver skiljs alltid åt av siffror eller specialtecken. Svaret är privat för dig. | `length: 16` |
| `/pomodoro` | Startar fokuspass och pauser. Standard är fyra 25-minuterspass med fem minuters paus mellan passen. | Ändra valfritt `focus_minutes`, `break_minutes` eller `rounds`. |

Lösenordsgeneratorn använder bara ASCII-bokstäver, siffror och ett begränsat urval specialtecken. Den avvisar också vanliga svaga ord och enkla sekvenser. Ingen språklista kan garantera att en slumpad sträng aldrig liknar ett ord på alla språk. Generatorn förhindrar därför bokstavssekvenser genom att aldrig placera två bokstäver intill varandra; den tillåtna teckenuppsättningen innehåller inte heller Morse-kodens punkt.

Pomodoro-inställningarna kan vara 1–120 fokusminuter, 1–60 pausminuter och 1–8 rundor. Den som startar passet kan avbryta det med knappen. Pomodoro-meddelanden skickas i samma serverkanal där passet startades.

**Bra att veta:** Timers och Pomodoro körs i botprocessens minne. De behöver att appen är igång och återställs inte om appen startas om. Pomodoro behöver dessutom behörighet att skicka meddelanden i kanalen.

## Kom igång – sätt upp botten

Följ det här avsnittet om du själv vill köra PlatingBot. Du behöver:

- Node.js 18 eller senare (npm följer med Node.js).
- En Discord-server där du får lägga till en bot.
- En Discord-app och dess tre inställningsvärden: Application ID, bot-token och public key.
- En publik HTTPS-adress för boten. När du utvecklar lokalt kan en tunnel, till exempel ngrok, vidarebefordra trafik till din dator.

### 1. Installera projektet

Öppna en terminal i projektmappen och kör:

```sh
npm install
```

### 2. Skapa Discord-appen

1. Öppna [Discord Developer Portal](https://discord.com/developers/applications) och skapa en ny app.
2. På appens **General Information**-sida kopierar du **Application ID** och **Public Key**.
3. På **Bot**-sidan skapar eller återställer du bot-token. Behandla token som ett lösenord: dela den inte och lägg inte upp den i GitHub.
4. Skapa en `.env`-fil i projektets rotmapp. Kopiera innehållet från `.env.sample` och ersätt platshållarna:

   ```env
   APP_ID=ditt_application_id
   DISCORD_TOKEN=din_hemliga_bot_token
   PUBLIC_KEY=din_public_key
   ```

   Filen `.env` är ignorerad av Git och ska aldrig delas. Använd aldrig vinkelparenteser runt värdena.

### 3. Bjud in botten till din server

I Developer Portal öppnar du **Installation** eller **OAuth2 URL Generator**. Välj scope `bot` och `applications.commands`, välj behörigheten **Send Messages**, öppna den genererade installationslänken och lägg till botten på din server. Pomodoro behöver kunna skicka meddelanden i kanalen där det används.

### 4. Gör boten nåbar för Discord

Discord skickar kommandon till din app via en HTTPS-adress.

1. Öppna en terminal i projektmappen, starta appen och låt den fortsätta köra:

   ```sh
   npm start
   ```

2. Starta en publik HTTPS-tunnel som vidarebefordrar till appens port `3000`.
3. Kopiera tunnelns HTTPS-adress.
4. I Developer Portal, öppna **General Information** och ange adressen plus `/interactions` som **Interactions Endpoint URL**. Exempel: `https://din-adress.example/interactions`.
5. Spara. Appen måste redan vara igång när Discord testar adressen; PlatingBot svarar på verifieringsanrop automatiskt.

Om port `3000` redan används kan du ange en annan port med miljövariabeln `PORT`, men konfigurera då tunneln att vidarebefordra till samma port.

### 5. Registrera slash-kommandona

Medan appen fortfarande kör i första terminalen, öppna en andra terminal i projektmappen och registrera kommandona:

```sh
npm run register
```

Registreringen ersätter botens tidigare globala kommandolista, så de gamla svenska kommandonamnen byts ut mot de engelska. Låt appen och tunneln vara igång medan du använder boten. Det kan ta en liten stund innan Discord visar de nya kommandona. Börja sedan skriva `/` i en serverkanal och välj ett av PlatingBots kommandon i listan.

## Så fungerar det (kortfattat)

1. Du väljer ett slash-kommando i Discord och fyller i eventuella alternativ.
2. Discord skickar kommandot till appens `/interactions`-adress.
3. Appen kontrollerar att anropet kommer från Discord, gör beräkningen eller väljer ett slumpresultat och skickar ett svar tillbaka.
4. Knapparna i Högre eller lägre och Pomodoro skickar nya interaktioner när du trycker på dem. Timers väntar i appen och skickar ett meddelande när tiden är slut.

## Vanliga frågor

**Jag ser inte kommandona.** Kontrollera att `npm run register` slutfördes utan fel, att appen är installerad med `applications.commands` och att du använder rätt Discord-server. Prova att vänta en stund efter registreringen.

**Kommandot svarar inte.** Kontrollera att `npm start` körs, att HTTPS-tunneln är aktiv och att **Interactions Endpoint URL** slutar med `/interactions`. Läs terminalens felmeddelande för detaljer.

**En timer slutade fungera.** Timers sparas inte permanent. Om appen eller datorn stängs av innan tiden gått ut behöver du starta timern igen.

**Gruppindelningen godkänner inte listan.** Antalet namn måste vara lika med antal grupper gånger personer per grupp. Till exempel behöver tre grupper med två personer exakt sex namn.

## Tester

Kör projektets tester med:

```sh
npm test
```
