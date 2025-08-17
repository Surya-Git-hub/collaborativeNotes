// frontend/src/types/index.ts
export interface User {
    _id: string;
    username: string;
    email: string;
    isOnline: boolean;
    lastSeen: string;
    createdAt: string;
    updatedAt: string;
  }
  
  export interface Note {
    _id: string;
    title: string;
    content: string;
    owner: User;
    collaborators: Array<{
      user: User;
      role: 'editor' | 'read-only';
    }>;
    isPublic: boolean;
    tags: string[];
    version: number;
    lastEditedBy: User;
    createdAt: string;
    updatedAt: string;
  }
  
  export interface NoteHistory {
    _id: string;
    noteId: string;
    userId: User;
    changeType: 'create' | 'update' | 'delete';
    changes: {
      title?: { old: string; new: string };
      content?: { old: string; new: string };
    };
    fullSnapshot: {
      title: string;
      content: string;
    };
    version: number;
    createdAt: string;
  }
  
  export interface AuthState {
    user: User | null;
    token: string | null;
    isLoading: boolean;
    error: string | null;
    isAuthenticated: boolean;
  }
  
  export interface NotesState {
    notes: Note[];
    currentNote: Note | null;
    history: NoteHistory[];
    isLoading: boolean;
    isLoadingHistory: boolean;
    error: string | null;
    searchQuery: string;
    pagination: {
      page: number;
      limit: number;
      total: number;
      pages: number;
    };
  }
  
  export interface SocketState {
    isConnected: boolean;
    activeUsers: Array<{
      userId: string;
      username: string;
    }>;
    typingUsers: Array<{
      userId: string;
      username: string;
    }>;
  }
  
  
  
  