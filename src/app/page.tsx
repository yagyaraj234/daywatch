import Link from "next/link";
import { Suspense } from "react";
import { getReview, serviceNames } from "@/lib/dataset";
import { Dashboard } from "./dashboard";

export default function Home(props: PageProps<"/">) {
  return (
    <Suspense
      fallback={
        <main className="state">
          <p>Loading morning review…</p>
        </main>
      }
    >
      <MorningReview {...props} />
    </Suspense>
  );
}

async function MorningReview({ searchParams }: PageProps<"/">) {
  const params = await searchParams;
  const first = (value: string | string[] | undefined) =>
    (Array.isArray(value) ? value[0] : value) ?? "";
  const service = first(params.service).trim().toLowerCase();
  if (service && !serviceNames.includes(service)) {
    return (
      <main className="state">
        <h1>Unknown service</h1>
        <Link href="/">View all services</Link>
      </main>
    );
  }
  return (
    <Dashboard
      initial={getReview(service, {
        from: first(params.from),
        to: first(params.to),
      })}
    />
  );
}
