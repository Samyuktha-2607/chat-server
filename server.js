const express = require('express');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');
require('dotenv').config();

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: '*' }
});

app.use(cors());
app.use(express.json());

// When a user connects
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  // User joins a chat room
  socket.on('join_room', (room) => {
    socket.join(room);
    console.log(`User joined room: ${room}`);
  });

  // User sends a message
  socket.on('send_message', (data) => {
    io.to(data.room).emit('receive_message', data);
  });

  // User disconnects
  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

server.listen(3001, () => {
  console.log('Server running on http://localhost:3001');
});


const mongoose = require('mongoose');
const authRoutes = require('./routes/auth');
require('dotenv').config();

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('MongoDB connected'))
  .catch(err => console.log(err));

// Auth routes
app.use('/auth', authRoutes);
const Message = require('./models/Message');

io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  // When user joins a room, send them the last 50 messages
  socket.on('join_room', async (room) => {
    socket.join(room);

    const history = await Message.find({ room })
      .sort({ timestamp: 1 })
      .limit(50);

    socket.emit('message_history', history);
  });

  // Save message to DB then broadcast to room
  socket.on('send_message', async (data) => {
    const message = await Message.create({
      room: data.room,
      sender: data.sender,
      text: data.text
    });

    io.to(data.room).emit('receive_message', {
      room: message.room,
      sender: message.sender,
      text: message.text,
      timestamp: message.timestamp.toLocaleTimeString()
    });
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});