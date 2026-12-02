import { connection } from "next/server";
import { Suspense } from "react";
import { dataset } from "@/lib/dataset";
import { Dashboard } from "./dashboard";

export default function Home() {
  return (
    <Suspense
      fallback={
        <main className="state">
          <p>Loading morning review…</p>
        </main>
      }
    >
      <MorningReview />
    </Suspense>
  );
}

async function MorningReview() {
  await connection();
  return (
    <Dashboard
      rows={dataset.rows}
      duplicates={dataset.duplicates}
      conflicts={dataset.conflicts.length}
    />
  );
}
