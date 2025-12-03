import React, { useState, useMemo } from 'react';
import { X, BarChart3, ShieldAlert, Activity, Server, FileText, ArrowLeft, AlertOctagon } from 'lucide-react';
import { Policy } from '../types';
// Importamos también analyzeRisk para poder filtrar la lista
import { calculateStats, analyzeRisk } from '../utils/graphHelpers';

interface DashboardModalProps {
  isOpen: boolean;
  onClose: () => void;
  policies: Policy[];
}

export const DashboardModal: React.FC<DashboardModalProps> = ({ isOpen, onClose, policies }) => {
  // Estado para saber si estamos viendo el resumen o una lista filtrada
  const [activeRiskFilter, setActiveRiskFilter] = useState<string | null>(null);

  const stats = useMemo(() => calculateStats(policies), [policies]);

  // Lista filtrada para la vista de detalles
  const filteredPolicies = useMemo(() => {
      if (!activeRiskFilter) return [];
      return policies.filter(p => analyzeRisk(p) === activeRiskFilter);
  }, [policies, activeRiskFilter]);

  if (!isOpen) return null;

  // Helpers de visualización
  const getTop5 = (record: Record<string, number>) => Object.entries(record).sort(([, a], [, b]) => b - a).slice(0, 5);
  const topSources = getTop5(stats.topSources);
  const topDestinations = getTop5(stats.topDestinations);
  const topProtocols = getTop5(stats.topProtocols);
  
  const maxValSource = Math.max(...Object.values(stats.topSources), 1);
  const maxValDest = Math.max(...Object.values(stats.topDestinations), 1);
  const maxValProto = Math.max(...Object.values(stats.topProtocols), 1);

  const totalRisks = stats.riskCounts.CRITICAL + stats.riskCounts.HIGH + stats.riskCounts.MEDIUM + stats.riskCounts.LOW;
  const criticalPct = totalRisks ? (stats.riskCounts.CRITICAL / totalRisks) * 100 : 0;
  const highPct = totalRisks ? (stats.riskCounts.HIGH / totalRisks) * 100 : 0;
  const mediumPct = totalRisks ? (stats.riskCounts.MEDIUM / totalRisks) * 100 : 0;
  const lowPct = totalRisks ? (stats.riskCounts.LOW / totalRisks) * 100 : 0;

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-700 w-full max-w-5xl h-[90vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        
        {/* HEADER */}
        <div className="flex justify-between items-center p-6 border-b border-slate-800 bg-slate-900/50">
            <div className="flex items-center gap-3">
                <div className="p-2 bg-indigo-500/20 rounded-lg">
                    <BarChart3 className="w-6 h-6 text-indigo-400" />
                </div>
                <div>
                    <h2 className="text-xl font-bold text-white">Security Executive Dashboard</h2>
                    <p className="text-xs text-slate-400">
                        {activeRiskFilter 
                            ? `Drilling down: ${activeRiskFilter} RISKS` 
                            : `Real-time analysis of ${policies.length} active policies`}
                    </p>
                </div>
            </div>
            <div className="flex gap-2">
                {activeRiskFilter && (
                    <button 
                        onClick={() => setActiveRiskFilter(null)}
                        className="flex items-center gap-2 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg border border-slate-600 transition-colors text-sm font-medium"
                    >
                        <ArrowLeft className="w-4 h-4" /> Back to Overview
                    </button>
                )}
                <button onClick={onClose} className="text-slate-400 hover:text-white p-2 hover:bg-slate-800 rounded-full transition-colors">
                    <X className="w-6 h-6" />
                </button>
            </div>
        </div>

        {/* CONTENIDO DINÁMICO */}
        {activeRiskFilter ? (
            // --- VISTA DETALLADA (LISTA DE RIESGOS) ---
            <div className="flex-1 overflow-y-auto p-6 bg-slate-900/50">
                <div className="mb-4 flex items-center gap-2 text-sm text-slate-400">
                    Found {filteredPolicies.length} policies marked as <span className={`font-bold px-2 py-0.5 rounded text-xs ${
                        activeRiskFilter === 'CRITICAL' ? 'bg-red-500 text-white' : 
                        activeRiskFilter === 'HIGH' ? 'bg-orange-500 text-white' : 
                        activeRiskFilter === 'MEDIUM' ? 'bg-yellow-500 text-black' : 'bg-emerald-500 text-white'
                    }`}>{activeRiskFilter}</span>
                </div>
                <div className="space-y-2">
                    {filteredPolicies.map(p => (
                        <div key={p._id} className="p-4 bg-slate-800 rounded-lg border border-slate-700 hover:border-slate-500 transition-colors flex justify-between items-center group">
                            <div>
                                <div className="font-bold text-white mb-1 flex items-center gap-2">
                                    {p.Name}
                                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-700 text-slate-400 border border-slate-600 font-mono">ID: {p._id}</span>
                                </div>
                                <div className="text-xs text-slate-400 font-mono flex flex-wrap gap-x-4 gap-y-1">
                                    <span><strong className="text-slate-500">FROM:</strong> {p.From} <span className="text-slate-600">({p.Source})</span></span>
                                    <span><strong className="text-slate-500">TO:</strong> {p.To} <span className="text-slate-600">({p.Destination})</span></span>
                                    <span><strong className="text-slate-500">SVC:</strong> {p.Service}</span>
                                </div>
                            </div>
                            <div className="flex flex-col items-end">
                                <span className={`text-xs font-bold px-2 py-1 rounded ${
                                    activeRiskFilter === 'CRITICAL' ? 'bg-red-900/30 text-red-400 border border-red-900' : 
                                    activeRiskFilter === 'HIGH' ? 'bg-orange-900/30 text-orange-400 border border-orange-900' : 
                                    activeRiskFilter === 'MEDIUM' ? 'bg-yellow-900/30 text-yellow-400 border border-yellow-900' : 
                                    'bg-emerald-900/30 text-emerald-400 border border-emerald-900'
                                }`}>
                                    {activeRiskFilter}
                                </span>
                            </div>
                        </div>
                    ))}
                    {filteredPolicies.length === 0 && (
                        <div className="text-center py-20 text-slate-500 italic">No policies found for this risk level. Good job!</div>
                    )}
                </div>
            </div>
        ) : (
            // --- VISTA RESUMEN (GRÁFICOS) ---
            <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                
                {/* KPI CARDS */}
                <div className="bg-slate-800/50 p-4 rounded-xl border border-slate-700 flex flex-col justify-between">
                    <div className="flex justify-between items-start">
                        <span className="text-slate-400 text-sm font-medium">Total Rules</span>
                        <FileText className="w-5 h-5 text-slate-500" />
                    </div>
                    <div className="text-3xl font-bold text-white mt-2">{stats.totalRules}</div>
                </div>

                {/* CRITICAL RISKS (AHORA CLICABLE) */}
                <div 
                    onClick={() => setActiveRiskFilter('CRITICAL')}
                    className="bg-slate-800/50 p-4 rounded-xl border border-red-900/30 hover:border-red-500/50 hover:bg-red-900/10 cursor-pointer transition-all group flex flex-col justify-between relative overflow-hidden"
                >
                    <div className="absolute top-0 right-0 p-2 opacity-10 group-hover:opacity-20 transition-opacity">
                        <AlertOctagon className="w-16 h-16 text-red-500" />
                    </div>
                    <div className="flex justify-between items-start relative z-10">
                        <span className="text-red-300 text-sm font-medium group-hover:text-red-200">Critical Risks</span>
                        <ShieldAlert className="w-5 h-5 text-red-500 group-hover:animate-pulse" />
                    </div>
                    <div className="text-3xl font-bold text-red-400 mt-2 relative z-10 group-hover:scale-110 transition-transform origin-left">{stats.riskCounts.CRITICAL}</div>
                    <div className="text-[10px] text-red-400/60 mt-1 opacity-0 group-hover:opacity-100 transition-opacity">Click to view details →</div>
                </div>

                <div className="bg-slate-800/50 p-4 rounded-xl border border-slate-700 flex flex-col justify-between">
                    <div className="flex justify-between items-start">
                        <span className="text-slate-400 text-sm font-medium">Active Services</span>
                        <Activity className="w-5 h-5 text-indigo-500" />
                    </div>
                    <div className="text-3xl font-bold text-indigo-400 mt-2">{Object.keys(stats.topProtocols).length}</div>
                </div>
                <div className="bg-slate-800/50 p-4 rounded-xl border border-slate-700 flex flex-col justify-between">
                    <div className="flex justify-between items-start">
                        <span className="text-slate-400 text-sm font-medium">Unique Zones</span>
                        <Server className="w-5 h-5 text-emerald-500" />
                    </div>
                    <div className="text-3xl font-bold text-emerald-400 mt-2">{Object.keys(stats.topSources).length}</div>
                </div>

                {/* RISK DISTRIBUTION BAR (AHORA CLICABLE) */}
                <div className="col-span-1 md:col-span-2 lg:col-span-4 bg-slate-800 p-6 rounded-xl border border-slate-700">
                    <h3 className="text-sm font-bold text-slate-300 mb-4 uppercase tracking-wider flex justify-between">
                        Risk Distribution
                        <span className="text-[10px] text-slate-500 normal-case font-normal">Click segments to filter</span>
                    </h3>
                    <div className="h-8 w-full bg-slate-900 rounded-full overflow-hidden flex cursor-pointer hover:opacity-90 transition-opacity">
                        <div onClick={() => setActiveRiskFilter('CRITICAL')} style={{ width: `${criticalPct}%` }} className="h-full bg-red-500 hover:brightness-110 transition-all" title={`Critical: ${stats.riskCounts.CRITICAL}`} />
                        <div onClick={() => setActiveRiskFilter('HIGH')} style={{ width: `${highPct}%` }} className="h-full bg-orange-500 hover:brightness-110 transition-all" title={`High: ${stats.riskCounts.HIGH}`} />
                        <div onClick={() => setActiveRiskFilter('MEDIUM')} style={{ width: `${mediumPct}%` }} className="h-full bg-yellow-500 hover:brightness-110 transition-all" title={`Medium: ${stats.riskCounts.MEDIUM}`} />
                        <div onClick={() => setActiveRiskFilter('LOW')} style={{ width: `${lowPct}%` }} className="h-full bg-emerald-500 hover:brightness-110 transition-all" title={`Low: ${stats.riskCounts.LOW}`} />
                    </div>
                    <div className="flex justify-between mt-3 text-xs text-slate-400">
                        <button onClick={() => setActiveRiskFilter('CRITICAL')} className="flex items-center gap-2 hover:text-white transition-colors"><span className="w-3 h-3 rounded-full bg-red-500"></span> Critical ({stats.riskCounts.CRITICAL})</button>
                        <button onClick={() => setActiveRiskFilter('HIGH')} className="flex items-center gap-2 hover:text-white transition-colors"><span className="w-3 h-3 rounded-full bg-orange-500"></span> High ({stats.riskCounts.HIGH})</button>
                        <button onClick={() => setActiveRiskFilter('MEDIUM')} className="flex items-center gap-2 hover:text-white transition-colors"><span className="w-3 h-3 rounded-full bg-yellow-500"></span> Medium ({stats.riskCounts.MEDIUM})</button>
                        <button onClick={() => setActiveRiskFilter('LOW')} className="flex items-center gap-2 hover:text-white transition-colors"><span className="w-3 h-3 rounded-full bg-emerald-500"></span> Low ({stats.riskCounts.LOW})</button>
                    </div>
                </div>

                {/* TOP SOURCES CHART */}
                <div className="col-span-1 md:col-span-2 bg-slate-800 p-6 rounded-xl border border-slate-700">
                    <h3 className="text-sm font-bold text-slate-300 mb-4 uppercase tracking-wider">Top Source Zones</h3>
                    <div className="space-y-3">
                        {topSources.map(([name, count]) => (
                            <div key={name}>
                                <div className="flex justify-between text-xs mb-1">
                                    <span className="text-slate-300 font-mono">{name}</span>
                                    <span className="text-slate-500">{count} rules</span>
                                </div>
                                <div className="h-2 w-full bg-slate-900 rounded-full overflow-hidden">
                                    <div style={{ width: `${(count / maxValSource) * 100}%` }} className="h-full bg-blue-500 rounded-full" />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* TOP DESTINATIONS CHART */}
                <div className="col-span-1 md:col-span-2 bg-slate-800 p-6 rounded-xl border border-slate-700">
                    <h3 className="text-sm font-bold text-slate-300 mb-4 uppercase tracking-wider">Top Destination Zones</h3>
                    <div className="space-y-3">
                        {topDestinations.map(([name, count]) => (
                            <div key={name}>
                                <div className="flex justify-between text-xs mb-1">
                                    <span className="text-slate-300 font-mono">{name}</span>
                                    <span className="text-slate-500">{count} rules</span>
                                </div>
                                <div className="h-2 w-full bg-slate-900 rounded-full overflow-hidden">
                                    <div style={{ width: `${(count / maxValDest) * 100}%` }} className="h-full bg-purple-500 rounded-full" />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                 {/* TOP PROTOCOLS CHART */}
                 <div className="col-span-1 md:col-span-2 lg:col-span-4 bg-slate-800 p-6 rounded-xl border border-slate-700">
                    <h3 className="text-sm font-bold text-slate-300 mb-4 uppercase tracking-wider">Most Used Protocols</h3>
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                        {topProtocols.map(([name, count]) => (
                            <div key={name} className="bg-slate-900 p-3 rounded-lg border border-slate-700 text-center">
                                <div className="text-xs text-slate-500 mb-1">Service</div>
                                <div className="font-bold text-white mb-2 truncate" title={name}>{name}</div>
                                <div className="h-1 w-full bg-slate-800 rounded-full overflow-hidden">
                                    <div style={{ width: `${(count / maxValProto) * 100}%` }} className="h-full bg-emerald-500" />
                                </div>
                                <div className="text-xs text-slate-400 mt-1">{count} uses</div>
                            </div>
                        ))}
                    </div>
                </div>

            </div>
        )}
      </div>
    </div>
  );
};