// backend/src/models/NoteHistory.js
const mongoose = require('mongoose');

const noteHistorySchema = new mongoose.Schema({
  noteId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Note',
    required: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  changeType: {
    type: String,
    enum: ['create', 'update', 'delete'],
    required: true
  },
  changes: {
    title: {
      old: String,
      new: String
    },
    content: {
      old: String,
      new: String
    }
  },
  fullSnapshot: {
    title: String,
    content: String
  },
  version: {
    type: Number,
    required: true
  }
}, {
  timestamps: true
});

// Index for efficient querying
noteHistorySchema.index({ noteId: 1, createdAt: -1 });

module.exports = mongoose.model('NoteHistory', noteHistorySchema);
