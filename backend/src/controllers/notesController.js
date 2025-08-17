// backend/src/controllers/notesController.js
const Note = require('../models/Note');
const NoteHistory = require('../models/NoteHistory');
const { validationResult } = require('express-validator');
const User = require('../models/User');

const createNoteHistory = async (noteId, userId, changeType, changes, fullSnapshot, version) => {
  try {
    const history = new NoteHistory({
      noteId,
      userId,
      changeType,
      changes,
      fullSnapshot,
      version
    });
    await history.save();

    // Keep only last 10 history entries
    const historyCount = await NoteHistory.countDocuments({ noteId });
    if (historyCount > 10) {
      const oldestHistory = await NoteHistory.find({ noteId })
        .sort({ createdAt: 1 })
        .limit(historyCount - 10);
      
      const idsToDelete = oldestHistory.map(h => h._id);
      await NoteHistory.deleteMany({ _id: { $in: idsToDelete } });
    }
  } catch (error) {
    console.error('Error creating note history:', error);
  }
};

const addCollaborator = async (req, res) => {
  try {
    const { noteId } = req.params;
    const { email, role } = req.body;

    const note = await Note.findById(noteId);

    if (!note) {
      return res.status(404).json({ message: 'Note not found' });
    }

    // Security Check 1: Only the owner can add collaborators
    if (note.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Only the note owner can share it.' });
    }

    // Find the user to be added
    const userToadd = await User.findOne({ email });
    if (!userToadd) {
      return res.status(404).json({ message: 'User with that email does not exist.' });
    }
    
    // Security Check 2: Owner cannot add themselves as a collaborator
    if (note.owner.toString() === userToadd._id.toString()) {
        return res.status(400).json({ message: 'You cannot add the owner as a collaborator.' });
    }

    // Check if the user is already a collaborator
    const isAlreadyCollaborator = note.collaborators.some(
      (c) => c.user.toString() === userToadd._id.toString()
    );
    if (isAlreadyCollaborator) {
      return res.status(400).json({ message: 'This user is already a collaborator on this note.' });
    }

    // Add the new collaborator
    note.collaborators.push({ user: userToadd._id, role: role || 'editor' });
    await note.save();

    // Populate all fields again to send a fresh, complete response
    const updatedNote = await Note.findById(noteId)
      .populate('owner', 'username email')
      .populate('lastEditedBy', 'username email')
      .populate('collaborators.user', 'username email');

    res.json({
      message: 'Collaborator added successfully',
      note: updatedNote,
    });
  } catch (error) {
    console.error('Add collaborator error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

const createNote = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { title, content, tags = [], isPublic = false } = req.body;

    const note = new Note({
      title,
      content,
      owner: req.user._id,
      tags,
      isPublic,
      lastEditedBy: req.user._id
    });

    await note.save();
    await note.populate('owner', 'username email');
    await note.populate('lastEditedBy', 'username email');

    // Create history entry
    await createNoteHistory(
      note._id,
      req.user._id,
      'create',
      {},
      { title, content },
      1
    );

    res.status(201).json({
      message: 'Note created successfully',
      note
    });
  } catch (error) {
    console.error('Create note error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

const getNotes = async (req, res) => {
  try {
    const { search, page = 1, limit = 10 } = req.query;
    const skip = (page - 1) * limit;

    let query = {
      $or: [
        { owner: req.user._id },
        { 'collaborators.user': req.user._id }
        // { isPublic: true }
      ]
    };

    // Add search functionality
    if (search) {
      query.$and = [
        query.$or ? { $or: query.$or } : {},
        {
          $or: [
            { title: { $regex: search, $options: 'i' } },
            { content: { $regex: search, $options: 'i' } }
          ]
        }
      ];
      delete query.$or;
    }

    const notes = await Note.find(query)
      .populate('owner', 'username email')
      .populate('lastEditedBy', 'username email')
      .populate('collaborators.user', 'username email')
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Note.countDocuments(query);

    res.json({
      notes,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get notes error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

const getNoteById = async (req, res) => {
  try {
    const { noteId } = req.params;

    const note = await Note.findById(noteId)
      .populate('owner', 'username email')
      .populate('lastEditedBy', 'username email')
      .populate('collaborators.user', 'username email');

    if (!note) {
      return res.status(404).json({ message: 'Note not found' });
    }

    // Check permissions
    const hasAccess = note.owner._id.toString() === req.user._id.toString() ||
                     note.collaborators.some(c => c.user._id.toString() === req.user._id.toString()) ||
                     note.isPublic;

    if (!hasAccess) {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.json({ note });
  } catch (error) {
    console.error('Get note error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

const updateNote = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { noteId } = req.params;
    const { title, content, tags, isPublic } = req.body;

    const note = await Note.findById(noteId);

    if (!note) {
      return res.status(404).json({ message: 'Note not found' });
    }

    // Check edit permissions
    const canEdit = note.owner.toString() === req.user._id.toString() ||
                   note.collaborators.some(c => 
                     c.user.toString() === req.user._id.toString() && c.role === 'editor'
                   );

    if (!canEdit) {
      return res.status(403).json({ message: 'No edit permissions' });
    }

    // Store old values for history
    const oldTitle = note.title;
    const oldContent = note.content;

    // Update note
    if (title !== undefined) note.title = title;
    if (content !== undefined) note.content = content;
    if (tags !== undefined) note.tags = tags;
    if (isPublic !== undefined && note.owner.toString() === req.user._id.toString()) {
      note.isPublic = isPublic;
    }

    note.version += 1;
    note.lastEditedBy = req.user._id;

    await note.save();
    await note.populate('owner', 'username email');
    await note.populate('lastEditedBy', 'username email');
    await note.populate('collaborators.user', 'username email');

    // Create history entry
    await createNoteHistory(
      note._id,
      req.user._id,
      'update',
      {
        title: { old: oldTitle, new: note.title },
        content: { old: oldContent, new: note.content }
      },
      { title: note.title, content: note.content },
      note.version
    );

    res.json({
      message: 'Note updated successfully',
      note
    });
  } catch (error) {
    console.error('Update note error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

const deleteNote = async (req, res) => {
  try {
    const { noteId } = req.params;

    const note = await Note.findById(noteId);

    if (!note) {
      return res.status(404).json({ message: 'Note not found' });
    }

    // Only owner can delete
    if (note.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Only owner can delete notes' });
    }

    await Note.findByIdAndDelete(noteId);
    
    // Create history entry
    await createNoteHistory(
      noteId,
      req.user._id,
      'delete',
      {},
      { title: note.title, content: note.content },
      note.version
    );

    res.json({ message: 'Note deleted successfully' });
  } catch (error) {
    console.error('Delete note error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

const getNoteHistory = async (req, res) => {
  try {
    const { noteId } = req.params;

    const note = await Note.findById(noteId);
    if (!note) {
      return res.status(404).json({ message: 'Note not found' });
    }

    // Check permissions
    const hasAccess = note.owner.toString() === req.user._id.toString() ||
                     note.collaborators.some(c => c.user.toString() === req.user._id.toString()) ||
                     note.isPublic;

    if (!hasAccess) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const history = await NoteHistory.find({ noteId })
      .populate('userId', 'username email')
      .sort({ createdAt: -1 })
      .limit(10);

    res.json({ history });
  } catch (error) {
    console.error('Get note history error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

module.exports = {
  createNote,
  getNotes,
  getNoteById,
  updateNote,
  deleteNote,
  getNoteHistory,
  addCollaborator
};

