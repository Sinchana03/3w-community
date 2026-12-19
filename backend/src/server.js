import 'dotenv/config';
import mongoose from 'mongoose';
import { createApp } from './app.js';

const { MONGODB_URI, JWT_SECRET, CLIENT_ORIGINS, PORT = 5000, NODE_ENV } = process.env;
if (!MONGODB_URI) throw new Error('MONGODB_URI is required.');
const app = createApp({
  jwtSecret: JWT_SECRET,
  clientOrigins: (CLIENT_ORIGINS || 'http://localhost:5173').split(',').map(value => value.trim()).filter(Boolean),
  trustProxy: NODE_ENV === 'production'
});
await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
// Ensure unique indexes exist before accepting registration requests.
await Promise.all([mongoose.model('User').init(), mongoose.model('Post').init()]);
const server = app.listen(PORT, '0.0.0.0', () => console.log('API listening on port ' + PORT));
async function shutdown() {
  server.close();
  await mongoose.disconnect();
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
