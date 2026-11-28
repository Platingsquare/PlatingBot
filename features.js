import { randomInt } from 'node:crypto';

export function evaluateExpression(expression) {
  if (typeof expression !== 'string' || expression.length === 0 || expression.length > 100) {
    throw new Error('Enter an expression of up to 100 characters.');
  }

  expression = expression.trim();
  if (expression.length === 0) {
    throw new Error('Enter a math expression.');
  }

  const tokens = [];
  const tokenPattern = /\s*(?:(\d+(?:\.\d*)?|\.\d+)|([()+\-*/]))/gy;
  let position = 0;

  while (position < expression.length) {
    tokenPattern.lastIndex = position;
    const match = tokenPattern.exec(expression);
    if (!match) {
      throw new Error('The expression contains an unsupported character.');
    }

    tokens.push(match[1] === undefined ? match[2] : Number(match[1]));
    position = tokenPattern.lastIndex;
  }

  let index = 0;
  const peek = () => tokens[index];
  const consume = () => tokens[index++];
  const finite = (value) => {
    if (!Number.isFinite(value)) {
      throw new Error('The result is too large or is not a valid number.');
    }
    return value;
  };

  function parsePrimary() {
    const token = consume();

    if (typeof token === 'number') {
      return token;
    }

    if (token === '(') {
      const value = parseExpression();
      if (consume() !== ')') {
        throw new Error('En parentes saknas.');
      }
      return value;
    }

    throw new Error('The expression is incomplete or invalid.');
  }

  function parseUnary() {
    if (peek() === '+') {
      consume();
      return parseUnary();
    }
    if (peek() === '-') {
      consume();
      return -parseUnary();
    }
    return parsePrimary();
  }

  function parseTerm() {
    let value = parseUnary();

    while (peek() === '*' || peek() === '/') {
      const operator = consume();
      const right = parseUnary();
      if (operator === '/' && right === 0) {
        throw new Error('Division by zero is not allowed.');
      }
      value = finite(operator === '*' ? value * right : value / right);
    }

    return value;
  }

  function parseExpression() {
    let value = parseTerm();

    while (peek() === '+' || peek() === '-') {
      const operator = consume();
      const right = parseTerm();
      value = finite(operator === '+' ? value + right : value - right);
    }

    return value;
  }

  if (tokens.length === 0) {
    throw new Error('Enter a math expression.');
  }

  const result = parseExpression();
  if (index !== tokens.length) {
    throw new Error('The expression is invalid. Check the operators and parentheses.');
  }
  return finite(result);
}

export function createGroups(participantInput, groupCount, peoplePerGroup) {
  if (typeof participantInput !== 'string' || participantInput.length > 1000) {
    throw new Error('The participant list must be 1,000 characters or fewer.');
  }

  const participants = participantInput
    .split(/[,\n]/)
    .map((name) => name.trim())
    .filter(Boolean);

  if (participants.length < 2 || participants.length > 100) {
    throw new Error('Enter between 2 and 100 participants, separated by commas.');
  }
  if (!Number.isInteger(groupCount) || groupCount < 1 || groupCount > 20) {
    throw new Error('The number of groups must be between 1 and 20.');
  }
  if (!Number.isInteger(peoplePerGroup) || peoplePerGroup < 1 || peoplePerGroup > 25) {
    throw new Error('People per group must be between 1 and 25.');
  }
  if (participants.length !== groupCount * peoplePerGroup) {
    throw new Error(
      `You entered ${participants.length} participants, but ${groupCount} groups with ${peoplePerGroup} people require ${groupCount * peoplePerGroup}.`,
    );
  }

  for (let index = participants.length - 1; index > 0; index--) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [participants[index], participants[swapIndex]] = [participants[swapIndex], participants[index]];
  }

  return Array.from({ length: groupCount }, (_, index) =>
    participants.slice(index * peoplePerGroup, (index + 1) * peoplePerGroup),
  );
}

export function pickName(nameInput) {
  const names = parseNameList(nameInput);
  if (names.length < 2 || names.length > 100) {
    throw new Error('Enter between 2 and 100 names, separated by commas.');
  }
  return names[randomInt(names.length)];
}

function parseNameList(input) {
  if (typeof input !== 'string' || input.length > 1000) {
    throw new Error('The list must be 1,000 characters or fewer.');
  }
  return input
    .split(/[,\n]/)
    .map((name) => name.trim())
    .filter(Boolean);
}

const WORDS_OF_THE_DAY = [
  ['eftertanke', 'a moment spent thinking something through carefully'],
  ['glänta', 'a small clearing in a forest'],
  ['omtanke', 'showing care and consideration for someone'],
  ['skymning', 'the time when day turns into evening'],
  ['hänföra', 'to make someone feel delighted or impressed'],
  ['varsam', 'careful and considerate in manner'],
  ['upptäcka', 'to find or notice something new'],
  ['stillhet', 'an absence of sound and movement'],
  ['sällskap', 'people who are spending time together'],
  ['gnista', 'a tiny burning particle, or the start of something'],
  ['uthållig', 'able to keep going for a long time'],
  ['förundran', 'a feeling of surprise and admiration'],
  ['morgonrodnad', 'the red light in the sky before sunrise'],
  ['klurig', 'requiring thought or being a little tricky'],
  ['fridfull', 'calm and free from worry'],
  ['vägskäl', 'a place where a road divides, or an important choice'],
  ['skörda', 'to gather crops that have grown in a field'],
  ['nyfiken', 'eager to know and learn more'],
  ['tillvaro', 'life or the way someone lives'],
  ['mångsidig', 'able to be used or work in several ways'],
  ['samsas', 'to get along and share something'],
  ['förnimma', 'to faintly notice or perceive something'],
  ['hoppfull', 'believing that something good may happen'],
  ['varsko', 'to notify or warn someone in advance'],
  ['ögonblick', 'a very short moment'],
  ['berest', 'having travelled to many places'],
  ['förnimbar', 'able to be felt or perceived'],
  ['klenod', 'a particularly valuable or cherished object'],
  ['sinnrik', 'cleverly and ingeniously designed'],
  ['svepa', 'to move quickly and smoothly across or past something'],
  ['lärorik', 'providing new knowledge or understanding'],
];

export function getWordOfTheDay(date = new Date()) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    throw new Error('The date must be valid.');
  }

  const utcDay = Math.floor(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) / 86_400_000);
  const index = ((utcDay % WORDS_OF_THE_DAY.length) + WORDS_OF_THE_DAY.length) % WORDS_OF_THE_DAY.length;
  const [word, definition] = WORDS_OF_THE_DAY[index];
  return { word, definition };
}

const PASSWORD_UPPERCASE = 'BCDEFGHJKLMNPQRSTUVWXYZ';
const PASSWORD_LOWERCASE = 'bcdefghjklmnopqrstuvwxyz';
const PASSWORD_DIGITS = '23456789';
const PASSWORD_SPECIALS = '!@#$%&*+-_=';
const BLOCKED_PASSWORD_FRAGMENTS = [
  'admin',
  'administrator',
  'default',
  'guest',
  'letmein',
  'login',
  'password',
  'qwerty',
  'root',
  'secret',
  'user',
  'welcome',
];
const BLOCKED_PASSWORD_SEQUENCES = ['2345', '3456', '4567', '5678', '6789', '9876', '8765', '7654', '6543', '5432'];

function randomCharacter(characters) {
  return characters[randomInt(characters.length)];
}

function containsCommonPasswordPattern(password) {
  const normalized = password.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g, '');
  return BLOCKED_PASSWORD_FRAGMENTS.some((fragment) => normalized.includes(fragment))
    || BLOCKED_PASSWORD_SEQUENCES.some((sequence) => normalized.includes(sequence))
    || /(.)\1{3,}/.test(normalized);
}

export function generatePassword(length) {
  if (!Number.isInteger(length) || length < 10 || length > 25) {
    throw new Error('Password length must be between 10 and 25 characters.');
  }

  for (let attempt = 0; attempt < 100; attempt++) {
    const startWithLetter = randomInt(2) === 0;
    const letterSlots = [];
    const separatorSlots = [];

    for (let index = 0; index < length; index++) {
      const isLetterSlot = (index % 2 === 0) === startWithLetter;
      (isLetterSlot ? letterSlots : separatorSlots).push(index);
    }

    if (letterSlots.length < 2 || separatorSlots.length < 2) {
      throw new Error('Password must be at least 10 characters long.');
    }

    const characters = Array(length);
    const uppercaseSlot = randomInt(letterSlots.length);
    let lowercaseSlot = randomInt(letterSlots.length - 1);
    if (lowercaseSlot >= uppercaseSlot) lowercaseSlot++;

    for (const [index, slot] of letterSlots.entries()) {
      characters[slot] = index === uppercaseSlot
        ? randomCharacter(PASSWORD_UPPERCASE)
        : index === lowercaseSlot
          ? randomCharacter(PASSWORD_LOWERCASE)
          : randomCharacter(`${PASSWORD_UPPERCASE}${PASSWORD_LOWERCASE}`);
    }

    const specialCount = randomInt(2, separatorSlots.length + 1);
    for (let index = separatorSlots.length - 1; index > 0; index--) {
      const swapIndex = randomInt(index + 1);
      [separatorSlots[index], separatorSlots[swapIndex]] = [separatorSlots[swapIndex], separatorSlots[index]];
    }

    for (const [index, slot] of separatorSlots.entries()) {
      characters[slot] = index < specialCount
        ? randomCharacter(PASSWORD_SPECIALS)
        : randomCharacter(PASSWORD_DIGITS);
    }

    const password = characters.join('');
    if (!containsCommonPasswordPattern(password)) {
      return password;
    }
  }

  throw new Error('Could not generate a password that meets all safety checks. Please try again.');
}

export function createPomodoroPlan(focusMinutes = 25, breakMinutes = 5, rounds = 4) {
  if (!Number.isInteger(focusMinutes) || focusMinutes < 1 || focusMinutes > 120) {
    throw new Error('Focus time must be between 1 and 120 minutes.');
  }
  if (!Number.isInteger(breakMinutes) || breakMinutes < 1 || breakMinutes > 60) {
    throw new Error('Break time must be between 1 and 60 minutes.');
  }
  if (!Number.isInteger(rounds) || rounds < 1 || rounds > 8) {
    throw new Error('The number of Pomodoro rounds must be between 1 and 8.');
  }

  return Array.from({ length: rounds }, (_, index) => [
    { type: 'focus', minutes: focusMinutes },
    ...(index < rounds - 1 ? [{ type: 'break', minutes: breakMinutes }] : []),
  ]).flat();
}
