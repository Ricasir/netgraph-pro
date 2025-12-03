import { Policy } from '../types';

const guessService = (port: string, protocol: string, serviceName?: string) => {
    if (serviceName && serviceName !== 'unknown') return `${serviceName.toUpperCase()}_${port}`;
    return `${protocol.toUpperCase()}_${port}`;
};

export const parseNmapXML = (xmlContent: string): Policy[] => {
    const policies: Policy[] = [];
    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(xmlContent, "text/xml");
    
    const hosts = xmlDoc.getElementsByTagName("host");

    for (let i = 0; i < hosts.length; i++) {
        const host = hosts[i];
        const addressNode = host.querySelector("address[addrtype='ipv4']");
        const ip = addressNode?.getAttribute("addr");
        if (!ip) continue;

        const hostnameNode = host.querySelector("hostname");
        const hostname = hostnameNode?.getAttribute("name") || "Unknown_Host";
        const ports = host.querySelectorAll("port");
        
        ports.forEach(port => {
            const state = port.querySelector("state")?.getAttribute("state");
            if (state === "open") {
                const portId = port.getAttribute("portid") || "";
                const protocol = port.getAttribute("protocol") || "tcp";
                const serviceNode = port.querySelector("service");
                const serviceName = serviceNode?.getAttribute("name") || "";

                policies.push({
                    _id: Date.now() + Math.random(),
                    Name: `Nmap: ${hostname}`,
                    From: "Scanner_Network",
                    To: "Discovered_Hosts",
                    Action: "ACCEPT",
                    Service: guessService(portId, protocol, serviceName),
                    Source: "Nmap_Scanner",
                    Destination: ip
                });
            }
        });
    }
    return policies;
};

export const parseCSV = (csvContent: string): Policy[] => {
    const policies: Policy[] = [];
    const lines = csvContent.split(/\r?\n/);
    const startIndex = lines[0].toLowerCase().includes("source") ? 1 : 0;

    for (let i = startIndex; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;
        const parts = line.split(/[,;]/).map(p => p.trim());
        
        if (parts.length >= 3) {
            policies.push({
                _id: Date.now() + Math.random(),
                Name: `CSV Import #${i}`,
                From: "Imported_CSV", 
                To: "Imported_CSV",
                Action: parts[3]?.toUpperCase() || "ACCEPT",
                Service: parts[2] || "ANY",
                Source: parts[0] || "any",
                Destination: parts[1] || "any"
            });
        }
    }
    return policies;
};