import test from 'node:test';
import assert from 'node:assert/strict';
import { createAuth, decodeCursor, encodeCursor, validateSignup } from '../src/security.js';

test('signup normalizes identity and rejects invalid input', () => {
  assert.deepEqual(validateSignup({ username: ' Alex_1 ', email: ' A@Example.com ', password: 'password123' }), {
    username: 'Alex_1', usernameKey: 'alex_1', email: 'a@example.com', password: 'password123'
  });
  for (const fields of [
    { username: 'a', email: 'a@example.com', password: 'password123' },
    { username: 'alex', email: 'invalid', password: 'password123' },
    { username: 'alex', email: 'a@example.com', password: 'short' },
    { username: 'alex', email: 'a@example.com', password: 'é'.repeat(37) }
  ]) assert.throws(() => validateSignup(fields), { status: 400 });
});

test('feed cursors round trip and reject malformed values', () => {
  const post = { _id: '0123456789abcdef01234567', createdAt: new Date('2026-01-01T00:00:00Z') };
  assert.deepEqual(decodeCursor(encodeCursor(post)), { createdAt: post.createdAt, id: post._id });
  for (const value of ['garbage', '', 'e30', 'x'.repeat(201)]) {
    assert.throws(() => decodeCursor(value), { status: 400 });
  }
});

test('auth rejects missing and tampered tokens', () => {
  const auth = createAuth('a'.repeat(40));
  const token = auth.sign({ _id: '0123456789abcdef01234567', username: 'alex' });
  function check(header, required = true) {
    let result;
    const req = { get: () => header };
    auth.middleware(required)(req, {}, err => { result = err || req.user || true; });
    return result;
  }
  assert.equal(check('Bearer ' + token).username, 'alex');
  assert.equal(check(undefined).status, 401);
  assert.equal(check('Bearer ' + token + 'x').status, 401);
  assert.equal(check(undefined, false), true);
});
