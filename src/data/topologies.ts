export interface ProjectPart {
  id: string;
  /** Product or service name, never translated. */
  name: string;
  /** Key under projects.topology.resources with a one sentence description. */
  descriptionKey: string;
  /** Part of the target architecture that is not deployed yet. */
  planned?: boolean;
}

export interface ProjectTopology {
  /** Part described before the visitor picks one. */
  initialResource: string;
  resources: ProjectPart[];
}

export const aftoryTopology: ProjectTopology = {
  initialResource: "api",
  resources: [
    { id: "pipeline", name: "Azure DevOps", descriptionKey: "aftoryPipeline" },
    { id: "worker", name: "Aftory Worker", descriptionKey: "aftoryWorker" },
    { id: "api", name: "Aftory API", descriptionKey: "aftoryApi" },
    { id: "web", name: "nginx + React", descriptionKey: "aftoryWeb" },
    { id: "database", name: "PostgreSQL 17", descriptionKey: "aftoryDatabase" },
    {
      id: "documents",
      name: "Docker volume",
      descriptionKey: "aftoryDocuments",
    },
    {
      id: "collector",
      name: "Aftory Collector SDK",
      descriptionKey: "aftoryCollector",
    },
  ],
};

export const guestbookTopology: ProjectTopology = {
  initialResource: "app",
  resources: [
    { id: "identity", name: "Managed Identity", descriptionKey: "identity" },
    { id: "vault", name: "Azure Key Vault", descriptionKey: "vault" },
    {
      id: "registry",
      name: "Azure Container Registry",
      descriptionKey: "registry",
    },
    { id: "dns", name: "Private DNS", descriptionKey: "dns" },
    { id: "sql-server", name: "Azure SQL Server", descriptionKey: "sqlServer" },
    { id: "database", name: "Azure SQL Database", descriptionKey: "database" },
    { id: "endpoint", name: "Private Endpoint", descriptionKey: "endpoint" },
    { id: "logs", name: "Log Analytics", descriptionKey: "logs" },
    { id: "app", name: "Azure Container Apps", descriptionKey: "app" },
  ],
};

export const homeLabTopology: ProjectTopology = {
  initialResource: "management",
  resources: [
    {
      id: "management",
      name: "Dell OptiPlex 3040 Micro",
      descriptionKey: "labManagement",
    },
    { id: "restic", name: "Restic", descriptionKey: "labRestic" },
    {
      id: "jenkins",
      name: "Jenkins",
      descriptionKey: "labJenkins",
      planned: true,
    },
    {
      id: "compute",
      name: "Dell OptiPlex 5080 Micro",
      descriptionKey: "labCompute",
    },
    { id: "k3s", name: "K3s", descriptionKey: "labKubernetes", planned: true },
    { id: "argocd", name: "Argo CD", descriptionKey: "labArgo", planned: true },
    { id: "switch", name: "D-Link DGS-1100-08V2", descriptionKey: "labSwitch" },
    {
      id: "router",
      name: "MikroTik hAP ax²",
      descriptionKey: "labRouter",
      planned: true,
    },
  ],
};

export const networkLabTopology: ProjectTopology = {
  initialResource: "vm-frontend",
  resources: [
    {
      id: "nsg-wazuh",
      name: "Network Security Group: Wazuh",
      descriptionKey: "nsg",
    },
    {
      id: "nsg-frontend",
      name: "Network Security Group: Frontend",
      descriptionKey: "nsg",
    },
    {
      id: "nsg-backend",
      name: "Network Security Group: Backend",
      descriptionKey: "nsgBackend",
    },
    { id: "vm-wazuh", name: "Ubuntu Server: Wazuh", descriptionKey: "vmWazuh" },
    {
      id: "vm-frontend",
      name: "Windows Server: Frontend",
      descriptionKey: "vmFrontend",
    },
    {
      id: "vm-backend",
      name: "Windows Server: Backend",
      descriptionKey: "vmBackend",
    },
    { id: "ip-wazuh", name: "Public IP: Wazuh", descriptionKey: "publicIp" },
    {
      id: "ip-frontend",
      name: "Public IP: Frontend",
      descriptionKey: "publicIp",
    },
  ],
};

export const portfolioTopology: ProjectTopology = {
  initialResource: "ci",
  resources: [
    {
      id: "workflow",
      name: "deploy-prod.yml",
      descriptionKey: "portfolioWorkflow",
    },
    { id: "ci", name: "ci.yml", descriptionKey: "portfolioCi" },
    { id: "tests", name: "Vitest", descriptionKey: "portfolioTests" },
    { id: "audit", name: "npm audit", descriptionKey: "portfolioAudit" },
    { id: "cd", name: "cd.yml", descriptionKey: "portfolioCd" },
    { id: "oidc", name: "OpenID Connect", descriptionKey: "portfolioOidc" },
    { id: "pages", name: "GitHub Pages", descriptionKey: "portfolioPages" },
    {
      id: "dependabot",
      name: "Dependabot",
      descriptionKey: "portfolioDependabot",
    },
  ],
};
