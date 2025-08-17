// frontend/src/services/socketService.ts
import { io, Socket } from 'socket.io-client';
import { store } from '../store';
import {
  setConnectionStatus,
  setActiveUsers,
  addActiveUser,
  removeActiveUser,
  addTypingUser,
  removeTypingUser,
} from '../store/slices/socketSlice';
import {
  updateCurrentNoteContent,
  // updateNoteRealtime,
} from '../store/slices/notesSlice';

class SocketService {
  private socket: Socket | null = null;
  private currentNoteId: string | null = null;

  connect(token: string) {
    const SOCKET_URL = import.meta.env.VITE_REACT_APP_SOCKET_URL || 'http://localhost:5000';
    
    this.socket = io(SOCKET_URL, {
      auth: {
        token,
      },
    });

    this.socket.on('connect', () => {
      console.log('Connected to server');
      store.dispatch(setConnectionStatus(true));
    });

    this.socket.on('disconnect', () => {
      console.log('Disconnected from server');
      store.dispatch(setConnectionStatus(false));
    });

    this.socket.on('error', (error) => {
      console.error('Socket error:', error);
    });

    // Note collaboration events
    this.socket.on('user-joined', (data) => {
      store.dispatch(addActiveUser({
        userId: data.user._id,
        username: data.user.username,
      }));
    });

    this.socket.on('user-left', (data) => {
      store.dispatch(removeActiveUser(data.user._id));
      store.dispatch(removeTypingUser(data.user._id));
    });

    this.socket.on('active-users', (data) => {
      store.dispatch(setActiveUsers(data.users));
    });

    this.socket.on('note-updated', (data) => {
      console.log('[FRONTEND-DEBUG] Received "note-updated" event!', data);
      // Update the current note content in real-time
      if (data.noteId === this.currentNoteId) {
        store.dispatch(updateCurrentNoteContent({
          title: data.title,
          content: data.content,
        }));
      }
    });

    this.socket.on('note-saved', (data) => {
      console.log('Note saved by:', data.savedBy);
      // You can show a notification here
    });

    this.socket.on('user-typing', (data) => {
      if (data.isTyping) {
        store.dispatch(addTypingUser({
          userId: data.userId,
          username: data.username,
        }));
      } else {
        store.dispatch(removeTypingUser(data.userId));
      }
    });

    this.socket.on('cursor-position', (data) => {
      // Handle cursor position updates from other users
      // This can be used to show where other users are editing
      console.log('User cursor:', data);
    });
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      store.dispatch(setConnectionStatus(false));
      store.dispatch(setActiveUsers([]));
    }
  }

  joinNote(noteId: string) {
    if (this.socket && this.socket.connected) {
      this.currentNoteId = noteId;
      this.socket.emit('join-note', { noteId });
    }
  }

  leaveNote(noteId: string) {
    if (this.socket && this.socket.connected) {
      this.socket.emit('leave-note', { noteId });
      this.currentNoteId = null;
      store.dispatch(setActiveUsers([]));
      store.dispatch(removeTypingUser(''));
    }
  }

  updateNote(noteId: string, title: string, content: string, operation = 'typing') {
    if (this.socket && this.socket.connected) {
      this.socket.emit('note-update', {
        noteId,
        title,
        content,
        operation,
      });
    }
  }

  saveNote(noteId: string, title: string, content: string) {
    if (this.socket && this.socket.connected) {
      this.socket.emit('note-update', {
        noteId,
        title,
        content,
        operation: 'save',
      });
    }
  }

  sendTypingStatus(noteId: string, isTyping: boolean) {
    if (this.socket && this.socket.connected) {
      this.socket.emit('user-typing', {
        noteId,
        isTyping,
      });
    }
  }

  sendCursorPosition(noteId: string, position: number, selection?: { start: number; end: number }) {
    if (this.socket && this.socket.connected) {
      this.socket.emit('cursor-position', {
        noteId,
        position,
        selection,
      });
    }
  }

  isConnected(): boolean {
    return this.socket?.connected || false;
  }
}

export const socketService = new SocketService();