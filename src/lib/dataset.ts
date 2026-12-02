import "server-only";
import input from "../../data/service-usage.json";
import { type DateRange, normalize, report } from "./usage";

const dataset = normalize(input);
export const serviceNames = [
  ...new Set(dataset.rows.map((r) => r.service)),
].sort();
const datasetQuality = {
  duplicates: dataset.duplicates,
  conflicts: dataset.conflicts,
};

export function getReview(service: string, range?: DateRange) {
  return {
    service,
    serviceNames,
    review: report(dataset.rows, service, range),
    datasetQuality: {
      duplicates: dataset.duplicates,
      conflicts: dataset.conflicts.length,
    },
  };
}

export type ReviewResponse = ReturnType<typeof getReview>;
export type Review = NonNullable<ReviewResponse["review"]>;

const newestFirst = dataset.rows.toSorted(
  (a, b) =>
    b.date.localeCompare(a.date) ||
    a.service.localeCompare(b.service) ||
    a.region.localeCompare(b.region),
);

export function getUsage(
  service: string,
  q: string,
  page: number,
  pageSize: number | null,
) {
  const rows = (pageSize === null ? dataset.rows : newestFirst).filter(
    (row) =>
      (!service || row.service === service) &&
      (!q ||
        [row.service, row.region.toLowerCase(), row.date].some((text) =>
          text.includes(q),
        )),
  );
  const total = rows.length;
  const offset = pageSize === null ? 0 : (page - 1) * pageSize;
  return {
    rows: pageSize === null ? rows : rows.slice(offset, offset + pageSize),
    pagination: {
      page,
      pageSize,
      total,
      totalPages: pageSize ? Math.ceil(total / pageSize) : Number(total > 0),
    },
    datasetQuality,
  };
}

export type UsageResponse = ReturnType<typeof getUsage>;
