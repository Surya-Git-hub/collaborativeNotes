// frontend/src/utils/constants.ts
export const API_ENDPOINTS = {
    AUTH: {
      REGISTER: '/auth/register',
      LOGIN: '/auth/login',
      LOGOUT: '/auth/logout',
      PROFILE: '/auth/profile',
    },
    NOTES: {
      GET_ALL: '/notes',
      GET_BY_ID: (id: string) => `/notes/${id}`,
      CREATE: '/notes',
      UPDATE: (id: string) => `/notes/${id}`,
      DELETE: (id: string) => `/notes/${id}`,
      HISTORY: (id: string) => `/notes/${id}/history`,
      ADD_COLLABORATOR: (id: string) => `/notes/${id}/collaborators`,
    },
  };
  
  export const SOCKET_EVENTS = {
    CONNECT: 'connect',
    DISCONNECT: 'disconnect',
    JOIN_NOTE: 'join-note',
    LEAVE_NOTE: 'leave-note',
    NOTE_UPDATE: 'note-update',
    USER_TYPING: 'user-typing',
    CURSOR_POSITION: 'cursor-position',
    USER_JOINED: 'user-joined',
    USER_LEFT: 'user-left',
    ACTIVE_USERS: 'active-users',
    NOTE_UPDATED: 'note-updated',
    NOTE_SAVED: 'note-saved',
  };
  
  export const ROUTES = {
    HOME: '/',
    LOGIN: '/login',
    REGISTER: '/register',
    DASHBOARD: '/dashboard',
    NOTE: '/note/:id',
    CREATE_NOTE: '/create',
  };
  
  export const VALIDATION_RULES = {
    USERNAME: {
      MIN_LENGTH: 3,
      MAX_LENGTH: 30,
      PATTERN: /^[a-zA-Z0-9_]+$/,
    },
    PASSWORD: {
      MIN_LENGTH: 6,
      PATTERN: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
    },
    NOTE_TITLE: {
      MAX_LENGTH: 200,
    },
  };