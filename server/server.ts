import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { connectDb, db, verifyPassword, hashPassword, IUser } from './db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Extend express Request to include the authenticated user
interface AuthenticatedRequest extends express.Request {
  user?: IUser;
}

// Authentication Middleware
const authenticateUser = async (req: AuthenticatedRequest, res: express.Response, next: express.NextFunction) => {
  const userId = req.headers['x-user-id'] as string;
  if (!userId) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  
  const user = await db.users.findById(userId);
  if (!user) {
    return res.status(401).json({ error: 'Session expired or user not found' });
  }
  
  req.user = user;
  next();
};

// ----------------------------------------------------
// Auth Routes
// ----------------------------------------------------

// Register
app.post('/api/register', async (req, res) => {
  const { username, password, interests, contactType, contactValue } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and passcode are required' });
  }

  try {
    const existing = await db.users.findByUsername(username);
    if (existing) {
      return res.status(400).json({ error: 'Username already taken' });
    }

    const passwordHash = hashPassword(password);
    const interestsArray = Array.isArray(interests) 
      ? interests.map(t => t.trim()).filter(Boolean)
      : [];

    const newUser = await db.users.create({
      username,
      passwordHash,
      interests: interestsArray,
      contactType: contactType || 'Discord',
      contactValue: contactValue || '',
    });

    // Return user without hash
    const { passwordHash: _, ...safeUser } = newUser as any;
    return res.json(safeUser);
  } catch (err: any) {
    console.error(err);
    return res.status(500).json({ error: 'Registration failed' });
  }
});

// Login
app.post('/api/login', async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and passcode are required' });
  }

  try {
    const user = await db.users.findByUsername(username);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({ error: 'Invalid username or passcode' });
    }

    const { passwordHash: _, ...safeUser } = user as any;
    return res.json(safeUser);
  } catch (err: any) {
    console.error(err);
    return res.status(500).json({ error: 'Login failed' });
  }
});

// Get self
app.get('/api/me', authenticateUser, (req: AuthenticatedRequest, res) => {
  const { passwordHash: _, ...safeUser } = req.user as any;
  res.json(safeUser);
});

// ----------------------------------------------------
// Profile & Interests Routes
// ----------------------------------------------------

// Update Profile (Interests & Handles)
app.post('/api/profile', authenticateUser, async (req: AuthenticatedRequest, res) => {
  const { interests, contactType, contactValue } = req.body;
  const user = req.user!;

  try {
    const updates: any = {};
    if (Array.isArray(interests)) {
      updates.interests = interests.map(t => t.trim()).filter(Boolean);
    }
    if (typeof contactType === 'string') {
      updates.contactType = contactType.trim();
    }
    if (typeof contactValue === 'string') {
      updates.contactValue = contactValue.trim();
    }

    const updated = await db.users.update(user.id, updates);
    if (!updated) {
      return res.status(404).json({ error: 'User not found' });
    }

    const { passwordHash: _, ...safeUser } = updated as any;
    return res.json(safeUser);
  } catch (err: any) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to update profile' });
  }
});

// ----------------------------------------------------
// Matchmaking Routes
// ----------------------------------------------------

// Get Ranked Matchmaking Board
app.get('/api/matches', authenticateUser, async (req: AuthenticatedRequest, res) => {
  const currentUser = req.user!;
  try {
    const allUsers = await db.users.findAll();
    const myInterestsSet = new Set(currentUser.interests.map(i => i.toLowerCase()));

    const matchRatings = allUsers
      .filter(u => u.id !== currentUser.id) // Exclude self
      .map(otherUser => {
        const overlappingInterests = otherUser.interests.filter(interest => 
          myInterestsSet.has(interest.toLowerCase())
        );
        const overlapCount = overlappingInterests.length;
        
        let rating: 'Strong' | 'Normal' = 'Normal';
        if (overlapCount >= 3) {
          rating = 'Strong';
        }

        // Determine if contacts should be disclosed (mutual agreement)
        const iAgreed = currentUser.agreedToShareInChat.includes(otherUser.id);
        const theyAgreed = otherUser.agreedToShareInChat.includes(currentUser.id);
        const contactsRevealed = iAgreed && theyAgreed;

        // Strip private data unless contacts are mutually revealed
        const safeUser = {
          id: otherUser.id,
          interests: otherUser.interests,
          createdAt: otherUser.createdAt,
          contactType: contactsRevealed ? otherUser.contactType : 'Locked',
          contactValue: contactsRevealed ? otherUser.contactValue : 'Locked',
          agreedToShare: theyAgreed, // Tells us if the other user has shared
        };

        return {
          user: safeUser,
          overlapCount,
          overlappingInterests,
          rating,
        };
      })
      // If we want matchmaking, we should filter out users with 0 overlap to keep it relevant,
      // but let's return all users sorted, or only users with overlap >= 1. Let's return all users, 
      // but sort them by overlapCount in descending order. 
      .sort((a, b) => b.overlapCount - a.overlapCount);

    res.json(matchRatings);
  } catch (err: any) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to retrieve matchboard' });
  }
});

// ----------------------------------------------------
// Chat & Reveal Handle Routes
// ----------------------------------------------------

// Get messages for a specific peer
app.get('/api/chat/:peerId', authenticateUser, async (req: AuthenticatedRequest, res) => {
  const currentUser = req.user!;
  const { peerId } = req.params;

  try {
    const peer = await db.users.findById(peerId);
    if (!peer) {
      return res.status(404).json({ error: 'Peer user not found' });
    }

    const messages = await db.messages.getChat(currentUser.id, peerId);
    
    // Check contact sharing status
    const iAgreed = currentUser.agreedToShareInChat.includes(peerId);
    const theyAgreed = peer.agreedToShareInChat.includes(currentUser.id);
    const mutualReveal = iAgreed && theyAgreed;

    res.json({
      messages,
      sharingStatus: {
        iAgreed,
        theyAgreed,
        mutualReveal,
        peerContactType: mutualReveal ? peer.contactType : 'Locked',
        peerContactValue: mutualReveal ? peer.contactValue : 'Locked',
      }
    });
  } catch (err: any) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch messages' });
  }
});

// Send a message
app.post('/api/chat/:peerId', authenticateUser, async (req: AuthenticatedRequest, res) => {
  const currentUser = req.user!;
  const { peerId } = req.params;
  const { content } = req.body;

  if (!content || !content.trim()) {
    return res.status(400).json({ error: 'Message content cannot be empty' });
  }

  try {
    const peer = await db.users.findById(peerId);
    if (!peer) {
      return res.status(404).json({ error: 'Peer user not found' });
    }

    const newMessage = await db.messages.create({
      senderId: currentUser.id,
      receiverId: peerId,
      content: content.trim(),
    });

    res.json(newMessage);
  } catch (err: any) {
    console.error(err);
    res.status(500).json({ error: 'Failed to send message' });
  }
});

// Share Contact Handle with Peer
app.post('/api/chat/:peerId/share', authenticateUser, async (req: AuthenticatedRequest, res) => {
  const currentUser = req.user!;
  const { peerId } = req.params;

  try {
    const peer = await db.users.findById(peerId);
    if (!peer) {
      return res.status(404).json({ error: 'Peer user not found' });
    }

    let updatedAgreements = [...currentUser.agreedToShareInChat];
    if (!updatedAgreements.includes(peerId)) {
      updatedAgreements.push(peerId);
    }

    const updatedUser = await db.users.update(currentUser.id, {
      agreedToShareInChat: updatedAgreements,
    });

    const iAgreed = true;
    const theyAgreed = peer.agreedToShareInChat.includes(currentUser.id);
    const mutualReveal = iAgreed && theyAgreed;

    res.json({
      sharingStatus: {
        iAgreed,
        theyAgreed,
        mutualReveal,
        peerContactType: mutualReveal ? peer.contactType : 'Locked',
        peerContactValue: mutualReveal ? peer.contactValue : 'Locked',
      }
    });
  } catch (err: any) {
    console.error(err);
    res.status(500).json({ error: 'Failed to share contact handle' });
  }
});

// Retract Contact Handle Agreement
app.post('/api/chat/:peerId/retract', authenticateUser, async (req: AuthenticatedRequest, res) => {
  const currentUser = req.user!;
  const { peerId } = req.params;

  try {
    const peer = await db.users.findById(peerId);
    if (!peer) {
      return res.status(404).json({ error: 'Peer user not found' });
    }

    const updatedAgreements = currentUser.agreedToShareInChat.filter(id => id !== peerId);

    const updatedUser = await db.users.update(currentUser.id, {
      agreedToShareInChat: updatedAgreements,
    });

    const iAgreed = false;
    const theyAgreed = peer.agreedToShareInChat.includes(currentUser.id);
    const mutualReveal = false;

    res.json({
      sharingStatus: {
        iAgreed,
        theyAgreed,
        mutualReveal,
        peerContactType: 'Locked',
        peerContactValue: 'Locked',
      }
    });
  } catch (err: any) {
    console.error(err);
    res.status(500).json({ error: 'Failed to retract contact handle' });
  }
});

// ----------------------------------------------------
// Serve static client build in production
// ----------------------------------------------------
const distPath = path.resolve(__dirname, '../dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get('*', (req, res) => {
    res.sendFile(path.resolve(distPath, 'index.html'));
  });
}

// ----------------------------------------------------
// Server Startup
// ----------------------------------------------------
const start = async () => {
  await connectDb();
  if (!process.env.VERCEL) {
    app.listen(PORT, () => {
      console.log(`📡 Student Connect Server listening on port ${PORT}`);
    });
  }
};

start();

export default app;

