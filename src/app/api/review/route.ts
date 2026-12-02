import { getReview } from "@/lib/dataset";
import { validateQuery } from "../query";

export function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const invalid = validateQuery(params, ["service"]);
  if (invalid) return invalid;
  return Response.json(
    getReview(params.get("service")?.trim().toLowerCase() ?? ""),
  );
}
