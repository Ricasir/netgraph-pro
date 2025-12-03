import { Policy } from '../types';

// This acts as the "File" source.
// In a real app, this might be fetched from an API.
export const INITIAL_POLICIES: Policy[] = [
  {
    _id: 1,
    Name: "Allow Web Traffic",
    From: "LAN",
    To: "WAN",
    Action: "ACCEPT",
    Service: "HTTP HTTPS",
    Source: "192.168.1.0/24",
    Destination: "any"
  },
  {
    _id: 2,
    Name: "Allow DNS",
    From: "LAN",
    To: "WAN",
    Action: "ACCEPT",
    Service: "DNS",
    Source: "192.168.1.0/24",
    Destination: "8.8.8.8"
  },
  {
    _id: 3,
    Name: "Guest WiFi Access",
    From: "Guest_WiFi",
    To: "WAN",
    Action: "ACCEPT",
    Service: "HTTP HTTPS",
    Source: "10.0.0.0/24",
    Destination: "any"
  },
  {
    _id: 4,
    Name: "DMZ Access",
    From: "LAN",
    To: "DMZ",
    Action: "ACCEPT",
    Service: "SSH RDP",
    Source: "192.168.1.10",
    Destination: "172.16.0.0/24"
  }
];