import 'dotenv/config';
import { randomInt, randomUUID } from 'node:crypto';
import express from 'express';
import {
  ButtonStyleTypes,
  InteractionResponseFlags,
  InteractionResponseType,
  InteractionType,
  MessageComponentTypes,
  verifyKeyMiddleware,
} from 'discord-interactions';
import {
  createGroups,
  createPomodoroPlan,
  evaluateExpression,
  generatePassword,
  getWordOfTheDay,
  pickName,
} from './features.js';

const app = express();
const PORT = process.env.PORT || 3000;
const MAX_TIMER_SECONDS = 14 * 60;
const activeGames = new Map();
const activePomodoros = new Map();

function getUserId(interaction) {
  return interaction.member?.user?.id ?? interaction.user?.id;
}

function getOption(options, name) {
  return options?.find((option) => option.name === name)?.value;
}

function textResponse(content, ephemeral = false) {
  return {
    type: InteractionResponseType.CHANNEL_MESSAGE_WITH_SOURCE,
    data: {
      content,
      allowed_mentions: { parse: [] },
      ...(ephemeral ? { flags: InteractionResponseFlags.EPHEMERAL } : {}),
    },
  };
}

function gameResponse(content, buttons = [], includeV2Flag = true) {
  const components = [
    { type: MessageComponentTypes.TEXT_DISPLAY, content },
  ];

  if (buttons.length > 0) {
    components.push({
      type: MessageComponentTypes.ACTION_ROW,
      components: buttons,
    });
  }

  return {
    ...(includeV2Flag ? { flags: InteractionResponseFlags.IS_COMPONENTS_V2 } : {}),
    allowed_mentions: { parse: [] },
    components,
  };
}

function higherLowerButtons(gameId, current) {
  const buttons = [];
  if (current < 100) {
    buttons.push({
      type: MessageComponentTypes.BUTTON,
      custom_id: `higher-lower:higher:${gameId}`,
      label: 'Higher',
      style: ButtonStyleTypes.PRIMARY,
    });
  }
  if (current > 1) {
    buttons.push({
      type: MessageComponentTypes.BUTTON,
      custom_id: `higher-lower:lower:${gameId}`,
      label: 'Lower',
      style: ButtonStyleTypes.PRIMARY,
    });
  }
  return buttons;
}

async function sendChannelMessage(channelId, content, userId) {
  const response = await fetch(`https://discord.com/api/v10/channels/${channelId}/messages`, {
    method: 'POST',
    headers: {
      Authorization: `Bot ${process.env.DISCORD_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      content,
      allowed_mentions: { users: [userId] },
    }),
  });

  if (!response.ok) {
    const details = await response.text();
    throw new Error(`Discord returned ${response.status}: ${details}`);
  }
}

function schedulePomodoroPhase(sessionId, phaseIndex) {
  const session = activePomodoros.get(sessionId);
  if (!session) return;

  const phase = session.phases[phaseIndex];
  session.timeout = setTimeout(() => {
    void completePomodoroPhase(sessionId, phaseIndex);
  }, phase.minutes * 60 * 1000);
}

async function completePomodoroPhase(sessionId, phaseIndex) {
  const session = activePomodoros.get(sessionId);
  if (!session) return;

  const nextIndex = phaseIndex + 1;
  if (nextIndex >= session.phases.length) {
    activePomodoros.delete(sessionId);
    try {
      await sendChannelMessage(
        session.channelId,
        `<@${session.userId}> Your Pomodoro is complete! Well done.`,
        session.userId,
      );
    } catch (error) {
      console.error('Could not send Pomodoro notification:', error);
    }
    return;
  }

  const nextPhase = session.phases[nextIndex];
  const message = nextPhase.type === 'break'
    ? `<@${session.userId}> Focus session complete! Your ${nextPhase.minutes}-minute break starts now.`
    : `<@${session.userId}> Break is over! Focus session ${Math.floor(nextIndex / 2) + 1} of ${session.rounds} starts now (${nextPhase.minutes} minutes).`;

  try {
    await sendChannelMessage(session.channelId, message, session.userId);
  } catch (error) {
    console.error('Could not send Pomodoro notification:', error);
  }

  schedulePomodoroPhase(sessionId, nextIndex);
}

function startPomodoro(interaction, options) {
  const focusMinutes = getOption(options, 'focus_minutes') ?? 25;
  const breakMinutes = getOption(options, 'break_minutes') ?? 5;
  const rounds = getOption(options, 'rounds') ?? 4;
  let phases;

  try {
    phases = createPomodoroPlan(focusMinutes, breakMinutes, rounds);
  } catch (error) {
    return textResponse(error.message, true);
  }

  const userId = getUserId(interaction);
  const channelId = interaction.channel_id;
  if (!userId || !channelId || !interaction.guild_id) {
    return textResponse('Pomodoro works in a server channel where the bot can send messages.', true);
  }
  if (!process.env.DISCORD_TOKEN) {
    throw new Error('DISCORD_TOKEN is missing; Pomodoro needs the bot token to send channel notifications.');
  }

  const sessionId = randomUUID().replaceAll('-', '');
  activePomodoros.set(sessionId, { userId, channelId, phases, rounds });
  schedulePomodoroPhase(sessionId, 0);

  return {
    type: InteractionResponseType.CHANNEL_MESSAGE_WITH_SOURCE,
    data: {
      content: `<@${userId}> Pomodoro started: **${focusMinutes} min focus**, **${breakMinutes} min breaks**, **${rounds} focus sessions**. Your first session starts now.`,
      allowed_mentions: { parse: [] },
      components: [
        {
          type: MessageComponentTypes.ACTION_ROW,
          components: [
            {
              type: MessageComponentTypes.BUTTON,
              custom_id: `pomodoro:cancel:${sessionId}`,
              label: 'Stop Pomodoro',
              style: ButtonStyleTypes.DANGER,
            },
          ],
        },
      ],
    },
  };
}

function sendTimerCompletion(applicationId, token, userId) {
  const endpoint = `https://discord.com/api/v10/webhooks/${applicationId}/${token}`;
  fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      content: `<@${userId}> Your timer is complete!`,
      allowed_mentions: { parse: [] },
    }),
  }).then(async (response) => {
    if (!response.ok) {
      const details = await response.text();
      throw new Error(`Discord returned ${response.status}: ${details}`);
    }
  }).catch((error) => {
    console.error('Could not send timer notification:', error);
  });
}

function startTimer(interaction, seconds, countdown) {
  if (!Number.isInteger(seconds) || seconds < 1 || seconds > MAX_TIMER_SECONDS) {
    return textResponse('Time must be between 1 and 840 seconds.', true);
  }

  const userId = getUserId(interaction);
  if (!userId || !process.env.APP_ID) {
    throw new Error('Could not identify the user or APP_ID for the timer.');
  }

  const endTime = Math.floor(Date.now() / 1000) + seconds;
  const initialMessage = countdown
    ? `Countdown started for <@${userId}>. It ends <t:${endTime}:R>.`
    : `Timer started for <@${userId}>: ${seconds} seconds.`;

  setTimeout(
    () => sendTimerCompletion(process.env.APP_ID, interaction.token, userId),
    seconds * 1000,
  );
  return textResponse(initialMessage);
}

function handleCommand(interaction) {
  const { name, options } = interaction.data;

  if (name === 'calculate') {
    const expression = getOption(options, 'expression');
    try {
      const result = evaluateExpression(expression);
      return textResponse(`\`${expression}\` = **${result.toLocaleString('en-US', {
        maximumFractionDigits: 12,
      })}**`);
    } catch (error) {
      return textResponse(error.message, true);
    }
  }

  if (name === 'groups') {
    try {
      const groups = createGroups(
        getOption(options, 'participants'),
        getOption(options, 'group_count'),
        getOption(options, 'people_per_group'),
      );
      const content = groups
        .map((group, index) => `**Group ${index + 1}**\n${group.map((name) => `• ${name}`).join('\n')}`)
        .join('\n\n');
      return textResponse(content);
    } catch (error) {
      return textResponse(error.message, true);
    }
  }

  if (name === 'timer' || name === 'countdown') {
    return startTimer(interaction, getOption(options, 'seconds'), name === 'countdown');
  }

  if (name === 'higher-lower') {
    const userId = getUserId(interaction);
    if (!userId) {
      throw new Error('Could not identify the user who started the game.');
    }

    const gameId = randomUUID().replaceAll('-', '');
    const current = randomInt(1, 101);
    const timeout = setTimeout(() => activeGames.delete(gameId), 15 * 60 * 1000);
    activeGames.set(gameId, { userId, current, score: 0, timeout });

    return {
      type: InteractionResponseType.CHANNEL_MESSAGE_WITH_SOURCE,
      data: gameResponse(
        `<@${userId}> is playing Higher or Lower!\nCurrent number: **${current}**\nWill the next number be higher or lower?`,
        higherLowerButtons(gameId, current),
      ),
    };
  }

  if (name === 'word-of-the-day') {
    const { word, definition } = getWordOfTheDay();
    const today = new Date().toLocaleDateString('en-CA', { timeZone: 'UTC' });
    return textResponse(`**Swedish word of the day (${today}): ${word}**\n${definition}`);
  }

  if (name === 'name-picker') {
    try {
      return textResponse(`🎲 I pick: **${pickName(getOption(options, 'names'))}**`);
    } catch (error) {
      return textResponse(error.message, true);
    }
  }

  if (name === 'password') {
    try {
      const password = generatePassword(getOption(options, 'length'));
      return textResponse(`Your generated password (${password.length} characters):\n\`${password}\``, true);
    } catch (error) {
      return textResponse(error.message, true);
    }
  }

  if (name === 'pomodoro') {
    return startPomodoro(interaction, options);
  }

  return textResponse('That command is not recognized.', true);
}

function handleGameButton(interaction) {
  if (interaction.data.custom_id.startsWith('pomodoro:cancel:')) {
    const sessionId = interaction.data.custom_id.split(':')[2];
    const session = activePomodoros.get(sessionId);
    if (!session) {
      return textResponse('This Pomodoro session has already ended.', true);
    }
    if (getUserId(interaction) !== session.userId) {
      return textResponse('Only the person who started this session can stop it.', true);
    }

    clearTimeout(session.timeout);
    activePomodoros.delete(sessionId);
    return {
      type: InteractionResponseType.UPDATE_MESSAGE,
      data: {
        content: 'Pomodoro session stopped.',
        components: [],
        allowed_mentions: { parse: [] },
      },
    };
  }

  const [prefix, guess, gameId] = interaction.data.custom_id.split(':');
  const game = activeGames.get(gameId);
  const userId = getUserId(interaction);

  if (prefix !== 'higher-lower' || !game) {
    return textResponse('This game has expired. Start a new one with /higher-lower.', true);
  }
  if (userId !== game.userId) {
    return textResponse('This game belongs to someone else.', true);
  }

  const next = randomInt(1, 101);
  const correct = guess === 'higher'
    ? next > game.current
    : guess === 'lower' && next < game.current;

  if (!correct) {
    clearTimeout(game.timeout);
    activeGames.delete(gameId);
    return {
      type: InteractionResponseType.UPDATE_MESSAGE,
      data: gameResponse(
        `Game over! The number was **${next}**. You got **${game.score}** correct in a row. Start a new game with /higher-lower.`,
        [],
        false,
      ),
    };
  }

  game.current = next;
  game.score++;
  return {
    type: InteractionResponseType.UPDATE_MESSAGE,
    data: gameResponse(
      `Correct! The number was **${next}**. Streak: **${game.score}**.\nWill the next number be higher or lower?`,
      higherLowerButtons(gameId, next),
      false,
    ),
  };
}

app.post('/interactions', verifyKeyMiddleware(process.env.PUBLIC_KEY), (req, res) => {
  const { type } = req.body;

  if (type === InteractionType.PING) {
    return res.send({ type: InteractionResponseType.PONG });
  }

  try {
    if (type === InteractionType.APPLICATION_COMMAND) {
      return res.send(handleCommand(req.body));
    }
    if (type === InteractionType.MESSAGE_COMPONENT) {
      return res.send(handleGameButton(req.body));
    }

    console.error('Unknown interaction type:', type);
    return res.status(400).json({ error: 'unknown interaction type' });
  } catch (error) {
    console.error('Could not handle Discord interaction:', error);
    return res.status(500).json({ error: 'interaction failed' });
  }
});

app.listen(PORT, () => {
  console.log('Listening on port', PORT);
});
