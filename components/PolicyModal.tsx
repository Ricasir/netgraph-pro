import React, { useState, useEffect, useMemo } from 'react';
import { Pencil, Plus, Save, X, Tag, Link as LinkIcon } from 'lucide-react';
import { Policy, AutoCompleteOptions } from '../types';

interface PolicyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (policy: Policy) => void;
  editingPolicy: Policy | null;
  existingPolicies: Policy[];
}

const QUICK_SERVICES = [
    "HTTP", "HTTPS", "SSH", "RDP", 
    "DNS", "ICMP", "SQL_3306", "SMB_445", "FTP"
];

export const PolicyModal: React.FC<PolicyModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  editingPolicy,
  existingPolicies
}) => {
  const [formState, setFormState] = useState<Policy>({
    Name: '',
    From: '',
    To: '',
    Action: 'ACCEPT',
    Service: 'ALL',
    Source: 'all',
    Destination: 'all'
  });

  // --- INTELIGENCIA DE DATOS ---
  // Calculamos las relaciones entre Zonas e IPs basándonos en el histórico
  const { relationMaps, uniqueValues } = useMemo(() => {
      const ipToZone: Record<string, string> = {}; 
      const zoneToIps: Record<string, Set<string>> = {}; 
      
      const allZones = new Set<string>();
      const allServices = new Set<string>();
      const allSourceIps = new Set<string>();
      const allDestIps = new Set<string>();

      existingPolicies.forEach(p => {
          if (p.From) allZones.add(p.From);
          if (p.To) allZones.add(p.To);
          if (p.Service) p.Service.split(' ').forEach(s => allServices.add(s));
          if (p.Source) allSourceIps.add(p.Source);
          if (p.Destination) allDestIps.add(p.Destination);

          // Aprender origen
          if (p.Source && p.From && p.Source.toLowerCase() !== 'any' && p.Source.toLowerCase() !== 'all') {
              ipToZone[p.Source] = p.From;
              if (!zoneToIps[p.From]) zoneToIps[p.From] = new Set();
              zoneToIps[p.From].add(p.Source);
          }
          // Aprender destino
          if (p.Destination && p.To && p.Destination.toLowerCase() !== 'any' && p.Destination.toLowerCase() !== 'all') {
              // Priorizamos zonas existentes si ya se conocen
              if (!ipToZone[p.Destination]) ipToZone[p.Destination] = p.To;
              
              if (!zoneToIps[p.To]) zoneToIps[p.To] = new Set();
              zoneToIps[p.To].add(p.Destination);
          }
      });

      return {
          relationMaps: { ipToZone, zoneToIps },
          uniqueValues: {
              zones: Array.from(allZones).sort(),
              services: Array.from(allServices).sort(),
              sourceIps: Array.from(allSourceIps).sort(),
              destIps: Array.from(allDestIps).sort()
          }
      };
  }, [existingPolicies]);

  // --- EFECTO: RESET E INTELIGENCIA AL ABRIR ---
  useEffect(() => {
    if (editingPolicy) {
      // Creamos una copia para manipular
      let initialData = { ...editingPolicy };

      // AUTO-RELLENADO DE ZONAS (Si faltan y conocemos la IP)
      // Caso 1: Source IP está rellena pero From Zone está vacía
      if ((!initialData.From || initialData.From === '') && 
           initialData.Source && relationMaps.ipToZone[initialData.Source]) {
          initialData.From = relationMaps.ipToZone[initialData.Source];
      }

      // Caso 2: Destination IP está rellena pero To Zone está vacía
      if ((!initialData.To || initialData.To === '') && 
           initialData.Destination && relationMaps.ipToZone[initialData.Destination]) {
          initialData.To = relationMaps.ipToZone[initialData.Destination];
      }

      setFormState(initialData);
    } else {
      setFormState({
        Name: '', From: '', To: '', Action: 'ACCEPT',
        Service: 'ALL', Source: 'all', Destination: 'all'
      });
    }
  }, [editingPolicy, isOpen, relationMaps]); // Añadimos relationMaps a dependencias

  // --- HANDLERS INTELIGENTES ---
  const handleSourceIpChange = (val: string) => {
      const newState = { ...formState, Source: val };
      if (relationMaps.ipToZone[val]) newState.From = relationMaps.ipToZone[val];
      setFormState(newState);
  };

  const handleDestIpChange = (val: string) => {
      const newState = { ...formState, Destination: val };
      if (relationMaps.ipToZone[val]) newState.To = relationMaps.ipToZone[val];
      setFormState(newState);
  };

  // --- FILTRADO CONTEXTUAL ---
  const filteredSourceIps = useMemo(() => {
      if (formState.From && relationMaps.zoneToIps[formState.From]) {
          return Array.from(relationMaps.zoneToIps[formState.From]).sort();
      }
      return uniqueValues.sourceIps;
  }, [formState.From, relationMaps, uniqueValues]);

  const filteredDestIps = useMemo(() => {
      if (formState.To && relationMaps.zoneToIps[formState.To]) {
          return Array.from(relationMaps.zoneToIps[formState.To]).sort();
      }
      return uniqueValues.destIps;
  }, [formState.To, relationMaps, uniqueValues]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formState.Name.trim() || !formState.From.trim() || !formState.To.trim()) return;
    onSubmit(formState);
  };

  if (!isOpen) return null;

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
      <div className="bg-slate-800 p-6 rounded-lg shadow-2xl border border-slate-700 w-full max-w-lg max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-200">
        
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            {editingPolicy ? <Pencil className="w-5 h-5 text-emerald-400"/> : <Plus className="w-5 h-5 text-emerald-400"/>}
            {editingPolicy ? 'Edit Policy' : 'Create New Policy'}
          </h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          
          <datalist id="list-zones">{uniqueValues.zones.map((z, i) => <option key={i} value={z}/>)}</datalist>
          <datalist id="list-services">{uniqueValues.services.map((s, i) => <option key={i} value={s}/>)}</datalist>
          <datalist id="list-source-ips">{filteredSourceIps.map((ip, i) => <option key={i} value={ip}/>)}</datalist>
          <datalist id="list-dest-ips">{filteredDestIps.map((ip, i) => <option key={i} value={ip}/>)}</datalist>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1">Rule Name</label>
            <input type="text" required className="w-full bg-slate-700 border border-slate-600 rounded p-2 text-sm focus:border-emerald-500 outline-none text-white transition-colors" value={formState.Name} onChange={e => setFormState({ ...formState, Name: e.target.value })} placeholder="e.g. Allow Web Traffic" />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-emerald-400 mb-1 flex items-center gap-1">
                  Source IP/Obj
                  <span title="Auto-fills Zone" className="flex items-center cursor-help"><LinkIcon className="w-3 h-3 text-slate-500" /></span>
              </label>
              <input type="text" list="list-source-ips" className="w-full bg-slate-700 border border-slate-500 rounded p-2 text-sm focus:border-emerald-500 outline-none text-white font-mono" value={formState.Source} onChange={e => handleSourceIpChange(e.target.value)} placeholder="192.168.1.X or Object" />
            </div>
            <div>
              <label className="block text-xs font-medium text-blue-400 mb-1 flex items-center gap-1">
                  Destination IP/Obj
                  <span title="Auto-fills Zone" className="flex items-center cursor-help"><LinkIcon className="w-3 h-3 text-slate-500" /></span>
              </label>
              <input type="text" list="list-dest-ips" className="w-full bg-slate-700 border border-slate-500 rounded p-2 text-sm focus:border-emerald-500 outline-none text-white font-mono" value={formState.Destination} onChange={e => handleDestIpChange(e.target.value)} placeholder="10.0.0.X or Object" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 p-3 bg-slate-700/30 rounded border border-slate-700">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Source Zone</label>
              <input type="text" required list="list-zones" className="w-full bg-transparent border-b border-slate-600 p-1 text-xs focus:border-emerald-500 outline-none text-slate-300" value={formState.From} onChange={e => setFormState({ ...formState, From: e.target.value })} placeholder="Zone (Auto)" />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Destination Zone</label>
              <input type="text" required list="list-zones" className="w-full bg-transparent border-b border-slate-600 p-1 text-xs focus:border-emerald-500 outline-none text-slate-300" value={formState.To} onChange={e => setFormState({ ...formState, To: e.target.value })} placeholder="Zone (Auto)" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1 flex justify-between">
                <span>Service / Port</span>
            </label>
            <input type="text" list="list-services" className="w-full bg-slate-700 border border-slate-600 rounded p-2 text-sm focus:border-emerald-500 outline-none text-white font-mono" placeholder="e.g., HTTPS SSH" value={formState.Service} onChange={e => setFormState({ ...formState, Service: e.target.value })} />
            
            <div className="flex flex-wrap gap-2 mt-2">
                {QUICK_SERVICES.map(svc => (
                    <button key={svc} type="button" onClick={() => setFormState({...formState, Service: svc})} className={`text-[10px] px-2 py-1 rounded border transition-all ${formState.Service === svc ? 'bg-emerald-900/50 border-emerald-500 text-emerald-300' : 'bg-slate-700 border-slate-600 text-slate-400 hover:bg-slate-600 hover:text-white'}`}>
                        {svc}
                    </button>
                ))}
            </div>
          </div>
          
          <div className="pt-2">
            <label className="block text-xs font-medium text-slate-400 mb-1">Action</label>
            <div className="flex gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                    <input type="radio" name="action" checked={formState.Action === 'ACCEPT'} onChange={() => setFormState({...formState, Action: 'ACCEPT'})} className="accent-emerald-500" />
                    <span className="text-sm text-emerald-400 font-bold">ACCEPT</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                    <input type="radio" name="action" checked={formState.Action === 'DROP'} onChange={() => setFormState({...formState, Action: 'DROP'})} className="accent-red-500" />
                    <span className="text-sm text-red-400 font-bold">DROP</span>
                </label>
            </div>
          </div>

          <button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2 rounded transition-colors mt-4 flex justify-center items-center gap-2 shadow-lg shadow-emerald-900/20">
            <Save className="w-4 h-4" />
            {editingPolicy ? 'Update Rule' : 'Create Rule'}
          </button>
        </form>
      </div>
    </div>
  );
};