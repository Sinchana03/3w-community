import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { createAuth } from '../src/security.js';

const secret = 'test-secret-'.repeat(5);
const app = createApp({ jwtSecret: secret, clientOrigins: ['http://localhost:5173'] });
const token = createAuth(secret).sign({ _id: '0123456789abcdef01234567', username: 'alex' });

test('rejects unauthenticated writes and invalid payloads before database access', async () => {
  await request(app).post('/api/posts').expect(401);
  await request(app).post('/api/auth/signup').send({}).expect(400);
  await request(app).post('/api/posts').set('Authorization', 'Bearer ' + token).field('text', '   ').expect(400);
  await request(app).post('/api/posts').set('Authorization', 'Bearer ' + token)
    .attach('image', Buffer.from('not an image'), 'fake.png').expect(400);
  await request(app).post('/api/posts/not-an-id/comments').set('Authorization', 'Bearer ' + token).send({ text: 'hello' }).expect(404);
  await request(app).get('/api/posts?cursor=bad').expect(400);
});

test('restricts browser origins and handles unknown routes', async () => {
  await request(app).get('/health').set('Origin', 'https://untrusted.example').expect(403);
  const response = await request(app).get('/health').set('Origin', 'http://localhost:5173');
  assert.equal(response.headers['access-control-allow-origin'], 'http://localhost:5173');
  await request(app).get('/missing').expect(404);
});
