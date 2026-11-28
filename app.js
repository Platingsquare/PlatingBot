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
      custom_id: `higherlower:higher:${gameId}`,
      label: 'Högre',
      style: ButtonStyleTypes.PRIMARY,
    });
  }
  if (current > 1) {
    buttons.push({
      type: MessageComponentTypes.BUTTON,
      custom_id: `higherlower:lower:${gameId}`,
      label: 'Lägre',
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
    throw new Error(`Discord svarade ${response.status}: ${details}`);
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
        `<@${session.userId}> Ditt Pomodoro-pass är klart! Bra jobbat.`,
        session.userId,
      );
    } catch (error) {
      console.error('Kunde inte skicka Pomodoro-aviseringen:', error);
    }
    return;
  }

  const nextPhase = session.phases[nextIndex];
  const message = nextPhase.type === 'break'
    ? `<@${session.userId}> Fokuspasset är klart! Paus i ${nextPhase.minutes} minuter börjar nu.`
    : `<@${session.userId}> Pausen är slut! Fokuspass ${Math.floor(nextIndex / 2) + 1} av ${session.rounds} börjar nu (${nextPhase.minutes} minuter).`;

  try {
    await sendChannelMessage(session.channelId, message, session.userId);
  } catch (error) {
    console.error('Kunde inte skicka Pomodoro-aviseringen:', error);
  }

  schedulePomodoroPhase(sessionId, nextIndex);
}

function startPomodoro(interaction, options) {
  const focusMinutes = getOption(options, 'fokusminuter') ?? 25;
  const breakMinutes = getOption(options, 'pausminuter') ?? 5;
  const rounds = getOption(options, 'rundor') ?? 4;
  let phases;

  try {
    phases = createPomodoroPlan(focusMinutes, breakMinutes, rounds);
  } catch (error) {
    return textResponse(error.message, true);
  }

  const userId = getUserId(interaction);
  const channelId = interaction.channel_id;
  if (!userId || !channelId || !interaction.guild_id) {
    return textResponse('Pomodoro fungerar i en serverkanal där botten kan skicka meddelanden.', true);
  }
  if (!process.env.DISCORD_TOKEN) {
    throw new Error('DISCORD_TOKEN saknas; Pomodoro behöver botens kanalbehörighet för aviseringar.');
  }

  const sessionId = randomUUID().replaceAll('-', '');
  activePomodoros.set(sessionId, { userId, channelId, phases, rounds });
  schedulePomodoroPhase(sessionId, 0);

  return {
    type: InteractionResponseType.CHANNEL_MESSAGE_WITH_SOURCE,
    data: {
      content: `<@${userId}> Pomodoro startat: **${focusMinutes} min fokus**, **${breakMinutes} min paus**, **${rounds} fokuspass**. Första passet är igång nu.`,
      allowed_mentions: { parse: [] },
      components: [
        {
          type: MessageComponentTypes.ACTION_ROW,
          components: [
            {
              type: MessageComponentTypes.BUTTON,
              custom_id: `pomodoro:cancel:${sessionId}`,
              label: 'Avbryt Pomodoro',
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
      content: `<@${userId}> Din timer är klar!`,
      allowed_mentions: { parse: [] },
    }),
  }).then(async (response) => {
    if (!response.ok) {
      const details = await response.text();
      throw new Error(`Discord svarade ${response.status}: ${details}`);
    }
  }).catch((error) => {
    console.error('Kunde inte skicka timeraviseringen:', error);
  });
}

function startTimer(interaction, seconds, countdown) {
  if (!Number.isInteger(seconds) || seconds < 1 || seconds > MAX_TIMER_SECONDS) {
    return textResponse('Tiden måste vara mellan 1 och 840 sekunder.', true);
  }

  const userId = getUserId(interaction);
  if (!userId || !process.env.APP_ID) {
    throw new Error('Kunde inte läsa användare eller APP_ID för timern.');
  }

  const endTime = Math.floor(Date.now() / 1000) + seconds;
  const initialMessage = countdown
    ? `Nedräkning startad för <@${userId}>. Klart <t:${endTime}:R>.`
    : `Timer startad för <@${userId}>: ${seconds} sekunder.`;

  setTimeout(
    () => sendTimerCompletion(process.env.APP_ID, interaction.token, userId),
    seconds * 1000,
  );
  return textResponse(initialMessage);
}

function handleCommand(interaction) {
  const { name, options } = interaction.data;

  if (name === 'rakna') {
    const expression = getOption(options, 'uttryck');
    try {
      const result = evaluateExpression(expression);
      return textResponse(`\`${expression}\` = **${result.toLocaleString('sv-SE', {
        maximumFractionDigits: 12,
      })}**`);
    } catch (error) {
      return textResponse(error.message, true);
    }
  }

  if (name === 'grupper') {
    try {
      const groups = createGroups(
        getOption(options, 'deltagare'),
        getOption(options, 'antal_grupper'),
        getOption(options, 'personer_per_grupp'),
      );
      const content = groups
        .map((group, index) => `**Grupp ${index + 1}**\n${group.map((name) => `• ${name}`).join('\n')}`)
        .join('\n\n');
      return textResponse(content);
    } catch (error) {
      return textResponse(error.message, true);
    }
  }

  if (name === 'timer' || name === 'nedrakning') {
    return startTimer(interaction, getOption(options, 'sekunder'), name === 'nedrakning');
  }

  if (name === 'higherlower') {
    const userId = getUserId(interaction);
    if (!userId) {
      throw new Error('Kunde inte identifiera användaren som startade spelet.');
    }

    const gameId = randomUUID().replaceAll('-', '');
    const current = randomInt(1, 101);
    const timeout = setTimeout(() => activeGames.delete(gameId), 15 * 60 * 1000);
    activeGames.set(gameId, { userId, current, score: 0, timeout });

    return {
      type: InteractionResponseType.CHANNEL_MESSAGE_WITH_SOURCE,
      data: gameResponse(
        `<@${userId}> spelar Högre eller lägre!\nNuvarande tal: **${current}**\nVälj om nästa tal blir högre eller lägre.`,
        higherLowerButtons(gameId, current),
      ),
    };
  }

  if (name === 'ordet') {
    const { word, definition } = getWordOfTheDay();
    const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'UTC' });
    return textResponse(`**Dagens ord (${today}): ${word}**\n${definition}`);
  }

  if (name === 'namnvaljare') {
    try {
      return textResponse(`🎲 Jag väljer: **${pickName(getOption(options, 'namn'))}**`);
    } catch (error) {
      return textResponse(error.message, true);
    }
  }

  if (name === 'losenord') {
    try {
      const password = generatePassword(getOption(options, 'langd'));
      return textResponse(`Ditt slumpade lösenord (${password.length} tecken):\n\`${password}\``, true);
    } catch (error) {
      return textResponse(error.message, true);
    }
  }

  if (name === 'pomodoro') {
    return startPomodoro(interaction, options);
  }

  return textResponse('Det kommandot känns inte igen.', true);
}

function handleGameButton(interaction) {
  if (interaction.data.custom_id.startsWith('pomodoro:cancel:')) {
    const sessionId = interaction.data.custom_id.split(':')[2];
    const session = activePomodoros.get(sessionId);
    if (!session) {
      return textResponse('Det här Pomodoro-passet är redan avslutat.', true);
    }
    if (getUserId(interaction) !== session.userId) {
      return textResponse('Bara personen som startade passet kan avbryta det.', true);
    }

    clearTimeout(session.timeout);
    activePomodoros.delete(sessionId);
    return {
      type: InteractionResponseType.UPDATE_MESSAGE,
      data: {
        content: 'Pomodoro-passet har avbrutits.',
        components: [],
        allowed_mentions: { parse: [] },
      },
    };
  }

  const [prefix, guess, gameId] = interaction.data.custom_id.split(':');
  const game = activeGames.get(gameId);
  const userId = getUserId(interaction);

  if (prefix !== 'higherlower' || !game) {
    return textResponse('Det här spelet har gått ut. Starta ett nytt med /higherlower.', true);
  }
  if (userId !== game.userId) {
    return textResponse('Det här spelet tillhör någon annan.', true);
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
        `Spelet är slut! Talet blev **${next}**. Du hade **${game.score}** rätt i rad. Starta ett nytt med /higherlower.`,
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
      `Rätt! Talet blev **${next}**. Poäng i rad: **${game.score}**.\nBlir nästa tal högre eller lägre?`,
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

    console.error('Okänd interaktionstyp:', type);
    return res.status(400).json({ error: 'unknown interaction type' });
  } catch (error) {
    console.error('Kunde inte hantera Discord-interaktionen:', error);
    return res.status(500).json({ error: 'interaction failed' });
  }
});

app.listen(PORT, () => {
  console.log('Listening on port', PORT);
});
