import React, { useState, useEffect } from 'react';
import { Policy, LinkData, FileSystemFileHandle } from './types';
import { PolicyService } from './services/policyService';
import { INITIAL_POLICIES } from './data/initialPolicies';
import { useGraphCalculations, AuditFilterType, ViewModeType } from './hooks/useGraphCalculations';
import { findShortestPath, getSuggestedPolicy, cleanName } from './utils/graphHelpers';
import { parseNmapXML, parseCSV } from './utils/importParsers';
// Components
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { GraphCanvas } from './components/GraphCanvas';
import { DetailsPanel } from './components/DetailsPanel';
import { PolicyModal } from './components/PolicyModal';
import { DashboardModal } from './components/DashboardModal';

export default function App() {
  
  // --- State: Data ---
  const [policies, setPolicies] = useState<Policy[]>([]);
  const [fileHandle, setFileHandle] = useState<FileSystemFileHandle | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [currentFileName, setCurrentFileName] = useState<string | null>(null);

  // --- State: UI Control ---
  const [filter, setFilter] = useState('');
  const [selectedNode, setSelectedNode] = useState<string | null>(null);
  const [hoveredNode, setHoveredNode] = useState<string | null>(null);
  const [selectedLinkDetails, setSelectedLinkDetails] = useState<LinkData | null>(null);
  const [highlightLinkKey, setHighlightLinkKey] = useState<string | null>(null);
  
  // --- State: Modes ---
  const [viewMode, setViewMode] = useState<ViewModeType>('zone');
  const [isAuditMode, setIsAuditMode] = useState(false);
  const [auditFilter, setAuditFilter] = useState<AuditFilterType>('ALL');

  // --- State: Pathfinding ---
  const [isPathMode, setIsPathMode] = useState(false);
  const [pathSource, setPathSource] = useState<string | null>(null);
  const [pathTarget, setPathTarget] = useState<string | null>(null);
  const [calculatedPath, setCalculatedPath] = useState<string[] | null>(null);

  // --- State: Magic Connect ---
  const [isMagicMode, setIsMagicMode] = useState(false);
  const [magicSource, setMagicSource] = useState<string | null>(null);

  // --- State: Drag & Drop ---
  const [nodePositions, setNodePositions] = useState<Record<string, {x: number, y: number}>>({});

  // --- NUEVO: State: Manual Data Overrides (IPs manuales) ---
  const [nodeOverrides, setNodeOverrides] = useState<Record<string, { subnet: string | null }>>({});

  // --- State: Modals ---
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDashboardOpen, setIsDashboardOpen] = useState(false);
  const [editingPolicy, setEditingPolicy] = useState<Policy | null>(null);

  // --- Initialization ---
  useEffect(() => {
    const data = PolicyService.loadPolicies();
    setPolicies(data);
  }, []);

  // --- Logic Hook ---
  const { nodes, links, filteredNodes } = useGraphCalculations(
    policies, 
    filter, 
    nodePositions, 
    viewMode, 
    isAuditMode,
    auditFilter,
    calculatedPath,
    selectedNode,
    nodeOverrides // <--- Pasamos los datos manuales al hook
  );

  // --- Handlers: View Switching & Modes ---
  const handleViewModeChange = (mode: ViewModeType) => {
      setViewMode(mode);
      setNodePositions({}); 
      setSelectedNode(null);
      setSelectedLinkDetails(null);
      resetSpecialModes();
  };

  const resetSpecialModes = () => {
      setIsPathMode(false);
      setPathSource(null);
      setPathTarget(null);
      setCalculatedPath(null);
      setIsMagicMode(false);
      setMagicSource(null);
      setIsAuditMode(false);
      setHighlightLinkKey(null);
  };

  const togglePathMode = (val: boolean) => {
      setIsPathMode(val);
      if (val) {
          setIsMagicMode(false); 
          setIsAuditMode(false); 
          setPathSource(null);
          setPathTarget(null);
          setCalculatedPath(null);
      } else {
          setPathSource(null);
          setPathTarget(null);
          setCalculatedPath(null);
      }
  };

  const toggleMagicMode = (val: boolean) => {
      setIsMagicMode(val);
      if (val) {
          setIsPathMode(false); 
          setIsAuditMode(false);
          setMagicSource(null);
      } else {
          setMagicSource(null);
      }
  };

  // --- Helpers: Persistencia ---
  const persistChanges = async (newPolicies: Policy[]) => {
    setPolicies(newPolicies);
    PolicyService.savePolicies(newPolicies);
    if (fileHandle) {
        setIsSaving(true);
        try {
            await PolicyService.saveToDisk(fileHandle, newPolicies);
        } catch (error) {
            console.error("Error autosaving to disk:", error);
            alert("Warning: Could not save to disk.");
        } finally {
            setTimeout(() => setIsSaving(false), 500);
        }
    }
  };

  // --- Handlers: File Operations ---
  const handleOpenFile = async () => {
    try {
        const pickerOpts = {
            types: [{ description: 'JSON Files', accept: { 'application/json': ['.json'] } }],
            excludeAcceptAllOption: true,
            multiple: false
        };
        // @ts-ignore
        const [handle] = await window.showOpenFilePicker(pickerOpts);
        const file = await handle.getFile();
        const contents = await file.text();
        const json = JSON.parse(contents);
        if (!Array.isArray(json)) { alert("Invalid format."); return; }
        
        setPolicies(json);
        setFileHandle(handle);
        setCurrentFileName(file.name);
        setNodePositions({});
        setNodeOverrides({}); // Resetear overrides al abrir nuevo archivo
        PolicyService.savePolicies(json);
    } catch (err: any) {
        if (err.name !== 'AbortError') {
            console.error(err);
            alert("Error opening file. Requires Chromium browser.");
        }
    }
  };

  const handleCloseFile = () => {
    if (window.confirm("Are you sure you want to close this file?")) {
        setFileHandle(null);
        setCurrentFileName(null);
        setPolicies(INITIAL_POLICIES); 
        PolicyService.savePolicies(INITIAL_POLICIES);
        setNodePositions({});
        setNodeOverrides({});
        setSelectedNode(null);
        setSelectedLinkDetails(null);
        resetSpecialModes();
    }
  };

  const handleImportScan = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = async (event) => {
          const content = event.target?.result as string;
          let newRules: Policy[] = [];

          try {
              if (file.name.endsWith('.xml')) {
                  newRules = parseNmapXML(content);
              } else if (file.name.endsWith('.csv')) {
                  newRules = parseCSV(content);
              } else {
                  alert("Unsupported file format. Please use .xml (Nmap) or .csv");
                  return;
              }

              if (newRules.length === 0) {
                  alert("No valid rules found in the scan file.");
                  return;
              }

              const mergedPolicies = [...policies, ...newRules];
              persistChanges(mergedPolicies);
              
              alert(`Imported ${newRules.length} findings! Switching to Scan View...`);
              
              setViewMode('ip');
              
              if (file.name.endsWith('.xml')) {
                  setSelectedNode("Nmap_Scanner");
              } else {
                  setSelectedNode(newRules[0].Source);
              }
              
          } catch (error) {
              console.error("Import Error:", error);
              alert("Failed to parse scan file.");
          }
      };
      
      reader.readAsText(file);
      e.target.value = ''; 
  };

  const handleExport = () => { PolicyService.exportPoliciesToFile(policies); };
  const handleNodeDrag = (id: string, x: number, y: number) => { setNodePositions(prev => ({ ...prev, [id]: { x, y } })); };

  // --- NUEVO: Handler para actualizar datos manuales del nodo ---
  const handleUpdateNodeData = (id: string, data: { subnet: string | null }) => {
      setNodeOverrides(prev => ({
          ...prev,
          [id]: { ...prev[id], ...data }
      }));
  };

  const handleSaveRule = (rule: Policy) => {
    let newPolicies;
    if (editingPolicy && rule._id) {
      // Edit
      newPolicies = policies.map(p => p._id === rule._id ? rule : p);
      if (selectedLinkDetails) {
         const updatedLinkPolicies = selectedLinkDetails.policies.map(p => p._id === rule._id ? rule : p);
         setSelectedLinkDetails(prev => prev ? { ...prev, policies: updatedLinkPolicies } : null);
      }
    } else {
      // Create
      newPolicies = [...policies, { ...rule, _id: Date.now() }];
      setFilter('');
      setAuditFilter('ALL');

      const actualSource = (rule.Source && !rule.Source.toLowerCase().includes('any')) 
                           ? cleanName(rule.Source) 
                           : cleanName(rule.From);
      const actualTarget = (rule.Destination && !rule.Destination.toLowerCase().includes('any')) 
                           ? cleanName(rule.Destination) 
                           : cleanName(rule.To);
      if (viewMode === 'ip') {
          setSelectedNode(actualSource);
      }

      let linkKey = '';
      if (viewMode === 'ip') {
           linkKey = `${actualSource}->${actualTarget}`;
      } else {
           linkKey = `${cleanName(rule.From)}->${cleanName(rule.To)}`;
      }
      
      setHighlightLinkKey(linkKey);
      setTimeout(() => setHighlightLinkKey(null), 4000);
    }
    
    persistChanges(newPolicies);
    setIsModalOpen(false);
  };

  const openCreateModal = () => { setEditingPolicy(null); setIsModalOpen(true); };
  const openEditModal = (policy: Policy) => { setEditingPolicy(policy); setIsModalOpen(true); };
  
  const handleSelectLink = (link: LinkData) => {
    if (isPathMode || isMagicMode) return;
    setSelectedLinkDetails(link);
    setSelectedNode(null);
  };

  const handleSelectNode = (id: string | null) => {
    if (isPathMode && id) {
        if (!pathSource) {
            setPathSource(id);
        } else if (!pathTarget && id !== pathSource) {
            setPathTarget(id);
            const path = findShortestPath(links, pathSource, id); 
            if (path) setCalculatedPath(path);
            else { alert(`No path found from ${pathSource} to ${id} in current view`); setPathTarget(null); }
        } else {
            setPathSource(id);
            setPathTarget(null);
            setCalculatedPath(null);
        }
    } 
    else if (isMagicMode && id) {
        if (!magicSource) {
            setMagicSource(id);
        } else if (id !== magicSource) {
            const proposal = getSuggestedPolicy(magicSource, id);
            setEditingPolicy(proposal);
            setIsModalOpen(true);
            setMagicSource(null); 
        }
    }
    else {
        setSelectedNode(id);
        setSelectedLinkDetails(null);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-slate-900 text-slate-100 font-sans overflow-hidden relative">
      <Header 
        filter={filter} 
        setFilter={setFilter} 
        onOpenFile={handleOpenFile} 
        onExport={handleExport}
        onOpenCreate={openCreateModal}
        onCloseFile={handleCloseFile}
        onImportScan={handleImportScan} 
        onOpenDashboard={() => setIsDashboardOpen(true)}
        currentFileName={currentFileName}
        isSaving={isSaving}
        viewMode={viewMode}
        setViewMode={handleViewModeChange}
        isAuditMode={isAuditMode}
        setIsAuditMode={setIsAuditMode}
        auditFilter={auditFilter}
        setAuditFilter={setAuditFilter}
        isPathMode={isPathMode}
        setIsPathMode={togglePathMode}
        pathSource={pathSource}
        pathTarget={pathTarget}
        isMagicMode={isMagicMode}
        setIsMagicMode={toggleMagicMode}
        magicSource={magicSource}
      />

      <div className="flex flex-1 overflow-hidden relative">
        <Sidebar 
          nodes={filteredNodes} 
          selectedNode={selectedNode}
          onSelectNode={handleSelectNode}
          onHoverNode={setHoveredNode}
        />

        {/* Mensaje de ayuda si no hay selección */}
        {((viewMode === 'ip' || viewMode === 'hierarchy') && !selectedNode) && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-0">
                <div className="text-slate-500 text-lg font-light flex flex-col items-center gap-2">
                    <span className="text-4xl opacity-50">👆</span>
                    <span>Select a node from the sidebar to visualize its connections</span>
                </div>
            </div>
        )}

        <GraphCanvas 
          nodes={nodes}
          links={links}
          selectedNode={selectedNode}
          hoveredNode={hoveredNode}
          onSelectNode={handleSelectNode}
          onHoverNode={setHoveredNode}
          onSelectLink={setSelectedLinkDetails} 
          onNodeDrag={handleNodeDrag}
          highlightLinkKey={highlightLinkKey}
        />

        <DetailsPanel 
          selectedNodeId={selectedNode}
          selectedLink={selectedLinkDetails}
          nodes={nodes} 
          links={links}
          onClose={() => { setSelectedNode(null); setSelectedLinkDetails(null); }}
          onSelectLink={setSelectedLinkDetails}
          onEditPolicy={openEditModal}
          onUpdateNode={handleUpdateNodeData} // <--- Pasamos el handler al panel
        />
      </div>

      <PolicyModal 
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleSaveRule}
        editingPolicy={editingPolicy}
        existingPolicies={policies}
      />

      <DashboardModal 
        isOpen={isDashboardOpen} 
        onClose={() => setIsDashboardOpen(false)} 
        policies={policies}
      />
    </div>
  );
}