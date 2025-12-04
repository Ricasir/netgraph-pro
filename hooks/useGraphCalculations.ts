import { useMemo } from 'react';
import { Policy, NodeData, LinkData } from '../types';
import { cleanName, extractSubnet, getColor, analyzeRisk, getRiskColor, getHierarchyLevel } from '../utils/graphHelpers';

// 2. TIPOS LOCALES
interface GraphResult {
  nodes: NodeData[];
  links: LinkData[];
  filteredNodes: NodeData[];
}

export type ViewModeType = 'zone' | 'service' | 'ip' | 'hierarchy';
export type AuditFilterType = 'ALL' | 'SAFE' | 'REVIEW' | 'CRITICAL';

// 3. CONFIGURACIÓN DE FÍSICA
const ITERATIONS = 150;
const REPULSION = 8000;
const SPRING_LENGTH = 120; 

// 4. HOOK PRINCIPAL
export function useGraphCalculations(
  policies: Policy[], 
  filter: string,
  overridePositions: Record<string, { x: number; y: number }>,
  viewMode: ViewModeType,
  isAuditMode: boolean,
  auditFilter: AuditFilterType,
  highlightedPath: string[] | null,
  selectedNodeId: string | null,
  nodeOverrides: Record<string, { subnet: string | null }> = {}
): GraphResult {
  
  // 5. CÁLCULO DEL "UNIVERSO"
  const universe = useMemo(() => {
      const allNodes = new Map<string, NodeData>();
      const ipToZoneMap: Record<string, string> = {}; 

      policies.forEach(p => {
          if (p.Source && p.From && !p.Source.includes('any')) ipToZoneMap[cleanName(p.Source)] = cleanName(p.From);
          if (p.Destination && p.To && !p.Destination.includes('any')) ipToZoneMap[cleanName(p.Destination)] = cleanName(p.To);

          const src = viewMode === 'ip' ? (p.Source && !p.Source.includes('any') ? cleanName(p.Source) : cleanName(p.From)) : cleanName(p.From);
          const dst = viewMode === 'ip' ? (p.Destination && !p.Destination.includes('any') ? cleanName(p.Destination) : cleanName(p.To)) : cleanName(p.To);
          
          if (src && !allNodes.has(src)) allNodes.set(src, { id: src, subnet: null, x:0, y:0, color: '' });
          if (dst && !allNodes.has(dst)) allNodes.set(dst, { id: dst, subnet: null, x:0, y:0, color: '' });
      });
      return { 
          nodes: Array.from(allNodes.values()).sort((a,b) => a.id.localeCompare(b.id)),
          ipToZoneMap 
      };
  }, [policies, viewMode]);

  // 6. CÁLCULO DEL SUB-GRAFO VISIBLE
  const { visibleNodes, visibleLinks } = useMemo(() => {
      
      // 6.1 Lógica "Ego Graph" (Foco en Selección) - APLICA A IP Y HIERARCHY
      if (viewMode === 'ip' || viewMode === 'hierarchy') {
          if (!selectedNodeId) return { visibleNodes: [], visibleLinks: [] };

          const activeNodes = new Map<string, NodeData>();
          const activeLinks: LinkData[] = [];
          
          const addNode = (id: string, isZone: boolean) => {
              if (!id) return; 
              if (!activeNodes.has(id)) {
                  const override = nodeOverrides[id];
                  let subnetDisplay = isZone ? 'ZONE' : 'DEVICE';
                  if (override && override.subnet) subnetDisplay = override.subnet;

                  activeNodes.set(id, { 
                      id, 
                      subnet: subnetDisplay, 
                      x: 400, y: 350, 
                      color: getColor(id),
                      maxRiskLevel: 0
                  });
              }
          };

          addNode(selectedNodeId, false);

          const parentZone = universe.ipToZoneMap[selectedNodeId];
          if (parentZone) {
              addNode(parentZone, true);
              const sNode = activeNodes.get(parentZone);
              const tNode = activeNodes.get(selectedNodeId);
              if (sNode && tNode) {
                  activeLinks.push({ 
                      source: parentZone, target: selectedNodeId, 
                      sourceNode: sNode, targetNode: tNode, 
                      policies: [], serviceList: ['BELONGS_TO'], color: '#94a3b8' 
                  });
              }
          }

          policies.forEach(p => {
              if (p.Action !== 'ACCEPT') return;
              const pSrc = p.Source ? cleanName(p.Source) : '';
              const pDst = p.Destination ? cleanName(p.Destination) : '';
              const pFrom = cleanName(p.From);
              const pTo = cleanName(p.To);

              // Origen -> Destino
              // MODIFICADO: Aceptamos si coincide la IP (pSrc) O si coincide la Zona (pFrom)
              if (pSrc === selectedNodeId || pFrom === selectedNodeId) {
                  const targetId = pDst && !pDst.includes('any') ? pDst : pTo;
                  if (targetId && targetId !== selectedNodeId) {
                      addNode(targetId, false);
                      
                      const sNode = activeNodes.get(selectedNodeId);
                      const tNode = activeNodes.get(targetId);

                      if (sNode && tNode) {
                          activeLinks.push({
                              source: selectedNodeId, target: targetId,
                              sourceNode: sNode, targetNode: tNode,
                              policies: [p], serviceList: p.Service.split(' '), color: undefined
                          });
                      }

                      const neighborZone = universe.ipToZoneMap[targetId] || pTo;
                      if (neighborZone && neighborZone !== targetId) {
                          addNode(neighborZone, true);
                          const nzNode = activeNodes.get(neighborZone);
                          if (tNode && nzNode) {
                              activeLinks.push({
                                  source: targetId, target: neighborZone,
                                  sourceNode: tNode, targetNode: nzNode,
                                  policies: [], serviceList: ['BELONGS_TO'], color: '#94a3b8'
                              });
                          }
                      }
                  }
              }
              
              // Destino <- Origen
              // MODIFICADO: Aceptamos si coincide la IP (pDst) O si coincide la Zona (pTo)
              if (pDst === selectedNodeId || pTo === selectedNodeId) {
                  const sourceId = pSrc && !pSrc.includes('any') ? pSrc : pFrom;
                  if (sourceId && sourceId !== selectedNodeId) {
                      addNode(sourceId, false);

                      const sNode = activeNodes.get(sourceId);
                      const tNode = activeNodes.get(selectedNodeId);

                      if (sNode && tNode) {
                          activeLinks.push({
                              source: sourceId, target: selectedNodeId,
                              sourceNode: sNode, targetNode: tNode,
                              policies: [p], serviceList: p.Service.split(' '), color: undefined
                          });
                      }

                      const neighborZone = universe.ipToZoneMap[sourceId] || pFrom;
                      if (neighborZone && neighborZone !== sourceId) {
                          addNode(neighborZone, true);
                          const nzNode = activeNodes.get(neighborZone);
                          if (sNode && nzNode) {
                              activeLinks.push({
                                  source: neighborZone, target: sourceId,
                                  sourceNode: nzNode, targetNode: sNode,
                                  policies: [], serviceList: ['BELONGS_TO'], color: '#94a3b8'
                              });
                          }
                      }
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
            if (!srcName || !tgtName) return; 
            if (!nodeSet.has(srcName)) nodeSet.set(srcName, { id: srcName, subnet: null, maxRiskLevel: 0, x: 0, y: 0, color: '' });
            if (!nodeSet.has(tgtName)) nodeSet.set(tgtName, { id: tgtName, subnet: null, maxRiskLevel: 0, x: 0, y: 0, color: '' });
            const sNode = nodeSet.get(srcName)!;
            const tNode = nodeSet.get(tgtName)!;
            sNode.maxRiskLevel = Math.max(sNode.maxRiskLevel || 0, riskScore);
            tNode.maxRiskLevel = Math.max(tNode.maxRiskLevel || 0, riskScore);
            
            const sOverride = nodeOverrides[srcName];
            const tOverride = nodeOverrides[tgtName];
            const sourceIp = sOverride?.subnet || extractSubnet(p.Source);
            const destIp = tOverride?.subnet || extractSubnet(p.Destination);
            
            if (sourceIp) sNode.subnet = sourceIp;
            if (destIp && (viewMode === 'zone')) tNode.subnet = destIp;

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

  }, [policies, viewMode, selectedNodeId, universe, isAuditMode, auditFilter, nodeOverrides]);

  // 7. CÁLCULO DE POSICIONES
  const layoutNodes = useMemo(() => {
      const nodesToLayout = visibleNodes.map(n => ({...n}));
      const centerX = 400, centerY = 350;
      
      if (nodesToLayout.length > 0) {
          if (viewMode === 'hierarchy') {
               const levels: Record<number, typeof nodesToLayout> = {};
               
               nodesToLayout.forEach(node => {
                 const level = getHierarchyLevel(node.id) || 0; // Fallback to 0
                 if (!levels[level]) levels[level] = [];
                 levels[level].push(node);
               });
  
               const ROW_HEIGHT = 220;  
               const NODE_SPACING_X = 200; 
               const CANVAS_CENTER_X = 600; 
  
               Object.keys(levels).forEach(levelKey => {
                 const level = parseInt(levelKey);
                 const nodesInLevel = levels[level].sort((a,b) => a.id.localeCompare(b.id));
                 const rowWidth = nodesInLevel.length * NODE_SPACING_X;
                 const startX = CANVAS_CENTER_X - (rowWidth / 2);

                 nodesInLevel.forEach((node, index) => {
                   node.x = startX + (index * NODE_SPACING_X); 
                   node.y = 100 + (level * ROW_HEIGHT); 
                   if (overridePositions[node.id]) {
                      node.x = overridePositions[node.id].x;
                      node.y = overridePositions[node.id].y;
                   }
                 });
               });
          } else {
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
                  for (let a=0; a<nodesToLayout.length; a++) {
                      for (let b=a+1; b<nodesToLayout.length; b++) {
                          const n1 = nodesToLayout[a], n2 = nodesToLayout[b];
                          const dx = n1.x - n2.x, dy = n1.y - n2.y;
                          const distSq = dx*dx + dy*dy || 0.1; // Avoid 0
                          const force = REPULSION / distSq;
                          forces[n1.id].fx += (dx/Math.sqrt(distSq))*force; 
                          forces[n1.id].fy += (dy/Math.sqrt(distSq))*force;
                          forces[n2.id].fx -= (dx/Math.sqrt(distSq))*force; 
                          forces[n2.id].fy -= (dy/Math.sqrt(distSq))*force;
                      }
                  }
                  visibleLinks.forEach(link => {
                      const s = nodesToLayout.find(n => n.id === link.source);
                      const t = nodesToLayout.find(n => n.id === link.target);
                      if (s && t) {
                          const dx = s.x - t.x, dy = s.y - t.y;
                          const dist = Math.sqrt(dx*dx + dy*dy) || 0.1;
                          const force = (dist - SPRING_LENGTH) * 0.05;
                          const fx = (dx/dist)*force, fy = (dy/dist)*force;
                          forces[s.id].fx -= fx; forces[s.id].fy -= fy;
                          forces[t.id].fx += fx; forces[t.id].fy += fy;
                      }
                  });
                  nodesToLayout.forEach(n => {
                      if (!overridePositions[n.id]) {
                          n.x += forces[n.id].fx;
                          n.y += forces[n.id].fy;
                      }
                  });
              }
          }
      }

      // --- CRUCIAL: Sanitizar coordenadas para evitar NaN (White Screen Fix) ---
      return nodesToLayout.map(n => {
          let color = getColor(n.id);
          if (isAuditMode) {
              if (n.maxRiskLevel === 3) color = getRiskColor('CRITICAL');
              else if (n.maxRiskLevel === 2) color = getRiskColor('HIGH');
              else if (n.maxRiskLevel === 1) color = getRiskColor('MEDIUM');
              else color = getRiskColor('LOW');
          }
          if (highlightedPath?.includes(n.id)) color = '#06b6d4';
          
          // Verificar seguridad de coordenadas
          if (!Number.isFinite(n.x)) n.x = 400;
          if (!Number.isFinite(n.y)) n.y = 350;

          return { ...n, color };
      });

  }, [visibleNodes, visibleLinks, overridePositions, highlightedPath, isAuditMode, viewMode]);

  // 8. PREPARAR OUTPUT FINAL
  const finalLinks = useMemo(() => {
      return visibleLinks.map(l => {
          const sNode = layoutNodes.find(n => n.id === l.source);
          const tNode = layoutNodes.find(n => n.id === l.target);
          
          if (!sNode || !tNode) return null; // Filtro de seguridad crítico

          return {
              ...l,
              sourceNode: sNode,
              targetNode: tNode
          };
      }).filter((l): l is LinkData => l !== null);
  }, [visibleLinks, layoutNodes]);

  const sidebarNodes = useMemo(() => {
      if (!filter) return universe.nodes;
      return universe.nodes.filter(n => n.id.toLowerCase().includes(filter.toLowerCase()));
  }, [universe.nodes, filter]);

  return { nodes: layoutNodes, links: finalLinks, filteredNodes: sidebarNodes };
}