interface TechnologyIconProps {
  className?: string;
}

export const AssetIcon = ({
  file,
  className,
}: TechnologyIconProps & { file: string }) => (
  <img
    src={`/images/technologies/${file}.svg`}
    alt=""
    width={16}
    height={16}
    className={className}
    decoding="async"
  />
);

export function DockerIcon({ className }: TechnologyIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M5 11h3v3H5zm4 0h3v3H9zm4 0h3v3h-3zM9 7h3v3H9zm4 0h3v3h-3z"
        fill="currentColor"
      />
      <path
        d="M19 12.5c.5 2.8-1.3 5.5-4.1 6.2A9.9 9.9 0 0 1 12.4 19H7.5A4.5 4.5 0 0 1 3 14.5V14h14.3c.5-.9 1.3-1.4 1.7-1.5Z"
        fill="currentColor"
        opacity="0.82"
      />
    </svg>
  );
}

export function PowerShellIcon({ className }: TechnologyIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M5.5 6 12 12l-6.5 6"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M13 18h5.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function BashIcon({ className }: TechnologyIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="3"
        y="5"
        width="18"
        height="14"
        rx="3"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <path
        d="m8 10 3 2-3 2"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M13.5 15H17"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}
