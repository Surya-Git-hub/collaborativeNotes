// backend/src/routes/notes.js
const express = require('express');
const {
  createNote,
  getNotes,
  getNoteById,
  updateNote,
  deleteNote,
  getNoteHistory,
  addCollaborator
} = require('../controllers/notesController');
const { authenticateToken } = require('../middleware/auth');
const { noteValidation } = require('../utils/validation');

const router = express.Router();

// All routes require authentication
router.use(authenticateToken);

router.post('/', noteValidation, createNote);
router.get('/', getNotes);
router.get('/:noteId', getNoteById);
router.put('/:noteId', noteValidation, updateNote);
router.delete('/:noteId', deleteNote);
router.get('/:noteId/history', getNoteHistory);
router.post('/:noteId/collaborators', addCollaborator);
module.exports = router;