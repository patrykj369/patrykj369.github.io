export interface ExpertiseCategory {
  id: "cloud" | "cicd" | "ops" | "automation";
  titleKey: string;
  descriptionKey: string;
  technologies: string[];
  /** Deployed project resources that use these technologies, project:resource. */
  evidence: string[];
}

export const expertiseCategories: ExpertiseCategory[] = [
  {
    id: "cloud",
    titleKey: "expertise.cards.cloud.title",
    descriptionKey: "expertise.cards.cloud.description",
    technologies: [
      "Microsoft Azure",
      "Terraform",
      "Azure Virtual Network",
      "Network Security Groups",
      "Private Endpoints",
      "Private DNS",
      "Azure Key Vault",
      "Azure SQL",
      "Azure Container Apps",
      "Azure App Service",
    ],
    evidence: [
      "guestbook:vault",
      "guestbook:dns",
      "guestbook:endpoint",
      "guestbook:sql-server",
      "guestbook:database",
      "guestbook:app",
      "network:nsg-wazuh",
      "network:nsg-frontend",
      "network:nsg-backend",
    ],
  },
  {
    id: "cicd",
    titleKey: "expertise.cards.cicd.title",
    descriptionKey: "expertise.cards.cicd.description",
    technologies: [
      "GitHub Actions",
      "Azure DevOps",
      "GitLab CI/CD",
      "Docker",
      "Docker Compose",
      "Kubernetes",
      "AKS",
      "OpenID Connect",
      "GitOps principles",
    ],
    evidence: [
      "guestbook:registry",
      "guestbook:app",
      "aftory:pipeline",
      "aftory:web",
      "aftory:api",
      "aftory:worker",
    ],
  },
  {
    id: "ops",
    titleKey: "expertise.cards.ops.title",
    descriptionKey: "expertise.cards.ops.description",
    technologies: [
      "Windows Server",
      "Linux",
      "Active Directory",
      "IIS",
      "Nginx",
      "Apache",
      "Azure Monitor",
      "Application Insights",
      "Grafana",
      "Prometheus",
      "Backup",
      "Patching",
    ],
    evidence: [
      "guestbook:logs",
      "network:vm-wazuh",
      "network:vm-frontend",
      "network:vm-backend",
      "aftory:web",
      "homelab:management",
      "homelab:restic",
    ],
  },
  {
    id: "automation",
    titleKey: "expertise.cards.automation.title",
    descriptionKey: "expertise.cards.automation.description",
    technologies: [
      "PowerShell",
      "Bash",
      "Ansible",
      "Power Automate",
      "n8n",
      "Zapier",
      "Microsoft SQL Server",
      "T-SQL",
      "PostgreSQL",
      "Semgrep",
      "Trivy",
      "Checkov",
      "OWASP ZAP",
      "Wazuh",
    ],
    evidence: [
      "guestbook:sql-server",
      "guestbook:database",
      "network:vm-wazuh",
      "aftory:database",
      "homelab:management",
    ],
  },
];
