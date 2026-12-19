import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import sharp from 'sharp';
import { User, Post } from '../src/models.js';

const uri = process.env.MONGODB_URI || '';
if (!/^mongodb:\/\/(127\.0\.0\.1|localhost)(:\d+)?\//.test(uri)) {
  throw new Error('Seeding is limited to a local MongoDB database.');
}
const password = process.env.SEED_PASSWORD;
if (!password || password.length < 8 || Buffer.byteLength(password) > 72) {
  throw new Error('Set SEED_PASSWORD to 8–72 bytes before running the seed.');
}
await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
try {
  await User.init();
  const passwordHash = await bcrypt.hash(password, 12);
  const users = [];
  for (const username of ['MayaCreates', 'ArjunBuilds', 'NinaNotes']) {
    const email = username.toLowerCase() + '@example.test';
    const user = await User.findOneAndUpdate(
      { email }, { $setOnInsert: { username, usernameKey: username.toLowerCase(), email, passwordHash } },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
    );
    users.push(user);
  }
  const illustration = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="520" viewBox="0 0 1000 520">
    <defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#e8f2ca"/><stop offset="1" stop-color="#f8d3a4"/></linearGradient></defs>
    <rect width="1000" height="520" fill="url(#sky)"/><circle cx="720" cy="145" r="70" fill="#fff0be"/>
    <path d="M0 350 190 175 360 345 510 220 700 360 870 200 1000 305V520H0Z" fill="#96ad82"/>
    <path d="M0 385Q180 270 360 382T720 350T1000 350V520H0Z" fill="#567b57"/>
    <path d="M0 435Q220 345 450 430T1000 390V520H0Z" fill="#315d46"/>
  </svg>`);
  const image = { data: await sharp(illustration).webp({ quality: 80 }).toBuffer(), contentType: 'image/webp' };
  const entries = [
    [0, 'Made this little landscape illustration over the weekend. Exploring softer colors and layered shapes.', image],
    [1, 'I have been learning about accessible forms this week. Clear labels and helpful error messages make such a difference.'],
    [2, 'Hello everyone! What are you working on this week? I would love to hear about your projects.']
  ];
  for (const [index, text, postImage] of entries) {
    const author = users[index];
    if (!(await Post.exists({ authorId: author._id, text }))) {
      await Post.create({ authorId: author._id, authorUsername: author.username, text, image: postImage });
    }
  }
  console.log('Local demo accounts and posts are ready. Existing accounts retain their passwords.');
} finally {
  await mongoose.disconnect();
}
