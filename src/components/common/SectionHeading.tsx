interface SectionHeadingProps {
  title: string;
  subtitle: string;
}

export const SectionHeading = ({ title, subtitle }: SectionHeadingProps) => {
  return (
    <div className="mb-10 md:mb-14">
      <h2 className="display text-[clamp(2.1rem,4.6vw,3.75rem)] text-[var(--color-text)]">
        {title}
      </h2>
      <p className="mt-5 max-w-3xl text-pretty text-base text-[var(--color-text-muted)] md:text-lg">
        {subtitle}
      </p>
    </div>
  );
};
