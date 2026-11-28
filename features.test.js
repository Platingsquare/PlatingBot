import test from 'node:test';
import assert from 'node:assert/strict';
import { createGroups, evaluateExpression } from './features.js';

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
