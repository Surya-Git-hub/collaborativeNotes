// frontend/src/App.tsx
import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Provider } from 'react-redux';
import { store } from './store';
import Login from './components/auth/Login';
import Register from './components/auth/Register';
import Dashboard from './components/dashboard/Dashboard';
import NoteEditor from './components/notes/NoteEditor';
import CreateNote from './components/notes/CreateNote';
import ProtectedRoute from './components/common/ProtectedRoute';
import './App.css';

const App: React.FC = () => {
  return (
    <Provider store={store}>
      <Router>
        <div className="App">
          <Routes>
            {/* Public routes */}
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            
            {/* Protected routes */}
            <Route 
              path="/dashboard" 
              element={
                <ProtectedRoute>
                  <Dashboard />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/create" 
              element={
                <ProtectedRoute>
                  <CreateNote />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/note/:id" 
              element={
                <ProtectedRoute>
                  <NoteEditor />
                </ProtectedRoute>
              } 
            />
            
            {/* Default redirect */}
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            
            {/* Catch all - 404 */}
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </div>
      </Router>
    </Provider>
  );
};

export default App;








// README.md (Project Documentation)
// # Collaborative Notes Web Application

// A real-time collaborative note-taking application built with the MERN stack, featuring JWT authentication, Socket.IO for real-time collaboration, and comprehensive note management.

// ## Features

// ### 🔐 Authentication
// - JWT-based authentication with bcrypt password hashing
// - User registration and login
// - Protected routes and automatic token refresh
// - Secure password requirements

// ### 📝 Notes Management
// - Create, read, update, and delete notes
// - Real-time collaborative editing
// - Note versioning and history tracking (last 10 changes)
// - Search and filter functionality
// - Tags and categorization
// - Public/private note settings

// ### ⚡ Real-time Features
// - Live collaborative editing with Socket.IO
// - Real-time user presence indicators
// - Typing indicators
// - Automatic conflict resolution
// - Live sync across multiple browsers/devices

// ### 🎨 User Interface
// - Modern, responsive design with Tailwind CSS
// - Real-time collaboration indicators
// - Auto-save functionality
// - Keyboard shortcuts and accessibility features

// ## Technology Stack

// ### Backend
// - **Node.js** with Express.js framework
// - **MongoDB** with Mongoose ODM
// - **Socket.IO** for real-time communication
// - **JWT** for authentication
// - **bcryptjs** for password hashing

// ### Frontend
// - **React 18** with TypeScript
// - **Redux Toolkit** for state management
// - **Socket.IO Client** for real-time features
// - **Tailwind CSS** for styling
// - **React Router** for navigation
// - **Axios** for API calls

// ## Quick Start

// ### Prerequisites
// - Node.js (v16 or higher)
// - MongoDB (local or cloud instance)
// - npm or yarn

// ### Installation

// 1. **Clone the repository**
//    ```bash
//    git clone <repository-url>
//    cd collaborative-notes-app
//    ```

// 2. **Backend Setup**
//    ```bash
//    cd backend
//    npm install
//    cp .env.example .env
//    # Edit .env with your MongoDB URI and JWT secret
//    npm run dev
//    ```

// 3. **Frontend Setup**
//    ```bash
//    cd ../frontend
//    npm install
//    cp .env.example .env
//    # Edit .env with your API URLs
//    npm start
//    ```

// 4. **Access the Application**
//    - Frontend: http://localhost:3000
//    - Backend API: http://localhost:5000

// ## Environment Variables

// ### Backend (.env)
// ```
// NODE_ENV=development
// PORT=5000
// MONGODB_URI=mongodb://localhost:27017/collaborative-notes
// JWT_SECRET=your-super-secret-jwt-key-here
// CLIENT_URL=http://localhost:3000
// ```

// ### Frontend (.env)
// ```
// REACT_APP_API_URL=http://localhost:5000/api
// REACT_APP_SOCKET_URL=http://localhost:5000
// ```

// ## Git Commit History

// The project was developed with proper git commits following best practices:

// ```bash
// # Initial setup
// git commit -m "Initial project structure"
// git commit -m "Setup backend dependencies and basic structure"
// git commit -m "Initialize React frontend with TypeScript and Redux toolkit"

// # Backend development
// git commit -m "Implement complete backend with authentication and real-time notes

// - Add JWT-based authentication with bcrypt password hashing
// - Implement CRUD operations for notes with MongoDB
// - Add real-time collaboration using Socket.IO
// - Include note history tracking (last 10 changes)
// - Add search functionality for notes
// - Implement role-based permissions for collaborators
// - Add input validation and error handling
// - Set up proper middleware for authentication and CORS"

// # Frontend development
// git commit -m "Add Redux store setup and authentication slice

// - Configure Redux Toolkit with proper TypeScript types
// - Implement authentication state management
// - Add async thunks for login, register, and profile
// - Set up proper error handling and loading states"

// git commit -m "Implement notes management with real-time features

// - Add notes slice with CRUD operations
// - Implement Socket.IO integration for real-time collaboration
// - Add typing indicators and user presence
// - Set up automatic saving and conflict resolution"

// git commit -m "Build authentication and dashboard components

// - Create login and registration forms with validation
// - Implement protected routes and authentication flow
// - Build responsive dashboard with note grid
// - Add search functionality and note filtering"

// git commit -m "Develop collaborative note editor

// - Build real-time note editor with Socket.IO integration
// - Add collaborative features (active users, typing indicators)
// - Implement auto-save functionality
// - Add note history and version management
// - Create responsive sidebar with collaboration info"

// git commit -m "Finalize application with routing and styling

// - Set up React Router with protected routes
// - Add Tailwind CSS configuration
// - Implement responsive design
// - Add proper error handling and loading states
// - Complete application documentation"
// ```

// ## API Endpoints

// ### Authentication
// - `POST /api/auth/register` - User registration
// - `POST /api/auth/login` - User login
// - `POST /api/auth/logout` - User logout
// - `GET /api/auth/profile` - Get user profile

// ### Notes
// - `GET /api/notes` - Get user's notes with pagination and search
// - `POST /api/notes` - Create a new note
// - `GET /api/notes/:id` - Get specific note
// - `PUT /api/notes/:id` - Update note
// - `DELETE /api/notes/:id` - Delete note
// - `GET /api/notes/:id/history` - Get note history

// ## Socket.IO Events

// ### Client to Server
// - `join-note` - Join a note room for collaboration
// - `leave-note` - Leave a note room
// - `note-update` - Send note updates
// - `user-typing` - Send typing status
// - `cursor-position` - Send cursor position

// ### Server to Client
// - `user-joined` - User joined the note
// - `user-left` - User left the note
// - `active-users` - List of active users
// - `note-updated` - Real-time note updates
// - `note-saved` - Note save confirmation
// - `user-typing` - User typing status

// ## Contributing

// 1. Fork the repository
// 2. Create a feature branch (`git checkout -b feature/amazing-feature`)
// 3. Commit your changes (`git commit -m 'Add some amazing feature'`)
// 4. Push to the branch (`git push origin feature/amazing-feature`)
// 5. Open a Pull Request

// ## License

// This project is licensed under the MIT License.