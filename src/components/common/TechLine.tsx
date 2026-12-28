interface TechLineProps {
  items: string[];
  label?: string;
}

export const TechLine = ({ items, label }: TechLineProps) => (
  <ul className="tech-line" aria-label={label}>
    {items.map((item) => (
      <li key={item}>{item}</li>
    ))}
  </ul>
);
