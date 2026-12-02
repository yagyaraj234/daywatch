import type { report } from "@/lib/usage";
export type Review = NonNullable<ReturnType<typeof report>>;
const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});
export const dateLabel = (date: string) =>
  dateFormat.format(new Date(`${date}T00:00:00Z`));

export function pieSlices(view: Review, filtered: boolean) {
  return filtered
    ? view.daily
        .filter((day) => day.date >= view.start && day.reportingServices > 0)
        .map((day) => ({ label: dateLabel(day.date), errors: day.errors }))
    : view.services
        .map((service) => ({ label: service.name, errors: service.errors }))
        .sort((a, b) => b.errors - a.errors);
}
