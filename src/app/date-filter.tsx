import { useState } from "react";
import type { DateRange } from "@/lib/usage";
import type { Review } from "./usage-chart-data";

export function DateFilter({
  view,
  onChange,
}: {
  view: Review;
  onChange: (range?: DateRange) => void;
}) {
  const period = `${view.start}/${view.end}`;
  const applied = {
    period,
    from: view.start < view.first ? view.first : view.start,
    to: view.end,
  };
  const [dates, setDates] = useState(applied);
  if (dates.period !== period) setDates(applied);
  const reversed =
    dates.from !== "" && dates.to !== "" && dates.from > dates.to;
  return (
    <form
      className="date-filter"
      aria-label="Reporting period"
      onReset={() => {
        setDates(applied);
        onChange();
      }}
      onSubmit={(event) => {
        event.preventDefault();
        onChange({ from: dates.from, to: dates.to });
      }}
    >
      <label>
        From
        <input
          type="date"
          name="from"
          required
          min={view.first}
          max={view.last}
          value={dates.from}
          onChange={(event) => setDates({ ...dates, from: event.target.value })}
        />
      </label>
      <label>
        To
        <input
          type="date"
          name="to"
          aria-invalid={reversed || undefined}
          aria-describedby={reversed ? "date-range-error" : undefined}
          required
          min={dates.from || view.first}
          max={view.last}
          value={dates.to}
          onChange={(event) => setDates({ ...dates, to: event.target.value })}
        />
      </label>
      <button type="submit">Apply dates</button>
      <button type="reset">Latest week</button>
      {reversed && (
        <p className="coverage" role="alert" id="date-range-error">
          Choose an end date on or after the start date.
        </p>
      )}
    </form>
  );
}
