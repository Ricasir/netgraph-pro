// 1. IMPORTS
import React, { useMemo, useState, useEffect } from 'react';
import { ArrowRight, Network, Pencil, X, AlertOctagon, AlertTriangle, ShieldCheck, Siren, Save } from 'lucide-react';
import { NodeData, LinkData, Policy } from '../types';
import { getColor, getCategoryIcon, analyzeRisk } from '../utils/graphHelpers';

// 2. INTERFACES
interface DetailsPanelProps {
  selectedNodeId: string | null;
  selectedLink: LinkData | null;
  nodes: NodeData[];
  links: LinkData[];
  onClose: () => void;
  onSelectLink: (link: LinkData) => void;
  onEditPolicy: (policy: Policy) => void;
  // NUEVA PROP: Para guardar la IP manual
  onUpdateNode: (id: string, data: { subnet: string | null }) => void;
}

// 3. COMPONENTE
export const DetailsPanel: React.FC<DetailsPanelProps> = ({
  selectedNodeId,
  selectedLink,
  nodes,
  links,
  onClose,
  onSelectLink,
  onEditPolicy,
  onUpdateNode
}) => {
  
  // --- HOOKS PRIMERO (Siempre antes de cualquier return) ---

  // 1. Estado para el input de edición manual de IP
  const [manualSubnet, setManualSubnet] = useState('');

  // 2. Sincronizar el input cuando cambia la selección de nodo
  useEffect(() => {
    if (selectedNodeId) {
      const node = nodes.find(n => n.id === selectedNodeId);
      setManualSubnet(node?.subnet || '');
    }
  }, [selectedNodeId, nodes]);

  // 3. Lógica de Auditoría (Risk Report)
  const riskReport = useMemo(() => {
      // Valor por defecto seguro si no hay selección
      const report: { level: string; reasons: string[] } = { level: 'LOW', reasons: [] };
      
      // Si no hay selección, retornamos el default sin calcular nada más
      if (!selectedLink && !selectedNodeId) return report;

      let policiesToCheck: Policy[] = [];

      if (selectedLink) {
          policiesToCheck = selectedLink.policies;
      } else if (selectedNodeId) {
          const relatedLinks = links.filter(l => l.source === selectedNodeId || l.target === selectedNodeId);
          relatedLinks.forEach(l => policiesToCheck.push(...l.policies));
      }

      let maxRiskVal = 0;

      policiesToCheck.forEach(p => {
          const risk = analyzeRisk(p);
          let val = 0;
          if (risk === 'CRITICAL') val = 3;
          else if (risk === 'HIGH') val = 2;
          else if (risk === 'MEDIUM') val = 1;

          if (val > maxRiskVal) maxRiskVal = val;

          if (risk === 'CRITICAL') {
              if (p.Service.toLowerCase().includes('telnet')) report.reasons.push(`Uses insecure protocol: Telnet (Policy #${p._id})`);
              if (p.Service.toLowerCase().includes('ftp')) report.reasons.push(`Uses insecure protocol: FTP (Policy #${p._id})`);
              if (p.Service.toLowerCase() === 'any' || p.Service.toLowerCase() === 'all') report.reasons.push(`Permits ALL services (Policy #${p._id})`);
              if (p.Action === 'ACCEPT' && p.From === 'any' && p.To === 'any') report.reasons.push(`Open Internet Relay (Any -> Any)`);
          }
          if (risk === 'HIGH') {
               if (p.From.toLowerCase().includes('internet') && p.Action === 'ACCEPT') report.reasons.push(`Direct Internet Exposure: ${p.Service} (Policy #${p._id})`);
          }
      });

      report.reasons = Array.from(new Set(report.reasons)).slice(0, 5);

      if (maxRiskVal === 3) report.level = 'CRITICAL';
      else if (maxRiskVal === 2) report.level = 'HIGH';
      else if (maxRiskVal === 1) report.level = 'MEDIUM';
      
      return report;
  }, [selectedNodeId, selectedLink, links]);

  // --- HELPER FUNCTIONS ---
  const handleSaveNodeData = () => {
      if (selectedNodeId) {
          // Guardar vacío como null para limpiar
          const val = manualSubnet.trim() === '' ? null : manualSubnet.trim();
          onUpdateNode(selectedNodeId, { subnet: val });
      }
  };

  // --- RENDERIZADO CONDICIONAL (AHORA ES SEGURO HACERLO AQUÍ) ---
  if (!selectedNodeId && !selectedLink) return null;

  // 5. RENDERIZADO DE HEADER DE RIESGO
  const renderRiskHeader = () => {
      if (riskReport.level === 'LOW') return null;
      const colors = {
          CRITICAL: 'bg-red-900/50 border-red-500 text-red-200',
          HIGH: 'bg-orange-900/50 border-orange-500 text-orange-200',
          MEDIUM: 'bg-yellow-900/50 border-yellow-500 text-yellow-200'
      };
      const icons = {
          CRITICAL: <AlertOctagon className="w-6 h-6 animate-pulse text-red-500" />,
          HIGH: <AlertTriangle className="w-6 h-6 text-orange-500" />,
          MEDIUM: <Siren className="w-6 h-6 text-yellow-500" />
      };
      // @ts-ignore
      const styleClass = colors[riskReport.level];
      // @ts-ignore
      const icon = icons[riskReport.level];

      return (
          <div className={`mb-6 p-4 rounded-xl border ${styleClass} animate-in slide-in-from-right-4`}>
              <div className="flex items-center gap-3 mb-2">
                  {icon}
                  <h3 className="font-bold text-lg">Security Audit: {riskReport.level}</h3>
              </div>
              <ul className="list-disc list-inside text-xs space-y-1 opacity-90 font-mono">
                  {riskReport.reasons.length > 0 ? (
                      riskReport.reasons.map((r, i) => <li key={i}>{r}</li>)
                  ) : (
                      <li>Generic risk detected based on heuristic rules.</li>
                  )}
              </ul>
          </div>
      );
  };

  // 6. RENDERIZADO PRINCIPAL
  return (
    <div className="w-80 md:w-96 bg-slate-800 border-l border-slate-700 overflow-y-auto p-6 shadow-2xl z-20 absolute right-0 top-0 bottom-0 md:relative h-full flex flex-col">
      
      {renderRiskHeader()}

      {selectedLink ? (
        // 6.1 MODO ENLACE
        <>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Network className="w-5 h-5 text-slate-400"/> Connection Details
            </h2>
            <button onClick={onClose} className="text-slate-400 hover:text-white text-2xl">
               <X className="w-6 h-6" />
            </button>
          </div>

          <div className="flex flex-col items-center gap-4 mb-8 p-6 bg-slate-700/50 rounded-xl border border-slate-600">
            <div className="text-center w-full">
                <div className="text-emerald-400 font-bold text-lg leading-tight truncate">{selectedLink.source}</div>
                <div className="text-xs text-slate-400 font-mono mt-1">{selectedLink.sourceNode?.subnet || 'N/A'}</div>
            </div>
            
            <div className="flex flex-col items-center">
              <ArrowRight className="w-6 h-6 text-slate-500" />
              <span className="text-xs text-slate-500 mt-1">{selectedLink.policies.length} rules</span>
            </div>

            <div className="text-center w-full">
                <div className="text-blue-400 font-bold text-lg leading-tight truncate">{selectedLink.target}</div>
                <div className="text-xs text-slate-400 font-mono mt-1">{selectedLink.targetNode?.subnet || 'N/A'}</div>
            </div>
          </div>

          <div className="mb-6">
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-2">
                   Allowed Services
              </h3>
              <div className="flex flex-wrap gap-2">
                  {selectedLink.serviceList.map((svc, idx) => (
                      <span key={idx} className={`px-2 py-1 border rounded text-xs font-mono font-bold ${
                          svc.toLowerCase().includes('telnet') || svc.toLowerCase().includes('any') 
                              ? 'bg-red-900/40 border-red-500 text-red-400' 
                              : 'bg-slate-900 border-slate-600 text-emerald-300'
                      }`}>
                          {svc}
                      </span>
                  ))}
              </div>
          </div>

           <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">
            Policies ({selectedLink.policies.length})
          </h3>

          <ul className="space-y-2 flex-1 overflow-y-auto pr-2">
            {selectedLink.policies.map((policy, idx) => (
              <li key={idx} className="bg-slate-700/70 p-3 rounded-lg text-sm border-l-4 border-emerald-500 hover:bg-slate-700 transition-colors group relative">
                <div className="pr-8">
                  <div className="font-bold text-emerald-400 mb-1">{policy.Name}</div>
                  <div className="text-xs text-slate-400 grid grid-cols-1 gap-1">
                      <div className="flex justify-between">
                          <span>Src:</span> <span className="text-slate-200 font-mono">{policy.Source}</span>
                      </div>
                      <div className="flex justify-between">
                          <span>Dst:</span> <span className="text-slate-200 font-mono">{policy.Destination}</span>
                      </div>
                      <div className="flex justify-between border-t border-slate-600 pt-1 mt-1">
                          <span>Svc:</span> <span className="text-white font-mono">{policy.Service}</span>
                      </div>
                  </div>
                </div>
                <button 
                  onClick={(e) => { e.stopPropagation(); onEditPolicy(policy); }}
                  className="absolute right-2 top-2 p-1 text-slate-400 hover:text-white bg-slate-800 rounded hover:bg-slate-600 transition-colors"
                  title="Edit Policy"
                >
                  <Pencil className="w-4 h-4" />
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : (
        // 6.2 MODO NODO
        <>
          <div className="flex justify-between items-start mb-6">
             <div className="flex items-center gap-4">
                <div className="p-4 bg-slate-700 rounded-xl shadow-inner" style={{ color: getColor(selectedNodeId || "") }}>
                  {getCategoryIcon(selectedNodeId || "")}
                </div>
                <div className="overflow-hidden">
                  <h2 className="text-xl font-bold text-white truncate w-32 md:w-40" title={selectedNodeId || ''}>
                      {selectedNodeId}
                  </h2>
                  <p className="text-slate-400 text-sm">Network Zone</p>
                  
                  {/* --- SECCIÓN DE EDICIÓN MANUAL DE IP (NUEVA) --- */}
                  <div className="mt-2 flex gap-1 items-center">
                      <input 
                        type="text" 
                        value={manualSubnet}
                        onChange={(e) => setManualSubnet(e.target.value)}
                        placeholder="Add IP/Subnet..."
                        className="bg-slate-900 border border-slate-600 rounded px-2 py-1 text-xs text-slate-200 w-32 focus:border-emerald-500 focus:outline-none font-mono"
                      />
                      <button 
                        onClick={handleSaveNodeData}
                        className="p-1 bg-emerald-700 hover:bg-emerald-600 text-white rounded shadow-md transition-colors"
                        title="Save Manual IP"
                      >
                        <Save className="w-3 h-3" />
                      </button>
                  </div>
                  {/* ----------------------------------------------- */}

                </div>
             </div>
             <button onClick={onClose} className="text-slate-400 hover:text-white">
                 <X className="w-5 h-5" />
             </button>
          </div>

          <div className="space-y-6 flex-1 overflow-y-auto pr-2">
            <div>
              <h3 className="text-xs font-bold text-emerald-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                 <ArrowRight className="w-4 h-4" /> Outbound ({links.filter(l => l.source === selectedNodeId).length})
              </h3>
              {links.filter(l => l.source === selectedNodeId).length === 0 ? (
                <div className="text-slate-500 text-sm italic bg-slate-800/50 p-3 rounded border border-slate-700 border-dashed text-center">No outbound rules.</div>
              ) : (
                <ul className="space-y-2">
                  {links.filter(l => l.source === selectedNodeId).map((l, i) => (
                    <li key={i} onClick={() => onSelectLink(l)} className="p-3 bg-slate-700/50 rounded-lg hover:bg-slate-700 cursor-pointer flex justify-between items-center group transition-all border border-transparent hover:border-slate-500">
                      <div className="flex items-center gap-2">
                          <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
                          <span className="font-medium text-sm text-slate-200">{l.target}</span>
                      </div>
                      <span className="text-xs text-emerald-400 bg-slate-900 px-2 py-1 rounded font-mono">
                        {l.policies.length} rules
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

             <div>
              <h3 className="text-xs font-bold text-blue-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                <ArrowRight className="w-4 h-4 rotate-180" /> Inbound ({links.filter(l => l.target === selectedNodeId).length})
              </h3>
              {links.filter(l => l.target === selectedNodeId).length === 0 ? (
                <div className="text-slate-500 text-sm italic bg-slate-800/50 p-3 rounded border border-slate-700 border-dashed text-center">No inbound rules.</div>
              ) : (
                <ul className="space-y-2">
                  {links.filter(l => l.target === selectedNodeId).map((l, i) => (
                    <li key={i} onClick={() => onSelectLink(l)} className="p-3 bg-slate-700/50 rounded-lg hover:bg-slate-700 cursor-pointer flex justify-between items-center group transition-all border border-transparent hover:border-slate-500">
                      <div className="flex items-center gap-2">
                          <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                          <span className="font-medium text-sm text-slate-200">{l.source}</span>
                      </div>
                      <span className="text-xs text-blue-400 bg-slate-900 px-2 py-1 rounded font-mono">
                        {l.policies.length} rules
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
           </div>
        </>
      )}
    </div>
  );
};