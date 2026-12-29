import { projects } from "./projects";

/** What the aeroplane drops at the start and at the end of the page. */
const everyday = [
  "Microsoft Azure",
  "Terraform",
  "Kubernetes",
  "Docker",
  "GitHub Actions",
  "Azure DevOps",
  "Ansible",
  "Linux",
  "Windows Server",
  "PowerShell",
  "Grafana",
  "Prometheus",
  "Bash",
  "GitLab CI/CD",
  "PostgreSQL",
];

/** Over a project it drops the technologies of that project. */
export const cargoOf = (slug: string | null): readonly string[] =>
  projects.find((project) => project.slug === slug)?.technologies ?? everyday;
