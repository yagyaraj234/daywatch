# Daywatch

A morning reliability review for an operations lead. Open the page to see which service’s error rate rose most, inspect its daily readings, and compare it with the other services.

## Run locally

From the repository root, with Bun 1.3.6 and Node.js 22.12+ installed, run:

```sh
bun run demo
```

This installs locked dependencies and starts Next.js. Open [localhost:3000](http://localhost:3000), or the port printed by the server. No account, API key, or database setup is needed.

## What the numbers mean

The supplied snapshot covers October 1–30, 2026. By default, the three headline numbers cover October 24–30, the latest seven calendar days in the file. Line and bar charts show the daily error rate across all 30 days. The pie shows each service’s share of the latest week’s errors. Filtering to one service shows the share by day. Select **View data** for exact figures. Selecting a service updates the metrics, chart, finding, and table together. The selection stays in the URL for refresh, sharing, and browser history.

- **Total requests** measures traffic exposed to service failures.
- **Failed requests** counts reported errors, giving the absolute impact.
- **Error rate** divides total errors by total requests. A quiet day and a high-traffic day contribute in proportion to their traffic.

Choose **From** and **To**, then **Apply dates** to use an inclusive date range for the metrics, charts, finding, and service breakdown. The finding compares each service with the immediately preceding period of equal length. A service needs an observation on every day and nonzero total traffic in both periods. **Latest week** restores the default report. Applied dates and the selected service can be shared in the URL.

Type part of a service name in **Search services** to narrow the breakdown table. Select a matching row’s service name to open its metrics, charts, and finding for the same dates.

In the default report, search leads with 42,156 errors in 1,564,182 requests, up from 0.84% on October 17–23 to 2.70% on October 24–30 (+1.85 percentage points, calculated before rounding). An increase flags a place to investigate. The data provides no direct evidence of its cause.

## Data handling

The original [JSON file](data/service-usage.json) is included unchanged. Each reading represents a date, service and region. After cleanup, 238 of 241 rows contribute to the dashboard.

| Observation | Treatment |
| --- | --- |
| Two identical payments-api readings on Oct 12 | Count one. |
| On Oct 19, Payments-API and payments-api refer to the same normalized key but have different readings | Trim and lowercase service names, group by date/service/region, and exclude both conflicting readings. Neither has evidence of precedence. The API exposes both under datasetQuality.conflicts. |
| Web-gateway has no Oct 19 reading | Leave the gap visible in the service chart. The chart and daily table mark Oct 19 as partial, with six of eight services reporting. Fleet totals use those readings. Both web-gateway and payments-api lack a complete comparison week. |
| Two missing p95 latency values and one negative cost | Preserve source values. The chosen reliability metrics use request and error counts only. A negative charge could be a credit. |

The [design system](DESIGN.md) documents the workspace layout, global CSS tokens, and custom dashboard components.

## API

The server normalizes the supplied JSON once. The morning review uses the same report function as the public review endpoint for its first render. Changing the service or date range fetches a new report. The browser formats values and switches charts locally.

| Request | Response |
| --- | --- |
| `GET /api/review` | Fleet totals, reporting and comparison dates, ranked services, finding, daily coverage and failure shares for the reporting period. Rates and shares are percentages. `changePp` is a percentage-point difference. Missing comparisons are `null`. |
| `GET /api/review?service=search` | The same report for one service. The calendar stays anchored to the fleet's last reading. |
| `GET /api/review?from=2026-10-15&to=2026-10-15` | Compares October 15 with October 14. Both dates are inclusive and can be combined with `service`. Incomplete, invalid or out-of-snapshot ranges return the latest week with `review.custom` set to `false`. |
| `GET /api/usage?service=search&q=southeast&page=2&pageSize=10` | Clean readings matching both filters. The response includes `rows`, `pagination` (page, pageSize, total and totalPages), and dataset-wide quality details. |
| `GET /api/usage` | The full cleaned export in source order. Existing callers can still filter this export with `service`. |

Usage records at `/records` fetch 25 rows per page. Search matches a case-insensitive substring in the service, region or ISO date. An exact service filter can be combined with search. The server filters first, then orders paginated results by newest date, service and region. Searching or changing services returns to page one. Search, service and page are shareable in the URL.

Supply either pagination parameter to enable paging. Pages start at 1 and the page size defaults to 25, with a maximum of 100. Searches with no matches and pages beyond the last return HTTP 200 with empty rows. Unknown services return 404. Invalid pagination, unsupported or repeated parameters, and searches longer than 120 characters return 400 with an `error` message.

## Verification

```sh
bun test
bun run lint
bun run build
```

For the HTTP and browser tests, install the test browser once with `bun x playwright install --only-shell chromium`, then run `bun run test:e2e`. The suite starts its own production server.

The data tests cover duplicate/conflicting readings in either input order, weighted rates, service filtering, inclusive date ranges, invalid dates, incomplete periods, zero traffic, finding rankings, daily coverage, and error shares. To spot-check the UI, select **Review service** under the search finding. The headline counts should match the search row. Choose **All services** to restore the fleet view.

## One change with more time

I’d agree on a minimum error impact with the operations lead before ranking services. A low-volume service can have the largest percentage-point increase while another service affects many more requests.
