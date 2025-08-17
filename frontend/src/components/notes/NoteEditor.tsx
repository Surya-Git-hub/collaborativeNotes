// frontend/src/components/notes/NoteEditor.tsx
import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../hooks/redux';
import { fetchNoteById, updateNote, setCurrentNote, addCollaborator, clearHistory } from '../../store/slices/notesSlice';
import { socketService } from '../../services/socketService';
import { debounce } from '../../utils/helpers';
import Header from '../layout/Header';
import NoteHistoryComponent from './NoteHistory';

// We can define a flushable debounce return type for better TypeScript support
// type DebouncedFunction<T extends (...args: any[]) => any> = (...args: Parameters<T>) => void & {
//   flush: () => void;
// };

const NoteEditor: React.FC = () => {
  const { id: noteId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  
  const { currentNote, isLoading, error } = useAppSelector((state) => state.notes);
  const { user } = useAppSelector((state) => state.auth);
  const { activeUsers, typingUsers } = useAppSelector((state) => state.socket);

  // --- Local State Management ---
  const [localTitle, setLocalTitle] = useState('');
  const [localContent, setLocalContent] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [isTyping, setIsTyping] = useState(false);
  
  // --- Collaboration UI State ---
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteError, setInviteError] = useState('');
  const [inviteSuccess, setInviteSuccess] = useState('');
  
  // --- History UI State ---
  const [activeTab, setActiveTab] = useState<'collaborators' | 'history'>('collaborators');

  // --- Permissions ---
  const isOwner = currentNote?.owner._id === user?._id;
  const canEdit = currentNote ? (
    currentNote.owner._id === user?._id ||
    currentNote.collaborators.some(c => 
      c.user._id === user?._id && c.role === 'editor'
    )
  ) : false;

  // --- Core Logic: Debounced Save to API ---
  const debouncedSave = useCallback(
    debounce(async (title: string, content: string) => {
      if (!noteId || !canEdit) return;

      setIsSaving(true);
      try {
        await dispatch(updateNote({
          noteId,
          updates: { title: title.trim(), content: content.trim() }
        })).unwrap();
        setLastSaved(new Date());
      } catch (err) {
        console.error('Failed to save note:', err);
      } finally {
        setIsSaving(false);
      }
    }, 1500),
    [noteId, dispatch, canEdit]
  );

  // --- Effect Hooks ---

  // Effect 1: Fetch note on initial load and handle cleanup
  useEffect(() => {
    if (noteId) {
      console.log('[FRONTEND-DEBUG] Fetching initial note data for ID:', noteId);
      dispatch(fetchNoteById(noteId));
    }
    // Cleanup function when the component unmounts
    return () => {
      console.log('[FRONTEND-DEBUG] Cleaning up NoteEditor.');
      if (noteId && socketService.isConnected()) {
        socketService.leaveNote(noteId);
      }
      dispatch(setCurrentNote(null)); // Clear the current note from Redux
      dispatch(clearHistory()); // Clear history when leaving
      debouncedSave.cancel();
    };
  }, [noteId, dispatch]);

  // Effect 2: Sync Redux state to local state and manage socket room
  useEffect(() => {
    if (currentNote) {
      console.log('[FRONTEND-DEBUG] `currentNote` changed in Redux. Syncing to local state.');
      // Join the socket room for this note
      if (noteId && socketService.isConnected()) {
        socketService.joinNote(noteId);
      }
      
      // Sync incoming changes from Redux to local state
      // This is how other users' real-time edits appear on your screen
      if (currentNote.title !== localTitle) {
        setLocalTitle(currentNote.title);
      }
      if (currentNote.content !== localContent) {
        setLocalContent(currentNote.content);
      }
    }
  }, [currentNote]); // This effect runs every time the `currentNote` in Redux changes

  // Effect 3: Handle typing indicator broadcast
  useEffect(() => {
    if (noteId && socketService.isConnected()) {
      socketService.sendTypingStatus(noteId, isTyping);
    }
  }, [isTyping, noteId]);

  // --- Event Handlers ---

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newTitle = e.target.value;
    setLocalTitle(newTitle); // Update UI immediately for a responsive feel
    if (canEdit) {
      setIsTyping(true);
      debouncedSave(newTitle, localContent); // Trigger the save process
      setTimeout(() => setIsTyping(false), 1200); // Stop the typing indicator
    }
  };

  const handleContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newContent = e.target.value;
    setLocalContent(newContent); // Update UI immediately
    if (canEdit) {
      setIsTyping(true);
      debouncedSave(localTitle, newContent); // Trigger the save process
      setTimeout(() => setIsTyping(false), 1200); // Stop the typing indicator
    }
  };

  const handleManualSave = () => {
    // Manually trigger the debounced function if it's pending
    if(canEdit) {
      debouncedSave.flush();
    }
  };
  
  const handleInvite = async () => {
    if (!noteId || !inviteEmail.trim()) {
      setInviteError('Please enter a valid email.');
      return;
    }
    setInviteError('');
    setInviteSuccess('');
    try {
      await dispatch(addCollaborator({ noteId, email: inviteEmail.trim(), role: 'editor' })).unwrap();
      setInviteSuccess(`Successfully invited ${inviteEmail}!`);
      setInviteEmail('');
      setTimeout(() => setInviteSuccess(''), 3000); // Clear success message after 3s
    } catch (err: any) {
      setInviteError(err.message || 'Failed to invite user.');
    }
  };
  
  // --- Render Logic ---

  if (isLoading && !currentNote) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="max-w-4xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
          <div className="bg-red-50 border border-red-300 text-red-600 px-4 py-3 rounded-md">
            {error}
          </div>
        </div>
      </div>
    );
  }

  if (!currentNote) {
    // This shows after loading is complete but no note was found, or on unmount
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="max-w-4xl mx-auto py-6 px-4 sm:px-6 lg:px-8 text-center">
            <h3 className="text-lg font-medium text-gray-900">Note not found or has been closed.</h3>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <main className="max-w-6xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Main Editor */}
          <div className="lg:col-span-3">
            <div className="bg-white rounded-lg shadow">
              <div className="px-6 py-4 border-b border-gray-200">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <button onClick={() => navigate('/dashboard')} className="text-gray-500 hover:text-gray-700">
                      ← Back
                    </button>
                    <div className="flex items-center space-x-2">
                      <span className={`px-2 py-1 rounded-full text-xs ${canEdit ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}>
                        {canEdit ? 'Edit Mode' : 'Read Only'}
                      </span>
                      {isSaving && <span className="text-sm text-gray-500">Saving...</span>}
                      {!isSaving && lastSaved && <span className="text-sm text-gray-500">Saved</span>}
                    </div>
                  </div>
                  {canEdit && (
                    <button onClick={handleManualSave} disabled={isSaving} className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 disabled:opacity-50 text-sm">
                      {isSaving ? 'Saving...' : 'Save Now'}
                    </button>
                  )}
                </div>
              </div>

              <div className="p-6">
                <div className="mb-6">
                  <input
                    type="text"
                    value={localTitle}
                    onChange={handleTitleChange}
                    disabled={!canEdit}
                    className="w-full text-2xl font-bold border-none outline-none bg-transparent resize-none disabled:text-gray-700"
                    placeholder="Note title..."
                    maxLength={200}
                  />
                </div>
                <textarea
                  value={localContent}
                  onChange={handleContentChange}
                  disabled={!canEdit}
                  className="w-full h-96 border-none outline-none resize-vertical bg-transparent disabled:text-gray-700"
                  placeholder="Start writing your note..."
                />
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-1 space-y-6">
            <div className="bg-white rounded-lg shadow p-4">
              <h3 className="font-medium text-gray-900 mb-3">Active Users ({activeUsers.length})</h3>
              <div className="space-y-2">
                {activeUsers.map((activeUser) => (
                  <div key={activeUser.userId} className="flex items-center space-x-2">
                    <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                    <span className="text-sm text-gray-700">{activeUser.username}</span>
                    {typingUsers.some(u => u.userId === activeUser.userId) && (
                      <span className="text-xs text-gray-500 italic">typing...</span>
                    )}
                  </div>
                ))}
                {activeUsers.length === 0 && <p className="text-sm text-gray-500">Just you</p>}
              </div>
            </div>

            {isOwner && (
              <div className="bg-white rounded-lg shadow p-4">
                <h3 className="font-medium text-gray-900 mb-3">Share Note</h3>
                <div className="space-y-2">
                  <input
                    type="email" value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder="Enter user's email"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-sm"
                  />
                  <button onClick={handleInvite} className="w-full px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 text-sm">
                    Invite as Editor
                  </button>
                  {inviteError && <p className="text-red-500 text-xs mt-1">{inviteError}</p>}
                  {inviteSuccess && <p className="text-green-500 text-xs mt-1">{inviteSuccess}</p>}
                </div>
              </div>
            )}
            
            {/* Tabbed Section for Collaborators and History */}
            <div className="bg-white rounded-lg shadow">
              {/* Tab Headers */}
              <div className="flex border-b border-gray-200">
                <button
                  onClick={() => setActiveTab('collaborators')}
                  className={`flex-1 px-4 py-3 text-sm font-medium text-center border-b-2 transition-colors ${
                    activeTab === 'collaborators'
                      ? 'border-indigo-500 text-indigo-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700'
                  }`}
                >
                  Collaborators
                </button>
                <button
                  onClick={() => setActiveTab('history')}
                  className={`flex-1 px-4 py-3 text-sm font-medium text-center border-b-2 transition-colors ${
                    activeTab === 'history'
                      ? 'border-indigo-500 text-indigo-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700'
                  }`}
                >
                  History
                </button>
              </div>

              {/* Tab Content */}
              <div className="p-4">
                {activeTab === 'collaborators' && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span>{currentNote.owner.username} (Owner)</span>
                    </div>
                    {currentNote.collaborators.map(collab => (
                      <div key={collab.user._id} className="flex items-center justify-between text-sm">
                        <span>{collab.user.username} ({collab.role})</span>
                      </div>
                    ))}
                    {currentNote.collaborators.length === 0 && (
                      <p className="text-sm text-gray-500">No collaborators yet</p>
                    )}
                  </div>
                )}

                {activeTab === 'history' && noteId && (
                  <div className="-m-4">
                    <NoteHistoryComponent 
                      noteId={noteId} 
                      isVisible={activeTab === 'history'} 
                    />
                  </div>
                )}
              </div>
            </div>
            
            <div className="bg-white rounded-lg shadow p-4">
              <h3 className="font-medium text-gray-900 mb-3">Note Info</h3>
              <div className="space-y-2 text-sm text-gray-600">
                <div><span className="font-medium">Owner:</span> {currentNote.owner.username}</div>
                <div><span className="font-medium">Created:</span> {new Date(currentNote.createdAt).toLocaleDateString()}</div>
                <div><span className="font-medium">Last Updated:</span> {new Date(currentNote.updatedAt).toLocaleTimeString()}</div>
                <div><span className="font-medium">Version:</span> {currentNote.version}</div>
                {currentNote.isPublic && <div className="px-2 py-1 bg-purple-100 text-purple-800 rounded text-xs">Public Note</div>}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default NoteEditor;