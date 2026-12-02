import type { ReactNode } from "react";

const paths = {
  overview: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  trend: "M3 19V5 M3 19h18 M6 14l4-4 4 2 6-7",
  services: "M4 4h16v6H4z M4 14h16v6H4z M7 7h1 M7 17h1",
  quality: "M12 3l8 3v5c0 5-4 8-8 10-4-2-8-5-8-10V6z M8.5 11.5l2.5 2.5 4.5-5",
  api: "M8 7l-5 5 5 5 M16 7l5 5-5 5 M14 4l-4 16",
  requests: "M3 8h16 M15 4l4 4-4 4 M21 16H5 M9 12l-4 4 4 4",
  errors: "M12 3l10 17H2z M12 9v5 M12 17v.1",
  rate: "M5 19L19 5 M6.5 4a2.5 2.5 0 1 0 .01 0z M17.5 15a2.5 2.5 0 1 0 .01 0z",
} as const;

export function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg
      aria-hidden="true"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}

const sections = [
  ["overview", "Overview"],
  ["trend", "Charts"],
  ["services", "Services"],
  ["quality", "Data quality"],
] as const;

export function Workspace({
  children,
  inert,
}: {
  children: ReactNode;
  inert: boolean;
}) {
  return (
    <div className="workspace" inert={inert}>
      <a href="#overview" className="skip">
        Skip to review
      </a>
      <header className="rail">
        <div className="brand">
          <span className="mark" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          Daywatch
        </div>
        <nav aria-label="Review sections">
          {sections.map(([id, label]) => (
            <a href={`#${id}`} key={id}>
              <Icon name={id} />
              {label}
            </a>
          ))}
        </nav>
        <a className="api" href="/api/usage">
          <Icon name="api" />
          Usage API <span aria-hidden="true">↗</span>
        </a>
      </header>
      <div className="sheet">
        <main>{children}</main>
      </div>
    </div>
  );
}

export function Metric({
  label,
  value,
  detail,
  icon,
}: {
  label: string;
  value: string;
  detail: string;
  icon: "requests" | "errors" | "rate";
}) {
  return (
    <article>
      <p>
        <Icon name={icon} />
        {label}
      </p>
      <strong>{value}</strong>
      <small>{detail}</small>
    </article>
  );
}
