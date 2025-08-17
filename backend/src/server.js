require('dotenv').config();
const app = require('./app');
const http = require('http');
const socketIo = require('socket.io');

const connectDB = require('./config/database');
const { authenticateSocket } = require('./utils/socketAuth');
const SocketController = require('./controllers/socketController');

const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: process.env.CLIENT_URL || "http://localhost:3000",
    methods: ["GET", "POST"]
  }
});

const PORT = process.env.PORT || 5000;

// Basic socket connection
io.use(authenticateSocket);
const socketController = new SocketController(io);
io.on('connection', (socket) => {
  socketController.handleConnection(socket);

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

const setupChangeStream = (io, db) => {
  console.log('✅ Setting up MongoDB Change Stream...');
  const noteCollection = db.collection('notes');
  const changeStream = noteCollection.watch();

  changeStream.on('change', (change) => {
    if (change.operationType === 'update') {
      const { documentKey, updateDescription } = change;
      const noteId = documentKey._id.toString();
      const updatedFields = updateDescription.updatedFields;
      console.log(`[BACKEND-DEBUG] Change detected for note: ${change.documentKey._id}`);
      console.log(`[Change Stream] Detected update for Note ID: ${noteId}`);
      console.log(`[Change Stream] Updated Fields:`, updatedFields);

      // We only care about collaboration-related fields
      if (updatedFields && (updatedFields.title !== undefined || updatedFields.content !== undefined)) {
        const roomName = `note-${noteId}`;
        console.log(`[Socket.IO] Broadcasting 'note-updated' to room: ${roomName}`);

        io.to(roomName).emit('note-updated', {
          noteId,
          title: updatedFields.title,
          content: updatedFields.content,
          updatedBy: { _id: updatedFields.lastEditedBy },
        });
      }
    }
  });

  changeStream.on('error', (error) => {
    console.error("[Change Stream Error]", error);
  });
};

const startServer = async () => {
  try {
    const db = await connectDB(); // Get the database instance
    setupChangeStream(io, db);   // Pass io and db to the setup function

    server.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
};
startServer();