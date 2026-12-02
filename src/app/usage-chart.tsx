import {
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  LinearScale,
  LineController,
  LineElement,
  PieController,
  PointElement,
  Tooltip,
} from "chart.js";
import { useEffect, useRef, useState } from "react";
import { dateLabel, pieSlices, type Review } from "./usage-chart-data";

Chart.register(
  LineController,
  BarController,
  PieController,
  LineElement,
  PointElement,
  BarElement,
  ArcElement,
  CategoryScale,
  LinearScale,
  Tooltip,
);

type Mode = "Line" | "Bar" | "Pie";
const modes: Mode[] = ["Line", "Bar", "Pie"];
const count = new Intl.NumberFormat("en-US");
function partialLabel(observed: number, expected: number) {
  return `Partial · ${observed}/${expected} ${expected === 1 ? "service" : "services"}`;
}

function dailyChart(
  canvas: HTMLCanvasElement,
  mode: "Bar" | "Line",
  view: Review,
) {
  const style = getComputedStyle(canvas);
  const color = (name: string) => style.getPropertyValue(name).trim();
  const isPartial = (i: number) =>
    view.daily[i].reportingServices < view.services.length;
  const recentColor = color("--accent");
  const colors = view.daily.map((day, i) =>
    isPartial(i)
      ? color("--warning")
      : day.date >= view.start
        ? recentColor
        : color("--chart-base"),
  );
  return new Chart(canvas, {
    type: mode === "Line" ? "line" : "bar",
    data: {
      labels: view.daily.map((d) => dateLabel(d.date)),
      datasets: [
        {
          label: "Error rate",
          data: view.daily.map((d) => d.rate),
          backgroundColor: colors,
          borderColor: recentColor,
          borderWidth: mode === "Line" ? 2 : 0,
          pointRadius: view.daily.map((_, i) => (isPartial(i) ? 5 : 3)),
          pointBackgroundColor: colors,
          pointBorderWidth: 0,
          pointStyle: view.daily.map((_, i) =>
            isPartial(i) ? "triangle" : "circle",
          ),
          segment: { borderColor: (segment) => colors[segment.p1DataIndex] },
          spanGaps: false,
          borderRadius: 3,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      interaction: { mode: "index", intersect: false },
      scales: {
        y: {
          beginAtZero: true,
          ticks: { maxTicksLimit: 5, callback: (value) => `${value}%` },
          grid: { color: color("--line") },
          border: { display: false },
        },
        x: {
          ticks: { maxTicksLimit: 6, maxRotation: 0 },
          grid: { display: false },
        },
      },
      plugins: {
        tooltip: {
          callbacks: {
            label: (item) => `Error rate: ${Number(item.parsed.y).toFixed(2)}%`,
            afterLabel: (item) =>
              isPartial(item.dataIndex)
                ? partialLabel(
                    view.daily[item.dataIndex].reportingServices,
                    view.services.length,
                  )
                : "",
          },
        },
      },
    },
  });
}

function pieChart(
  canvas: HTMLCanvasElement,
  parts: ReturnType<typeof pieSlices>,
  total: number,
) {
  const palette = getComputedStyle(canvas);
  return new Chart(canvas, {
    type: "pie",
    data: {
      labels: parts.map((s) => s.label),
      datasets: [
        {
          data: parts.map((s) => s.errors),
          backgroundColor: parts.map((_, i) =>
            palette.getPropertyValue(`--slice-${i % 8}`).trim(),
          ),
          borderWidth: 2,
          borderColor: palette.getPropertyValue("--surface").trim(),
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      plugins: {
        tooltip: {
          callbacks: {
            label: (item) =>
              `${count.format(Number(item.raw))} errors · ${((100 * Number(item.raw)) / total).toFixed(1)}%`,
          },
        },
      },
    },
  });
}

export function UsageChart({
  view,
  filtered,
}: {
  view: Review;
  filtered: boolean;
}) {
  const [mode, setMode] = useState<Mode>("Line");
  const [showValues, setShowValues] = useState(false);
  const ref = useRef<HTMLCanvasElement>(null);
  const pie = mode === "Pie";
  const slices = pieSlices(view, filtered);
  const partialDays = view.daily.filter(
    (d) =>
      d.reportingServices < view.services.length &&
      (!pie || d.date >= view.start),
  );
  const title = pie
    ? filtered
      ? "Errors by day"
      : "Errors by service"
    : "Daily error rate";
  const share = (n: number) =>
    view.current.errors
      ? `${((100 * n) / view.current.errors).toFixed(1)}%`
      : "—";

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || showValues) return;
    const chart =
      mode === "Pie"
        ? pieChart(canvas, slices, view.current.errors)
        : dailyChart(canvas, mode, view);
    return () => chart.destroy();
  }, [view, slices, mode, showValues]);

  return (
    <section id="trend" className="panel trend">
      <div className="chart-header">
        <div>
          <h2>{title}</h2>
          <p className="muted">
            {dateLabel(pie ? view.start : view.daily[0].date)} –{" "}
            {dateLabel(view.end)}
          </p>
        </div>
        <fieldset className="chart-modes" aria-label="Chart view">
          {modes.map((m) => (
            <button
              type="button"
              key={m}
              aria-pressed={m === mode}
              onClick={() => {
                setMode(m);
                setShowValues(false);
              }}
            >
              {m}
            </button>
          ))}
        </fieldset>
      </div>
      <div className="chart-stage">
        {showValues ? (
          <section
            className="chart-table"
            aria-label={`${title} values`}
            // biome-ignore lint/a11y/noNoninteractiveTabindex: Exact values scroll independently by keyboard.
            tabIndex={0}
          >
            <table>
              <thead>
                <tr>
                  {(pie
                    ? [filtered ? "Date" : "Service", "Errors", "Share"]
                    : ["Date", "Requests", "Error rate"]
                  ).map((h) => (
                    <th key={h}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {pie
                  ? slices.map((s) => (
                      <tr key={s.label}>
                        <td>{s.label}</td>
                        <td>{count.format(s.errors)}</td>
                        <td>{share(s.errors)}</td>
                      </tr>
                    ))
                  : view.daily.map((d) => (
                      <tr key={d.date}>
                        <td>
                          {dateLabel(d.date)}
                          {d.reportingServices < view.services.length && (
                            <small className="coverage">
                              {partialLabel(
                                d.reportingServices,
                                view.services.length,
                              )}
                            </small>
                          )}
                        </td>
                        <td>
                          {d.reportingServices ? count.format(d.requests) : "—"}
                        </td>
                        <td>
                          {d.rate === null ? "—" : `${d.rate.toFixed(2)}%`}
                        </td>
                      </tr>
                    ))}
              </tbody>
            </table>
          </section>
        ) : pie && !view.current.errors ? (
          <p className="muted">
            {view.hasReadings
              ? "No recorded failures in the reporting period."
              : "No readings in the reporting period."}
          </p>
        ) : (
          <div className={pie ? "pie-layout" : "time-layout"}>
            <div className="canvas-frame">
              <canvas
                ref={ref}
                role="img"
                aria-label={`${title}. Use View data for exact values.`}
              />
            </div>
            {pie && (
              <ul className="pie-key" aria-label="Failure shares">
                {slices.map((s, i) => (
                  <li key={s.label}>
                    <i
                      aria-hidden="true"
                      style={{ backgroundColor: `var(--slice-${i % 8})` }}
                    />
                    <span>{s.label}</span>
                    <b>{share(s.errors)}</b>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
      <div className="chart-footer">
        <span className="muted">
          {pie ? (
            view.hasReadings ? (
              `${count.format(view.current.errors)} failures`
            ) : (
              "No readings"
            )
          ) : (
            <>
              <i className="recent-key" />{" "}
              {view.custom ? "Selected dates" : "Latest 7 days"}
            </>
          )}
        </span>
        <button
          type="button"
          aria-pressed={showValues}
          onClick={() => setShowValues(!showValues)}
        >
          {showValues ? "Show chart" : "View data"}
        </button>
      </div>
      <div className="coverage-notes">
        {partialDays.map((d) => (
          <p className="coverage" key={d.date}>
            {dateLabel(d.date)} ·{" "}
            {partialLabel(d.reportingServices, view.services.length)}
          </p>
        ))}
      </div>
    </section>
  );
}
