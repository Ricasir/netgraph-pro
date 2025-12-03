// 1. IMPORTS
import { useMemo } from 'react';
import { Policy, NodeData, LinkData } from '../types';
import { cleanName, extractSubnet, getColor, analyzeRisk, getRiskColor } from '../utils/graphHelpers';

// 2. TIPOS LOCALES
interface GraphResult {
  nodes: NodeData[];
  links: LinkData[];
  filteredNodes: NodeData[];
}

export type ViewModeType = 'zone' | 'service' | 'ip';
export type AuditFilterType = 'ALL' | 'SAFE' | 'REVIEW' | 'CRITICAL';

// 3. CONFIGURACIÓN DE FÍSICA
const ITERATIONS = 150; 
const REPULSION = 8000; 
const SPRING_LENGTH = 120; 
const CENTER_GRAVITY = 0.08; 

// 4. HOOK PRINCIPAL
export function useGraphCalculations(
  policies: Policy[], 
  filter: string,
  overridePositions: Record<string, { x: number; y: number }>,
  viewMode: ViewModeType,
  isAuditMode: boolean,
  auditFilter: AuditFilterType,
  highlightedPath: string[] | null,
  selectedNodeId: string | null 
): GraphResult {
  
  // 5. CÁLCULO DEL "UNIVERSO" (TODOS LOS DATOS)
  const universe = useMemo(() => {
      const allNodes = new Map<string, NodeData>();
      const ipToZoneMap: Record<string, string> = {}; 

      policies.forEach(p => {
          if (p.Source && p.From && !p.Source.includes('any')) ipToZoneMap[cleanName(p.Source)] = cleanName(p.From);
          if (p.Destination && p.To && !p.Destination.includes('any')) ipToZoneMap[cleanName(p.Destination)] = cleanName(p.To);

          const src = viewMode === 'ip' ? (p.Source && !p.Source.includes('any') ? cleanName(p.Source) : cleanName(p.From)) : cleanName(p.From);
          const dst = viewMode === 'ip' ? (p.Destination && !p.Destination.includes('any') ? cleanName(p.Destination) : cleanName(p.To)) : cleanName(p.To);
          
          if (!allNodes.has(src)) allNodes.set(src, { id: src, subnet: null, x:0, y:0, color: '' });
          if (!allNodes.has(dst)) allNodes.set(dst, { id: dst, subnet: null, x:0, y:0, color: '' });
      });

      return { 
          nodes: Array.from(allNodes.values()).sort((a,b) => a.id.localeCompare(b.id)),
          ipToZoneMap 
      };
  }, [policies, viewMode]);

  // 6. CÁLCULO DEL SUB-GRAFO VISIBLE
  const { visibleNodes, visibleLinks } = useMemo(() => {
      // 6.1 Lógica Especial para Modo IP (Ego Graph)
      if (viewMode === 'ip') {
          if (!selectedNodeId) return { visibleNodes: [], visibleLinks: [] };

          const activeNodes = new Map<string, NodeData>();
          const activeLinks: LinkData[] = [];
          
          const addNode = (id: string, isZone: boolean) => {
              if (!activeNodes.has(id)) {
                  activeNodes.set(id, { 
                      id, 
                      subnet: isZone ? 'ZONE' : 'DEVICE', 
                      x: 400, y: 350, 
                      color: getColor(id),
                      maxRiskLevel: 0
                  });
              }
          };

          addNode(selectedNodeId, false);

          // Zona Madre
          const parentZone = universe.ipToZoneMap[selectedNodeId];
          if (parentZone) {
              addNode(parentZone, true);
              activeLinks.push({ 
                  source: parentZone, target: selectedNodeId, 
                  sourceNode: activeNodes.get(parentZone)!, targetNode: activeNodes.get(selectedNodeId)!, 
                  policies: [], serviceList: ['BELONGS_TO'], color: '#94a3b8' 
              });
          }

          // Conexiones
          policies.forEach(p => {
              if (p.Action !== 'ACCEPT') return;
              const pSrc = p.Source ? cleanName(p.Source) : '';
              const pDst = p.Destination ? cleanName(p.Destination) : '';
              const pFrom = cleanName(p.From);
              const pTo = cleanName(p.To);

              // Origen
              if (pSrc === selectedNodeId || (pSrc === '' && pFrom === selectedNodeId)) {
                  const targetId = pDst && !pDst.includes('any') ? pDst : pTo;
                  if (targetId === selectedNodeId) return; 
                  addNode(targetId, false);
                  activeLinks.push({
                      source: selectedNodeId, target: targetId,
                      sourceNode: activeNodes.get(selectedNodeId)!, targetNode: activeNodes.get(targetId)!,
                      policies: [p], serviceList: p.Service.split(' '), color: undefined
                  });
                  // Zona Vecino
                  const neighborZone = universe.ipToZoneMap[targetId] || pTo;
                  if (neighborZone && neighborZone !== targetId) {
                      addNode(neighborZone, true);
                      activeLinks.push({
                          source: targetId, target: neighborZone,
                          sourceNode: activeNodes.get(targetId)!, targetNode: activeNodes.get(neighborZone)!,
                          policies: [], serviceList: ['BELONGS_TO'], color: '#94a3b8'
                      });
                  }
              }
              // Destino
              if (pDst === selectedNodeId || (pDst === '' && pTo === selectedNodeId)) {
                  const sourceId = pSrc && !pSrc.includes('any') ? pSrc : pFrom;
                  if (sourceId === selectedNodeId) return;
                  addNode(sourceId, false);
                  activeLinks.push({
                      source: sourceId, target: selectedNodeId,
                      sourceNode: activeNodes.get(sourceId)!, targetNode: activeNodes.get(selectedNodeId)!,
                      policies: [p], serviceList: p.Service.split(' '), color: undefined
                  });
                  // Zona Vecino
                  const neighborZone = universe.ipToZoneMap[sourceId] || pFrom;
                  if (neighborZone && neighborZone !== sourceId) {
                      addNode(neighborZone, true);
                      activeLinks.push({
                          source: neighborZone, target: sourceId,
                          sourceNode: activeNodes.get(neighborZone)!, targetNode: activeNodes.get(sourceId)!,
                          policies: [], serviceList: ['BELONGS_TO'], color: '#94a3b8'
                      });
                  }
              }
          });

          return { visibleNodes: Array.from(activeNodes.values()), visibleLinks: activeLinks };
      }

      // 6.2 Lógica Estándar (Zone / Service)
      const nodeSet = new Map<string, NodeData>(); 
      const linkMap: Record<string, any> = {};

      policies.forEach((p) => {
        if (p.Action !== "ACCEPT") return;
        const riskLabel = analyzeRisk(p);
        const riskScore = riskLabel === 'CRITICAL' ? 3 : riskLabel === 'HIGH' ? 2 : riskLabel === 'MEDIUM' ? 1 : 0;

        if (isAuditMode && auditFilter !== 'ALL') {
            if (auditFilter === 'CRITICAL' && riskLabel !== 'CRITICAL') return;
            if (auditFilter === 'REVIEW' && (riskLabel !== 'HIGH' && riskLabel !== 'MEDIUM')) return;
            if (auditFilter === 'SAFE' && riskLabel !== 'LOW') return;
        }

        let source = '', target = '';
        const services = p.Service ? p.Service.split(' ') : ['Unspecified'];
        
        const processLink = (srcName: string, tgtName: string, svcName: string) => {
            // CORREGIDO: Inicialización completa de NodeData con valores por defecto
            if (!nodeSet.has(srcName)) nodeSet.set(srcName, { id: srcName, subnet: null, maxRiskLevel: 0, x: 0, y: 0, color: '' });
            if (!nodeSet.has(tgtName)) nodeSet.set(tgtName, { id: tgtName, subnet: null, maxRiskLevel: 0, x: 0, y: 0, color: '' });
            
            const sNode = nodeSet.get(srcName)!;
            const tNode = nodeSet.get(tgtName)!;
            sNode.maxRiskLevel = Math.max(sNode.maxRiskLevel || 0, riskScore);
            tNode.maxRiskLevel = Math.max(tNode.maxRiskLevel || 0, riskScore);

            const sourceIp = extractSubnet(p.Source);
            const destIp = extractSubnet(p.Destination);
            if (sourceIp) sNode.subnet = sourceIp;
            if (destIp && viewMode === 'zone') tNode.subnet = destIp;

            const key = `${srcName}->${tgtName}`;
            if (!linkMap[key]) linkMap[key] = { source: srcName, target: tgtName, policies: [], services: new Set(), maxRisk: 0 };
            linkMap[key].policies.push(p);
            linkMap[key].services.add(svcName);
            linkMap[key].maxRisk = Math.max(linkMap[key].maxRisk, riskScore);
        };

        if (viewMode === 'service') {
             source = cleanName(p.From);
             services.forEach(svc => processLink(source, cleanName(svc), cleanName(svc)));
        } else {
             if (p.From === 'any' || p.To === 'any') return;
             processLink(cleanName(p.From), cleanName(p.To), services.join(', '));
        }
      });

      const stdLinks = Object.values(linkMap).map((l: any) => ({
          ...l,
          sourceNode: nodeSet.get(l.source)!,
          targetNode: nodeSet.get(l.target)!,
          serviceList: Array.from(l.services || []),
          color: undefined
      }));

      return { visibleNodes: Array.from(nodeSet.values()), visibleLinks: stdLinks };

  }, [policies, viewMode, selectedNodeId, universe, isAuditMode, auditFilter]);

  // 7. CÁLCULO DE POSICIONES FINALES (LAYOUT & PHYSICS)
  const layoutNodes = useMemo(() => {
      const nodesToLayout = visibleNodes.map(n => ({...n}));
      const centerX = 400, centerY = 350;
      
      // 7.1 Algoritmo de Fuerzas (Solo para IP mode o muchos nodos)
      if (nodesToLayout.length > 0) {
          nodesToLayout.forEach((n, i) => {
              if (overridePositions[n.id]) {
                  n.x = overridePositions[n.id].x;
                  n.y = overridePositions[n.id].y;
              } else {
                  const angle = (i / nodesToLayout.length) * 2 * Math.PI;
                  n.x = centerX + Math.cos(angle) * 200;
                  n.y = centerY + Math.sin(angle) * 200;
              }
          });

          for (let i = 0; i < ITERATIONS; i++) {
              const forces: Record<string, {fx:number, fy:number}> = {};
              nodesToLayout.forEach(n => forces[n.id] = {fx:0, fy:0});

              // Repulsión
              for (let a=0; a<nodesToLayout.length; a++) {
                  for (let b=a+1; b<nodesToLayout.length; b++) {
                      const n1 = nodesToLayout[a], n2 = nodesToLayout[b];
                      const dx = n1.x - n2.x, dy = n1.y - n2.y;
                      const distSq = dx*dx + dy*dy || 1;
                      const force = REPULSION / distSq;
                      forces[n1.id].fx += (dx/Math.sqrt(distSq))*force; 
                      forces[n1.id].fy += (dy/Math.sqrt(distSq))*force;
                      forces[n2.id].fx -= (dx/Math.sqrt(distSq))*force; 
                      forces[n2.id].fy -= (dy/Math.sqrt(distSq))*force;
                  }
              }
              // Atracción
              visibleLinks.forEach(link => {
                  const s = nodesToLayout.find(n => n.id === link.source);
                  const t = nodesToLayout.find(n => n.id === link.target);
                  if (s && t) {
                      const dx = s.x - t.x, dy = s.y - t.y;
                      const dist = Math.sqrt(dx*dx + dy*dy) || 1;
                      const force = (dist - SPRING_LENGTH) * 0.05;
                      const fx = (dx/dist)*force, fy = (dy/dist)*force;
                      forces[s.id].fx -= fx; forces[s.id].fy -= fy;
                      forces[t.id].fx += fx; forces[t.id].fy += fy;
                  }
              });
              // Aplicar
              nodesToLayout.forEach(n => {
                  if (!overridePositions[n.id]) {
                      n.x += forces[n.id].fx;
                      n.y += forces[n.id].fy;
                  }
              });
          }
      }
      
      // 7.2 Aplicar Colores Finales (Audit / Path / Default)
      return nodesToLayout.map(n => {
          let color = getColor(n.id);
          if (isAuditMode) {
              if (n.maxRiskLevel === 3) color = getRiskColor('CRITICAL');
              else if (n.maxRiskLevel === 2) color = getRiskColor('HIGH');
              else if (n.maxRiskLevel === 1) color = getRiskColor('MEDIUM');
              else color = getRiskColor('LOW');
          }
          if (highlightedPath?.includes(n.id)) color = '#06b6d4';
          return { ...n, color };
      });

  }, [visibleNodes, visibleLinks, overridePositions, highlightedPath, isAuditMode]);

  // 8. PREPARAR OUTPUT
  const finalLinks = useMemo(() => {
      return visibleLinks.map(l => ({
          ...l,
          sourceNode: layoutNodes.find(n => n.id === l.source)!,
          targetNode: layoutNodes.find(n => n.id === l.target)!
      })).filter(l => l.sourceNode && l.targetNode);
  }, [visibleLinks, layoutNodes]);

  const sidebarNodes = useMemo(() => {
      if (!filter) return universe.nodes;
      return universe.nodes.filter(n => n.id.toLowerCase().includes(filter.toLowerCase()));
  }, [universe.nodes, filter]);

  return { nodes: layoutNodes, links: finalLinks, filteredNodes: sidebarNodes };
}