// frontend/src/store/slices/socketSlice.ts
import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import type { SocketState } from '../../types';
// import { Socket } from 'socket.io-client';

const initialState: SocketState = {
  isConnected: false,
  activeUsers: [],
  typingUsers: [],
};

const socketSlice = createSlice({
  name: 'socket',
  initialState,
  reducers: {
    setConnectionStatus: (state, action: PayloadAction<boolean>) => {
      state.isConnected = action.payload;
    },
    setActiveUsers: (state, action: PayloadAction<Array<{ userId: string; username: string }>>) => {
      state.activeUsers = action.payload;
    },
    addActiveUser: (state, action: PayloadAction<{ userId: string; username: string }>) => {
      const exists = state.activeUsers.find(user => user.userId === action.payload.userId);
      if (!exists) {
        state.activeUsers.push(action.payload);
      }
    },
    removeActiveUser: (state, action: PayloadAction<string>) => {
      state.activeUsers = state.activeUsers.filter(user => user.userId !== action.payload);
    },
    setTypingUsers: (state, action: PayloadAction<Array<{ userId: string; username: string }>>) => {
      state.typingUsers = action.payload;
    },
    addTypingUser: (state, action: PayloadAction<{ userId: string; username: string }>) => {
      const exists = state.typingUsers.find(user => user.userId === action.payload.userId);
      if (!exists) {
        state.typingUsers.push(action.payload);
      }
    },
    removeTypingUser: (state, action: PayloadAction<string>) => {
      state.typingUsers = state.typingUsers.filter(user => user.userId !== action.payload);
    },
  },
});

export const {
  setConnectionStatus,
  setActiveUsers,
  addActiveUser,
  removeActiveUser,
  setTypingUsers,
  addTypingUser,
  removeTypingUser,
} = socketSlice.actions;

export default socketSlice.reducer;