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
  const value = (await searchParams).service;
  const service =
    (Array.isArray(value) ? value[0] : value)?.trim().toLowerCase() ?? "";
  if (service && !serviceNames.includes(service)) {
    return (
      <main className="state">
        <h1>Unknown service</h1>
        <Link href="/">View all services</Link>
      </main>
    );
  }
  return <Dashboard initial={getReview(service)} />;
}
