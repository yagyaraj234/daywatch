import { dataset } from "@/lib/dataset";
import { Dashboard } from "./dashboard";

export default function Home() {
  return (
    <Dashboard
      rows={dataset.rows}
      duplicates={dataset.duplicates}
      conflicts={dataset.conflicts.length}
    />
  );
}
