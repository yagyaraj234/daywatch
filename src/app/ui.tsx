import Link from "next/link";
import type { ReactNode } from "react";

const paths = {
  trend: "M3 19V5 M3 19h18 M6 14l4-4 4 2 6-7",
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

export function Workspace({
  children,
  inert,
  page,
  service,
}: {
  children: ReactNode;
  inert: boolean;
  page: "review" | "records";
  service: string;
}) {
  const query = service ? `?service=${encodeURIComponent(service)}` : "";
  return (
    <div className="workspace" inert={inert}>
      <a href="#content" className="skip">
        Skip to content
      </a>
      <header className="topbar">
        <div className="brand">
          <span className="mark" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          Daywatch
        </div>
        <nav aria-label="Main">
          <Link
            href={`/${query}`}
            aria-current={page === "review" ? "page" : undefined}
          >
            Morning review
          </Link>
          <Link
            href={`/records${query}`}
            aria-current={page === "records" ? "page" : undefined}
          >
            Usage records
          </Link>
        </nav>
        <a className="api" href={`/api/usage${query}`}>
          <Icon name="api" />
          Usage API <span aria-hidden="true">↗</span>
        </a>
      </header>
      <div className="sheet">
        <main id="content" tabIndex={-1}>
          {children}
        </main>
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
