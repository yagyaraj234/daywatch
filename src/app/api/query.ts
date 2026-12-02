import { serviceNames } from "@/lib/dataset";

export function validateQuery(params: URLSearchParams, allowed: string[]) {
  for (const key of params.keys()) {
    if (!allowed.includes(key) || params.getAll(key).length !== 1) {
      return Response.json(
        { error: "Unsupported or repeated query parameter" },
        { status: 400 },
      );
    }
  }
  const service = params.get("service")?.trim().toLowerCase();
  if (service && !serviceNames.includes(service)) {
    return Response.json({ error: "Unknown service" }, { status: 404 });
  }
}
