/** How a resource is drawn. */
export type ResourceModel =
  | "box"
  | "rack"
  | "cylinder"
  | "container"
  | "vault"
  | "badge"
  | "globe"
  | "rows"
  | "gate"
  | "window"
  | "flow"
  | "switch"
  | "router";

/** Product names, or a translation key that holds a list of names. */
export type LayerSource = string[] | { key: string };

export interface TopologyResource {
  id: string;
  /** Product or service name, never translated. */
  name: string;
  /** Short name shown on the map. */
  label: string;
  /** Key under projects.topology.resources with a one sentence description. */
  descriptionKey: string;
  model: ResourceModel;
  x: number;
  y: number;
  height: number;
  size?: number;
  /** What the resource is made of, bottom to top. Shown as an exploded view. */
  layers?: LayerSource;
  /** Part of the target architecture that is not deployed yet. */
  planned?: boolean;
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
      model: "badge",
      x: 4.5,
      y: -1,
      height: 20,
    },
    {
      id: "vault",
      name: "Azure Key Vault",
      label: "Key Vault",
      descriptionKey: "vault",
      model: "vault",
      x: 1,
      y: -1,
      height: 38,
    },
    {
      id: "registry",
      name: "Azure Container Registry",
      label: "Container Registry",
      descriptionKey: "registry",
      model: "container",
      x: 0,
      y: 3.3,
      height: 42,
    },
    {
      id: "dns",
      name: "Private DNS",
      label: "Private DNS",
      descriptionKey: "dns",
      model: "globe",
      x: 7.9,
      y: -1,
      height: 26,
    },
    {
      id: "sql-server",
      name: "Azure SQL Server",
      label: "SQL Server",
      descriptionKey: "sqlServer",
      model: "rack",
      x: 11.4,
      y: 3.3,
      height: 54,
    },
    {
      id: "database",
      name: "Azure SQL Database",
      label: "SQL Database",
      descriptionKey: "database",
      model: "cylinder",
      x: 11.4,
      y: 6.6,
      height: 36,
    },
    {
      id: "endpoint",
      name: "Private Endpoint",
      label: "Private Endpoint",
      descriptionKey: "endpoint",
      model: "gate",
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
      model: "rows",
      x: 4.5,
      y: 8.4,
      height: 30,
    },
    {
      id: "app",
      name: "Azure Container Apps",
      label: "Container App",
      descriptionKey: "app",
      model: "container",
      x: 4.5,
      y: 3.3,
      height: 62,
      size: 1.3,
      layers: ["Azure Container Apps", "Docker", ".NET 10 / ASP.NET Core"],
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
      model: "gate",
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
      model: "gate",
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
      model: "gate",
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
      model: "rack",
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
      model: "rack",
      x: 6.5,
      y: 2.2,
      height: 58,
      size: 1.15,
      layers: [
        "Azure Virtual Network",
        "Network Security Group",
        "Windows Server",
      ],
    },
    {
      id: "vm-backend",
      name: "Windows Server: Backend",
      label: "VM Backend",
      descriptionKey: "vmBackend",
      model: "rack",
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
      model: "globe",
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
      model: "globe",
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

export const aftoryTopology: ProjectTopology = {
  initialResource: "api",
  zones: [
    {
      id: "platform",
      label: "Docker Compose",
      x: 2.4,
      y: 0.4,
      width: 9.8,
      depth: 6.6,
      level: "network",
    },
    {
      id: "customer",
      label: "On-premises",
      x: -2.6,
      y: 8.4,
      width: 4.4,
      depth: 3.2,
      level: "subnet",
    },
  ],
  resources: [
    {
      id: "pipeline",
      name: "Azure DevOps",
      label: "CI/CD",
      descriptionKey: "aftoryPipeline",
      model: "flow",
      x: -1,
      y: 2.2,
      height: 28,
    },
    {
      id: "worker",
      name: "Aftory Worker",
      label: "Worker",
      descriptionKey: "aftoryWorker",
      model: "rack",
      x: 10.4,
      y: 2.2,
      height: 44,
    },
    {
      id: "api",
      name: "Aftory API",
      label: "Aftory API",
      descriptionKey: "aftoryApi",
      model: "rack",
      x: 7.4,
      y: 2.2,
      height: 66,
      size: 1.3,
      layers: { key: "projects.aftory.modules" },
    },
    {
      id: "web",
      name: "nginx + React",
      label: "nginx + React",
      descriptionKey: "aftoryWeb",
      model: "window",
      x: 3.6,
      y: 2.2,
      height: 30,
    },
    {
      id: "database",
      name: "PostgreSQL 17",
      label: "PostgreSQL",
      descriptionKey: "aftoryDatabase",
      model: "cylinder",
      x: 10.4,
      y: 5.4,
      height: 38,
    },
    {
      id: "documents",
      name: "Docker volume",
      label: "Docker volume",
      descriptionKey: "aftoryDocuments",
      model: "cylinder",
      x: 7.4,
      y: 5.4,
      height: 22,
    },
    {
      id: "collector",
      name: "Aftory Collector SDK",
      label: "Collector SDK",
      descriptionKey: "aftoryCollector",
      model: "box",
      x: -0.4,
      y: 10,
      height: 34,
    },
  ],
  links: [
    ["pipeline", "web"],
    ["collector", "web"],
    ["web", "api"],
    ["api", "documents"],
    ["api", "database"],
    ["worker", "database"],
  ],
};

export const homeLabTopology: ProjectTopology = {
  initialResource: "management",
  zones: [
    {
      id: "lan",
      label: "LAN",
      x: -0.4,
      y: -0.6,
      width: 12.2,
      depth: 6.8,
      level: "network",
    },
    {
      id: "management",
      label: "Debian 13",
      x: 0.2,
      y: 0,
      width: 4.8,
      depth: 5.6,
      level: "subnet",
    },
    {
      id: "compute",
      label: "Proxmox VE",
      x: 6.2,
      y: 0,
      width: 5,
      depth: 5.6,
      level: "subnet",
    },
  ],
  resources: [
    {
      id: "management",
      name: "Dell OptiPlex 3040 Micro",
      label: "Management",
      descriptionKey: "labManagement",
      model: "rack",
      x: 1.6,
      y: 1.5,
      height: 44,
      size: 1.2,
      layers: ["Dell OptiPlex 3040 Micro", "Debian 13", "nftables", "SSH"],
    },
    {
      id: "restic",
      name: "Restic",
      label: "Restic",
      descriptionKey: "labRestic",
      model: "cylinder",
      x: 3.9,
      y: 1.5,
      height: 26,
    },
    {
      id: "jenkins",
      name: "Jenkins",
      label: "Jenkins",
      descriptionKey: "labJenkins",
      model: "flow",
      x: 1.6,
      y: 4.3,
      height: 30,
      planned: true,
    },
    {
      id: "compute",
      name: "Dell OptiPlex 5080 Micro",
      label: "Compute",
      descriptionKey: "labCompute",
      model: "rack",
      x: 7.6,
      y: 1.5,
      height: 64,
      size: 1.3,
    },
    {
      id: "k3s",
      name: "K3s",
      label: "K3s",
      descriptionKey: "labKubernetes",
      model: "rack",
      x: 10,
      y: 1.5,
      height: 40,
      planned: true,
    },
    {
      id: "argocd",
      name: "Argo CD",
      label: "Argo CD",
      descriptionKey: "labArgo",
      model: "flow",
      x: 10,
      y: 4.3,
      height: 24,
      planned: true,
    },
    {
      id: "switch",
      name: "D-Link DGS-1100-08V2",
      label: "Switch",
      descriptionKey: "labSwitch",
      model: "switch",
      x: 5.6,
      y: 8.6,
      height: 14,
      size: 1.3,
    },
    {
      id: "router",
      name: "MikroTik hAP ax²",
      label: "Router",
      descriptionKey: "labRouter",
      model: "router",
      x: 1.6,
      y: 8.6,
      height: 18,
      planned: true,
    },
  ],
  links: [
    ["router", "switch"],
    ["switch", "management"],
    ["switch", "compute"],
    ["management", "restic"],
    ["management", "jenkins"],
    ["compute", "k3s"],
    ["argocd", "k3s"],
  ],
};
