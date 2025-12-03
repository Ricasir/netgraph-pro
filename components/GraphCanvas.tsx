// 1. IMPORTS
import React, { useState, useRef, useEffect } from 'react';
import { NodeData, LinkData } from '../types';
import { Plus, Minus, Maximize } from 'lucide-react'; // Iconos para controles

// 2. INTERFACES
interface GraphCanvasProps {
  nodes: NodeData[];
  links: LinkData[];
  selectedNode: string | null;
  hoveredNode: string | null;
  onSelectNode: (id: string | null) => void;
  onHoverNode: (id: string | null) => void;
  onSelectLink: (link: LinkData) => void;
  onNodeDrag: (id: string, x: number, y: number) => void;
  highlightLinkKey: string | null;
}

// 3. COMPONENTE
export const GraphCanvas: React.FC<GraphCanvasProps> = ({
  nodes,
  links,
  selectedNode,
  hoveredNode,
  onSelectNode,
  onHoverNode,
  onSelectLink,
  onNodeDrag,
  highlightLinkKey
}) => {
  // 4. ESTADOS
  const svgRef = useRef<SVGSVGElement>(null);
  
  // Estado de la Vista (Pan & Zoom)
  const [viewTransform, setViewTransform] = useState({ x: 0, y: 0, k: 1 });
  const [isPanning, setIsPanning] = useState(false);
  const panStart = useRef({ x: 0, y: 0 });

  // Estado de Arrastre de Nodos
  const [isDraggingNode, setIsDraggingNode] = useState(false);
  const dragNodeId = useRef<string | null>(null);

  // 5. HANDLERS DE NAVEGACIÓN (PAN & ZOOM)

  // Zoom con Rueda
  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    if (!svgRef.current) return;

    const scaleAmount = -e.deltaY * 0.001;
    const newScale = Math.min(Math.max(0.1, viewTransform.k * (1 + scaleAmount)), 4); // Limites 0.1x a 4x

    // Calcular posición del ratón relativa al SVG para hacer zoom hacia el cursor
    const rect = svgRef.current.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    // Matemáticas de zoom centrado
    const scaleRatio = newScale / viewTransform.k;
    const newX = mouseX - (mouseX - viewTransform.x) * scaleRatio;
    const newY = mouseY - (mouseY - viewTransform.y) * scaleRatio;

    setViewTransform({ x: newX, y: newY, k: newScale });
  };

  // Inicio de Pan (Fondo) o Drag (Nodo)
  const handleMouseDown = (e: React.MouseEvent, node?: NodeData) => {
    // Si clicamos un botón del ratón que no sea el izquierdo o central
    if (e.button !== 0 && e.button !== 1) return;

    if (node) {
        // --- DRAG NODE ---
        e.stopPropagation(); // Evitar que empiece el Pan
        dragNodeId.current = node.id;
        setIsDraggingNode(true);
        onSelectNode(node.id);
    } else {
        // --- PAN CANVAS ---
        setIsPanning(true);
        panStart.current = { x: e.clientX, y: e.clientY };
    }
  };

  // Movimiento Genérico
  const handleMouseMove = (e: React.MouseEvent) => {
    if (!svgRef.current) return;

    // A. Mover Nodo
    if (isDraggingNode && dragNodeId.current) {
        const rect = svgRef.current.getBoundingClientRect();
        // Convertir coordenadas de pantalla a coordenadas de mundo (teniendo en cuenta zoom/pan)
        const x = (e.clientX - rect.left - viewTransform.x) / viewTransform.k;
        const y = (e.clientY - rect.top - viewTransform.y) / viewTransform.k;
        onNodeDrag(dragNodeId.current, x, y);
    } 
    // B. Mover Canvas (Pan)
    else if (isPanning) {
        const dx = e.clientX - panStart.current.x;
        const dy = e.clientY - panStart.current.y;
        setViewTransform(prev => ({ ...prev, x: prev.x + dx, y: prev.y + dy }));
        panStart.current = { x: e.clientX, y: e.clientY };
    }
  };

  // Fin de interacción
  const handleMouseUp = () => {
    setIsDraggingNode(false);
    dragNodeId.current = null;
    setIsPanning(false);
  };

  // Controles Manuales de Zoom
  const zoomIn = () => setViewTransform(prev => ({ ...prev, k: Math.min(prev.k * 1.2, 4) }));
  const zoomOut = () => setViewTransform(prev => ({ ...prev, k: Math.max(prev.k / 1.2, 0.1) }));
  const resetZoom = () => setViewTransform({ x: 0, y: 0, k: 1 });

  // 6. RENDERIZADO
  const isSpotlightMode = highlightLinkKey !== null;

  return (
    <div className="flex-1 relative bg-slate-900 overflow-hidden h-full select-none">
      
      {/* 6.1 CONTROLES DE ZOOM FLOTANTES */}
      <div className="absolute bottom-6 right-6 flex flex-col gap-2 z-10">
          <button onClick={zoomIn} className="p-2 bg-slate-800 text-slate-200 rounded-lg border border-slate-600 hover:bg-slate-700 shadow-lg" title="Zoom In">
              <Plus className="w-5 h-5" />
          </button>
          <button onClick={resetZoom} className="p-2 bg-slate-800 text-slate-200 rounded-lg border border-slate-600 hover:bg-slate-700 shadow-lg" title="Reset View">
              <Maximize className="w-5 h-5" />
          </button>
          <button onClick={zoomOut} className="p-2 bg-slate-800 text-slate-200 rounded-lg border border-slate-600 hover:bg-slate-700 shadow-lg" title="Zoom Out">
              <Minus className="w-5 h-5" />
          </button>
      </div>

      {/* 6.2 LIENZO SVG */}
      <svg 
        ref={svgRef}
        className={`w-full h-full cursor-default ${isPanning ? 'cursor-grabbing' : ''}`}
        onMouseDown={(e) => handleMouseDown(e)} // Click en fondo -> Pan
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={handleWheel}
      >
        <defs>
          <marker id="arrowhead" markerWidth="10" markerHeight="7" refX="28" refY="3.5" orient="auto">
            <polygon points="0 0, 10 3.5, 0 7" fill="#64748b" opacity="0.5" />
          </marker>
          <marker id="arrowhead-active" markerWidth="10" markerHeight="7" refX="28" refY="3.5" orient="auto">
            <polygon points="0 0, 10 3.5, 0 7" fill="#10b981" />
          </marker>
          <marker id="arrowhead-new" markerWidth="10" markerHeight="7" refX="28" refY="3.5" orient="auto">
            <polygon points="0 0, 10 3.5, 0 7" fill="#d946ef" />
          </marker>
          <marker id="arrowhead-dim" markerWidth="10" markerHeight="7" refX="28" refY="3.5" orient="auto">
            <polygon points="0 0, 10 3.5, 0 7" fill="#334155" /> 
          </marker>
        </defs>

        {/* GRUPO MAESTRO CON TRANSFORMACIÓN (PAN & ZOOM) */}
        <g transform={`translate(${viewTransform.x},${viewTransform.y}) scale(${viewTransform.k})`}>
            
            {/* LINKS */}
            {links.map((link, i) => {
              const linkKey = `${link.source}->${link.target}`;
              const isNew = highlightLinkKey === linkKey;
              const isConnected = hoveredNode === link.source || hoveredNode === link.target || selectedNode === link.source || selectedNode === link.target;
              const anythingSelected = selectedNode !== null || hoveredNode !== null;

              let strokeColor = "#475569";
              let strokeWidth = 1.5;
              let opacity = 1;
              let marker = "url(#arrowhead)";

              if (isSpotlightMode) {
                  if (isNew) {
                      strokeColor = "#d946ef"; strokeWidth = 4; opacity = 1; marker = "url(#arrowhead-new)";
                  } else {
                      strokeColor = "#1e293b"; opacity = 0.05; marker = "url(#arrowhead-dim)";
                  }
              } else {
                  if (link.color) { 
                      strokeColor = link.color;
                      if (link.color === '#06b6d4') strokeWidth = 3; 
                  } else if (isConnected) {
                      strokeColor = "#10b981"; strokeWidth = 3; marker = "url(#arrowhead-active)";
                  }
                  if (anythingSelected && !isConnected) opacity = 0.1;
              }

              // Escalamos strokeWidth inversamente al zoom para que no se vuelvan gigantes
              const adaptiveWidth = strokeWidth / Math.sqrt(viewTransform.k); 

              return (
                <g key={i} onClick={(e) => { e.stopPropagation(); onSelectLink(link); }} className="cursor-pointer group" style={{ opacity, transition: 'opacity 0.3s' }}>
                  <line x1={link.sourceNode.x} y1={link.sourceNode.y} x2={link.targetNode.x} y2={link.targetNode.y} stroke="transparent" strokeWidth={20 / viewTransform.k} />
                  <line x1={link.sourceNode.x} y1={link.sourceNode.y} x2={link.targetNode.x} y2={link.targetNode.y} stroke={strokeColor} strokeWidth={adaptiveWidth} markerEnd={marker} className={`transition-all duration-300 ${isNew ? 'animate-pulse' : ''}`} />
                  
                  {isNew && (
                      <g className="animate-bounce">
                          <rect x={(link.sourceNode.x + link.targetNode.x)/2 - 16} y={(link.sourceNode.y + link.targetNode.y)/2 - 20} width="32" height="16" rx="4" fill="#d946ef" />
                          <text x={(link.sourceNode.x + link.targetNode.x)/2} y={(link.sourceNode.y + link.targetNode.y)/2 - 9} textAnchor="middle" fill="white" fontSize="10" fontWeight="bold">NEW</text>
                      </g>
                  )}

                  {(opacity > 0.1) && (
                      <g>
                        <circle cx={(link.sourceNode.x + link.targetNode.x)/2} cy={(link.sourceNode.y + link.targetNode.y)/2} r={10 / Math.sqrt(viewTransform.k)} fill="#1e293b" stroke={isNew ? "#d946ef" : (strokeColor === "#475569" ? "#10b981" : strokeColor)} strokeWidth={2 / Math.sqrt(viewTransform.k)} />
                        <text x={(link.sourceNode.x + link.targetNode.x)/2} y={(link.sourceNode.y + link.targetNode.y)/2} dy={4 / Math.sqrt(viewTransform.k)} textAnchor="middle" fill="white" fontSize={10 / Math.sqrt(viewTransform.k)} fontWeight="bold">{link.policies.length}</text>
                      </g>
                  )}
                </g>
              );
            })}

            {/* NODES */}
            {nodes.map(node => {
              const isActive = hoveredNode === node.id || selectedNode === node.id;
              const isRelated = links.some(l => (l.source === node.id || l.target === node.id) && (l.source === (hoveredNode || selectedNode) || l.target === (hoveredNode || selectedNode)));
              const anythingSelected = selectedNode !== null || hoveredNode !== null;
              
              let isHighlightedPart = false;
              if (highlightLinkKey) {
                  const [src, tgt] = highlightLinkKey.split('->');
                  if (node.id === src || node.id === tgt) isHighlightedPart = true;
              }

              let opacity = 1;
              if (isSpotlightMode) opacity = isHighlightedPart ? 1 : 0.1;
              else if (anythingSelected && !isActive && !isRelated) opacity = 0.1;

              // Escalado adaptativo de tamaño
              const radius = (isActive || isHighlightedPart ? 24 : 16) / Math.sqrt(viewTransform.k);
              const stroke = 4 / Math.sqrt(viewTransform.k);
              const fontSize = (isActive || isHighlightedPart ? 16 : 11) / Math.sqrt(viewTransform.k);
              const textYName = (isActive || isHighlightedPart ? -36 : -24) / Math.sqrt(viewTransform.k);
              const textYSub = (isActive || isHighlightedPart ? 40 : 30) / Math.sqrt(viewTransform.k);

              return (
                <g
                  key={node.id}
                  transform={`translate(${node.x},${node.y})`}
                  onMouseEnter={() => onHoverNode(node.id)}
                  onMouseLeave={() => onHoverNode(null)}
                  onMouseDown={(e) => handleMouseDown(e, node)} // Click en nodo -> Drag/Select
                  className={`cursor-pointer ${isDraggingNode && dragNodeId.current === node.id ? 'cursor-grabbing' : 'cursor-grab'}`}
                  style={{ opacity, transition: 'opacity 0.3s' }}
                >
                  <circle
                    r={radius}
                    fill={node.color}
                    stroke={isHighlightedPart ? "#d946ef" : "#1e293b"} 
                    strokeWidth={stroke}
                    className="transition-all duration-300 shadow-xl"
                  />
                  {/* Texto ajustado para no ser ilegible al alejar zoom */}
                  <text
                    y={textYName}
                    textAnchor="middle"
                    fill="#e2e8f0"
                    fontSize={fontSize}
                    fontWeight={isActive || isHighlightedPart ? "bold" : "500"}
                    className="pointer-events-none drop-shadow-lg select-none"
                    style={{ opacity: viewTransform.k < 0.5 && !isActive ? 0 : 1 }} // Ocultar texto si zoom muy lejano
                  >
                    {node.id}
                  </text>
                  {node.subnet && (
                      <text 
                        y={textYSub} 
                        textAnchor="middle" 
                        fill="#94a3b8" 
                        fontSize={fontSize * 0.8} 
                        fontFamily="monospace" 
                        className="pointer-events-none select-none"
                        style={{ opacity: viewTransform.k < 0.7 && !isActive ? 0 : 1 }}
                      >
                        {node.subnet}
                      </text>
                  )}
                </g>
              );
            })}
        </g>
      </svg>

      {/* LEGEND */}
      <div className="absolute bottom-4 left-4 bg-slate-800/90 p-4 rounded-lg border border-slate-700 text-xs backdrop-blur-sm pointer-events-none shadow-lg">
        <div className="font-semibold mb-2 text-slate-300">Legend</div>
        <div className="flex items-center gap-2 mb-1"><span className="w-3 h-3 rounded-full bg-emerald-500"></span><span className="text-slate-400">Safe / Standard</span></div>
        <div className="flex items-center gap-2 mb-1"><span className="w-3 h-3 rounded-full bg-red-500"></span><span className="text-slate-400">Critical Risk</span></div>
        <div className="flex items-center gap-2 mb-1"><span className="w-3 h-3 rounded-full bg-cyan-500"></span><span className="text-slate-400">Attack Path</span></div>
        <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-fuchsia-500 animate-pulse"></span><span className="text-slate-400">New / Magic</span></div>
      </div>
    </div>
  );
};