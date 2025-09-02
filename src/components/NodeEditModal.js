// components/NodeEditModal.js
'use client'
import { useState, useEffect } from 'react';

const NodeEditModal = ({ isOpen, onClose, nodeData, onSave }) => {
  const [nodeName, setNodeName] = useState('');
  const [notes, setNotes] = useState('');

  // Initialize form data when modal opens
  useEffect(() => {
    if (isOpen && nodeData) {
      setNodeName(nodeData.label || '');
      setNotes(nodeData.notes || '');
    }
  }, [isOpen, nodeData]);

  const handleSave = () => {
    if (nodeName.trim()) {
      onSave({
        id: nodeData.id,
        label: nodeName.trim(),
        notes: notes.trim()
      });
      onClose();
    }
  };

  const handleCancel = () => {
    // Reset form to original values
    setNodeName(nodeData?.label || '');
    setNotes(nodeData?.notes || '');
    onClose();
  };

  const handleOverlayClick = (e) => {
    if (e.target === e.currentTarget) {
      handleCancel();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={handleOverlayClick}>
      <div className="modal-content">
        <div className="modal-header">
          <h2 className="modal-title">Edit Node</h2>
          <button 
            className="close-button"
            onClick={handleCancel}
            aria-label="Close modal"
          >
            ×
          </button>
        </div>

        <div className="modal-body">
          <div className="form-group">
            <label htmlFor="node-name" className="form-label">
              Node Name
            </label>
            <input
              id="node-name"
              type="text"
              className="form-input"
              value={nodeName}
              onChange={(e) => setNodeName(e.target.value)}
              placeholder="Enter node name..."
              maxLength={50}
            />
          </div>

          <div className="form-group">
            <label htmlFor="node-notes" className="form-label">
              Notes
            </label>
            <textarea
              id="node-notes"
              className="form-textarea"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add your notes here..."
              rows={6}
              maxLength={500}
            />
            <div className="character-count">
              {notes.length}/500 characters
            </div>
          </div>
        </div>

        <div className="modal-footer">
          <button 
            className="btn btn-secondary"
            onClick={handleCancel}
          >
            Cancel
          </button>
          <button 
            className="btn btn-primary"
            onClick={handleSave}
            disabled={!nodeName.trim()}
          >
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
};

export default NodeEditModal;