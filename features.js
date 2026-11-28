import { randomInt } from 'node:crypto';

export function evaluateExpression(expression) {
  if (typeof expression !== 'string' || expression.length === 0 || expression.length > 100) {
    throw new Error('Skriv ett uttryck med högst 100 tecken.');
  }

  expression = expression.trim();
  if (expression.length === 0) {
    throw new Error('Skriv ett matematiskt uttryck.');
  }

  const tokens = [];
  const tokenPattern = /\s*(?:(\d+(?:\.\d*)?|\.\d+)|([()+\-*/]))/gy;
  let position = 0;

  while (position < expression.length) {
    tokenPattern.lastIndex = position;
    const match = tokenPattern.exec(expression);
    if (!match) {
      throw new Error('Uttrycket innehåller ett tecken som inte stöds.');
    }

    tokens.push(match[1] === undefined ? match[2] : Number(match[1]));
    position = tokenPattern.lastIndex;
  }

  let index = 0;
  const peek = () => tokens[index];
  const consume = () => tokens[index++];
  const finite = (value) => {
    if (!Number.isFinite(value)) {
      throw new Error('Resultatet är för stort eller inte ett giltigt tal.');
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

    throw new Error('Uttrycket är ofullständigt eller ogiltigt.');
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
        throw new Error('Det går inte att dividera med noll.');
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
    throw new Error('Skriv ett matematiskt uttryck.');
  }

  const result = parseExpression();
  if (index !== tokens.length) {
    throw new Error('Uttrycket är ogiltigt. Kontrollera operatorer och parenteser.');
  }
  return finite(result);
}

export function createGroups(participantInput, groupCount, peoplePerGroup) {
  if (typeof participantInput !== 'string' || participantInput.length > 1000) {
    throw new Error('Deltagarlistan får vara högst 1 000 tecken.');
  }

  const participants = participantInput
    .split(/[,\n]/)
    .map((name) => name.trim())
    .filter(Boolean);

  if (participants.length < 2 || participants.length > 100) {
    throw new Error('Ange mellan 2 och 100 deltagare, separerade med kommatecken.');
  }
  if (!Number.isInteger(groupCount) || groupCount < 1 || groupCount > 20) {
    throw new Error('Antalet grupper måste vara mellan 1 och 20.');
  }
  if (!Number.isInteger(peoplePerGroup) || peoplePerGroup < 1 || peoplePerGroup > 25) {
    throw new Error('Personer per grupp måste vara mellan 1 och 25.');
  }
  if (participants.length !== groupCount * peoplePerGroup) {
    throw new Error(
      `Du angav ${participants.length} deltagare, men ${groupCount} grupper med ${peoplePerGroup} personer kräver ${groupCount * peoplePerGroup}.`,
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
    throw new Error('Ange mellan 2 och 100 namn, separerade med kommatecken.');
  }
  return names[randomInt(names.length)];
}

function parseNameList(input) {
  if (typeof input !== 'string' || input.length > 1000) {
    throw new Error('Listan får vara högst 1 000 tecken.');
  }
  return input
    .split(/[,\n]/)
    .map((name) => name.trim())
    .filter(Boolean);
}

const WORDS_OF_THE_DAY = [
  ['eftertanke', 'en stund då man tänker igenom något noggrant'],
  ['glänta', 'en liten öppen plats i en skog'],
  ['omtanke', 'att visa att man bryr sig om någon'],
  ['skymning', 'tiden när dagen övergår i kväll'],
  ['hänföra', 'att göra någon mycket imponerad eller glad'],
  ['varsam', 'försiktig och omtänksam i sitt sätt'],
  ['upptäcka', 'att hitta eller lägga märke till något nytt'],
  ['stillhet', 'frånvaro av ljud och rörelse'],
  ['sällskap', 'personer som är tillsammans'],
  ['gnista', 'en liten, snabbt brinnande partikel eller början till något'],
  ['uthållig', 'som orkar fortsätta under lång tid'],
  ['förundran', 'känslan av att vara överraskad och imponerad'],
  ['morgonrodnad', 'det röda ljuset på himlen före soluppgången'],
  ['klurig', 'som kräver eftertanke eller är lite knepig'],
  ['fridfull', 'lugn och fri från oro'],
  ['vägskäl', 'en plats där en väg delar sig, eller ett viktigt val'],
  ['skörda', 'att samla in det som har vuxit på en åker'],
  ['nyfiken', 'som gärna vill veta och lära sig mer'],
  ['tillvaro', 'livet eller sättet någon lever på'],
  ['mångsidig', 'som kan användas eller fungera på flera sätt'],
  ['samsas', 'att komma överens och dela på något'],
  ['förnimma', 'att svagt märka eller uppfatta något'],
  ['hoppfull', 'som tror att något bra kan hända'],
  ['varsko', 'att i förväg meddela eller varna någon'],
  ['ögonblick', 'en mycket kort stund'],
  ['berest', 'som har rest till många platser'],
  ['förnimbar', 'som går att känna eller uppfatta'],
  ['klenod', 'ett särskilt värdefullt eller omtyckt föremål'],
  ['sinnrik', 'smart och finurligt uttänkt'],
  ['svepa', 'att röra sig snabbt och mjukt över eller förbi något'],
  ['lärorik', 'som ger ny kunskap eller förståelse'],
];

export function getWordOfTheDay(date = new Date()) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    throw new Error('Datumet måste vara ett giltigt datum.');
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

function randomCharacter(characters) {
  return characters[randomInt(characters.length)];
}

export function generatePassword(length) {
  if (!Number.isInteger(length) || length < 10 || length > 25) {
    throw new Error('Lösenordets längd måste vara mellan 10 och 25 tecken.');
  }

  const startWithLetter = randomInt(2) === 0;
  const letterSlots = [];
  const separatorSlots = [];

  for (let index = 0; index < length; index++) {
    const isLetterSlot = (index % 2 === 0) === startWithLetter;
    (isLetterSlot ? letterSlots : separatorSlots).push(index);
  }

  if (letterSlots.length < 2 || separatorSlots.length < 2) {
    throw new Error('Lösenordet måste vara minst 10 tecken långt.');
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

  return characters.join('');
}

export function createPomodoroPlan(focusMinutes = 25, breakMinutes = 5, rounds = 4) {
  if (!Number.isInteger(focusMinutes) || focusMinutes < 1 || focusMinutes > 120) {
    throw new Error('Fokustiden måste vara mellan 1 och 120 minuter.');
  }
  if (!Number.isInteger(breakMinutes) || breakMinutes < 1 || breakMinutes > 60) {
    throw new Error('Paustiden måste vara mellan 1 och 60 minuter.');
  }
  if (!Number.isInteger(rounds) || rounds < 1 || rounds > 8) {
    throw new Error('Antalet Pomodoro-rundor måste vara mellan 1 och 8.');
  }

  return Array.from({ length: rounds }, (_, index) => [
    { type: 'focus', minutes: focusMinutes },
    ...(index < rounds - 1 ? [{ type: 'break', minutes: breakMinutes }] : []),
  ]).flat();
}
