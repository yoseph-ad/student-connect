import mongoose, { Schema } from 'mongoose';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Hashing Helpers (PBKDF2 SHA512)
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.pbkdf2Sync(password, salt, 1000, 64, 'sha512').toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, hash] = parts;
  const checkHash = crypto.pbkdf2Sync(password, salt, 1000, 64, 'sha512').toString('hex');
  return hash === checkHash;
}

// Interfaces matching the schemas
export interface IUser {
  id: string;
  username: string;
  passwordHash: string;
  interests: string[];
  contactType: string;
  contactValue: string;
  agreedToShareInChat: string[];
  createdAt: Date;
}

export interface IMessage {
  id: string;
  senderId: string;
  receiverId: string;
  content: string;
  timestamp: Date;
}

// ----------------------------------------------------
// MongoDB (Mongoose) Schemas
// ----------------------------------------------------
const MongoUserSchema = new Schema<IUser>({
  id: { type: String, required: true, unique: true },
  username: { type: String, required: true, unique: true },
  passwordHash: { type: String, required: true },
  interests: [{ type: String }],
  contactType: { type: String, default: 'Discord' },
  contactValue: { type: String, default: '' },
  agreedToShareInChat: [{ type: String }],
  createdAt: { type: Date, default: Date.now },
});

const MongoMessageSchema = new Schema<IMessage>({
  id: { type: String, required: true, unique: true },
  senderId: { type: String, required: true },
  receiverId: { type: String, required: true },
  content: { type: String, required: true },
  timestamp: { type: Date, default: Date.now },
});

let UserModel: mongoose.Model<IUser>;
let MessageModel: mongoose.Model<IMessage>;

try {
  UserModel = mongoose.model<IUser>('User', MongoUserSchema);
  MessageModel = mongoose.model<IMessage>('Message', MongoMessageSchema);
} catch {
  UserModel = mongoose.models.User as mongoose.Model<IUser>;
  MessageModel = mongoose.models.Message as mongoose.Model<IMessage>;
}

// ----------------------------------------------------
// File-based Fallback Database Implementation
// ----------------------------------------------------
const DB_FILE_PATH = path.resolve(__dirname, '../data/db.json');

function initFileDb() {
  const dir = path.dirname(DB_FILE_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE_PATH)) {
    fs.writeFileSync(DB_FILE_PATH, JSON.stringify({ users: [], messages: [] }, null, 2), 'utf-8');
  }
}

function readFileDb(): { users: IUser[]; messages: IMessage[] } {
  initFileDb();
  try {
    const content = fs.readFileSync(DB_FILE_PATH, 'utf-8');
    const data = JSON.parse(content);
    // Convert date strings back to Date objects
    data.users = data.users.map((u: any) => ({ ...u, createdAt: new Date(u.createdAt) }));
    data.messages = data.messages.map((m: any) => ({ ...m, timestamp: new Date(m.timestamp) }));
    return data;
  } catch (err) {
    console.error('Error reading fallback DB file, returning empty structure:', err);
    return { users: [], messages: [] };
  }
}

function writeFileDb(data: { users: IUser[]; messages: IMessage[] }) {
  initFileDb();
  fs.writeFileSync(DB_FILE_PATH, JSON.stringify(data, null, 2), 'utf-8');
}

// ----------------------------------------------------
// Unified Database Interface
// ----------------------------------------------------
let isMongo = false;

export async function connectDb(): Promise<boolean> {
  const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/student-connect';
  try {
    // Attempt connecting with a short timeout to prevent hanging if MongoDB is not running
    console.log('Attempting to connect to MongoDB...');
    await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 2000 });
    isMongo = true;
    console.log('🚀 Connected successfully to MongoDB!');
    return true;
  } catch (err) {
    isMongo = false;
    console.warn('⚠️ MongoDB connection failed or URI not found. Falling back to local JSON file-based database.');
    initFileDb();
    return false;
  }
}

export const db = {
  isMongoMode: () => isMongo,

  users: {
    async count(): Promise<number> {
      if (isMongo) {
        return await UserModel.countDocuments();
      } else {
        const data = readFileDb();
        return data.users.length;
      }
    },

    async create(userData: Omit<IUser, 'id' | 'createdAt' | 'agreedToShareInChat'>): Promise<IUser> {
      if (isMongo) {
        const count = await UserModel.countDocuments();
        const studentId = `Student_${1000 + count + 1}`;
        const user = new UserModel({
          ...userData,
          id: studentId,
          agreedToShareInChat: [],
          createdAt: new Date(),
        });
        return await user.save();
      } else {
        const data = readFileDb();
        const studentId = `Student_${1000 + data.users.length + 1}`;
        const user: IUser = {
          ...userData,
          id: studentId,
          agreedToShareInChat: [],
          createdAt: new Date(),
        };
        data.users.push(user);
        writeFileDb(data);
        return user;
      }
    },

    async findByUsername(username: string): Promise<IUser | null> {
      if (isMongo) {
        return await UserModel.findOne({ username }).lean();
      } else {
        const data = readFileDb();
        const user = data.users.find((u) => u.username.toLowerCase() === username.toLowerCase());
        return user || null;
      }
    },

    async findById(id: string): Promise<IUser | null> {
      if (isMongo) {
        return await UserModel.findOne({ id }).lean();
      } else {
        const data = readFileDb();
        const user = data.users.find((u) => u.id === id);
        return user || null;
      }
    },

    async findAll(): Promise<IUser[]> {
      if (isMongo) {
        return await UserModel.find({}).lean();
      } else {
        const data = readFileDb();
        return data.users;
      }
    },

    async update(id: string, updates: Partial<Omit<IUser, 'id' | 'username' | 'passwordHash' | 'createdAt'>>): Promise<IUser | null> {
      if (isMongo) {
        return await UserModel.findOneAndUpdate({ id }, { $set: updates }, { new: true }).lean();
      } else {
        const data = readFileDb();
        const idx = data.users.findIndex((u) => u.id === id);
        if (idx === -1) return null;
        data.users[idx] = { ...data.users[idx], ...updates };
        writeFileDb(data);
        return data.users[idx];
      }
    },
  },

  messages: {
    async create(messageData: Omit<IMessage, 'id' | 'timestamp'>): Promise<IMessage> {
      if (isMongo) {
        const count = await MessageModel.countDocuments();
        const msgId = `Msg_${Date.now()}_${count}`;
        const msg = new MessageModel({
          ...messageData,
          id: msgId,
          timestamp: new Date(),
        });
        return await msg.save();
      } else {
        const data = readFileDb();
        const msgId = `Msg_${Date.now()}_${data.messages.length}`;
        const msg: IMessage = {
          ...messageData,
          id: msgId,
          timestamp: new Date(),
        };
        data.messages.push(msg);
        writeFileDb(data);
        return msg;
      }
    },

    async getChat(userA: string, userB: string): Promise<IMessage[]> {
      if (isMongo) {
        return await MessageModel.find({
          $or: [
            { senderId: userA, receiverId: userB },
            { senderId: userB, receiverId: userA },
          ],
        })
          .sort({ timestamp: 1 })
          .lean();
      } else {
        const data = readFileDb();
        return data.messages
          .filter(
            (m) =>
              (m.senderId === userA && m.receiverId === userB) ||
              (m.senderId === userB && m.receiverId === userA)
          )
          .sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
      }
    },
  },
};
