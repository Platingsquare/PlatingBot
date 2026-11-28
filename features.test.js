import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createGroups,
  createPomodoroPlan,
  evaluateExpression,
  generatePassword,
  getWordOfTheDay,
  pickName,
} from './features.js';

test('calculator respects operator precedence and parentheses', () => {
  assert.equal(evaluateExpression('2 + 3 * (4 - 1)'), 11);
  assert.equal(evaluateExpression('-8 / 2'), -4);
});

test('calculator rejects unsupported syntax and division by zero', () => {
  assert.throws(() => evaluateExpression('1 / 0'), /dividera med noll/);
  assert.throws(() => evaluateExpression('process.exit()'), /tecken som inte stöds/);
  assert.throws(() => evaluateExpression('2 +'), /ofullständigt eller ogiltigt/);
});

test('groups contain every participant exactly once at the requested size', () => {
  const groups = createGroups('Ada, Bo, Cleo, Dan, Eli, Fay', 3, 2);
  assert.equal(groups.length, 3);
  assert.ok(groups.every((group) => group.length === 2));
  assert.deepEqual(groups.flat().sort(), ['Ada', 'Bo', 'Cleo', 'Dan', 'Eli', 'Fay']);
});

test('group creation rejects participant counts that do not match the requested size', () => {
  assert.throws(() => createGroups('Ada, Bo, Cleo', 2, 2), /kräver 4/);
});

test('name picker returns only one of the supplied names', () => {
  assert.ok(['Ada', 'Bo', 'Cleo'].includes(pickName('Ada, Bo\nCleo')));
  assert.throws(() => pickName('Ada'), /mellan 2 och 100 namn/);
});

test('word of the day is stable for the same UTC date', () => {
  const first = getWordOfTheDay(new Date('2026-11-28T00:01:00Z'));
  const later = getWordOfTheDay(new Date('2026-11-28T23:59:00Z'));
  assert.deepEqual(first, later);
  assert.ok(first.word.length > 0);
  assert.ok(first.definition.length > 0);
});

test('passwords meet complexity rules without adjacent letters', () => {
  for (let length = 10; length <= 25; length++) {
    const password = generatePassword(length);
    assert.equal(password.length, length);
    assert.match(password, /[A-Z]/);
    assert.match(password, /[a-z]/);
    assert.ok((password.match(/[!@#$%&*+\-_=]/g) ?? []).length >= 2);
    assert.doesNotMatch(password, /[A-Za-z]{2}/);
  }
  assert.throws(() => generatePassword(9), /mellan 10 och 25/);
  assert.throws(() => generatePassword(26), /mellan 10 och 25/);
});

test('Pomodoro plan alternates focus sessions and breaks', () => {
  assert.equal(createPomodoroPlan().length, 7);
  assert.deepEqual(createPomodoroPlan(25, 5, 3), [
    { type: 'focus', minutes: 25 },
    { type: 'break', minutes: 5 },
    { type: 'focus', minutes: 25 },
    { type: 'break', minutes: 5 },
    { type: 'focus', minutes: 25 },
  ]);
  assert.throws(() => createPomodoroPlan(0, 5, 4), /Fokustiden/);
});
