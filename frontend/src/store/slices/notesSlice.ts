// frontend/src/store/slices/notesSlice.ts
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import type {PayloadAction } from '@reduxjs/toolkit';
import type { NotesState, Note } from '../../types';
import * as notesAPI from '../../services/notesService';

const initialState: NotesState = {
  notes: [],
  currentNote: null,
  history: [],
  isLoading: false,
  isLoadingHistory: false,
  error: null,
  searchQuery: '',
  pagination: {
    page: 1,
    limit: 10,
    total: 0,
    pages: 0,
  },
};

export const fetchNotes = createAsyncThunk(
  'notes/fetchNotes',
  async (params: { search?: string; page?: number; limit?: number } = {}) => {
    return await notesAPI.getNotes(params);
  }
);

export const createNote = createAsyncThunk(
  'notes/createNote',
  async (noteData: { title: string; content: string; tags?: string[]; isPublic?: boolean }) => {
    return await notesAPI.createNote(noteData);
  }
);

export const fetchNoteById = createAsyncThunk(
  'notes/fetchNoteById',
  async (noteId: string) => {
    return await notesAPI.getNoteById(noteId);
  }
);

export const updateNote = createAsyncThunk(
  'notes/updateNote',
  async ({ noteId, updates }: { 
    noteId: string; 
    updates: { title?: string; content?: string; tags?: string[]; isPublic?: boolean } 
  }) => {
    return await notesAPI.updateNote(noteId, updates);
  }
);

export const deleteNote = createAsyncThunk(
  'notes/deleteNote',
  async (noteId: string) => {
    await notesAPI.deleteNote(noteId);
    return noteId;
  }
);

export const fetchNoteHistory = createAsyncThunk(
  'notes/fetchNoteHistory',
  async (noteId: string) => {
    return await notesAPI.getNoteHistory(noteId);
  }
);

export const addCollaborator = createAsyncThunk(
  'notes/addCollaborator',
  async ({ noteId, email, role }: { noteId: string; email: string; role: 'editor' | 'read-only' }) => {
    const response = await notesAPI.addCollaborator(noteId, email, role);
    return response.note;
  }
);

const notesSlice = createSlice({
  name: 'notes',
  initialState,
  reducers: {
    setCurrentNote: (state, action: PayloadAction<Note | null>) => {
      state.currentNote = action.payload;
    },
    updateCurrentNoteContent: (state, action: PayloadAction<{ title?: string; content?: string }>) => {
      if (state.currentNote) {
        if (action.payload.title !== undefined) {
          state.currentNote.title = action.payload.title;
        }
        if (action.payload.content !== undefined) {
          state.currentNote.content = action.payload.content;
        }
      }
    },
    setSearchQuery: (state, action: PayloadAction<string>) => {
      state.searchQuery = action.payload;
    },
    clearError: (state) => {
      state.error = null;
    },
    clearHistory: (state) => {
      state.history = [];
    },
    // Real-time updates from socket
    addNoteRealtime: (state, action: PayloadAction<Note>) => {
      state.notes.unshift(action.payload);
    },
    updateNoteRealtime: (state, action: PayloadAction<Note>) => {
      const index = state.notes.findIndex(note => note._id === action.payload._id);
      if (index !== -1) {
        state.notes[index] = action.payload;
      }
      if (state.currentNote && state.currentNote._id === action.payload._id) {
        state.currentNote = action.payload;
      }
    },
    deleteNoteRealtime: (state, action: PayloadAction<string>) => {
      state.notes = state.notes.filter(note => note._id !== action.payload);
      if (state.currentNote && state.currentNote._id === action.payload) {
        state.currentNote = null;
      }
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch Notes
      .addCase(fetchNotes.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchNotes.fulfilled, (state, action) => {
        state.isLoading = false;
        state.notes = action.payload.notes;
        state.pagination = action.payload.pagination;
        state.error = null;
      })
      .addCase(fetchNotes.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.error.message || 'Failed to fetch notes';
      })
      // Create Note
      .addCase(createNote.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(createNote.fulfilled, (state, action) => {
        state.isLoading = false;
        state.notes.unshift(action.payload.note);
        state.error = null;
      })
      .addCase(createNote.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.error.message || 'Failed to create note';
      })
      // Fetch Note By ID
      .addCase(fetchNoteById.fulfilled, (state, action) => {
        state.currentNote = action.payload.note;
        state.error = null;
      })
      .addCase(fetchNoteById.rejected, (state, action) => {
        state.error = action.error.message || 'Failed to fetch note';
      })
      // Update Note
      .addCase(updateNote.fulfilled, (state, action) => {
        const index = state.notes.findIndex(note => note._id === action.payload.note._id);
        if (index !== -1) {
          state.notes[index] = action.payload.note;
        }
        if (state.currentNote && state.currentNote._id === action.payload.note._id) {
          state.currentNote = action.payload.note;
        }
        state.error = null;
      })
      .addCase(updateNote.rejected, (state, action) => {
        state.error = action.error.message || 'Failed to update note';
      })
      .addCase(addCollaborator.fulfilled, (state, action) => {
        // Update the current note in the state with the new collaborator list
        if (state.currentNote && state.currentNote._id === action.payload._id) {
          state.currentNote = action.payload;
        }
      })
      .addCase(addCollaborator.rejected, (state, action) => {
        // You can handle the error state here if you want
        console.error("Failed to add collaborator", action.error,state);
      })
      // Delete Note
      .addCase(deleteNote.fulfilled, (state, action) => {
        state.notes = state.notes.filter(note => note._id !== action.payload);
        if (state.currentNote && state.currentNote._id === action.payload) {
          state.currentNote = null;
        }
        state.error = null;
      })
      .addCase(deleteNote.rejected, (state, action) => {
        state.error = action.error.message || 'Failed to delete note';
      })
      // Fetch Note History
      .addCase(fetchNoteHistory.pending, (state) => {
        state.isLoadingHistory = true;
        state.error = null;
      })
      .addCase(fetchNoteHistory.fulfilled, (state, action) => {
        state.isLoadingHistory = false;
        state.history = action.payload.history;
        state.error = null;
      })
      .addCase(fetchNoteHistory.rejected, (state, action) => {
        state.isLoadingHistory = false;
        state.error = action.error.message || 'Failed to fetch note history';
      });
  },
});

export const { 
  setCurrentNote, 
  updateCurrentNoteContent, 
  setSearchQuery, 
  clearError,
  clearHistory,
  addNoteRealtime,
  updateNoteRealtime,
  deleteNoteRealtime
} = notesSlice.actions;

export default notesSlice.reducer;



