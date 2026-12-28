import { useEffect, useState } from "react";

const RUNS_URL =
  "https://api.github.com/repos/patrykj369/patrykj369.github.io/actions/workflows/deploy-prod.yml/runs?branch=main&status=success&per_page=1";

export interface DeploymentStage {
  id: "ci" | "build" | "deploy";
  seconds: number;
}

export interface Deployment {
  finishedAt: Date;
  seconds: number;
  commit: string;
  url: string;
  stages: DeploymentStage[];
}

interface Run {
  id: number;
  head_sha: string;
  html_url: string;
  run_started_at: string;
  updated_at: string;
}

interface Job {
  name: string;
  started_at: string;
  completed_at: string;
}

const stageNames: [DeploymentStage["id"], RegExp][] = [
  ["ci", /Quality checks$/],
  ["build", /\/ Build$/],
  ["deploy", /\/ Deploy$/],
];

const secondsBetween = (from: string, to: string) =>
  Math.round((Date.parse(to) - Date.parse(from)) / 1000);

const load = async (signal: AbortSignal): Promise<Deployment | null> => {
  const get = async <T>(url: string): Promise<T> => {
    const response = await fetch(url, { signal });
    if (!response.ok) throw new Error(String(response.status));
    return response.json() as Promise<T>;
  };
  const { workflow_runs: runs } = await get<{ workflow_runs: Run[] }>(RUNS_URL);
  const run = runs[0];
  if (!run) return null;
  const { jobs } = await get<{ jobs: Job[] }>(
    `https://api.github.com/repos/patrykj369/patrykj369.github.io/actions/runs/${run.id}/jobs`,
  );

  return {
    finishedAt: new Date(run.updated_at),
    seconds: secondsBetween(run.run_started_at, run.updated_at),
    commit: run.head_sha.slice(0, 7),
    url: run.html_url,
    stages: stageNames.flatMap(([id, pattern]) => {
      const job = jobs.find(({ name }) => pattern.test(name));
      return job
        ? [{ id, seconds: secondsBetween(job.started_at, job.completed_at) }]
        : [];
    }),
  };
};

/**
 * Last successful deployment of this page, measured by GitHub Actions.
 * Stays null when GitHub does not answer, so nothing is ever made up.
 */
export const useDeployment = (): Deployment | null => {
  const [deployment, setDeployment] = useState<Deployment | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setDeployment(result);
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, []);

  return deployment;
};
