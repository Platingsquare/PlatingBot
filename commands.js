import 'dotenv/config';
import { InstallGlobalCommands } from './utils.js';

const INTEGER_OPTION = 4;
const STRING_OPTION = 3;

const COMMANDS = [
  {
    name: 'calculate',
    description: 'Calculate a simple math expression',
    options: [
      {
        type: STRING_OPTION,
        name: 'expression',
        description: 'Example: (12 + 4) / 2',
        required: true,
        max_length: 100,
      },
    ],
  },
  {
    name: 'groups',
    description: 'Shuffle participants into groups',
    options: [
      {
        type: STRING_OPTION,
        name: 'participants',
        description: 'Names separated by commas',
        required: true,
        max_length: 1000,
      },
      {
        type: INTEGER_OPTION,
        name: 'group_count',
        description: 'Number of groups (1–20)',
        required: true,
        min_value: 1,
        max_value: 20,
      },
      {
        type: INTEGER_OPTION,
        name: 'people_per_group',
        description: 'Exact number of people in each group (1–25)',
        required: true,
        min_value: 1,
        max_value: 25,
      },
    ],
  },
  {
    name: 'timer',
    description: 'Start a timer (up to 14 minutes)',
    options: [
      {
        type: INTEGER_OPTION,
        name: 'seconds',
        description: 'Time in seconds (1–840)',
        required: true,
        min_value: 1,
        max_value: 840,
      },
    ],
  },
  {
    name: 'countdown',
    description: 'Start a countdown with a live Discord clock',
    options: [
      {
        type: INTEGER_OPTION,
        name: 'seconds',
        description: 'Time in seconds (1–840)',
        required: true,
        min_value: 1,
        max_value: 840,
      },
    ],
  },
  {
    name: 'higher-lower',
    description: 'Play Higher or Lower with interactive buttons',
  },
  {
    name: 'word-of-the-day',
    description: 'Show today’s Swedish word and its meaning',
  },
  {
    name: 'name-picker',
    description: 'Pick a random name from a list',
    options: [
      {
        type: STRING_OPTION,
        name: 'names',
        description: 'Names separated by commas',
        required: true,
        max_length: 1000,
      },
    ],
  },
  {
    name: 'password',
    description: 'Generate a random password without letter sequences',
    options: [
      {
        type: INTEGER_OPTION,
        name: 'length',
        description: 'Length in characters (10–25)',
        required: true,
        min_value: 10,
        max_value: 25,
      },
    ],
  },
  {
    name: 'pomodoro',
    description: 'Start a Pomodoro study timer',
    options: [
      {
        type: INTEGER_OPTION,
        name: 'focus_minutes',
        description: 'Minutes per focus session (default 25, max 120)',
        required: false,
        min_value: 1,
        max_value: 120,
      },
      {
        type: INTEGER_OPTION,
        name: 'break_minutes',
        description: 'Minutes per break (default 5, max 60)',
        required: false,
        min_value: 1,
        max_value: 60,
      },
      {
        type: INTEGER_OPTION,
        name: 'rounds',
        description: 'Number of focus sessions (default 4, max 8)',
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
  throw new Error('APP_ID and DISCORD_TOKEN must be set in .env before registering commands.');
}

await InstallGlobalCommands(process.env.APP_ID, COMMANDS);
console.log(`Registered ${COMMANDS.length} slash commands.`);
