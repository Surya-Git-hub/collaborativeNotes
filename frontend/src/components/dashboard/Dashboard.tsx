// frontend/src/components/dashboard/Dashboard.tsx
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../hooks/redux';
import { fetchNotes, setSearchQuery, deleteNote } from '../../store/slices/notesSlice';
import { formatDate, truncateText, debounce } from '../../utils/helpers';
import Header from '../layout/Header';

const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { notes, isLoading, error, searchQuery, pagination } = useAppSelector((state) => state.notes);
  const { user } = useAppSelector((state) => state.auth);

  const [localSearchQuery, setLocalSearchQuery] = useState(searchQuery);

  // Debounced search function
  const debouncedSearch = debounce((query: string) => {
    dispatch(setSearchQuery(query));
    dispatch(fetchNotes({ search: query, page: 1 }));
  }, 500);

  // Only fetch notes on component mount and when search query changes
  useEffect(() => {
    const loadNotes = async () => {
      await dispatch(fetchNotes({ search: searchQuery, page: 1 }));
    };
    loadNotes();
  }, [dispatch, searchQuery]);

  // Debounce search input
  useEffect(() => {
    const handler = setTimeout(() => {
      if (localSearchQuery !== searchQuery) {
        debouncedSearch(localSearchQuery);
      }
    }, 300);
    
    return () => {
      clearTimeout(handler);
    };
  }, [localSearchQuery, searchQuery, debouncedSearch]);

  const handleNoteClick = (noteId: string) => {
    navigate(`/note/${noteId}`);
  };

  const handleDeleteNote = async (noteId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm('Are you sure you want to delete this note?')) {
      try {
        await dispatch(deleteNote(noteId)).unwrap();
      } catch (error) {
        console.error('Failed to delete note:', error);
      }
    }
  };

  const handleLoadMore = () => {
    if (pagination.page < pagination.pages) {
      dispatch(fetchNotes({ 
        search: searchQuery, 
        page: pagination.page + 1 
      }));
    }
  };

  const canDeleteNote = (note: any) => {
    return note.owner._id === user?._id;
  };

  const getNotePermission = (note: any) => {
    if (note.owner._id === user?._id) return 'Owner';
    const collaborator = note.collaborators.find((c: any) => c.user._id === user?._id);
    if (collaborator) return collaborator.role === 'editor' ? 'Editor' : 'Read-only';
    return 'Public';
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      <main className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Your Notes</h2>
          
          {/* Search Bar */}
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <svg className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <input
              type="text"
              placeholder="Search notes..."
              className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
              value={localSearchQuery}
              onChange={(e) => setLocalSearchQuery(e.target.value)}
            />
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-300 text-red-600 px-4 py-3 rounded-md mb-6">
            {error}
          </div>
        )}

        {isLoading && notes.length === 0 ? (
          <div className="flex justify-center items-center h-64">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
          </div>
        ) : notes.length === 0 ? (
          <div className="text-center py-12">
            <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <h3 className="mt-2 text-sm font-medium text-gray-900">No notes found</h3>
            <p className="mt-1 text-sm text-gray-500">Get started by creating a new note.</p>
            <div className="mt-6">
              <button
                onClick={() => navigate('/create')}
                className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
              >
                Create Note
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Notes Grid */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {notes.map((note) => (
                <div
                  key={note._id}
                  className="bg-white rounded-lg shadow hover:shadow-md transition-shadow cursor-pointer border border-gray-200"
                  onClick={() => handleNoteClick(note._id)}
                >
                  <div className="p-6">
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="text-lg font-medium text-gray-900 truncate flex-1">
                        {note.title}
                      </h3>
                      {canDeleteNote(note) && (
                        <button
                          onClick={(e) => handleDeleteNote(note._id, e)}
                          className="ml-2 text-gray-400 hover:text-red-500 transition-colors"
                          title="Delete note"
                        >
                          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      )}
                    </div>
                    
                    <p className="text-gray-600 text-sm mb-4">
                      {truncateText(note.content.replace(/\n/g, ' '), 120)}
                    </p>

                    <div className="flex justify-between items-center text-xs text-gray-500">
                      <div className="flex items-center space-x-2">
                        <span className={`px-2 py-1 rounded-full text-xs ${
                          getNotePermission(note) === 'Owner' ? 'bg-blue-100 text-blue-800' :
                          getNotePermission(note) === 'Editor' ? 'bg-green-100 text-green-800' :
                          getNotePermission(note) === 'Read-only' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-gray-100 text-gray-800'
                        }`}>
                          {getNotePermission(note)}
                        </span>
                        {note.isPublic && (
                          <span className="px-2 py-1 bg-purple-100 text-purple-800 rounded-full text-xs">
                            Public
                          </span>
                        )}
                      </div>
                      <span>{formatDate(note.updatedAt)}</span>
                    </div>

                    <div className="mt-2 flex items-center text-xs text-gray-500">
                      <span>by {note.owner.username}</span>
                      {note.lastEditedBy._id !== note.owner._id && (
                        <span className="ml-2">• edited by {note.lastEditedBy.username}</span>
                      )}
                    </div>

                    {note.tags && note.tags.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {note.tags.slice(0, 3).map((tag, index) => (
                          <span
                            key={index}
                            className="px-2 py-1 bg-gray-100 text-gray-600 rounded-full text-xs"
                          >
                            #{tag}
                          </span>
                        ))}
                        {note.tags.length > 3 && (
                          <span className="px-2 py-1 bg-gray-100 text-gray-600 rounded-full text-xs">
                            +{note.tags.length - 3} more
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Load More Button */}
            {pagination.page < pagination.pages && (
              <div className="mt-8 text-center">
                <button
                  onClick={handleLoadMore}
                  disabled={isLoading}
                  className="inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-indigo-600 bg-indigo-50 hover:bg-indigo-100 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isLoading ? (
                    <>
                      <div className="animate-spin -ml-1 mr-3 h-5 w-5 border-2 border-indigo-600 rounded-full border-t-transparent"></div>
                      Loading...
                    </>
                  ) : (
                    `Load More (${pagination.total - notes.length} remaining)`
                  )}
                </button>
              </div>
            )}

            {/* Pagination Info */}
            <div className="mt-4 text-center text-sm text-gray-500">
              Showing {notes.length} of {pagination.total} notes
            </div>
          </>
        )}
      </main>
    </div>
  );
};

export default Dashboard;