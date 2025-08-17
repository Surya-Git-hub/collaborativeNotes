// frontend/src/services/notesService.ts
import api from './api';
import type { Note, NoteHistory } from '../types';

export const getNotes = async (params: {
  search?: string;
  page?: number;
  limit?: number;
} = {}): Promise<{
  notes: Note[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}> => {
  const queryParams = new URLSearchParams();
  if (params.search) queryParams.append('search', params.search);
  if (params.page) queryParams.append('page', params.page.toString());
  if (params.limit) queryParams.append('limit', params.limit.toString());

  return await api.get(`/notes?${queryParams.toString()}`);
};

export const getNoteById = async (noteId: string): Promise<{ note: Note }> => {
  return await api.get(`/notes/${noteId}`);
};

export const createNote = async (noteData: {
  title: string;
  content: string;
  tags?: string[];
  isPublic?: boolean;
}): Promise<{ note: Note; message: string }> => {
  return await api.post('/notes', noteData);
};

export const updateNote = async (
  noteId: string,
  updates: {
    title?: string;
    content?: string;
    tags?: string[];
    isPublic?: boolean;
  }
): Promise<{ note: Note; message: string }> => {
  return await api.put(`/notes/${noteId}`, updates);
};

export const deleteNote = async (noteId: string): Promise<{ message: string }> => {
  return await api.delete(`/notes/${noteId}`);
};

export const getNoteHistory = async (noteId: string): Promise<{ history: NoteHistory[] }> => {
  return await api.get(`/notes/${noteId}/history`);
};

export const addCollaborator = async (
  noteId: string,
  email: string,
  role: 'editor' | 'read-only'
): Promise<{ note: Note; message: string }> => {
  return await api.post(`/notes/${noteId}/collaborators`, { email, role });
};