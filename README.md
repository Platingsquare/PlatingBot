# PlatingBot

En interaktiv Discord-bot med enkel algebra, slumpade grupper, timer, nedräkning och spelet Högre eller lägre. Botten använder Discords slash-kommandon och knappar.

## Kommandon

- `/rakna uttryck` – räknar med `+`, `-`, `*`, `/` och parenteser. Exempel: `(12 + 4) / 2`.
- `/grupper deltagare antal_grupper personer_per_grupp` – blanda namn eller användaromnämningar, separerade med kommatecken. Antalet deltagare måste vara exakt antal grupper multiplicerat med personer per grupp. Exempel: `/grupper deltagare:Ada, Bo, Cleo, Dan antal_grupper:2 personer_per_grupp:2`.
- `/timer sekunder` – skickar en avisering när timern är klar.
- `/nedrakning sekunder` – visar en Discord-klocka som räknar ned och skickar en avisering när tiden är slut.
- `/higherlower` – gissa med knappar om nästa slumpade tal blir högre eller lägre. Spelet håller reda på rätta gissningar i rad.

Timer och nedräkning accepterar 1–840 sekunder. De körs i appens minne, så de avbryts om appen startas om, och appen måste vara igång när tiden löper ut.

## Kom igång

Du behöver Node.js 18 eller senare och en Discord-app. Aktivera `applications.commands` och `bot`-scopes samt behörigheten att skicka meddelanden. Interaktionsknapparna kräver ingen separat privilegierad gateway-intent.

1. Installera beroenden:

   ```sh
   npm install
   ```

2. Skapa en `.env`-fil utifrån `.env.sample` och fyll i `APP_ID`, `DISCORD_TOKEN` och `PUBLIC_KEY` från Discord Developer Portal.
3. Registrera slash-kommandona:

   ```sh
   npm run register
   ```

4. Starta botten:

   ```sh
   npm start
   ```

5. Gör servern tillgänglig via HTTPS (exempelvis med en utvecklingstunnel) och ange `https://<din-domän>/interactions` som **Interactions Endpoint URL** för Discord-appen. Servern lyssnar på port `3000` som standard; ange `PORT` för att ändra den.

## Tester

Kör enhetstesterna med:

```sh
npm test
```
