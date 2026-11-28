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
