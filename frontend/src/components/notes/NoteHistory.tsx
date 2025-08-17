// frontend/src/components/notes/NoteHistory.tsx
import React, { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../../hooks/redux';
import { fetchNoteHistory, clearHistory } from '../../store/slices/notesSlice';
import type { NoteHistory } from '../../types';

interface NoteHistoryProps {
  noteId: string;
  isVisible: boolean;
}

const NoteHistoryComponent: React.FC<NoteHistoryProps> = ({ noteId, isVisible }) => {
  const dispatch = useAppDispatch();
  const { history, isLoadingHistory, error } = useAppSelector((state) => state.notes);

  useEffect(() => {
    if (isVisible && noteId) {
      dispatch(fetchNoteHistory(noteId));
    }
    
    return () => {
      // Clear history when component unmounts or becomes invisible
      if (!isVisible) {
        dispatch(clearHistory());
      }
    };
  }, [isVisible, noteId, dispatch]);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString();
  };

  const getChangeTypeColor = (changeType: string) => {
    switch (changeType) {
      case 'create':
        return 'bg-green-100 text-green-800';
      case 'update':
        return 'bg-blue-100 text-blue-800';
      case 'delete':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const renderChanges = (historyItem: NoteHistory) => {
    const { changes } = historyItem;
    
    if (!changes.title && !changes.content) {
      return <span className="text-gray-500 text-sm">No specific changes recorded</span>;
    }

    return (
      <div className="space-y-2 text-sm">
        {changes.title && (
          <div>
            <span className="font-medium text-gray-700">Title changed:</span>
            <div className="ml-2 space-y-1">
              {changes.title.old && (
                <div className="text-red-600">
                  <span className="font-mono bg-red-50 px-1 rounded">- {changes.title.old}</span>
                </div>
              )}
              {changes.title.new && (
                <div className="text-green-600">
                  <span className="font-mono bg-green-50 px-1 rounded">+ {changes.title.new}</span>
                </div>
              )}
            </div>
          </div>
        )}
        
        {changes.content && (
          <div>
            <span className="font-medium text-gray-700">Content changed:</span>
            <div className="ml-2 space-y-1">
              {changes.content.old && (
                <div className="text-red-600">
                  <span className="font-mono bg-red-50 px-1 rounded text-xs">
                    - {changes.content.old.length > 100 
                        ? `${changes.content.old.substring(0, 100)}...` 
                        : changes.content.old}
                  </span>
                </div>
              )}
              {changes.content.new && (
                <div className="text-green-600">
                  <span className="font-mono bg-green-50 px-1 rounded text-xs">
                    + {changes.content.new.length > 100 
                        ? `${changes.content.new.substring(0, 100)}...` 
                        : changes.content.new}
                  </span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    );
  };

  if (!isVisible) {
    return null;
  }

  if (isLoadingHistory) {
    return (
      <div className="bg-white rounded-lg shadow p-4">
        <h3 className="font-medium text-gray-900 mb-3">Note History</h3>
        <div className="flex justify-center items-center py-8">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-indigo-600"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-lg shadow p-4">
        <h3 className="font-medium text-gray-900 mb-3">Note History</h3>
        <div className="bg-red-50 border border-red-300 text-red-600 px-3 py-2 rounded-md text-sm">
          {error}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow p-4">
      <h3 className="font-medium text-gray-900 mb-3">
        Note History ({history.length}/10)
      </h3>
      
      {history.length === 0 ? (
        <p className="text-gray-500 text-sm">No history available</p>
      ) : (
        <div className="space-y-4 max-h-96 overflow-y-auto">
          {history.map((item) => (
            <div key={item._id} className="border-l-4 border-gray-200 pl-4 pb-4">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center space-x-2">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${getChangeTypeColor(item.changeType)}`}>
                    {item.changeType}
                  </span>
                  <span className="text-sm font-medium text-gray-900">
                    v{item.version}
                  </span>
                </div>
                <span className="text-xs text-gray-500">
                  {formatDate(item.createdAt)}
                </span>
              </div>
              
              <div className="mb-2">
                <span className="text-sm text-gray-600">
                  by <span className="font-medium">{item.userId.username}</span>
                </span>
              </div>
              
              {item.changeType === 'create' ? (
                <div className="text-sm text-gray-600">
                  Created note "{item.fullSnapshot.title}"
                </div>
              ) : item.changeType === 'delete' ? (
                <div className="text-sm text-gray-600">
                  Deleted note "{item.fullSnapshot.title}"
                </div>
              ) : (
                renderChanges(item)
              )}
            </div>
          ))}
        </div>
      )}
      
      {history.length > 0 && (
        <div className="mt-4 pt-3 border-t border-gray-200">
          <p className="text-xs text-gray-500">
            Showing last {history.length} changes. Only the most recent 10 changes are kept.
          </p>
        </div>
      )}
    </div>
  );
};

export default NoteHistoryComponent;