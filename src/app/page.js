'use client'
import React, { useEffect, useRef, useState } from 'react';
// CSS will be embedded below the component

const CytoscapeApp = () => {
  const cyRef = useRef(null);
  const [cy, setCy] = useState(null);
  const [contextMenu, setContextMenu] = useState({ visible: false, x: 0, y: 0, nodeId: null });
  const [bulkModal, setBulkModal] = useState({ visible: false, nodeId: null });
  const [bulkNodes, setBulkNodes] = useState([{ name: '', percentage: '' }]);
  const [nodeCounter, setNodeCounter] = useState(1);
  const [noteEditor, setNoteEditor] = useState({ visible: false, nodeId: null });
  const [nodeData, setNodeData] = useState({ root: { name: 'Root Node', notes: '' } });

  useEffect(() => {
    // Load Cytoscape from CDN
    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/cytoscape/3.26.0/cytoscape.min.js';
    script.onload = initializeCytoscape;
    document.head.appendChild(script);

    return () => {
      if (cy) {
        cy.destroy();
      }
    };
  }, []);

  const initializeCytoscape = () => {
    const cytoscapeInstance = window.cytoscape({
      container: cyRef.current,
      elements: [
        { data: { id: 'root', label: 'Root Node' } }
      ],
      style: [
        {
          selector: 'node',
          style: {
            'background-color': '#4285f4',
            'label': 'data(label)',
            'text-valign': 'center',
            'text-halign': 'center',
            'color': 'white',
            'font-size': '12px',
            'width': '80px',
            'height': '80px',
            'border-width': '2px',
            'border-color': '#1a73e8'
          }
        },
        {
          selector: 'edge',
          style: {
            'width': 3,
            'line-color': '#ccc',
            'target-arrow-color': '#ccc',
            'target-arrow-shape': 'triangle',
            'curve-style': 'bezier'
          }
        },
        {
          selector: 'node:selected',
          style: {
            'background-color': '#ea4335',
            'border-color': '#d33b2c'
          }
        }
      ],
      layout: {
        name: 'breadthfirst',
        directed: true,
        roots: '#root',
        padding: 50,
        spacingFactor: 2
      }
    });

    // Right-click context menu
    cytoscapeInstance.on('cxttap', 'node', (event) => {
      const node = event.target;
      const position = event.renderedPosition;
      
      setContextMenu({
        visible: true,
        x: position.x,
        y: position.y,
        nodeId: node.id()
      });
      
      event.stopPropagation();
    });

    // Hide context menu on click elsewhere
    cytoscapeInstance.on('tap', (event) => {
      if (event.target === cytoscapeInstance) {
        setContextMenu({ visible: false, x: 0, y: 0, nodeId: null });
        setNoteEditor({ visible: false, nodeId: null });
      }
    });

    // Single click on node to open note editor
    cytoscapeInstance.on('tap', 'node', (event) => {
      const node = event.target;
      const nodeId = node.id();
      
      // Initialize node data if it doesn't exist
      if (!nodeData[nodeId]) {
        setNodeData(prev => ({
          ...prev,
          [nodeId]: { name: node.data('label'), notes: '' }
        }));
      }
      
      setNoteEditor({ visible: true, nodeId });
      setContextMenu({ visible: false, x: 0, y: 0, nodeId: null });
      event.stopPropagation();
    });

    setCy(cytoscapeInstance);
  };

  const createSingleNode = () => {
    if (!cy) return;
    
    const parentId = contextMenu.nodeId;
    const newNodeId = `node-${nodeCounter}`;
    const newNodeLabel = `Node ${nodeCounter}`;

    // Initialize node data
    setNodeData(prev => ({
      ...prev,
      [newNodeId]: { name: newNodeLabel, notes: '' }
    }));

    cy.add([
      { data: { id: newNodeId, label: newNodeLabel } },
      { data: { id: `edge-${parentId}-${newNodeId}`, source: parentId, target: newNodeId } }
    ]);

    cy.layout({
      name: 'breadthfirst',
      directed: true,
      roots: '#root',
      padding: 50,
      spacingFactor: 2
    }).run();

    setNodeCounter(prev => prev + 1);
    setContextMenu({ visible: false, x: 0, y: 0, nodeId: null });
  };

  const openBulkModal = () => {
    setBulkModal({ visible: true, nodeId: contextMenu.nodeId });
    setContextMenu({ visible: false, x: 0, y: 0, nodeId: null });
  };

  const addBulkNodeInput = () => {
    setBulkNodes(prev => [...prev, { name: '', percentage: '' }]);
  };

  const removeBulkNodeInput = (index) => {
    setBulkNodes(prev => prev.filter((_, i) => i !== index));
  };

  const updateBulkNode = (index, field, value) => {
    setBulkNodes(prev => prev.map((node, i) => 
      i === index ? { ...node, [field]: value } : node
    ));
  };

  const createBulkNodes = () => {
    if (!cy) return;

    const totalPercentage = bulkNodes.reduce((sum, node) => 
      sum + (parseFloat(node.percentage) || 0), 0
    );

    if (Math.abs(totalPercentage - 100) > 0.01) {
      alert('Total percentage must equal 100%');
      return;
    }

    const parentId = bulkModal.nodeId;
    const nodesToAdd = [];
    const edgesToAdd = [];

    bulkNodes.forEach((bulkNode, index) => {
      if (bulkNode.name.trim() && bulkNode.percentage) {
        const newNodeId = `node-${nodeCounter + index}`;
        const nodeLabel = `${bulkNode.name} (${bulkNode.percentage}%)`;
        
        // Initialize node data
        setNodeData(prev => ({
          ...prev,
          [newNodeId]: { name: bulkNode.name, notes: '', percentage: bulkNode.percentage }
        }));
        
        nodesToAdd.push({ data: { id: newNodeId, label: nodeLabel } });
        edgesToAdd.push({ 
          data: { 
            id: `edge-${parentId}-${newNodeId}`, 
            source: parentId, 
            target: newNodeId 
          } 
        });
      }
    });

    if (nodesToAdd.length > 0) {
      cy.add([...nodesToAdd, ...edgesToAdd]);
      
      cy.layout({
        name: 'breadthfirst',
        directed: true,
        roots: '#root',
        padding: 50,
        spacingFactor: 2
      }).run();

      setNodeCounter(prev => prev + nodesToAdd.length);
    }

    setBulkModal({ visible: false, nodeId: null });
    setBulkNodes([{ name: '', percentage: '' }]);
  };

  const updateNodeData = (nodeId, field, value) => {
    setNodeData(prev => ({
      ...prev,
      [nodeId]: { ...prev[nodeId], [field]: value }
    }));

    // Update the node label in Cytoscape
    if (field === 'name' && cy) {
      const node = cy.getElementById(nodeId);
      const currentData = nodeData[nodeId];
      
      if (currentData && currentData.percentage) {
        node.data('label', `${value} (${currentData.percentage}%)`);
      } else {
        node.data('label', value);
      }
    }
  };

  const closeNoteEditor = () => {
    setNoteEditor({ visible: false, nodeId: null });
  };

  const getCurrentNodeData = () => {
    return noteEditor.nodeId ? (nodeData[noteEditor.nodeId] || { name: '', notes: '' }) : { name: '', notes: '' };
  };

  const closeBulkModal = () => {
    setBulkModal({ visible: false, nodeId: null });
    setBulkNodes([{ name: '', percentage: '' }]);
  };

  return (
    <div className="app-container">
      <div className="header">
        <h1>Cytoscape Nodal Network</h1>
        <p>Right-click on any node to create subnodes • Click on any node to edit and take notes</p>
      </div>
      
      <div className="main-content">
        <div ref={cyRef} className="cytoscape-container"></div>
        
        {/* Note Editor Panel */}
        {noteEditor.visible && (
          <div className="note-editor-panel">
            <div className="note-editor-header">
              <h3>Edit Node & Notes</h3>
              <button className="close-btn" onClick={closeNoteEditor}>×</button>
            </div>
            
            <div className="note-editor-content">
              <div className="node-name-section">
                <label htmlFor="node-name">Node Name:</label>
                <input
                  id="node-name"
                  type="text"
                  value={getCurrentNodeData().name}
                  onChange={(e) => updateNodeData(noteEditor.nodeId, 'name', e.target.value)}
                  placeholder="Enter node name..."
                  className="node-name-editor"
                />
              </div>
              
              <div className="notes-section">
                <label htmlFor="node-notes">Notes:</label>
                <textarea
                  id="node-notes"
                  value={getCurrentNodeData().notes}
                  onChange={(e) => updateNodeData(noteEditor.nodeId, 'notes', e.target.value)}
                  placeholder="Write your notes here..."
                  className="notes-textarea"
                  rows="15"
                />
              </div>
              
              <div className="note-stats">
                <span className="char-count">
                  {getCurrentNodeData().notes.length} characters
                </span>
                <span className="word-count">
                  {getCurrentNodeData().notes.trim() ? getCurrentNodeData().notes.trim().split(/\s+/).length : 0} words
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Context Menu */}
      {contextMenu.visible && (
        <div 
          className="context-menu"
          style={{ 
            left: contextMenu.x, 
            top: contextMenu.y 
          }}
        >
          <div className="context-menu-item" onClick={createSingleNode}>
            Make Single Node
          </div>
          <div className="context-menu-item" onClick={openBulkModal}>
            Make Bulk Percentaged Nodes
          </div>
        </div>
      )}

      {/* Bulk Modal */}
      {bulkModal.visible && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3>Create Bulk Nodes</h3>
              <button className="close-btn" onClick={closeBulkModal}>×</button>
            </div>
            
            <div className="modal-body">
              {bulkNodes.map((node, index) => (
                <div key={index} className="bulk-node-input">
                  <input
                    type="text"
                    placeholder="Node name"
                    value={node.name}
                    onChange={(e) => updateBulkNode(index, 'name', e.target.value)}
                    className="node-name-input"
                  />
                  <input
                    type="number"
                    placeholder="Percentage"
                    value={node.percentage}
                    onChange={(e) => updateBulkNode(index, 'percentage', e.target.value)}
                    className="node-percentage-input"
                    min="0"
                    max="100"
                    step="0.01"
                  />
                  <span className="percentage-symbol">%</span>
                  {bulkNodes.length > 1 && (
                    <button 
                      className="remove-btn"
                      onClick={() => removeBulkNodeInput(index)}
                    >
                      Remove
                    </button>
                  )}
                </div>
              ))}
              
              <button className="add-node-btn" onClick={addBulkNodeInput}>
                Add Another Node
              </button>
              
              <div className="total-percentage">
                Total: {bulkNodes.reduce((sum, node) => sum + (parseFloat(node.percentage) || 0), 0).toFixed(2)}%
              </div>
            </div>
            
            <div className="modal-footer">
              <button className="cancel-btn" onClick={closeBulkModal}>
                Cancel
              </button>
              <button className="create-btn" onClick={createBulkNodes}>
                Create Nodes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CytoscapeApp;

// Add styles
const styles = `
.app-container {
  width: 100vw;
  height: 100vh;
  display: flex;
  flex-direction: column;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
  background: #f8f9fa;
}

.main-content {
  flex: 1;
  display: flex;
  margin: 20px;
  gap: 20px;
  min-height: 0;
}

.header {
  background: white;
  padding: 20px;
  border-bottom: 1px solid #e9ecef;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
  text-align: center;
}

.header h1 {
  margin: 0 0 8px 0;
  color: #1a73e8;
  font-size: 24px;
  font-weight: 600;
}

.header p {
  margin: 0;
  color: #5f6368;
  font-size: 14px;
}

.cytoscape-container {
  flex: 1;
  background: white;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
  border: 1px solid #e9ecef;
  min-width: 0;
}

.context-menu {
  position: fixed;
  background: white;
  border: 1px solid #ccc;
  border-radius: 6px;
  box-shadow: 0 4px 12px rgba(0,0,0,0.15);
  z-index: 1000;
  min-width: 180px;
  padding: 4px 0;
}

.note-editor-panel {
  width: 400px;
  background: white;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
  border: 1px solid #e9ecef;
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.note-editor-header {
  padding: 16px 20px;
  border-bottom: 1px solid #e9ecef;
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: #f8f9fa;
  border-radius: 8px 8px 0 0;
}

.note-editor-header h3 {
  margin: 0;
  color: #1a73e8;
  font-size: 16px;
  font-weight: 600;
}

.note-editor-content {
  flex: 1;
  padding: 20px;
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.node-name-section {
  margin-bottom: 20px;
}

.node-name-section label {
  display: block;
  margin-bottom: 6px;
  font-weight: 500;
  color: #333;
  font-size: 14px;
}

.node-name-editor {
  width: 100%;
  padding: 10px 12px;
  border: 2px solid #e9ecef;
  border-radius: 6px;
  font-size: 14px;
  outline: none;
  transition: border-color 0.2s ease;
  font-weight: 500;
}

.node-name-editor:focus {
  border-color: #1a73e8;
  box-shadow: 0 0 0 3px rgba(26, 115, 232, 0.1);
}

.notes-section {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.notes-section label {
  display: block;
  margin-bottom: 6px;
  font-weight: 500;
  color: #333;
  font-size: 14px;
}

.notes-textarea {
  flex: 1;
  width: 100%;
  padding: 12px;
  border: 2px solid #e9ecef;
  border-radius: 6px;
  font-size: 14px;
  outline: none;
  transition: border-color 0.2s ease;
  resize: none;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
  line-height: 1.5;
  min-height: 300px;
}

.notes-textarea:focus {
  border-color: #1a73e8;
  box-shadow: 0 0 0 3px rgba(26, 115, 232, 0.1);
}

.note-stats {
  margin-top: 10px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 12px;
  color: #5f6368;
  padding-top: 8px;
  border-top: 1px solid #f1f3f4;
}

.char-count,
.word-count {
  padding: 4px 8px;
  background: #f8f9fa;
  border-radius: 12px;
  font-weight: 500;
}

.context-menu-item {
  padding: 10px 16px;
  cursor: pointer;
  font-size: 14px;
  color: #333;
  transition: background-color 0.2s ease;
}

.context-menu-item:hover {
  background-color: #f1f3f4;
}

.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0,0,0,0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2000;
}

.modal {
  background: white;
  border-radius: 12px;
  width: 90%;
  max-width: 500px;
  max-height: 80vh;
  overflow: hidden;
  box-shadow: 0 8px 32px rgba(0,0,0,0.2);
}

.modal-header {
  padding: 20px 24px;
  border-bottom: 1px solid #e9ecef;
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: #f8f9fa;
}

.modal-header h3 {
  margin: 0;
  color: #1a73e8;
  font-size: 18px;
  font-weight: 600;
}

.close-btn {
  background: none;
  border: none;
  font-size: 24px;
  cursor: pointer;
  color: #5f6368;
  padding: 0;
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  transition: background-color 0.2s ease;
}

.close-btn:hover {
  background-color: #f1f3f4;
}

.modal-body {
  padding: 24px;
  max-height: 400px;
  overflow-y: auto;
}

.bulk-node-input {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
  padding: 12px;
  background: #f8f9fa;
  border-radius: 8px;
  border: 1px solid #e9ecef;
}

.node-name-input {
  flex: 2;
  padding: 8px 12px;
  border: 1px solid #dadce0;
  border-radius: 6px;
  font-size: 14px;
  outline: none;
  transition: border-color 0.2s ease;
}

.node-name-input:focus {
  border-color: #1a73e8;
  box-shadow: 0 0 0 2px rgba(26, 115, 232, 0.1);
}

.node-percentage-input {
  flex: 1;
  padding: 8px 12px;
  border: 1px solid #dadce0;
  border-radius: 6px;
  font-size: 14px;
  outline: none;
  transition: border-color 0.2s ease;
  min-width: 80px;
}

.node-percentage-input:focus {
  border-color: #1a73e8;
  box-shadow: 0 0 0 2px rgba(26, 115, 232, 0.1);
}

.percentage-symbol {
  color: #5f6368;
  font-size: 14px;
  font-weight: 500;
}

.remove-btn {
  background: #ea4335;
  color: white;
  border: none;
  padding: 6px 12px;
  border-radius: 6px;
  cursor: pointer;
  font-size: 12px;
  font-weight: 500;
  transition: background-color 0.2s ease;
  white-space: nowrap;
}

.remove-btn:hover {
  background: #d33b2c;
}

.add-node-btn {
  background: #34a853;
  color: white;
  border: none;
  padding: 10px 16px;
  border-radius: 6px;
  cursor: pointer;
  font-size: 14px;
  font-weight: 500;
  margin-top: 8px;
  transition: background-color 0.2s ease;
  display: block;
  width: 100%;
}

.add-node-btn:hover {
  background: #2d8f47;
}

.total-percentage {
  margin-top: 16px;
  padding: 12px;
  background: #e8f0fe;
  border-radius: 6px;
  text-align: center;
  font-weight: 600;
  color: #1a73e8;
  font-size: 16px;
}

.modal-footer {
  padding: 20px 24px;
  border-top: 1px solid #e9ecef;
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  background: #f8f9fa;
}

.cancel-btn {
  background: transparent;
  color: #5f6368;
  border: 1px solid #dadce0;
  padding: 10px 20px;
  border-radius: 6px;
  cursor: pointer;
  font-size: 14px;
  font-weight: 500;
  transition: all 0.2s ease;
}

.cancel-btn:hover {
  background: #f8f9fa;
  border-color: #5f6368;
}

.create-btn {
  background: #1a73e8;
  color: white;
  border: none;
  padding: 10px 20px;
  border-radius: 6px;
  cursor: pointer;
  font-size: 14px;
  font-weight: 500;
  transition: background-color 0.2s ease;
}

.create-btn:hover {
  background: #1557b0;
}

/* Scrollbar styling for webkit browsers */
.modal-body::-webkit-scrollbar {
  width: 6px;
}

.modal-body::-webkit-scrollbar-track {
  background: #f1f1f1;
  border-radius: 3px;
}

.modal-body::-webkit-scrollbar-thumb {
  background: #c1c1c1;
  border-radius: 3px;
}

.modal-body::-webkit-scrollbar-thumb:hover {
  background: #a8a8a8;
}

/* Responsive design */
@media (max-width: 900px) {
  .main-content {
    flex-direction: column;
    margin: 10px;
  }
  
  .note-editor-panel {
    width: 100%;
    order: -1;
    max-height: 300px;
  }
  
  .notes-textarea {
    min-height: 120px;
  }
}

@media (max-width: 600px) {
  .modal {
    width: 95%;
    margin: 10px;
  }
  
  .bulk-node-input {
    flex-direction: column;
    align-items: stretch;
  }
  
  .node-name-input,
  .node-percentage-input {
    flex: none;
  }
  
  .percentage-symbol {
    display: none;
  }
  
  .modal-footer {
    flex-direction: column;
  }
  
  .cancel-btn,
  .create-btn {
    width: 100%;
  }
  
  .main-content {
    margin: 5px;
    gap: 10px;
  }
  
  .note-editor-panel {
    max-height: 250px;
  }
  
  .notes-textarea {
    min-height: 100px;
  }
}
`;

// Inject styles
if (typeof document !== 'undefined') {
  const styleSheet = document.createElement('style');
  styleSheet.textContent = styles;
  document.head.appendChild(styleSheet);
}