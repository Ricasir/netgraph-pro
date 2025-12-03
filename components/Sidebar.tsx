import React from 'react';
import { NodeData } from '../types';
import { getCategoryIcon } from '../utils/graphHelpers';

interface SidebarProps {
  nodes: NodeData[];
  selectedNode: string | null;
  onSelectNode: (id: string | null) => void;
  onHoverNode: (id: string | null) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ 
  nodes, 
  selectedNode, 
  onSelectNode, 
  onHoverNode 
}) => {
  return (
    <div className="w-64 bg-slate-800 border-r border-slate-700 overflow-y-auto hidden md:block h-full">
      <div className="p-4 text-xs font-semibold text-slate-400 uppercase tracking-wider sticky top-0 bg-slate-800/95 backdrop-blur z-10">
        Detected Zones ({nodes.length})
      </div>
      <div className="pb-4">
        {nodes.map(node => (
          <button
            key={node.id}
            onClick={() => onSelectNode(selectedNode === node.id ? null : node.id)}
            onMouseEnter={() => onHoverNode(node.id)}
            onMouseLeave={() => onHoverNode(null)}
            className={`w-full text-left px-4 py-3 flex items-center gap-3 transition-colors border-l-4 ${
              selectedNode === node.id 
                ? 'bg-slate-700 border-emerald-500' 
                : 'hover:bg-slate-700 border-transparent'
            }`}
          >
            <div style={{ color: node.color }}>{getCategoryIcon(node.id)}</div>
            <div className="overflow-hidden">
              <span className="text-sm font-medium text-slate-200 truncate block">{node.id}</span>
              {node.subnet && (
                <span className="text-xs text-slate-500 truncate block font-mono">{node.subnet}</span>
              )}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};