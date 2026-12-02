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

## Implementation and verification

[The data module](src/lib/usage.ts) groups readings, calculates weighted rates, and compares the selected period with the preceding period. The [dashboard](src/app/dashboard.tsx) receives the cleaned snapshot from its server page and filters it locally. The [API](src/app/api/usage/route.ts) serves the same readings at `GET /api/usage`. Add `?service=search` to filter. Unknown service names return HTTP 404. Quality metadata always describes the entire dataset.

```sh
bun test
bun run lint
bun run build
```

For the keyboard and filter regression tests, install the test browser once with `bun x playwright install --only-shell chromium`, then run `bun run test:e2e`. The suite starts its own production server.

The data tests cover duplicate/conflicting readings in either input order, weighted rates, service filtering, inclusive date ranges, invalid dates, incomplete periods, zero traffic, finding rankings, daily coverage, and error shares. To spot-check the UI, select **Review service** under the search finding. The headline counts should match the search row. Choose **All services** to restore the fleet view.

## One change with more time

I’d agree on a minimum error impact with the operations lead before ranking services. A low-volume service can have the largest percentage-point increase while another service affects many more requests.
