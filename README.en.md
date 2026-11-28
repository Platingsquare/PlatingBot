# PlatingBot

PlatingBot is a Discord bot with small tools for maths, group assignments, timers, studying, and games. Use it by typing `/` in Discord and selecting a command. You do not need programming experience to use the bot, but setting it up requires following the steps below.

**[Läs guiden på svenska](./README.md).**

## What can the bot do?

| Command | What it does | Example |
| --- | --- | --- |
| `/calculate` | Calculates expressions using `+`, `-`, `*`, `/`, and parentheses. | `expression: (12 + 4) / 2` returns `8`. |
| `/groups` | Shuffles participants into equally sized groups. The participant count must match exactly. | 6 names, `group_count: 3`, `people_per_group: 2`. |
| `/timer` | Sends a message when the timer ends. Choose 1–840 seconds. | `seconds: 60` |
| `/countdown` | Shows a live Discord countdown and sends a message when it ends. Choose 1–840 seconds. | `seconds: 300` |
| `/higher-lower` | A button game: guess whether the next number will be higher or lower. Only the person who starts can play. | Start the game and press **Higher** or **Lower**. |
| `/word-of-the-day` | Shows a Swedish word and its English definition. The built-in word list rotates daily by UTC date. | Type `/word-of-the-day`. |
| `/name-picker` | Randomly picks one name from your list. Enter at least two comma-separated names. | `names: Ada, Bo, Cleo` |
| `/password` | Generates a random 10–25 character password with uppercase and lowercase letters and at least two special characters. No two letters appear next to each other. The reply is private to you. | `length: 16` |
| `/pomodoro` | Starts focus sessions with breaks. The default is four 25-minute sessions with five-minute breaks between them. | Optionally change `focus_minutes`, `break_minutes`, or `rounds`. |

Pomodoro settings allow 1–120 focus minutes, 1–60 break minutes, and 1–8 rounds. The person who starts a session can stop it with the button. Pomodoro notifications are posted in the same server channel where the session started.

**About password words:** No finite dictionary can guarantee that a random string will never resemble a word in every language, transliteration, or writing system. The generator uses only ASCII letters, digits, and a limited set of special characters; it rejects common weak words and simple sequences, never puts two letters next to each other, and does not include the dot used in Morse code. This prevents ordinary contiguous words, but it is not a universal linguistic guarantee. The bot generates a password for you; it does not store or manage passwords.

**Timers:** Timers and Pomodoro sessions are held in the app's memory. They require the app to stay running and are not restored after a restart. Pomodoro also needs permission to send messages in the channel.

## Set up the bot

You will need:

- Node.js 18 or later (npm is included with Node.js).
- A Discord server where you have permission to add a bot.
- A Discord application and its Application ID, bot token, and Public Key.
- A public HTTPS address for the app. For local development, a tunnel such as ngrok can forward requests to your computer.

### 1. Install the project

Open a terminal in the project folder and run:

```sh
npm install
```

### 2. Create a Discord application

1. Open the [Discord Developer Portal](https://discord.com/developers/applications) and create an application.
2. On the application's **General Information** page, copy the **Application ID** and **Public Key**.
3. On the **Bot** page, create or reset the bot token. Treat it like a password: never share it or commit it to GitHub.
4. Create a `.env` file in the project root. Copy the contents of `.env.sample` and replace the example values:

   ```env
   APP_ID=your_application_id
   DISCORD_TOKEN=your_secret_bot_token
   PUBLIC_KEY=your_public_key
   ```

   `.env` is ignored by Git and must not be shared. Do not include angle brackets around the values.

### 3. Invite the bot to your server

In the Developer Portal, open **Installation** or **OAuth2 URL Generator**. Select the `bot` and `applications.commands` scopes, choose the **Send Messages** permission, open the generated install link, and add the bot to your server. Pomodoro needs permission to send messages in the channel where it is used.

### 4. Make the app reachable by Discord

Discord sends commands to your app through a public HTTPS endpoint.

1. Open a terminal in the project folder, start the app, and leave it running:

   ```sh
   npm start
   ```

2. Start a public HTTPS tunnel that forwards requests to port `3000` on your computer.
3. Copy the tunnel's HTTPS address.
4. In the Developer Portal, open **General Information** and set **Interactions Endpoint URL** to that address followed by `/interactions`. Example: `https://your-address.example/interactions`.
5. Save. The app must already be running when Discord tests the endpoint; PlatingBot responds to the verification request automatically.

If port `3000` is already in use, set the `PORT` environment variable to another port and configure the tunnel to forward to that same port.

### 5. Register slash commands

While the app is running in the first terminal, open a second terminal in the project folder and run:

```sh
npm run register
```

Registration replaces the bot's previous global command list, so the old Swedish command names are replaced by the English ones. Commands are global and may take a little while to appear in Discord. Keep the app and tunnel running while you use the bot. Type `/` in a server channel and select a PlatingBot command.

## How it works

1. You select a slash command in Discord and fill in any options.
2. Discord sends the interaction to your app's `/interactions` endpoint.
3. The app verifies the request, performs the calculation or random selection, and replies to Discord.
4. Buttons in Higher or Lower and Pomodoro send new interactions when clicked. Timers wait in the running app and send a message when the time is up.

## Troubleshooting

**I cannot see the commands.** Check that `npm run register` completed successfully, the app was installed with the `applications.commands` scope, and you are using the right server. Wait a little after registration.

**The command does not respond.** Make sure `npm start` is running, the HTTPS tunnel is active, and the **Interactions Endpoint URL** ends in `/interactions`. Check the terminal output for errors.

**A timer stopped working.** Timers are not saved permanently. If the app or computer stops before the timer ends, start the timer again.

**Group creation rejects my list.** The number of names must equal the number of groups multiplied by the number of people per group. For example, three groups of two need exactly six names.

## Tests

Run the project's tests with:

```sh
npm test
```
