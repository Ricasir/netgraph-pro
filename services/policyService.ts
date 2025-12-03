import { Policy, FileSystemFileHandle } from '../types';
import { INITIAL_POLICIES } from '../data/initialPolicies';

const STORAGE_KEY = 'netgraph_policies_v1';

export const PolicyService = {
  /**
   * Carga desde LocalStorage o usa los iniciales.
   */
  loadPolicies: (): Policy[] => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        return JSON.parse(stored);
      }
    } catch (e) {
      console.error("Failed to load from storage", e);
    }
    return INITIAL_POLICIES;
  },

  /**
   * Guarda en LocalStorage (backup rápido)
   */
  savePolicies: (policies: Policy[]) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(policies));
  },

  /**
   * Escribe los datos directamente en el archivo del disco duro usando el Handle.
   */
  saveToDisk: async (fileHandle: FileSystemFileHandle, policies: Policy[]) => {
    try {
      // Crear un stream de escritura sobre el archivo original
      const writable = await fileHandle.createWritable();
      // Escribir el JSON formateado
      await writable.write(JSON.stringify(policies, null, 2));
      // Cerrar el archivo
      await writable.close();
      console.log("Archivo guardado en disco correctamente.");
    } catch (err) {
      console.error("Error guardando en disco:", err);
      throw err;
    }
  },

  /**
   * Genera descarga (Fallback clásico)
   */
  exportPoliciesToFile: (policies: Policy[]) => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(policies, null, 2));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", "policies.json");
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
  },

  /**
   * Parsea un archivo File estándar.
   */
  parsePoliciesFile: async (file: File): Promise<Policy[]> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const result = e.target?.result as string;
          const importedData = JSON.parse(result);
          if (!Array.isArray(importedData)) {
            reject(new Error("Format incorrect: Expected an array"));
            return;
          }
          resolve(importedData);
        } catch (err) {
          reject(err);
        }
      };
      reader.onerror = () => reject(new Error("File read error"));
      reader.readAsText(file);
    });
  }
};