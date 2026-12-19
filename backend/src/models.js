import mongoose from 'mongoose';

const { Schema } = mongoose;
const userSchema = new Schema({
  username: { type: String, required: true, trim: true },
  usernameKey: { type: String, required: true, unique: true },
  email: { type: String, required: true, lowercase: true, trim: true, unique: true },
  passwordHash: { type: String, required: true, select: false }
}, { timestamps: true, collection: 'users' });

const personSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, required: true },
  username: { type: String, required: true }
}, { _id: false });
const commentSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, required: true },
  username: { type: String, required: true },
  text: { type: String, required: true, maxlength: 1000 },
  createdAt: { type: Date, default: Date.now }
});
const imageSchema = new Schema({
  data: { type: Buffer, required: true, select: false },
  contentType: { type: String, required: true }
}, { _id: false });
const postSchema = new Schema({
  authorId: { type: Schema.Types.ObjectId, required: true },
  authorUsername: { type: String, required: true },
  text: { type: String, maxlength: 2000, default: '' },
  image: { type: imageSchema, default: undefined },
  likes: { type: [personSchema], default: [] },
  comments: { type: [commentSchema], default: [], select: false },
  commentCount: { type: Number, default: 0 }
}, { timestamps: true, collection: 'posts' });
postSchema.index({ createdAt: -1, _id: -1 });

export const User = mongoose.model('User', userSchema);
export const Post = mongoose.model('Post', postSchema);
