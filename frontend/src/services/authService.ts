// frontend/src/services/authService.ts
import api from './api';
import type { User } from '../types';

export const register = async (userData: {
  username: string;
  email: string;
  password: string;
}): Promise<{ user: User; token: string; message: string }> => {
  return await api.post('/auth/register', userData);
};

export const login = async (credentials: {
  email: string;
  password: string;
}): Promise<{ user: User; token: string; message: string }> => {
  return await api.post('/auth/login', credentials);
};

export const logout = async (): Promise<{ message: string }> => {
  return await api.post('/auth/logout');
};

export const getProfile = async (): Promise<{ user: User }> => {
  return await api.get('/auth/profile');
};