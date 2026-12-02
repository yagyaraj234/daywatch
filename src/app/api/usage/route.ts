import { getUsage } from "@/lib/dataset";
import { validateQuery } from "../query";

function positiveInteger(value: string) {
  const number = Number(value);
  return /^[1-9]\d*$/.test(value) && Number.isSafeInteger(number) ? number : 0;
}

export function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const invalid = validateQuery(params, ["service", "q", "page", "pageSize"]);
  if (invalid) return invalid;

  const q = (params.get("q") ?? "").trim().toLowerCase();
  if (q.length > 120)
    return Response.json(
      { error: "Search is limited to 120 characters" },
      { status: 400 },
    );
  const page = positiveInteger(params.get("page") ?? "1");
  const paged = params.has("page") || params.has("pageSize");
  const pageSize = paged
    ? positiveInteger(params.get("pageSize") ?? "25")
    : null;
  if (!page || pageSize === 0 || (pageSize !== null && pageSize > 100)) {
    return Response.json(
      { error: "Use a positive page and a pageSize from 1 to 100" },
      { status: 400 },
    );
  }
  return Response.json(
    getUsage(
      params.get("service")?.trim().toLowerCase() ?? "",
      q,
      page,
      pageSize,
    ),
  );
}
