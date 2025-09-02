'use client'
// components/CytoscapeGraph.js
import { useEffect, useRef, useState } from 'react';
import NodeEditModal from './NodeEditModal';
import ContextMenu from './ContextMenu';

const CytoscapeGraph = () => {
  const cyRef = useRef(null);
  const cyInstance = useRef(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedNode, setSelectedNode] = useState(null);
  const [contextMenu, setContextMenu] = useState({ isOpen: false, position: { x: 0, y: 0 }, nodeId: null });
  const [nodeCounter, setNodeCounter] = useState(1);

  useEffect(() => {
    // Import cytoscape dynamically since it's a client-side library
    const initCytoscape = async () => {
      const cytoscape = (await import('cytoscape')).default;
      
      if (cyRef.current && !cyInstance.current) {
        cyInstance.current = cytoscape({
          container: cyRef.current,
          
          elements: [
            // Root node
            {
              data: { 
                id: 'root',
                label: 'Root Node',
                notes: ''
              }
            }
          ],
          
          style: [
            {
              selector: 'node',
              style: {
                'background-color': '#6366f1',
                'label': 'data(label)',
                'text-valign': 'center',
                'text-halign': 'center',
                'color': '#ffffff',
                'font-size': '16px',
                'font-family': 'Arial, sans-serif',
                'width': '80px',
                'height': '80px',
                'border-width': '2px',
                'border-color': '#4f46e5',
                'border-opacity': 1
              }
            },
            {
              selector: 'edge',
              style: {
                'width': 3,
                'line-color': '#94a3b8',
                'target-arrow-color': '#94a3b8',
                'target-arrow-shape': 'triangle',
                'curve-style': 'bezier'
              }
            }
          ],
          
          layout: {
            name: 'breadthfirst',
            positions: {
              'root': { x: 200, y: 200 }
            }
          },
          
          // Enable panning and zooming
          zoomingEnabled: true,
          panningEnabled: true,
          userPanningEnabled: true,
          userZoomingEnabled: true,
          
          // Set initial zoom and pan
          zoom: 1,
          pan: { x: 0, y: 0 },
          
          // Minimum and maximum zoom levels
          minZoom: 0.1,
          maxZoom: 3
        });

        // Add click event listener for nodes (left click)
        cyInstance.current.on('tap', 'node', function(evt) {
          const node = evt.target;
          const nodeData = node.data();
          
          setSelectedNode(nodeData);
          setModalOpen(true);
        });

        // Add right-click event listener for context menu
        cyInstance.current.on('cxttap', 'node', function(evt) {
          evt.preventDefault();
          const node = evt.target;
          const nodeData = node.data();
          const position = evt.renderedPosition || evt.position;
          
          setContextMenu({
            isOpen: true,
            position: { x: position.x, y: position.y },
            nodeId: nodeData.id
          });
        });

        // Close context menu on canvas click
        cyInstance.current.on('tap', function(evt) {
          if (evt.target === cyInstance.current) {
            setContextMenu({ isOpen: false, position: { x: 0, y: 0 }, nodeId: null });
          }
        });
      }
    };
    
    initCytoscape();
    
    // Cleanup
    return () => {
      if (cyInstance.current) {
        cyInstance.current.destroy();
        cyInstance.current = null;
      }
    };
  }, []);

  const handleNodeSave = (updatedNodeData) => {
    if (cyInstance.current && updatedNodeData) {
      // Update the node in cytoscape
      const node = cyInstance.current.getElementById(updatedNodeData.id);
      if (node) {
        node.data('label', updatedNodeData.label);
        node.data('notes', updatedNodeData.notes);
        
        // Force a redraw
        cyInstance.current.style().update();
      }
    }
  };

  const handleModalClose = () => {
    setModalOpen(false);
    setSelectedNode(null);
  };

  const handleContextMenuClose = () => {
    setContextMenu({ isOpen: false, position: { x: 0, y: 0 }, nodeId: null });
  };

  const handleAddSingleNode = () => {
    if (cyInstance.current && contextMenu.nodeId) {
      const newNodeId = `node_${nodeCounter}`;
      setNodeCounter(nodeCounter + 1);

      // Add new node
      cyInstance.current.add({
        data: {
          id: newNodeId,
          label: `Node ${nodeCounter}`,
          notes: '',
          parent: contextMenu.nodeId
        }
      });

      // Add edge connecting parent to new node
      cyInstance.current.add({
        data: {
          id: `edge_${contextMenu.nodeId}_${newNodeId}`,
          source: contextMenu.nodeId,
          target: newNodeId
        }
      });

      // Run layout to position new node
      const layout = cyInstance.current.layout({
        name: 'breadthfirst',
        directed: true,
        roots: '#root',
        spacingFactor: 1.5,
        nodeDimensionsIncludeLabels: true
      });
      layout.run();
    }
  };

const handleAddBulkNodes = (bulkNodes) => {
  if (cyInstance.current && contextMenu.nodeId && bulkNodes.length > 0) {
    // Add the check here
    if (!bulkNodes || bulkNodes.length === 0) {
      console.warn("No valid bulk nodes to add.");
      return;
    }

    bulkNodes.forEach((nodeData, index) => {
      const newNodeId = `node_${nodeCounter + index}`;

      // Add new node with percentage in label
      cyInstance.current.add({
        data: {
          id: newNodeId,
          label: `${nodeData.name}\n(${nodeData.percentage}%)`,
          notes: `Percentage: ${nodeData.percentage}%`,
          parent: contextMenu.nodeId,
          percentage: nodeData.percentage
        }
      });

      // Add edge connecting parent to new node
      cyInstance.current.add({
        data: {
          id: `edge_${contextMenu.nodeId}_${newNodeId}`,
          source: contextMenu.nodeId,
          target: newNodeId
        }
      });
    });

    setNodeCounter(nodeCounter + bulkNodes.length);

    // Run layout to position new nodes
    const layout = cyInstance.current.layout({
      name: 'breadthfirst',
      directed: true,
      roots: '#root',
      spacingFactor: 1.5,
      nodeDimensionsIncludeLabels: true
    });
    layout.run();
  }
};

  return (
    <>
      <div 
        ref={cyRef} 
        className="cytoscape-container"
      />
      
      <NodeEditModal 
        isOpen={modalOpen}
        onClose={handleModalClose}
        nodeData={selectedNode}
        onSave={handleNodeSave}
      />

      <ContextMenu 
        isOpen={contextMenu.isOpen}
        position={contextMenu.position}
        onClose={handleContextMenuClose}
        onAddSingle={handleAddSingleNode}
        onAddBulk={handleAddBulkNodes}
      />
    </>
  );
};

export default CytoscapeGraph;