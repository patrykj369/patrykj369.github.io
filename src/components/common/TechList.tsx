import clsx from "clsx";

interface TechListProps {
  items: string[];
  className?: string;
}

export const TechList = ({ items, className }: TechListProps) => (
  <ul className={clsx("flex flex-wrap gap-1.5", className)}>
    {items.map((item) => (
      <li
        key={item}
        className="rounded-md bg-[rgba(133,176,230,0.1)] px-2 py-1 text-[0.8125rem] leading-5 text-[#c2d1e4]"
      >
        {item}
      </li>
    ))}
  </ul>
);
