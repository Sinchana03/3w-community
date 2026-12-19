import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import request from 'supertest';
import sharp from 'sharp';
import { createApp } from '../src/app.js';
import { User, Post } from '../src/models.js';

// An explicitly supplied test server is required. Each run uses a fresh database.
test('complete social workflow against MongoDB', { skip: !process.env.MONGODB_TEST_URI }, async () => {
  const dbName = 'community_test_' + randomUUID().replaceAll('-', '');
  await mongoose.connect(process.env.MONGODB_TEST_URI, { dbName, serverSelectionTimeoutMS: 10000 });
  try {
    await Promise.all([User.init(), Post.init()]);
    const app = createApp({ jwtSecret: 'integration-secret-'.repeat(3) });
    const signup = async (username, email) => {
      const response = await request(app).post('/api/auth/signup').send({ username, email, password: 'password123' }).expect(201);
      return response.body.token;
    };
    const alice = await signup('alice', 'alice@example.com');
    const bob = await signup('bob', 'bob@example.com');
    await request(app).post('/api/auth/signup').send({ username: 'ALICE', email: 'other@example.com', password: 'password123' }).expect(409);
    await request(app).post('/api/auth/login').send({ email: 'alice@example.com', password: 'wrong' }).expect(401);
    await request(app).post('/api/auth/login').send({ email: 'alice@example.com', password: 'password123' }).expect(200);
    const auth = token => 'Bearer ' + token;
    await request(app).get('/api/auth/me').set('Authorization', auth(alice)).expect(200);
    const textPost = await request(app).post('/api/posts').set('Authorization', auth(alice)).field('text', 'Hello community').expect(201);
    const id = textPost.body.post.id;
    const image = await sharp({ create: { width: 80, height: 60, channels: 3, background: '#88bb66' } }).png().toBuffer();
    const imagePost = await request(app).post('/api/posts').set('Authorization', auth(bob)).attach('image', image, 'photo.png').expect(201);
    const both = await request(app).post('/api/posts').set('Authorization', auth(alice)).field('text', 'A photo').attach('image', image, 'photo.png').expect(201);
    await request(app).get(imagePost.body.post.imageUrl).expect('Content-Type', /image\/webp/).expect(200);
    assert.ok(both.body.post.imageUrl);
    for (let i = 0; i < 14; i++) {
      await request(app).post('/api/posts').set('Authorization', auth(alice)).field('text', 'Update ' + i).expect(201);
    }
    const page = await request(app).get('/api/posts').expect(200);
    assert.equal(page.body.posts.length, 15);
    assert.ok(page.body.nextCursor);
    const next = await request(app).get('/api/posts').query({ cursor: page.body.nextCursor }).expect(200);
    assert.equal(next.body.posts.length, 2);
    for (let i = 0; i < 2; i++) {
      const liked = await request(app).put('/api/posts/' + id + '/like').set('Authorization', auth(bob)).expect(200);
      assert.equal(liked.body.post.likesCount, 1);
      assert.equal(liked.body.post.liked, true);
    }
    const comment = await request(app).post('/api/posts/' + id + '/comments').set('Authorization', auth(bob)).send({ text: 'Nice!' }).expect(201);
    assert.equal(comment.body.post.commentsCount, 1);
    const comments = await request(app).get('/api/posts/' + id + '/comments').expect(200);
    assert.equal(comments.body.comments[0].username, 'bob');
    const unliked = await request(app).delete('/api/posts/' + id + '/like').set('Authorization', auth(bob)).expect(200);
    assert.equal(unliked.body.post.likesCount, 0);
    assert.deepEqual((await mongoose.connection.db.listCollections().toArray()).map(c => c.name).sort(), ['posts', 'users']);
  } finally {
    // Only the randomly named database created above may be removed.
    if (/^community_test_[a-f0-9]{32}$/.test(dbName) && mongoose.connection.name === dbName) {
      await mongoose.connection.dropDatabase();
    }
    await mongoose.disconnect();
  }
});
