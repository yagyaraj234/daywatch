import { Suspense } from "react";
import { serviceNames } from "@/lib/dataset";
import { Records } from "./records";

export const metadata = {
  title: "Usage records · Daywatch",
  description: "Search daily usage readings by service, region, or date.",
};

export default function RecordsPage() {
  return (
    <Suspense
      fallback={
        <main className="state">
          <p>Loading usage records…</p>
        </main>
      }
    >
      <Records names={serviceNames} />
    </Suspense>
  );
}
