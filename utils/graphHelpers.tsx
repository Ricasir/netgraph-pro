import React from 'react';
import { Shield, Server, Globe, Wifi, Lock, Activity, FileText } from 'lucide-react';
import { Policy, LinkData } from '../types';

// 1. UTILIDADES DE TEXTO
export const cleanName = (name: string): string => {
  if (!name) return "Unknown";
  return name.replace(/\s*\(.*?\)\s*/g, '').trim();
};

export const extractSubnet = (text: string): string | null => {
  if (!text || text === 'all') return null;
  const match = text.match(/(?:red_|ip_)?(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}(?:\/\d{1,2})?)/);
  return match ? match[1] : null;
};

// 2. MOTOR DE INTELIGENCIA DE SEGURIDAD (NUEVO)

// Helper para detectar el contexto del nodo basado en su nombre
type SecurityContext = 'WAN' | 'ADMIN' | 'APP' | 'DB' | 'USER' | 'UNKNOWN';

const getContext = (name: string): SecurityContext => {
    const n = name.toLowerCase();
    
    // Contexto A: Exposición Pública
    if (n.includes('internet') || n.includes('wan') || n === 'any' || n === '0.0.0.0/0') return 'WAN';
    
    // Contexto C: Restringido / Infraestructura
    if (n.includes('admin') || n.includes('mgmt') || n.includes('jump') || n.includes('bastion')) return 'ADMIN';
    if (n.includes('app') || n.includes('web') || n.includes('front')) return 'APP';
    if (n.includes('db') || n.includes('sql') || n.includes('data')) return 'DB';
    
    // Contexto B: Usuarios / General (Asumimos defecto si no es infra explícita)
    if (n.includes('lan') || n.includes('user') || n.includes('wifi') || n.includes('guest') || n.includes('office')) return 'USER';
    
    return 'UNKNOWN'; // Trataremos UNKNOWN como USER para ser conservadores
};

export const analyzeRisk = (p: Policy): 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' => {
    if (p.Action === 'DROP' || p.Action === 'DENY') return 'LOW';

    const svc = (p.Service || '').toLowerCase();
    
    // Normalizamos el origen/destino para entender "Quién habla con Quién"
    // Si hay IP específica, la usamos. Si no, usamos la Zona.
    const srcRaw = (p.Source && !p.Source.toLowerCase().includes('any')) ? p.Source : p.From;
    const dstRaw = (p.Destination && !p.Destination.toLowerCase().includes('any')) ? p.Destination : p.To;

    const srcContext = getContext(srcRaw);
    const dstContext = getContext(dstRaw);

    // --- REGLA 0: PERMISIVIDAD TOTAL ---
    if (svc === 'any' || svc === 'all') return 'CRITICAL';

    // --- FAMILIA 1: TEXTO PLANO (Telnet, FTP, HTTP) ---
    if (svc.includes('telnet') || svc.includes('ftp') || (svc.includes('http') && !svc.includes('https'))) {
        if (srcContext === 'WAN') return 'CRITICAL'; // Exposición Pública
        if (srcContext === 'USER' || srcContext === 'UNKNOWN') return 'HIGH'; // Riesgo Sniffing Interno
        if (srcContext === 'ADMIN' || srcContext === 'APP') return 'MEDIUM'; // Deuda técnica controlada
        return 'MEDIUM';
    }

    // --- FAMILIA 2: GESTIÓN REMOTA (RDP, VNC) ---
    if (svc.includes('rdp') || svc.includes('vnc')) {
        if (srcContext === 'WAN') return 'CRITICAL'; // Ransomware Vector #1
        if (srcContext === 'USER' || srcContext === 'UNKNOWN') return 'HIGH'; // Superficie de ataque interna
        if (srcContext === 'ADMIN') return 'MEDIUM'; // Aceptable para admins
        return 'HIGH';
    }

    // --- FAMILIA 3: INFRAESTRUCTURA WINDOWS (SMB/NetBIOS - 445) ---
    if (svc.includes('smb') || svc.includes('445') || svc.includes('netbios') || svc.includes('rpc')) {
        if (srcContext === 'WAN') return 'CRITICAL'; // Wormable
        if (dstContext === 'USER') return 'HIGH'; // Workstation to Workstation (Propagación lateral)
        if (dstContext === 'ADMIN' || dstContext === 'DB') return 'LOW'; // Client to Server (Legítimo)
        return 'HIGH'; // Por defecto sospechoso si no va a un servidor claro
    }

    // --- FAMILIA 4: BASES DE DATOS (SQL) ---
    if (svc.includes('sql') || svc.includes('1433') || svc.includes('3306') || svc.includes('5432') || svc.includes('mongo')) {
        if (srcContext === 'WAN') return 'CRITICAL'; // Fuga de datos directa
        if (srcContext === 'USER' || srcContext === 'UNKNOWN') return 'HIGH'; // Usuario directo a DB (Mala arquitectura)
        if (srcContext === 'APP' || srcContext === 'ADMIN') return 'LOW'; // App a DB (Tiered - Correcto)
        return 'HIGH';
    }

    // --- FAMILIA 5: SSH ---
    if (svc.includes('ssh') || svc.includes('22')) {
        if (srcContext === 'WAN') return 'HIGH'; // Fuerza bruta constante (mejor VPN)
        if (srcContext === 'ADMIN') return 'LOW'; // Gestión legítima
        return 'MEDIUM'; // Usuarios a servidores (mejorable)
    }

    // --- REGLA FINAL: EXPOSICIÓN GENÉRICA A WAN ---
    // Si no hemos cazado el protocolo específico, pero abres algo a Internet, es sospechoso.
    if (srcContext === 'WAN' && dstContext !== 'WAN') {
        return 'HIGH';
    }

    return 'LOW';
};

export const getRiskColor = (level: string): string => {
    switch (level) {
        case 'CRITICAL': return '#ef4444'; // Red 500
        case 'HIGH': return '#f97316';     // Orange 500
        case 'MEDIUM': return '#eab308';   // Yellow 500
        case 'LOW': return '#10b981';      // Emerald 500
        default: return '#64748b';
    }
};

// 3. ESTILOS Y COLORES (VISUALIZACIÓN)
export const getColor = (name: string): string => {
  const n = name.toLowerCase();
  // Protocolos
  if (n.includes("http") || n.includes("ssl") || n.includes("web")) return "#fbbf24"; 
  if (n.includes("ssh") || n.includes("rdp") || n.includes("ftp")) return "#f43f5e"; 
  if (n.includes("dns") || n.includes("ping") || n.includes("icmp")) return "#38bdf8"; 
  if (n.match(/^\d+$/)) return "#a3a3a3"; 

  // Zonas
  if (n.includes("internet") || n.includes("wan")) return "#3b82f6"; // Blue
  if (n.includes("vpn") || n.includes("ssl")) return "#a855f7";      // Purple
  if (n.includes("dmz") || n.includes("server")) return "#f97316";   // Orange
  if (n.includes("user") || n.includes("datos") || n.includes("lan")) return "#10b981"; // Green
  if (n.includes("sistemas") || n.includes("guest")) return "#ef4444"; // Red
  return "#64748b"; 
};

export const getCategoryIcon = (name: string) => {
    const n = name.toLowerCase();
    if (n.includes("internet") || n.includes("wan")) return <Globe className="w-5 h-5" />;
    if (n.includes("vpn") || n.includes("ssl")) return <Lock className="w-5 h-5" />;
    if (n.includes("dmz") || n.includes("server")) return <Server className="w-5 h-5" />;
    if (n.includes("wifi") || n.includes("guest")) return <Wifi className="w-5 h-5" />;
    if (n.includes("sistemas") || n.includes("wazuh")) return <Activity className="w-5 h-5" />;
    if (n.includes("http") || n.includes("web")) return <Globe className="w-5 h-5" />;
    if (n.includes("ssh") || n.includes("rdp")) return <FileText className="w-5 h-5" />;
    if (n.includes("dns")) return <Activity className="w-5 h-5" />;
    
    return <Shield className="w-5 h-5" />;
};

// 4. PATHFINDING
export const findShortestPath = (links: LinkData[], startId: string, endId: string): string[] | null => {
    const adjacency: Record<string, string[]> = {};
    links.forEach(l => {
        if (!adjacency[l.source]) adjacency[l.source] = [];
        if (!adjacency[l.source].includes(l.target)) {
            adjacency[l.source].push(l.target);
        }
    });

    const queue: string[][] = [[startId]];
    const visited = new Set<string>();
    visited.add(startId);

    while (queue.length > 0) {
        const path = queue.shift()!;
        const node = path[path.length - 1];

        if (node === endId) return path;

        const neighbors = adjacency[node] || [];
        for (const neighbor of neighbors) {
            if (!visited.has(neighbor)) {
                visited.add(neighbor);
                queue.push([...path, neighbor]);
            }
        }
    }
    return null;
};

// 5. SUGERENCIAS AUTOMÁTICAS (MAGIC)
export const getSuggestedPolicy = (sourceId: string, targetId: string): Policy => {
    const s = sourceId.toLowerCase();
    const t = targetId.toLowerCase();
    
    let suggestedService = "ICMP"; 
    let suggestedAction = "ACCEPT";
    let suggestedName = `Auto: ${sourceId} to ${targetId}`;

    let fromZone = ""; let toZone = ""; let sourceIp = "any"; let destIp = "any";
    const isIp = (txt: string) => /^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}/.test(txt);

    if (isIp(sourceId)) { sourceIp = sourceId; fromZone = ""; } else { fromZone = sourceId; }
    if (isIp(targetId)) { destIp = targetId; toZone = ""; } else { toZone = targetId; }

    if (t.includes("web") || t.includes("www") || t.includes("dmz") || t.includes("internet")) suggestedService = "HTTPS HTTP";
    else if (t.includes("db") || t.includes("sql") || t.includes("data")) suggestedService = "SQL_3306";
    else if (t.includes("ssh") || t.includes("admin") || t.includes("linux")) suggestedService = "SSH";
    else if (t.includes("win") || t.includes("ad") || t.includes("rdp")) suggestedService = "RDP";
    else if (t.includes("print")) suggestedService = "IPP_631";
    else if (t.includes("dns")) suggestedService = "DNS";
    else if (t.includes("mail")) suggestedService = "SMTP";
    else if (t.includes("files")) suggestedService = "SMB_445";

    if ((s.includes("guest") || s.includes("iot")) && (t.includes("admin") || t.includes("db"))) {
        suggestedAction = "DROP";
        suggestedName = `BLOCK: ${sourceId} to ${targetId}`;
        suggestedService = "any";
    }

    return {
        Name: suggestedName, From: fromZone, To: toZone, Action: suggestedAction,
        Service: suggestedService, Source: sourceIp, Destination: destIp, _id: 0 
    };
};

// 6. ESTADÍSTICAS
export const calculateStats = (policies: Policy[]) => {
    const stats = {
        totalRules: policies.length,
        riskCounts: { CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0 },
        topSources: {} as Record<string, number>,
        topDestinations: {} as Record<string, number>,
        topProtocols: {} as Record<string, number>
    };

    policies.forEach(p => {
        const risk = analyzeRisk(p);
        // @ts-ignore
        if (stats.riskCounts[risk] !== undefined) stats.riskCounts[risk]++;

        const src = cleanName(p.From || 'Unknown');
        stats.topSources[src] = (stats.topSources[src] || 0) + 1;

        const dst = cleanName(p.To || 'Unknown');
        stats.topDestinations[dst] = (stats.topDestinations[dst] || 0) + 1;

        const svcs = p.Service ? p.Service.split(' ') : ['Unspecified'];
        svcs.forEach(s => {
            const cleanSvc = cleanName(s).toUpperCase();
            stats.topProtocols[cleanSvc] = (stats.topProtocols[cleanSvc] || 0) + 1;
        });
    });

    return stats;
};