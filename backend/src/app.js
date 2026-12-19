import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import multer from 'multer';
import sharp from 'sharp';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { User, Post } from './models.js';
import { createAuth, decodeCursor, encodeCursor, HttpError, publicPost, validateSignup } from './security.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024, files: 1, fields: 1, fieldSize: 10000 }
});
const publicUser = user => ({ id: String(user._id), username: user.username, email: user.email });
function validId(id) {
  if (!/^[a-f\d]{24}$/i.test(id)) throw new HttpError(404, 'Post not found.');
}
async function processImage(file) {
  if (!file) return undefined;
  try {
    const image = sharp(file.buffer, { limitInputPixels: 25000000, failOn: 'error' });
    const metadata = await image.metadata();
    if (!['jpeg', 'png', 'webp'].includes(metadata.format) || (metadata.pages ?? 1) > 1) throw new Error();
    const data = await image.rotate().resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true }).webp({ quality: 80 }).toBuffer();
    return { data, contentType: 'image/webp' };
  } catch {
    throw new HttpError(400, 'Upload a valid, single-frame JPEG, PNG or WebP image.');
  }
}

export function createApp({ jwtSecret, clientOrigins = ['http://localhost:5173'], trustProxy = false }) {
  if (!jwtSecret || jwtSecret.length < 32) throw new Error('JWT_SECRET must contain at least 32 characters.');
  const app = express();
  const auth = createAuth(jwtSecret);
  app.disable('x-powered-by');
  if (trustProxy) app.set('trust proxy', 1);
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(cors({ origin(origin, callback) {
    if (!origin || clientOrigins.includes(origin)) return callback(null, true);
    callback(new HttpError(403, 'Origin not allowed.'));
  }, methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'], allowedHeaders: ['Content-Type', 'Authorization'] }));
  app.use(express.json({ limit: '16kb' }));
  const limiter = (limit, windowMs) => rateLimit({
    limit, windowMs, standardHeaders: 'draft-7', legacyHeaders: false,
    message: { error: 'Too many requests. Please try again later.' }
  });
  const authLimit = limiter(20, 15 * 60 * 1000);
  const writeLimit = limiter(120, 60 * 1000);

  app.get('/health', (req, res) => {
    const ready = mongoose.connection.readyState === 1;
    res.status(ready ? 200 : 503).json({ status: ready ? 'ok' : 'unavailable' });
  });
  app.post('/api/auth/signup', authLimit, async (req, res) => {
    const { password, ...fields } = validateSignup(req.body);
    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({ ...fields, passwordHash });
    res.status(201).json({ user: publicUser(user), token: auth.sign(user) });
  });
  app.post('/api/auth/login', authLimit, async (req, res) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (email.length > 254 || Buffer.byteLength(password, 'utf8') > 72) throw new HttpError(401, 'Invalid email or password.');
    const user = await User.findOne({ email }).select('+passwordHash');
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) throw new HttpError(401, 'Invalid email or password.');
    res.json({ user: publicUser(user), token: auth.sign(user) });
  });
  app.get('/api/auth/me', auth.middleware(), async (req, res) => {
    const user = await User.findById(req.user.id);
    if (!user) throw new HttpError(401, 'Account not found. Please log in again.');
    res.json({ user: publicUser(user) });
  });

  app.get('/api/posts', auth.middleware(false), async (req, res) => {
    const filter = {};
    if (req.query.cursor) {
      const { createdAt, id } = decodeCursor(req.query.cursor);
      filter.$or = [{ createdAt: { $lt: createdAt } }, { createdAt, _id: { $lt: id } }];
    }
    const posts = await Post.find(filter).sort({ createdAt: -1, _id: -1 }).limit(16).lean();
    const more = posts.length > 15;
    const page = posts.slice(0, 15);
    res.json({ posts: page.map(post => publicPost(post, req.user?.id)), nextCursor: more ? encodeCursor(page.at(-1)) : null });
  });
  app.post('/api/posts', auth.middleware(), writeLimit, upload.single('image'), async (req, res) => {
    const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    if (text.length > 2000) throw new HttpError(400, 'Post text must be at most 2,000 characters.');
    if (!text && !req.file) throw new HttpError(400, 'Add text or an image to your post.');
    const image = await processImage(req.file);
    const post = await Post.create({ authorId: req.user.id, authorUsername: req.user.username, text, image });
    res.status(201).json({ post: publicPost(post, req.user.id) });
  });
  app.get('/api/posts/:id/image', async (req, res) => {
    validId(req.params.id);
    const post = await Post.findById(req.params.id).select('+image.data image.contentType');
    if (!post?.image?.data) throw new HttpError(404, 'Image not found.');
    res.set('Cache-Control', 'public, max-age=86400, immutable');
    res.type(post.image.contentType).send(post.image.data);
  });
  const people = req => ({ userId: new mongoose.Types.ObjectId(req.user.id), username: req.user.username });
  async function updatedPost(id, viewerId) {
    const post = await Post.findById(id).lean();
    if (!post) throw new HttpError(404, 'Post not found.');
    return publicPost(post, viewerId);
  }
  app.put('/api/posts/:id/like', auth.middleware(), writeLimit, async (req, res) => {
    validId(req.params.id);
    const result = await Post.updateOne({ _id: req.params.id, 'likes.userId': { $ne: req.user.id }, 'likes.4999': { $exists: false } }, { $push: { likes: people(req) } });
    const post = await updatedPost(req.params.id, req.user.id);
    if (!result.modifiedCount && !post.liked) throw new HttpError(409, 'This post has reached its like limit.');
    res.json({ post });
  });
  app.delete('/api/posts/:id/like', auth.middleware(), writeLimit, async (req, res) => {
    validId(req.params.id);
    await Post.updateOne({ _id: req.params.id }, { $pull: { likes: { userId: req.user.id } } });
    res.json({ post: await updatedPost(req.params.id, req.user.id) });
  });
  app.get('/api/posts/:id/comments', async (req, res) => {
    validId(req.params.id);
    const post = await Post.findById(req.params.id).select('+comments').lean();
    if (!post) throw new HttpError(404, 'Post not found.');
    res.json({ comments: post.comments.map(comment => ({ id: String(comment._id), username: comment.username, text: comment.text, createdAt: comment.createdAt })) });
  });
  app.post('/api/posts/:id/comments', auth.middleware(), writeLimit, async (req, res) => {
    validId(req.params.id);
    const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    if (!text || text.length > 1000) throw new HttpError(400, 'Comment must contain 1–1,000 characters.');
    const comment = { _id: new mongoose.Types.ObjectId(), ...people(req), text, createdAt: new Date() };
    const result = await Post.updateOne({ _id: req.params.id, commentCount: { $lt: 500 } }, { $push: { comments: comment }, $inc: { commentCount: 1 } });
    if (!result.modifiedCount) {
      if (!(await Post.exists({ _id: req.params.id }))) throw new HttpError(404, 'Post not found.');
      throw new HttpError(409, 'This post has reached its comment limit.');
    }
    res.status(201).json({
      comment: { id: String(comment._id), username: comment.username, text, createdAt: comment.createdAt },
      post: await updatedPost(req.params.id, req.user.id)
    });
  });
  app.use((req, res) => res.status(404).json({ error: 'Route not found.' }));
  app.use((err, req, res, next) => {
    if (err.code === 11000) return res.status(409).json({ error: 'That email or username is already registered.' });
    if (err instanceof multer.MulterError) return res.status(400).json({ error: 'Upload must contain one image of at most 2 MB and optional text.' });
    if (err instanceof SyntaxError && err.status === 400) return res.status(400).json({ error: 'Invalid JSON.' });
    if (err.status && err.status < 500) return res.status(err.status).json({ error: err.message });
    console.error('API request failed:', err.name);
    res.status(500).json({ error: 'Something went wrong. Please try again.' });
  });
  return app;
}
