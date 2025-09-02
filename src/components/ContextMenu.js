// components/ContextMenu.js
'use client'
import { useState, useEffect, useRef } from 'react';

const ContextMenu = ({ isOpen, position, onClose, onAddSingle, onAddBulk }) => {
  const [showBulkOptions, setShowBulkOptions] = useState(false);
  const [bulkNodes, setBulkNodes] = useState([
    { name: '', percentage: 0 }
  ]);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!isOpen) {
      setShowBulkOptions(false);
      setBulkNodes([{ name: '', percentage: 0 }]);
    }
  }, [isOpen]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen, onClose]);

  const addBulkNode = () => {
    setBulkNodes([...bulkNodes, { name: '', percentage: 0 }]);
  };

  const removeBulkNode = (index) => {
    if (bulkNodes.length > 1) {
      const newNodes = bulkNodes.filter((_, i) => i !== index);
      setBulkNodes(newNodes);
    }
  };

  const updateBulkNode = (index, field, value) => {
    const newNodes = [...bulkNodes];
    newNodes[index][field] = value;
    setBulkNodes(newNodes);
  };

  const getTotalPercentage = () => {
    return bulkNodes.reduce((sum, node) => sum + (parseFloat(node.percentage) || 0), 0);
  };

  const handleBulkCreate = () => {
    const total = getTotalPercentage();
    if (total !== 100) {
      alert('Total percentage must equal 100%');
      return;
    }

    const validNodes = bulkNodes.filter(node => node.name.trim() && node.percentage > 0);
    if (validNodes.length === 0) {
      alert('Please add at least one valid node with name and percentage');
      return;
    }

    onAddBulk(validNodes);
    onClose();
  };

  const distributeEqually = () => {
    const count = bulkNodes.length;
    const equalPercentage = Math.floor(100 / count);
    const remainder = 100 - (equalPercentage * count);
    
    const newNodes = bulkNodes.map((node, index) => ({
      ...node,
      percentage: index === 0 ? equalPercentage + remainder : equalPercentage
    }));
    
    setBulkNodes(newNodes);
  };

  if (!isOpen) return null;

  const totalPercentage = getTotalPercentage();
  const isValidTotal = totalPercentage === 100;

  return (
    <div 
      ref={menuRef}
      className="context-menu" 
      style={{
        left: `${position.x}px`,
        top: `${position.y}px`
      }}
    >
      {!showBulkOptions ? (
        // Main menu
        <div className="context-menu-main">
          <button 
            className="context-menu-item"
            onClick={() => {
              onAddSingle();
              onClose();
            }}
          >
            <span className="menu-icon">➕</span>
            Add Single Node
          </button>
          
          <button 
            className="context-menu-item"
            onClick={() => setShowBulkOptions(true)}
          >
            <span className="menu-icon">📊</span>
            Percentage Bulk
          </button>
        </div>
      ) : (
        // Bulk creation options
        <div className="context-menu-bulk">
          <div className="bulk-header">
            <h3>Create Percentage Nodes</h3>
            <button 
              className="back-button"
              onClick={() => setShowBulkOptions(false)}
            >
              ← Back
            </button>
          </div>

          <div className="bulk-content">
            {bulkNodes.map((node, index) => (
              <div key={index} className="bulk-node-row">
                <input
                  type="text"
                  placeholder="Node name"
                  value={node.name}
                  onChange={(e) => updateBulkNode(index, 'name', e.target.value)}
                  className="bulk-name-input"
                  maxLength={30}
                />
                <input
                  type="number"
                  placeholder="%"
                  value={node.percentage || ''}
                  onChange={(e) => updateBulkNode(index, 'percentage', parseFloat(e.target.value) || 0)}
                  className="bulk-percentage-input"
                  min="0"
                  max="100"
                  step="0.1"
                />
                <button
                  onClick={() => removeBulkNode(index)}
                  className="remove-node-button"
                  disabled={bulkNodes.length === 1}
                >
                  ×
                </button>
              </div>
            ))}

            <div className="bulk-actions">
              <button onClick={addBulkNode} className="add-node-button">
                + Add Node
              </button>
              <button onClick={distributeEqually} className="distribute-button">
                Distribute Equally
              </button>
            </div>

            <div className={`percentage-total ${isValidTotal ? 'valid' : 'invalid'}`}>
              Total: {totalPercentage.toFixed(1)}%
              {!isValidTotal && <span className="error-text"> (Must equal 100%)</span>}
            </div>

            <div className="bulk-footer">
              <button 
                onClick={handleBulkCreate}
                className={`create-button ${isValidTotal ? 'enabled' : 'disabled'}`}
                disabled={!isValidTotal}
              >
                Create Nodes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ContextMenu;