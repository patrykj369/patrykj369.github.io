import { getInteractiveCardClasses } from "../common/interactiveCardStyles";
import { TechList } from "../common/TechList";

const noWrapPhrases = ["CZĘŚĆ ETATU", "PART TIME", "DevOps Engineer"];

const renderWithNoWrapPhrases = (text: string) => {
  const pattern = new RegExp(`(${noWrapPhrases.join("|")})`, "gi");
  const chunks = text.split(pattern);

  return chunks.map((chunk, index) => {
    const shouldNoWrap = noWrapPhrases.some(
      (phrase) => phrase.toLowerCase() === chunk.toLowerCase(),
    );

    return shouldNoWrap ? (
      <span key={`${chunk}-${index}`} className="whitespace-nowrap">
        {chunk}
      </span>
    ) : (
      <span key={`${chunk}-${index}`}>{chunk}</span>
    );
  });
};

interface TimelineItemProps {
  heading: string;
  company: string;
  period: string;
  description: string;
  tags: string[];
}

export const TimelineItem = ({
  heading,
  company,
  period,
  description,
  tags,
}: TimelineItemProps) => {
  return (
    <article
      className={getInteractiveCardClasses("flex h-full flex-col p-6 md:p-8")}
    >
      <div className="flex flex-col gap-4 md:flex-row md:justify-between md:gap-10">
        <div className="md:w-[20rem] md:shrink-0">
          <h3 className="display text-xl leading-tight text-[var(--color-text)] md:text-2xl">
            {renderWithNoWrapPhrases(heading)}
          </h3>
          <p className="mt-2 text-[var(--color-cyan)]">{company}</p>
          <p className="mt-1 text-sm text-[var(--color-text-muted)]">
            {renderWithNoWrapPhrases(period)}
          </p>
        </div>
        <div className="md:flex-1">
          <p className="text-pretty text-[var(--color-text-muted)]">
            {description}
          </p>
          <TechList items={tags} className="mt-5" />
        </div>
      </div>
    </article>
  );
};
