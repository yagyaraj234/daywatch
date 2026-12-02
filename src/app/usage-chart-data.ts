const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});
export const dateLabel = (date: string) =>
  dateFormat.format(new Date(`${date}T00:00:00Z`));
