import React from 'react';
import { Activity, Upload, Plus, Search, Save, FileJson, LayoutGrid, Network, AlertTriangle, CheckCircle, AlertOctagon, Eye, Route, X, Wand2, MonitorSmartphone, FileSearch, BarChart3, Layers } from 'lucide-react';
import { AuditFilterType, ViewModeType } from '../hooks/useGraphCalculations';

interface HeaderProps {
  filter: string;
  setFilter: (val: string) => void;
  onOpenFile: () => void;
  onExport: () => void;
  onOpenCreate: () => void;
  onCloseFile: () => void;
  onImportScan: (e: React.ChangeEvent<HTMLInputElement>) => void;
  // NUEVA PROP
  onOpenDashboard: () => void;

  currentFileName: string | null;
  isSaving: boolean;
  viewMode: ViewModeType;
  setViewMode: (mode: ViewModeType) => void;
  
  isAuditMode: boolean;
  setIsAuditMode: (val: boolean) => void;
  auditFilter: AuditFilterType;
  setAuditFilter: (val: AuditFilterType) => void;
  
  isPathMode: boolean;
  setIsPathMode: (val: boolean) => void;
  pathSource: string | null;
  pathTarget: string | null;
  isMagicMode: boolean;
  setIsMagicMode: (val: boolean) => void;
  magicSource: string | null;
}

export const Header: React.FC<HeaderProps> = ({ 
  filter, 
  setFilter, 
  onOpenFile, 
  onExport, 
  onOpenCreate,
  onCloseFile,
  onImportScan,
  onOpenDashboard, // <--- Nueva prop
  currentFileName,
  isSaving,
  viewMode,
  setViewMode,
  isAuditMode,
  setIsAuditMode,
  auditFilter,
  setAuditFilter,
  isPathMode,
  setIsPathMode,
  pathSource,
  pathTarget,
  isMagicMode,
  setIsMagicMode,
  magicSource
}) => {
  
  const scanInputRef = React.useRef<HTMLInputElement>(null);
  return (
    <div className="bg-slate-800 p-4 shadow-md flex flex-wrap gap-4 items-center justify-between z-10 border-b border-slate-700">
      <div className="flex items-center gap-2">
        <Activity className="text-emerald-400 w-6 h-6" />
        <h1 className="text-xl font-bold text-slate-100 hidden md:block">NetGraph Pro</h1>
        
        {currentFileName && (
            <div className="ml-4 flex items-center gap-1 bg-slate-700 text-slate-300 px-2 py-1 rounded border border-slate-600 transition-all hover:bg-slate-600 group">
                <FileJson className="w-3 h-3" />
                <span className="text-xs mr-1 font-mono">{currentFileName}</span>
                {isSaving && <span className="text-emerald-400 text-xs animate-pulse mr-2">Saving...</span>}
                <div className="h-3 w-px bg-slate-500 mx-1"></div>
                <button onClick={onCloseFile} className="p-0.5 hover:bg-red-500/20 text-slate-400 hover:text-red-400 rounded-full transition-colors" title="Close file">
                    <X className="w-3 h-3" />
                </button>
            </div>
        )}
      </div>

      <div className="flex items-center gap-3 ml-auto">

         {/* MAGIC CONNECT */}
         <div className="flex items-center gap-2">
             {isMagicMode && (
                <span className="text-xs font-mono text-purple-400 animate-pulse hidden xl:block mr-2">
                    {magicSource ? `Source: ${magicSource} -> Select Target...` : 'Select Source Node...'}
                </span>
            )}
            <button
                onClick={() => setIsMagicMode(!isMagicMode)}
                className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm transition-all border ${
                    isMagicMode
                    ? 'bg-purple-900/50 border-purple-500 text-purple-200 shadow-[0_0_15px_rgba(168,85,247,0.5)]' 
                    : 'bg-slate-700 border-slate-600 text-slate-400 hover:text-slate-200'
                }`}
                title="Magic Connect"
            >
                <Wand2 className={`w-4 h-4 ${isMagicMode ? 'animate-pulse' : ''}`} />
                <span className="hidden sm:inline font-bold">CONNECT</span>
            </button>
        </div>

        <div className="h-6 w-px bg-slate-600 mx-2"></div>

        {/* PATHFINDING */}
        <div className="flex items-center gap-2">
            {isPathMode && (
                 <span className="text-xs font-mono text-cyan-400 animate-pulse hidden xl:block mr-2">
                    {pathSource ? `From: ${pathSource}` : 'Select Source...'} 
                    {' -> '} 
                    {pathTarget ? `To: ${pathTarget}` : (pathSource ? 'Select Target...' : '')}
                </span>
            )}
            <button
                onClick={() => setIsPathMode(!isPathMode)}
                className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm transition-all border ${
                    isPathMode
                    ? 'bg-cyan-900/50 border-cyan-500 text-cyan-200 shadow-[0_0_15px_rgba(6,182,212,0.5)]' 
                    : 'bg-slate-700 border-slate-600 text-slate-400 hover:text-slate-200'
                }`}
                title="Trace Attack Path"
            >
                <Route className={`w-4 h-4 ${isPathMode ? 'animate-pulse' : ''}`} />
                <span className="hidden sm:inline font-bold">PATH</span>
            </button>
        </div>

        <div className="h-6 w-px bg-slate-600 mx-2"></div>

        {/* AUDIT */}
        <div className="flex items-center gap-2 mr-2">
            <button
                onClick={() => setIsAuditMode(!isAuditMode)}
                className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm transition-all border ${
                    isAuditMode 
                    ? 'bg-red-900/50 border-red-500 text-red-200 shadow-[0_0_15px_rgba(239,68,68,0.5)]' 
                    : 'bg-slate-700 border-slate-600 text-slate-400 hover:text-slate-200'
                }`}
            >
                <AlertTriangle className={`w-4 h-4 ${isAuditMode ? 'animate-pulse' : ''}`} />
                <span className="hidden sm:inline font-bold">AUDIT</span>
            </button>

            {isAuditMode && (
                <div className="flex bg-slate-900 rounded-lg p-1 border border-red-900/50 animate-in fade-in slide-in-from-left-4 duration-300">
                    <button onClick={() => setAuditFilter('ALL')} className={`p-1.5 rounded ${auditFilter === 'ALL' ? 'bg-slate-700 text-white' : 'text-slate-500 hover:text-slate-300'}`} title="Show All"> <Eye className="w-4 h-4" /> </button>
                    <button onClick={() => setAuditFilter('CRITICAL')} className={`p-1.5 rounded ${auditFilter === 'CRITICAL' ? 'bg-red-600 text-white' : 'text-slate-500 hover:text-red-400'}`} title="Critical"> <AlertOctagon className="w-4 h-4" /> </button>
                    <button onClick={() => setAuditFilter('REVIEW')} className={`p-1.5 rounded ${auditFilter === 'REVIEW' ? 'bg-orange-500 text-white' : 'text-slate-500 hover:text-orange-400'}`} title="Review"> <AlertTriangle className="w-4 h-4" /> </button>
                    <button onClick={() => setAuditFilter('SAFE')} className={`p-1.5 rounded ${auditFilter === 'SAFE' ? 'bg-emerald-600 text-white' : 'text-slate-500 hover:text-emerald-400'}`} title="Safe"> <CheckCircle className="w-4 h-4" /> </button>
                </div>
            )}
        </div>

        <div className="h-6 w-px bg-slate-600 mx-2"></div>

        {/* VIEW TOGGLES */}
        <div className="flex bg-slate-900 rounded-lg p-1 border border-slate-600 mr-2">
            <button onClick={() => setViewMode('zone')} className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${viewMode === 'zone' ? 'bg-slate-700 text-white shadow' : 'text-slate-400 hover:text-slate-200'}`} title="Group by Zones"> 
                <Network className="w-3 h-3" /> <span className="hidden lg:inline">Zones</span> 
            </button>
            
            {/* NUEVO BOTÓN TREE (JERARQUÍA) */}
            <button onClick={() => setViewMode('hierarchy')} className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${viewMode === 'hierarchy' ? 'bg-slate-700 text-white shadow' : 'text-slate-400 hover:text-slate-200'}`} title="Hierarchical Tree View"> 
                <Layers className="w-3 h-3" /> <span className="hidden lg:inline">Tree</span> 
            </button>

            <button onClick={() => setViewMode('ip')} className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${viewMode === 'ip' ? 'bg-slate-700 text-white shadow' : 'text-slate-400 hover:text-slate-200'}`} title="Group by IPs"> 
                <MonitorSmartphone className="w-3 h-3" /> <span className="hidden lg:inline">IPs</span> 
            </button>
            <button onClick={() => setViewMode('service')} className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${viewMode === 'service' ? 'bg-slate-700 text-white shadow' : 'text-slate-400 hover:text-slate-200'}`} title="Group by Services"> 
                <LayoutGrid className="w-3 h-3" /> <span className="hidden lg:inline">Services</span> 
            </button>
        </div>

        {/* DASHBOARD BUTTON (NUEVO) */}
        <button 
            onClick={onOpenDashboard}
            className="flex items-center gap-2 bg-indigo-900 hover:bg-indigo-800 text-indigo-100 px-3 py-2 rounded-md text-sm transition-colors border border-indigo-700 mr-2"
            title="View Executive Dashboard"
        >
            <BarChart3 className="w-4 h-4" />
            <span className="hidden xl:inline">Stats</span>
        </button>

        {/* IMPORT SCAN BUTTON */}
        <input type="file" ref={scanInputRef} onChange={onImportScan} accept=".xml,.csv" className="hidden" />
        <button onClick={() => scanInputRef.current?.click()} className="flex items-center gap-2 bg-indigo-700 hover:bg-indigo-600 text-slate-200 px-3 py-2 rounded-md text-sm transition-colors border border-indigo-600 shadow-md" title="Import Nmap (.xml) or CSV">
          <FileSearch className="w-4 h-4" />
          <span className="hidden sm:inline">Import</span>
        </button>

        <button onClick={onOpenFile} className="flex items-center gap-2 bg-slate-700 hover:bg-slate-600 text-slate-200 px-3 py-2 rounded-md text-sm transition-colors border border-slate-600"> <Upload className="w-4 h-4" /> </button>
         <button onClick={onExport} className="flex items-center gap-2 bg-slate-700 hover:bg-slate-600 text-slate-200 px-3 py-2 rounded-md text-sm transition-colors border border-slate-600"> <Save className="w-4 h-4" /> </button>
        <button onClick={onOpenCreate} className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-2 rounded-md text-sm transition-colors shadow-lg shadow-emerald-900/20"> <Plus className="w-4 h-4" /> </button>

        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search..."
            className="pl-9 pr-4 py-2 bg-slate-700 rounded-md border border-slate-600 focus:outline-none focus:border-emerald-500 text-sm text-slate-200 w-24 md:w-32 transition-all focus:w-48"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
        </div>
      </div>
    </div>
  );
};