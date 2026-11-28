import 'dotenv/config';
import { InstallGlobalCommands } from './utils.js';

const INTEGER_OPTION = 4;
const STRING_OPTION = 3;

const COMMANDS = [
  {
    name: 'rakna',
    description: 'Räkna ut ett enkelt matematiskt uttryck',
    options: [
      {
        type: STRING_OPTION,
        name: 'uttryck',
        description: 'Exempel: (12 + 4) / 2',
        required: true,
        max_length: 100,
      },
    ],
  },
  {
    name: 'grupper',
    description: 'Blanda deltagare i grupper',
    options: [
      {
        type: STRING_OPTION,
        name: 'deltagare',
        description: 'Namn separerade med kommatecken',
        required: true,
        max_length: 1000,
      },
      {
        type: INTEGER_OPTION,
        name: 'antal_grupper',
        description: 'Antal grupper (1–20)',
        required: true,
        min_value: 1,
        max_value: 20,
      },
      {
        type: INTEGER_OPTION,
        name: 'personer_per_grupp',
        description: 'Exakt antal personer i varje grupp (1–25)',
        required: true,
        min_value: 1,
        max_value: 25,
      },
    ],
  },
  {
    name: 'timer',
    description: 'Starta en timer (högst 14 minuter)',
    options: [
      {
        type: INTEGER_OPTION,
        name: 'sekunder',
        description: 'Tid i sekunder (1–840)',
        required: true,
        min_value: 1,
        max_value: 840,
      },
    ],
  },
  {
    name: 'nedrakning',
    description: 'Starta en nedräkning med en live-klocka',
    options: [
      {
        type: INTEGER_OPTION,
        name: 'sekunder',
        description: 'Tid i sekunder (1–840)',
        required: true,
        min_value: 1,
        max_value: 840,
      },
    ],
  },
  {
    name: 'higherlower',
    description: 'Spela Högre eller lägre med interaktiva knappar',
  },
  {
    name: 'ordet',
    description: 'Visa dagens svenska ord och dess betydelse',
  },
  {
    name: 'namnvaljare',
    description: 'Välj ett slumpmässigt namn från en lista',
    options: [
      {
        type: STRING_OPTION,
        name: 'namn',
        description: 'Namn separerade med kommatecken',
        required: true,
        max_length: 1000,
      },
    ],
  },
  {
    name: 'losenord',
    description: 'Skapa ett slumpmässigt lösenord utan ord',
    options: [
      {
        type: INTEGER_OPTION,
        name: 'langd',
        description: 'Längd i tecken (10–25)',
        required: true,
        min_value: 10,
        max_value: 25,
      },
    ],
  },
  {
    name: 'pomodoro',
    description: 'Starta en Pomodoro-studieklocka med pauser',
    options: [
      {
        type: INTEGER_OPTION,
        name: 'fokusminuter',
        description: 'Minuter per fokuspass (standard 25, max 120)',
        required: false,
        min_value: 1,
        max_value: 120,
      },
      {
        type: INTEGER_OPTION,
        name: 'pausminuter',
        description: 'Minuter per paus (standard 5, max 60)',
        required: false,
        min_value: 1,
        max_value: 60,
      },
      {
        type: INTEGER_OPTION,
        name: 'rundor',
        description: 'Antal fokuspass (standard 4, max 8)',
        required: false,
        min_value: 1,
        max_value: 8,
      },
    ],
  },
];

for (const command of COMMANDS) {
  command.type = 1;
  command.integration_types = [0, 1];
  command.contexts = [0, 1, 2];
}

if (!process.env.APP_ID || !process.env.DISCORD_TOKEN) {
  throw new Error('APP_ID och DISCORD_TOKEN måste anges i .env innan kommandon registreras.');
}

await InstallGlobalCommands(process.env.APP_ID, COMMANDS);
console.log(`Registrerade ${COMMANDS.length} slash-kommandon.`);
