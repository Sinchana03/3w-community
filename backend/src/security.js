import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function validateSignup(body = {}) {
  if (!body || typeof body !== 'object') throw new HttpError(400, 'Enter your account details.');
  const username = typeof body.username === 'string' ? body.username.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  if (!/^[a-zA-Z0-9_]{3,24}$/.test(username)) throw new HttpError(400, 'Username must be 3–24 letters, numbers or underscores.');
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, 'Enter a valid email address.');
  if (password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) throw new HttpError(400, 'Password must be at least 8 characters and at most 72 bytes.');
  return { username, usernameKey: username.toLowerCase(), email, password };
}

export function createAuth(secret) {
  const options = { issuer: '3w-community', audience: '3w-web' };
  function sign(user) {
    return jwt.sign({ username: user.username }, secret, { ...options, subject: String(user._id), expiresIn: '1h', algorithm: 'HS256' });
  }
  function middleware(required = true) {
    return (req, res, next) => {
      const header = req.get('Authorization');
      if (!header && !required) return next();
      try {
        if (!header?.startsWith('Bearer ')) throw new Error();
        const payload = jwt.verify(header.slice(7), secret, { ...options, algorithms: ['HS256'] });
        if (!mongoose.isValidObjectId(payload.sub)) throw new Error();
        req.user = { id: payload.sub, username: payload.username };
        next();
      } catch {
        next(new HttpError(401, 'Your session has expired. Please log in again.'));
      }
    };
  }
  return { sign, middleware };
}

export function encodeCursor(post) {
  return Buffer.from(JSON.stringify([post.createdAt.toISOString(), String(post._id)])).toString('base64url');
}
export function decodeCursor(cursor) {
  try {
    if (typeof cursor !== 'string' || cursor.length > 200) throw new Error();
    const [date, id] = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8'));
    const createdAt = new Date(date);
    if (typeof date !== 'string' || !Number.isFinite(createdAt.getTime()) || !/^[a-f\d]{24}$/i.test(id)) throw new Error();
    return { createdAt, id };
  } catch {
    throw new HttpError(400, 'Invalid feed cursor.');
  }
}

export function publicPost(post, viewerId) {
  return {
    id: String(post._id),
    author: { id: String(post.authorId), username: post.authorUsername },
    text: post.text,
    imageUrl: post.image?.contentType ? '/api/posts/' + post._id + '/image' : null,
    likesCount: post.likes.length,
    liked: Boolean(viewerId && post.likes.some(like => String(like.userId) === viewerId)),
    commentsCount: post.commentCount,
    createdAt: post.createdAt
  };
}
