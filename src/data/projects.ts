import {
  aftoryTopology,
  guestbookTopology,
  homeLabTopology,
  networkLabTopology,
  type ProjectTopology,
} from "./topologies";

export interface PortfolioProject {
  id: string;
  translationKey: string;
  repoUrl: string;
  technologies: string[];
  topology: ProjectTopology;
  images: {
    src: string;
    altKey: string;
    width: number;
    height: number;
  }[];
}

export const projects: PortfolioProject[] = [
  {
    id: "azure-terraform-docker-guestbook",
    translationKey: "projects.featured",
    repoUrl: "https://github.com/patrykj369/azure-terraform-docker-guestbook",
    technologies: [
      ".NET 10 / ASP.NET Core",
      "Docker",
      "Terraform",
      "GitHub Actions",
      "OpenID Connect",
      "Azure Container Registry",
      "Azure Container Apps",
      "Azure SQL",
      "Azure Key Vault",
      "Private Endpoint",
      "Private DNS",
      "Log Analytics",
      "Semgrep",
      "Trivy",
      "Checkov",
      "OWASP ZAP",
    ],
    topology: guestbookTopology,
    images: [
      {
        src: "/projects/guestbook/azure-architecture-overview.webp",
        altKey: "projects.gallery.architecture",
        width: 1784,
        height: 986,
      },
      {
        src: "/projects/guestbook/github-actions-pipeline.webp",
        altKey: "projects.gallery.pipeline",
        width: 1696,
        height: 839,
      },
      {
        src: "/projects/guestbook/guestbook-application.webp",
        altKey: "projects.gallery.application",
        width: 1696,
        height: 839,
      },
      {
        src: "/projects/guestbook/terraform-guestbook-architecture.svg",
        altKey: "projects.gallery.terraform",
        width: 1536,
        height: 1024,
      },
    ],
  },
  {
    id: "azure-network-infrastructure-lab",
    translationKey: "projects.networkLab",
    repoUrl: "https://github.com/patrykj369/zis-azure-terraform",
    technologies: [
      "Microsoft Azure",
      "Terraform",
      "Azure Virtual Network",
      "Network Security Groups",
      "Windows Server",
      "Ubuntu Server",
      "Wazuh",
      "Git",
    ],
    topology: networkLabTopology,
    images: [
      {
        src: "/projects/network-lab/project-overview.webp",
        altKey: "projects.gallery.networkLabOverview",
        width: 1436,
        height: 1043,
      },
      {
        src: "/projects/network-lab/apply-infra.webp",
        altKey: "projects.gallery.networkLabApplyInfra",
        width: 993,
        height: 529,
      },
    ],
  },
  {
    id: "aftory",
    translationKey: "projects.aftory",
    repoUrl: "https://github.com/patrykj369/aftory",
    technologies: [
      ".NET 10 / ASP.NET Core",
      "PostgreSQL",
      "React",
      "TypeScript",
      "Docker Compose",
      "nginx",
      "OpenID Connect",
      "Row-Level Security",
      "SBOM",
      "Testcontainers",
    ],
    topology: aftoryTopology,
    images: [],
  },
  {
    id: "homelab",
    translationKey: "projects.homeLab",
    repoUrl: "https://github.com/patrykj369/homelab",
    technologies: [
      "Proxmox VE",
      "Debian",
      "Bash",
      "systemd",
      "nftables",
      "SSH",
      "Restic",
      "MikroTik",
    ],
    topology: homeLabTopology,
    images: [
      {
        src: "/projects/homelab/platform-overview.svg",
        altKey: "projects.gallery.homeLabOverview",
        width: 800,
        height: 1020,
      },
      {
        src: "/projects/homelab/rack-front.svg",
        altKey: "projects.gallery.homeLabRackFront",
        width: 640,
        height: 950,
      },
      {
        src: "/projects/homelab/rack-rear.svg",
        altKey: "projects.gallery.homeLabRackRear",
        width: 640,
        height: 950,
      },
    ],
  },
];
