import { Workflow } from "lucide-react";
import type { ComponentType } from "react";
import type { IsoPoint } from "../../lib/iso";
import { BashIcon, DockerIcon, PowerShellIcon } from "../icons/TechnologyIcons";

export type TechnologyItem = { name: string } & (
  | { icon: ComponentType<{ className?: string }>; asset?: undefined }
  /** File name in public/images/technologies, without the extension. */
  | { asset: string; icon?: undefined }
);

export type StationId =
  "code" | "build" | "infrastructure" | "cloud" | "observability";

export interface PipelineStation {
  /** Also the key under hero.stations with the visible name. */
  id: StationId;
  /** Height of the model, used to place a label above it. */
  height: number;
  technologies: TechnologyItem[];
}

/** Stations in the order in which a change travels to production. */
export const stations: PipelineStation[] = [
  {
    id: "code",
    height: 48,
    technologies: [
      { name: "Git", asset: "git" },
      { name: "PowerShell", icon: PowerShellIcon },
      { name: "Bash", icon: BashIcon },
    ],
  },
  {
    id: "build",
    height: 66,
    technologies: [
      { name: "CI/CD", icon: Workflow },
      { name: "Docker", icon: DockerIcon },
    ],
  },
  {
    id: "infrastructure",
    height: 52,
    technologies: [
      { name: "Terraform", asset: "terraform" },
      { name: "Ansible", asset: "ansible" },
    ],
  },
  {
    id: "cloud",
    height: 138,
    technologies: [{ name: "Microsoft Azure", asset: "azure" }],
  },
  {
    id: "observability",
    height: 70,
    technologies: [
      { name: "Grafana", asset: "grafana" },
      { name: "Prometheus", asset: "prometheus" },
    ],
  },
];

export interface PipelineLayout {
  viewBox: { x: number; y: number; width: number; height: number };
  /** Diameter of the portrait in viewBox units. */
  portrait: number;
  /** Size of the station models. */
  scale: number;
  /**
   * Portrait followed by every station. Neighbours share one coordinate and
   * all values are multiples of four, so the route follows the streets of the
   * block field drawn behind it.
   */
  points: IsoPoint[];
}

export const wideLayout: PipelineLayout = {
  viewBox: { x: -740, y: -290, width: 1480, height: 490 },
  portrait: 224,
  scale: 1,
  points: [
    { x: -12, y: 8 },
    { x: -4, y: 8 },
    { x: -4, y: 0 },
    { x: 4, y: 0 },
    { x: 4, y: -8 },
    { x: 12, y: -8 },
  ],
};

export const tallLayout: PipelineLayout = {
  viewBox: { x: -190, y: -425, width: 380, height: 855 },
  portrait: 176,
  scale: 0.74,
  points: [
    { x: -8, y: -8 },
    { x: -4, y: -8 },
    { x: -4, y: 0 },
    { x: 4, y: 0 },
    { x: 4, y: 8 },
    { x: 12, y: 8 },
  ],
};
