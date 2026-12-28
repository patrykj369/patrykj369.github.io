import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { Container } from "../components/common/Container";
import { HeroTechnologyOrbit } from "../components/hero/HeroTechnologyOrbit";
import { HeroActions } from "../components/hero/HeroActions";
import { InfrastructureCanvas } from "../components/scene/InfrastructureCanvas";
import { SocialLinks } from "../components/ui/SocialLinks";

interface HeroSectionProps {
  /** True once the intro is gone and the scene may start building. */
  ready: boolean;
}

export const HeroSection = ({ ready }: HeroSectionProps) => {
  const { t } = useTranslation();
  const anchorRef = useRef<HTMLDivElement | null>(null);

  return (
    <section id="home" className="hero" data-ready={ready}>
      <InfrastructureCanvas
        anchorRef={anchorRef}
        active={ready}
        plaza={7}
        className="hero__field"
      />
      <Container className="relative grid gap-6 lg:grid-cols-[1.08fr_0.92fr] lg:items-center lg:gap-10">
        <div className="hero__copy">
          <p className="text-lg text-[var(--color-text-muted)]">
            {t("hero.hello")}
          </p>
          <h1 className="display mt-2 text-[clamp(2.6rem,6.4vw,5.6rem)] text-[var(--color-text)]">
            {t("hero.name")}
          </h1>
          <p className="mt-6 max-w-xl text-balance text-xl text-[var(--color-text)] md:text-2xl">
            {t("hero.headline")}
          </p>
          <p className="mt-4 max-w-xl text-pretty text-[var(--color-text-muted)]">
            {t("hero.description")}
          </p>
          <div className="mt-8">
            <HeroActions />
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
            <SocialLinks />
            <p className="text-sm text-[var(--color-text-muted)]">
              {t("hero.location")}
            </p>
          </div>
        </div>
        <HeroTechnologyOrbit anchorRef={anchorRef} />
      </Container>
    </section>
  );
};
