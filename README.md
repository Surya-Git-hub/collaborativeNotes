# Real-Time Collaborative Notes Application

![Project Demo GIF](https://your-image-host.com/demo.gif) <!-- Optional: Add a GIF of your app in action -->

A full-stack, real-time collaborative note-taking application built with MongoDB, Express, React, Node.js (MERN), and Socket.IO. This application allows multiple authenticated users to create, manage, and edit notes concurrently, with changes reflected instantly across all connected clients.

---

## Features

-   **JWT-based User Authentication**: Secure sign-up, login, and protected routes using JSON Web Tokens. Passwords are securely hashed and salted with `bcryptjs`.
-   **Full CRUD for Notes**: Users can create, read, update, and delete their own notes.
-   **Real-Time Collaboration**: Updates to a note's title or content are instantly broadcast to all users viewing that note.
-   **Role-Based Sharing**: Note owners can invite other users to collaborate as editors.
-   **Consistent Concurrent Editing**: Uses a database-driven approach with **MongoDB Change Streams** to ensure data consistency ("Last Write Wins") and prevent phantom updates.
-   **Edit History**: Automatically stores the last 10 versions of each note, including who made the change and when.
-   **Live User Presence**: See a list of other users who are currently viewing the same note.
-   **Typing Indicators**: See when other collaborators are actively typing.
-   **Search**: Case-insensitive search for notes by title or content.

---

## Technical Stack

-   **Backend**:
    -   **Framework**: Node.js & Express.js
    -   **Database**: MongoDB with Mongoose ODM
    -   **Real-time Layer**: Socket.IO
    -   **Authentication**: JSON Web Tokens (`jsonwebtoken`)
    -   **Security**: `bcryptjs` for password hashing, `helmet` for security headers.
    -   **Validation**: `express-validator` for request body validation.

-   **Frontend**:
    -   **Framework/Library**: React 18 with TypeScript & Vite
    -   **State Management**: Redux Toolkit
    -   **Routing**: React Router
    -   **Styling**: Tailwind CSS
    -   **API Communication**: Axios
    -   **Real-time Client**: Socket.IO Client

---

## Local Development Setup

Follow these instructions to get the project running on your local machine.

### Prerequisites

-   **Node.js**: v16 or higher
-   **npm**: v8 or higher (comes with Node.js)
-   **MongoDB Community Edition**: Installed locally.
-   **Git**: For cloning the repository.

### 1. Clone the Repository

```bash
git clone <repository-url>
cd noteApp
```

### 2. Backend Setup

The backend requires a **MongoDB Replica Set** to be running for its real-time features. Follow these steps carefully.

#### a) Configure and Run MongoDB as a Replica Set

First, we need to stop the default MongoDB service and restart it in replica set mode.

**i. Stop any running MongoDB instance:**

-   **Windows**: Open Services (`services.msc`), find "MongoDB Server", right-click, and "Stop".
-   **macOS (Homebrew)**: `brew services stop mongodb-community`
-   **Linux (systemd)**: `sudo systemctl stop mongod`

**ii. Start MongoDB with the Replica Set flag:**

Open a **new terminal window**. This window will be dedicated to running your database.
> **Note:** Replace `C:\data\db` with the actual path to your MongoDB data directory.

```powershell
# On Windows
mongod --dbpath "C:\data\db" --replSet rs0 --bind_ip 127.0.0.1

# On macOS / Linux
# mongod --dbpath /path/to/your/data --replSet rs0 --bind_ip 127.0.0.1
```

**Leave this terminal window open.** It is now your database server.

**iii. Initiate the Replica Set:**

Open a **second, new terminal window**.

```bash
# Connect to the MongoDB Shell
mongosh

# Inside the shell, run this command to initiate the replica set
rs.initiate({ _id: "rs0", members: [{ _id: 0, host: "localhost:27017" }] })
```
You should see an `{ "ok": 1 }` response. You can now close this second terminal. Your database is correctly configured.

#### b) Install Dependencies and Configure Environment

Navigate to the backend directory.

```bash
cd backend

# Install dependencies
npm install

# Create a .env file from the example
cp .env.example .env
```

Now, open the newly created `backend/.env` file and ensure the `MONGO_URI` is set up for the replica set.

```env
# backend/.env

NODE_ENV=development
PORT=5000
# This is the crucial line for connecting to your local replica set
MONGO_URI=mongodb://localhost:27017/collaborative-notes?replicaSet=rs0&readPreference=primary
JWT_SECRET=your-super-secret-jwt-key
CLIENT_URL=http://localhost:3000
```

#### c) Start the Backend Server

```bash
# From the /backend directory
npm run dev
```
The server should start on `http://localhost:5000` and successfully connect to the database.

### 3. Frontend Setup

Open a **third terminal window** for the frontend.

```bash
# Navigate to the frontend directory from the root
cd frontend

# Install dependencies
npm install

# The frontend uses Vite, which handles environment variables differently.
# Create a .env.local file.
# Note: The file should be named .env.local for Vite to pick it up automatically.
cp .env.example .env.local
```
The `frontend/.env.local` file should already have the correct defaults for local development.

```env
# frontend/.env.local

VITE_REACT_APP_API_URL=http://localhost:5000/api
VITE_REACT_APP_SOCKET_URL=http://localhost:5000
```

#### b) Start the Frontend Development Server

```bash
# From the /frontend directory
npm run dev
```

### 4. You're Ready!

-   Your backend API is running at `http://localhost:5000`
-   Your React application is running at `http://localhost:3000`

Open `http://localhost:3000` in your browser. Register two different user accounts, create a note with the first user, share it with the second user's email, and open the note in two different browsers to see real-time collaboration in action!

---

## API Endpoints

A brief overview of the available REST API endpoints.

### Authentication (`/api/auth`)
- `POST /register`: Register a new user.
- `POST /login`: Log in and receive a JWT.
- `GET /profile`: Get the profile of the currently logged-in user.

### Notes (`/api/notes`)
- `GET /`: Get all notes owned by or shared with the user (supports search).
- `POST /`: Create a new note.
- `GET /:noteId`: Get a single note by its ID.
- `PUT /:noteId`: Update a note's content or title.
- `DELETE /:noteId`: Delete a note.
- `GET /:noteId/history`: Get the version history for a note.
- `POST /:noteId/collaborators`: Add a collaborator to a note.