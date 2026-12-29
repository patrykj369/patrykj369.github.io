import {
  aftoryTopology,
  guestbookTopology,
  homeLabTopology,
  networkLabTopology,
  portfolioTopology,
  type ProjectTopology,
} from "./topologies";
import type { Theme } from "../hooks/useTheme";
import type { Hour } from "../sky/palettes";

export type ProjectSlug =
  "guestbook" | "network" | "aftory" | "homelab" | "portfolio";

export type ProjectPoint =
  "goal" | "solution" | "result" | "stack" | "status" | "next";

export interface PortfolioProject {
  id: string;
  /** Anchor of the project. */
  slug: ProjectSlug;
  /** Light over the project in the light and in the dark theme. */
  hours: Record<Theme, Hour>;
  /** Short name for lists. */
  shortName: string;
  translationKey: string;
  /** Which parts of the story the project already has. */
  points: ProjectPoint[];
  repoUrl: string;
  technologies: string[];
  topology: ProjectTopology;
  images: {
    src: string;
    altKey: string;
    /** A description, for pictures that say more than their name. */
    captionKey?: string;
    width: number;
    height: number;
    /** The side of a wide picture that its thumbnail shows. */
    focus?: "left";
  }[];
}

export const projects: PortfolioProject[] = [
  {
    id: "azure-terraform-docker-guestbook",
    slug: "guestbook",
    hours: { light: "dawn", dark: "evening" },
    shortName: "Guestbook",
    translationKey: "projects.featured",
    points: ["goal", "solution"],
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
        width: 1808,
        height: 1027,
      },
      {
        src: "/projects/guestbook/github-actions-pipeline.webp",
        altKey: "projects.gallery.pipeline",
        width: 3418,
        height: 903,
        focus: "left",
      },
      {
        src: "/projects/guestbook/guestbook-application.webp",
        altKey: "projects.gallery.application",
        width: 1260,
        height: 909,
      },
      {
        src: "/projects/guestbook/terraform-guestbook-architecture.svg",
        altKey: "projects.gallery.terraform",
        width: 1433,
        height: 599,
      },
    ],
  },
  {
    id: "azure-network-infrastructure-lab",
    slug: "network",
    hours: { light: "noon", dark: "midnight" },
    shortName: "Network Lab",
    translationKey: "projects.networkLab",
    points: ["goal", "solution", "result"],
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
        focus: "left",
      },
    ],
  },
  {
    id: "aftory",
    slug: "aftory",
    hours: { light: "golden", dark: "moonlit" },
    shortName: "Aftory",
    translationKey: "projects.aftory",
    points: ["goal", "solution", "stack"],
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
    images: [
      {
        src: "/projects/aftory/customer-vulnerability.webp",
        altKey: "projects.gallery.aftoryVulnerability",
        captionKey: "projects.captions.aftoryVulnerability",
        width: 1920,
        height: 1080,
      },
      {
        src: "/projects/aftory/remediation-campaign.webp",
        altKey: "projects.gallery.aftoryCampaign",
        captionKey: "projects.captions.aftoryCampaign",
        width: 1920,
        height: 1080,
      },
      {
        src: "/projects/aftory/gap-planner.webp",
        altKey: "projects.gallery.aftoryPlanner",
        captionKey: "projects.captions.aftoryPlanner",
        width: 1920,
        height: 1080,
      },
      {
        src: "/projects/aftory/alarm-drill.webp",
        altKey: "projects.gallery.aftoryDrill",
        captionKey: "projects.captions.aftoryDrill",
        width: 1920,
        height: 1080,
      },
      {
        src: "/projects/aftory/scan-response.webp",
        altKey: "projects.gallery.aftoryScan",
        captionKey: "projects.captions.aftoryScan",
        width: 1920,
        height: 1080,
      },
    ],
  },
  {
    id: "homelab",
    slug: "homelab",
    hours: { light: "dusk", dark: "predawn" },
    shortName: "HomeLab",
    translationKey: "projects.homeLab",
    points: ["goal", "status", "next"],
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
  {
    id: "patrykj369.github.io",
    slug: "portfolio",
    hours: { light: "daybreak", dark: "twilight" },
    shortName: "Portfolio",
    translationKey: "projects.portfolio",
    points: ["goal", "solution", "result"],
    repoUrl: "https://github.com/patrykj369/patrykj369.github.io",
    technologies: [
      "GitHub Actions",
      "GitHub Pages",
      "OpenID Connect",
      "Dependabot",
      "Vitest",
      "ESLint",
      "Prettier",
      "React",
      "TypeScript",
      "Vite",
      "Tailwind CSS",
      "WebGL",
      "i18next",
    ],
    topology: portfolioTopology,
    images: [
      {
        src: "/projects/portfolio/pipeline.svg",
        altKey: "projects.gallery.portfolioPipeline",
        width: 1200,
        height: 900,
      },
      {
        src: "/projects/portfolio/github-actions-run.webp",
        altKey: "projects.gallery.portfolioRun",
        width: 1336,
        height: 372,
        focus: "left",
      },
    ],
  },
];
