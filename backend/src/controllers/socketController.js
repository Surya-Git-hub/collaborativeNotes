// backend/src/controllers/socketController.js
const Note = require('../models/Note');
const User = require('../models/User');

class SocketController {
  constructor(io) {
    this.io = io;
    this.activeUsers = new Map(); // Store active users per room
    this.userSockets = new Map(); // Store socket ID to user mapping
  }

  handleConnection(socket) {
    console.log(`User ${socket.user.username} connected:`, socket.id);
    
    // Store socket-user mapping
    this.userSockets.set(socket.id, socket.user);

    // Update user online status
    this.updateUserOnlineStatus(socket.user._id, true);

    // Handle joining note rooms
    socket.on('join-note', async (data) => {
      await this.handleJoinNote(socket, data);
    });

    // Handle leaving note rooms
    socket.on('leave-note', (data) => {
      this.handleLeaveNote(socket, data);
    });

    // Handle real-time note updates
    socket.on('note-update', async (data) => {
      await this.handleNoteUpdate(socket, data);
    });

    // Handle cursor position updates
    socket.on('cursor-position', (data) => {
      this.handleCursorPosition(socket, data);
    });

    // Handle user typing indicator
    socket.on('user-typing', (data) => {
      this.handleUserTyping(socket, data);
    });

    // Handle disconnection
    socket.on('disconnect', () => {
      this.handleDisconnection(socket);
    });
  }

  async handleJoinNote(socket, data) {
    try {
      const { noteId } = data;
      
      // Verify user has access to the note
      const note = await Note.findById(noteId);
      if (!note) {
        socket.emit('error', { message: 'Note not found' });
        return;
      }

      const hasAccess = note.owner.toString() === socket.user._id.toString() ||
                       note.collaborators.some(c => c.user.toString() === socket.user._id.toString()) ||
                       note.isPublic;

      if (!hasAccess) {
        socket.emit('error', { message: 'Access denied' });
        return;
      }

      // Join the note room
      socket.join(`note-${noteId}`);

      // Add user to active users for this note
      if (!this.activeUsers.has(noteId)) {
        this.activeUsers.set(noteId, new Map());
      }
      
      const noteUsers = this.activeUsers.get(noteId);
      noteUsers.set(socket.user._id.toString(), {
        userId: socket.user._id,
        username: socket.user.username,
        socketId: socket.id
      });

      // Notify other users in the room
      socket.to(`note-${noteId}`).emit('user-joined', {
        user: {
          _id: socket.user._id,
          username: socket.user.username
        }
      });

      // Send current active users to the joining user
      const activeUsersList = Array.from(noteUsers.values()).map(u => ({
        userId: u.userId,
        username: u.username
      }));

      socket.emit('active-users', { users: activeUsersList });

      console.log(`User ${socket.user.username} joined note ${noteId}`);
    } catch (error) {
      console.error('Error joining note:', error);
      socket.emit('error', { message: 'Failed to join note' });
    }
  }

  handleLeaveNote(socket, data) {
    try {
      const { noteId } = data;
      
      // Leave the note room
      socket.leave(`note-${noteId}`);

      // Remove user from active users
      if (this.activeUsers.has(noteId)) {
        const noteUsers = this.activeUsers.get(noteId);
        noteUsers.delete(socket.user._id.toString());

        // Clean up empty note rooms
        if (noteUsers.size === 0) {
          this.activeUsers.delete(noteId);
        }

        // Notify other users
        socket.to(`note-${noteId}`).emit('user-left', {
          user: {
            _id: socket.user._id,
            username: socket.user.username
          }
        });
      }

      console.log(`User ${socket.user.username} left note ${noteId}`);
    } catch (error) {
      console.error('Error leaving note:', error);
    }
  }

  async handleNoteUpdate(socket, data) {
    try {
      const { noteId, title, content, operation } = data;

      // Verify user has edit access
      const note = await Note.findById(noteId);
      if (!note) {
        socket.emit('error', { message: 'Note not found' });
        return;
      }

      const canEdit = note.owner.toString() === socket.user._id.toString() ||
                     note.collaborators.some(c => 
                       c.user.toString() === socket.user._id.toString() && c.role === 'editor'
                     );

      if (!canEdit) {
        socket.emit('error', { message: 'No edit permissions' });
        return;
      }

      // Broadcast the update to other users in the room (except sender)
      socket.to(`note-${noteId}`).emit('note-updated', {
        noteId,
        title,
        content,
        operation,
        updatedBy: {
          _id: socket.user._id,
          username: socket.user.username
        },
        timestamp: new Date()
      });

      // Optional: Save to database periodically or on specific operations
      if (operation === 'save') {
        note.title = title;
        note.content = content;
        note.version += 1;
        note.lastEditedBy = socket.user._id;
        await note.save();

        // Broadcast save confirmation
        this.io.to(`note-${noteId}`).emit('note-saved', {
          noteId,
          version: note.version,
          savedBy: socket.user.username,
          timestamp: new Date()
        });
      }

    } catch (error) {
      console.error('Error updating note:', error);
      socket.emit('error', { message: 'Failed to update note' });
    }
  }

  handleCursorPosition(socket, data) {
    try {
      const { noteId, position, selection } = data;

      // Broadcast cursor position to other users in the room
      socket.to(`note-${noteId}`).emit('cursor-position', {
        userId: socket.user._id,
        username: socket.user.username,
        position,
        selection
      });
    } catch (error) {
      console.error('Error handling cursor position:', error);
    }
  }

  handleUserTyping(socket, data) {
    try {
      const { noteId, isTyping } = data;

      // Broadcast typing status to other users in the room
      socket.to(`note-${noteId}`).emit('user-typing', {
        userId: socket.user._id,
        username: socket.user.username,
        isTyping
      });
    } catch (error) {
      console.error('Error handling user typing:', error);
    }
  }

  handleDisconnection(socket) {
    try {
      console.log(`User ${socket.user.username} disconnected:`, socket.id);

      // Update user offline status
      this.updateUserOnlineStatus(socket.user._id, false);

      // Remove user from all active note rooms
      for (const [noteId, noteUsers] of this.activeUsers.entries()) {
        if (noteUsers.has(socket.user._id.toString())) {
          noteUsers.delete(socket.user._id.toString());

          // Notify other users in the room
          socket.to(`note-${noteId}`).emit('user-left', {
            user: {
              _id: socket.user._id,
              username: socket.user.username
            }
          });

          // Clean up empty note rooms
          if (noteUsers.size === 0) {
            this.activeUsers.delete(noteId);
          }
        }
      }

      // Remove from socket mapping
      this.userSockets.delete(socket.id);

    } catch (error) {
      console.error('Error handling disconnection:', error);
    }
  }

  async updateUserOnlineStatus(userId, isOnline) {
    try {
      await User.findByIdAndUpdate(userId, {
        isOnline,
        lastSeen: new Date()
      });
    } catch (error) {
      console.error('Error updating user online status:', error);
    }
  }

  // Method to get active users for a specific note
  getActiveUsers(noteId) {
    const noteUsers = this.activeUsers.get(noteId);
    if (!noteUsers) return [];
    
    return Array.from(noteUsers.values()).map(u => ({
      userId: u.userId,
      username: u.username
    }));
  }
}

module.exports = SocketController;