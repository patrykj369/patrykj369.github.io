import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { Container } from "../components/common/Container";
import { HeroActions } from "../components/hero/HeroActions";
import { HeroPipeline } from "../components/hero/HeroPipeline";
import { tallLayout, wideLayout } from "../components/hero/pipeline";
import { InfrastructureCanvas } from "../components/scene/InfrastructureCanvas";
import { SocialLinks } from "../components/ui/SocialLinks";
import { useMediaQuery } from "../hooks/useMediaQuery";

interface HeroSectionProps {
  /** True once the intro is gone and the scene may start building. */
  ready: boolean;
}

export const HeroSection = ({ ready }: HeroSectionProps) => {
  const { t } = useTranslation();
  const anchorRef = useRef<HTMLDivElement | null>(null);
  const isWide = useMediaQuery("(min-width: 900px)");
  const layout = isWide ? wideLayout : tallLayout;

  return (
    <section id="home" className="hero" data-ready={ready}>
      <InfrastructureCanvas
        anchorRef={anchorRef}
        active={ready}
        clearings={layout.points}
        hiddenTop={0.3}
        className="hero__field"
      />
      <Container className="hero__copy">
        <h1 className="hero__title">
          <span className="hero__hello">{t("hero.hello")}</span>{" "}
          <span className="display hero__name">{t("hero.name")}</span>
        </h1>
        <div className="hero__intro">
          <p className="text-balance text-xl leading-snug text-[var(--color-text)] md:text-2xl md:leading-snug">
            {t("hero.headline")}
          </p>
          <p className="text-pretty text-[var(--color-text-muted)]">
            {t("hero.description")}
          </p>
        </div>
        <div className="hero__actions">
          <HeroActions />
          <SocialLinks />
          <p className="text-sm text-[var(--color-text-muted)]">
            {t("hero.location")}
          </p>
        </div>
      </Container>
      <HeroPipeline layout={layout} anchorRef={anchorRef} ready={ready} />
    </section>
  );
};
