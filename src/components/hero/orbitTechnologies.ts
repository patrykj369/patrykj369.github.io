import { Workflow } from "lucide-react";
import type { ComponentType } from "react";
import { BashIcon, DockerIcon, PowerShellIcon } from "../icons/TechnologyIcons";

export type TechnologyItem = { name: string } & (
  | { icon: ComponentType<{ className?: string }>; asset?: undefined }
  /** File name in public/images/technologies, without the extension. */
  | { asset: string; icon?: undefined }
);

/** Three orbits, from the innermost one. */
export const orbitTechnologies: TechnologyItem[][] = [
  [
    { name: "Microsoft Azure", asset: "azure" },
    { name: "Docker", icon: DockerIcon },
    { name: "CI/CD", icon: Workflow },
  ],
  [
    { name: "Terraform", asset: "terraform" },
    { name: "Ansible", asset: "ansible" },
    { name: "PowerShell", icon: PowerShellIcon },
  ],
  [
    { name: "Bash", icon: BashIcon },
    { name: "Grafana", asset: "grafana" },
    { name: "Prometheus", asset: "prometheus" },
    { name: "Git", asset: "git" },
  ],
];
