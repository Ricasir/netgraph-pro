// 1. FILE SYSTEM ACCESS API TYPES
// Definiciones necesarias para que TypeScript reconozca la API nativa de archivos del navegador
export interface FileSystemFileHandle {
  kind: 'file';
  name: string;
  getFile: () => Promise<File>;
  createWritable: () => Promise<FileSystemWritableFileStream>;
}

interface FileSystemWritableFileStream extends WritableStream {
  write: (data: any) => Promise<void>;
  seek: (position: number) => Promise<void>;
  truncate: (size: number) => Promise<void>;
  close: () => Promise<void>;
}

// 2. DATA MODELS

// Modelo principal de una regla de firewall
export interface Policy {
  _id?: number;          // ID único (timestamp + random)
  Name: string;          // Nombre descriptivo
  From: string;          // Zona origen
  To: string;            // Zona destino
  Action: string;        // ACCEPT / DROP
  Service: string;       // Puertos o Protocolos
  Source: string;        // IP origen
  Destination: string;   // IP destino
  [key: string]: any;    // Permite campos extra si el JSON importado trae basura
}

// Modelo de un Nodo visual (Círculo)
export interface NodeData {
  id: string;            // Identificador único (Nombre de Zona o IP)
  subnet: string | null; // Subred asociada o etiqueta
  x: number;             // Coordenada X en el canvas
  y: number;             // Coordenada Y en el canvas
  color: string;         // Color de relleno (calculado según riesgo o tipo)
  
  // Propiedades opcionales para lógica avanzada (Audit Mode)
  maxRiskLevel?: number; // 0=Low, 1=Medium, 2=High, 3=Critical
}

// Modelo de un Enlace visual (Línea)
export interface LinkData {
  source: string;        // ID del nodo origen
  target: string;        // ID del nodo destino
  sourceNode: NodeData;  // Referencia al objeto nodo completo origen
  targetNode: NodeData;  // Referencia al objeto nodo completo destino
  policies: Policy[];    // Array de reglas agrupadas en esta línea
  serviceList: string[]; // Lista de servicios (HTTP, SSH...) en esta línea
  
  // Propiedades opcionales para visualización
  color?: string;        // Color forzado (ej: Fucsia para nuevo, Rojo para riesgo)
  maxRisk?: number;      // Nivel máximo de riesgo contenido en este enlace
}

// Ayuda para el autocompletado en el modal
export interface AutoCompleteOptions {
  from: string[];
  to: string[];
  service: string[];
  source: string[];
  destination: string[];
}