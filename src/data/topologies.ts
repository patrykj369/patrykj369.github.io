import type { IsoTone } from "../components/scene/IsoShapes";

export type ResourceShape = "box" | "rack" | "cylinder";

export interface TopologyResource {
  id: string;
  /** Azure service name, never translated. */
  name: string;
  /** Short name shown on the map. */
  label: string;
  /** Key under projects.topology.resources with a one sentence description. */
  descriptionKey: string;
  shape: ResourceShape;
  tone: IsoTone;
  x: number;
  y: number;
  height: number;
  size?: number;
}

export interface TopologyZone {
  id: string;
  label?: string;
  x: number;
  y: number;
  width: number;
  depth: number;
  level: "network" | "subnet";
}

export interface ProjectTopology {
  zones: TopologyZone[];
  /** Resource described before the visitor picks one. */
  initialResource: string;
  /** Listed in the order in which the map builds itself. */
  resources: TopologyResource[];
  links: [from: string, to: string][];
}

export const guestbookTopology: ProjectTopology = {
  initialResource: "app",
  zones: [
    {
      id: "vnet",
      label: "Virtual Network",
      x: 2.4,
      y: 1.4,
      width: 7,
      depth: 4.4,
      level: "network",
    },
    {
      id: "cae",
      label: "Apps Environment",
      x: 2.8,
      y: 1.8,
      width: 3.4,
      depth: 3.4,
      level: "subnet",
    },
    {
      id: "endpoints",
      x: 6.8,
      y: 1.8,
      width: 2.2,
      depth: 3.4,
      level: "subnet",
    },
  ],
  resources: [
    {
      id: "identity",
      name: "Managed Identity",
      label: "Managed Identity",
      descriptionKey: "identity",
      shape: "box",
      tone: "violet",
      x: 4.5,
      y: -1,
      height: 20,
    },
    {
      id: "vault",
      name: "Azure Key Vault",
      label: "Key Vault",
      descriptionKey: "vault",
      shape: "box",
      tone: "violet",
      x: 1,
      y: -1,
      height: 38,
    },
    {
      id: "registry",
      name: "Azure Container Registry",
      label: "Container Registry",
      descriptionKey: "registry",
      shape: "rack",
      tone: "azure",
      x: 0,
      y: 3.3,
      height: 42,
    },
    {
      id: "dns",
      name: "Private DNS",
      label: "Private DNS",
      descriptionKey: "dns",
      shape: "box",
      tone: "slate",
      x: 7.9,
      y: -1,
      height: 26,
    },
    {
      id: "sql-server",
      name: "Azure SQL Server",
      label: "SQL Server",
      descriptionKey: "sqlServer",
      shape: "rack",
      tone: "cyan",
      x: 11.4,
      y: 3.3,
      height: 54,
    },
    {
      id: "database",
      name: "Azure SQL Database",
      label: "SQL Database",
      descriptionKey: "database",
      shape: "cylinder",
      tone: "cyan",
      x: 11.4,
      y: 6.6,
      height: 36,
    },
    {
      id: "endpoint",
      name: "Private Endpoint",
      label: "Private Endpoint",
      descriptionKey: "endpoint",
      shape: "box",
      tone: "cyan",
      x: 7.9,
      y: 3.3,
      height: 18,
      size: 0.8,
    },
    {
      id: "logs",
      name: "Log Analytics",
      label: "Log Analytics",
      descriptionKey: "logs",
      shape: "box",
      tone: "slate",
      x: 4.5,
      y: 8.4,
      height: 30,
    },
    {
      id: "app",
      name: "Azure Container Apps",
      label: "Container App",
      descriptionKey: "app",
      shape: "box",
      tone: "azure",
      x: 4.5,
      y: 3.3,
      height: 62,
      size: 1.3,
    },
  ],
  links: [
    ["registry", "app"],
    ["identity", "app"],
    ["identity", "vault"],
    ["app", "endpoint"],
    ["endpoint", "sql-server"],
    ["sql-server", "database"],
    ["dns", "endpoint"],
    ["app", "logs"],
  ],
};

export const networkLabTopology: ProjectTopology = {
  initialResource: "vm-frontend",
  zones: [
    {
      id: "vnet",
      label: "Virtual Network",
      x: 1.6,
      y: 0.4,
      width: 9.8,
      depth: 5.6,
      level: "network",
    },
    {
      id: "wazuh-subnet",
      label: "Wazuh",
      x: 2,
      y: 0.9,
      width: 2.7,
      depth: 4.6,
      level: "subnet",
    },
    {
      id: "frontend-subnet",
      label: "Frontend",
      x: 5.15,
      y: 0.9,
      width: 2.7,
      depth: 4.6,
      level: "subnet",
    },
    {
      id: "backend-subnet",
      label: "Backend",
      x: 8.3,
      y: 0.9,
      width: 2.7,
      depth: 4.6,
      level: "subnet",
    },
  ],
  resources: [
    {
      id: "nsg-wazuh",
      name: "Network Security Group: Wazuh",
      label: "NSG",
      descriptionKey: "nsg",
      shape: "box",
      tone: "violet",
      x: 3.35,
      y: 4.6,
      height: 14,
      size: 0.8,
    },
    {
      id: "nsg-frontend",
      name: "Network Security Group: Frontend",
      label: "NSG",
      descriptionKey: "nsg",
      shape: "box",
      tone: "violet",
      x: 6.5,
      y: 4.6,
      height: 14,
      size: 0.8,
    },
    {
      id: "nsg-backend",
      name: "Network Security Group: Backend",
      label: "NSG",
      descriptionKey: "nsgBackend",
      shape: "box",
      tone: "violet",
      x: 9.65,
      y: 4.6,
      height: 14,
      size: 0.8,
    },
    {
      id: "vm-wazuh",
      name: "Ubuntu Server: Wazuh",
      label: "VM Wazuh",
      descriptionKey: "vmWazuh",
      shape: "rack",
      tone: "cyan",
      x: 3.35,
      y: 2.2,
      height: 58,
      size: 1.15,
    },
    {
      id: "vm-frontend",
      name: "Windows Server: Frontend",
      label: "VM Frontend",
      descriptionKey: "vmFrontend",
      shape: "rack",
      tone: "azure",
      x: 6.5,
      y: 2.2,
      height: 58,
      size: 1.15,
    },
    {
      id: "vm-backend",
      name: "Windows Server: Backend",
      label: "VM Backend",
      descriptionKey: "vmBackend",
      shape: "rack",
      tone: "azure",
      x: 9.65,
      y: 2.2,
      height: 58,
      size: 1.15,
    },
    {
      id: "ip-wazuh",
      name: "Public IP: Wazuh",
      label: "Public IP",
      descriptionKey: "publicIp",
      shape: "box",
      tone: "slate",
      x: 3.35,
      y: 8.3,
      height: 20,
      size: 0.9,
    },
    {
      id: "ip-frontend",
      name: "Public IP: Frontend",
      label: "Public IP",
      descriptionKey: "publicIp",
      shape: "box",
      tone: "slate",
      x: 6.5,
      y: 8.3,
      height: 20,
      size: 0.9,
    },
  ],
  links: [
    ["ip-wazuh", "nsg-wazuh"],
    ["nsg-wazuh", "vm-wazuh"],
    ["ip-frontend", "nsg-frontend"],
    ["nsg-frontend", "vm-frontend"],
    ["vm-frontend", "vm-backend"],
    ["nsg-backend", "vm-backend"],
  ],
};
