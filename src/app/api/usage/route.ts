import { dataset } from "@/lib/dataset";

export function GET(request: Request) {
  const service = new URL(request.url).searchParams
    .get("service")
    ?.trim()
    .toLowerCase();
  const rows = dataset.rows.filter(
    (row) => !service || row.service === service,
  );
  if (service && !rows.length)
    return Response.json({ error: "Unknown service" }, { status: 404 });
  return Response.json({
    rows,
    datasetQuality: {
      duplicates: dataset.duplicates,
      conflicts: dataset.conflicts,
    },
  });
}
