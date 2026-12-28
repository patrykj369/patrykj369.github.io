import { ArrowUpRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { Deployment } from "../../hooks/useDeployment";
import { ExternalLink } from "../common/ExternalLink";

interface DeploymentStatusProps {
  deployment: Deployment;
  /** Adds the duration of every stage, drawn to scale. */
  detailed?: boolean;
}

export const DeploymentStatus = ({
  deployment,
  detailed,
}: DeploymentStatusProps) => {
  const { t, i18n } = useTranslation();
  const duration = (seconds: number) =>
    seconds < 60
      ? t("deployment.seconds", { seconds })
      : t("deployment.minutes", {
          minutes: Math.floor(seconds / 60),
          seconds: seconds % 60,
        });
  const date = new Intl.DateTimeFormat(i18n.language, {
    dateStyle: "long",
    timeStyle: "short",
  }).format(deployment.finishedAt);

  return (
    <div className="deployment">
      <p>
        <span>{t("deployment.last", { date })}</span>
        <span>
          {t("deployment.duration", { duration: duration(deployment.seconds) })}
        </span>
        <ExternalLink
          href={deployment.url}
          className="text-link"
          aria-label={`${t("deployment.run")}: ${deployment.commit}`}
        >
          {deployment.commit}
          <ArrowUpRight size={15} aria-hidden="true" />
        </ExternalLink>
      </p>
      {detailed && deployment.stages.length > 0 ? (
        <ol className="deployment__stages" aria-label={t("deployment.stages")}>
          {deployment.stages.map(({ id, seconds }) => (
            <li key={id} style={{ flexGrow: seconds }}>
              <span>{t(`deployment.${id}`)}</span> {duration(seconds)}
            </li>
          ))}
        </ol>
      ) : null}
    </div>
  );
};
