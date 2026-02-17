const express = require('express');
const bodyParser = require('body-parser');
const { OAuth2Client } = require('google-auth-library');
const dotenv = require("dotenv");
dotenv.config();

const app = require("./src/app");
const connectDB = require("./src/config/db");
const http = require("http");
const socketio = require("socket.io");
const jwt = require("jsonwebtoken");
const Message = require("./src/models/Message");

connectDB();

const server = http.createServer(app);
const io = socketio(server, { cors: { origin: '*' } });

const userSocketMap = {};

io.use((socket, next) => {
  const token = socket.handshake.auth.token;
  if (!token) return next(new Error('Authentication error'));
  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) return next(new Error('Authentication error'));
    socket.user = user;
    next();
  });
});

io.on('connection', (socket) => {
  userSocketMap[socket.user.id] = socket.id;

  socket.on('send_message', async ({ toUserId, content }) => {
    // Store message in DB
    const message = await Message.create({
      sender: socket.user.id,
      receiver: toUserId,
      content
    });
    // Emit to receiver if online
    const recipientSocketId = userSocketMap[toUserId];
    if (recipientSocketId) {
      io.to(recipientSocketId).emit('receive_message', {
        _id: message._id,
        sender: socket.user.id,
        senderName: socket.user.name,
        senderProfileUrl: socket.user.profileurl,
        receiver: toUserId,
        content,
        timestamp: message.timestamp,
        read: message.read
      });
    }
    // Optionally, emit to sender for confirmation
    socket.emit('message_sent', {
      _id: message._id,
      sender: socket.user.id,
      senderName: socket.user.name,
      senderProfileUrl: socket.user.profileurl,
      receiver: toUserId,
      content,
      timestamp: message.timestamp,
      read: message.read
    });
  });

  socket.on('disconnect', () => {
    delete userSocketMap[socket.user.id];
  });
});

app.use(bodyParser.json());

// Your Web client ID from Firebase / Cloud Console
const CLIENT_ID = process.env.CLIENT_ID;
const CLIENT_SECRET = process.env.CLIENT_SECRET;
const REDIRECT_URI = process.env.GOOGLE_REDIRECT_URI; 
const client = new OAuth2Client(CLIENT_ID, CLIENT_SECRET, REDIRECT_URI);

// Google Auth: validate server auth code, create/find user, return JWT and status code based on profile completeness
const User = require("./src/models/User");

app.post('/auth/google', async (req, res) => {
  const { code } = req.body; // frontend sends { code: serverAuthCode }
  if (!code) return res.status(400).json({ error: 'No auth code provided' });

  console.log('Received auth code:', code);

  try {
    // Exchange server auth code for tokens
    const r = await client.getToken(code);
    const { tokens } = r;

    // Verify ID token and get user info
    const ticket = await client.verifyIdToken({
      idToken: tokens.id_token,
      audience: CLIENT_ID,
    });
    const payload = ticket.getPayload();

    // Find or create user in DB
    let user = await User.findOne({ email: payload.email });
    if (!user) {
      user = await User.create({
        name: payload.name || '',
        email: payload.email,
        profileurl: payload.picture || '',
        isProfileComplete: false
      });
    }

    // Issue JWT
    const jwtPayload = { id: user._id, email: user.email };
    const token = jwt.sign(jwtPayload, process.env.JWT_SECRET || 'your_jwt_secret', { expiresIn: '365d' });

    // If profile is complete, send 200 and token, else 400 and token
    if (!user.isProfileComplete) {
      return res.status(400).json({token :  token , message : "Incomplete profile ! Complete your profile to proceed."});
    } else {
      return res.status(200).json({ token });
    }
  } catch (error) {
    console.error('Google auth failed', error);
    return res.status(401).json({ error: 'Invalid auth code' });
  }
});



const PORT = process.env.PORT || 5000;
server.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on port ${PORT}`);
});
