"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { UsageResponse } from "@/lib/dataset";
import { ServiceFilter } from "../service-filter";
import { Workspace } from "../ui";
import { updateQuery, useApi } from "../use-api";

const number = new Intl.NumberFormat("en-US");
const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

export function Records({ names }: { names: string[] }) {
  const params = useSearchParams();
  const service = params.get("service")?.trim().toLowerCase() ?? "";
  const q = params.get("q") ?? "";
  const [draft, setDraft] = useState(q);
  useEffect(() => setDraft(q), [q]);
  const page = params.get("page") ?? "1";
  const query = new URLSearchParams({ page });
  if (service) query.set("service", service);
  if (q) query.set("q", q);
  const { data, pending, error, retry } = useApi<UsageResponse>(
    `/api/usage?${query}`,
  );
  const [open, setOpen] = useState(false);
  const selector = useRef<HTMLButtonElement>(null);
  const pagination = data?.pagination;
  function reset() {
    updateQuery({ q: "", page: "", service: "" });
  }

  return (
    <Workspace inert={open} page="records" service={service}>
      <div className="hero">
        <div>
          <h1>Usage records</h1>
          <p className="subtitle">
            Daily readings by service and region, newest first.
          </p>
        </div>
        <ServiceFilter
          names={names}
          service={service}
          open={open}
          onOpenChange={setOpen}
          triggerRef={selector}
          onChange={(value) => updateQuery({ service: value, page: "" })}
        />
      </div>
      <section className="panel records" aria-label="Usage records">
        <search>
          <form
            className="record-search"
            onSubmit={(event) => {
              event.preventDefault();
              updateQuery({ q: draft.trim(), page: "" });
            }}
          >
            <label htmlFor="record-query">Search records</label>
            <div>
              <input
                type="search"
                id="record-query"
                name="q"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                maxLength={120}
                placeholder="Service, region, or date"
              />
              <button type="submit">Search</button>
            </div>
          </form>
        </search>
        {pending && (
          <output className="request-status">Loading records…</output>
        )}
        {error && (
          <p className="request-status" role="alert">
            Couldn’t load these records. {error}.{" "}
            {data && "Showing the previous results."}{" "}
            <button type="button" onClick={retry}>
              Retry
            </button>{" "}
            <button type="button" onClick={reset}>
              Reset filters
            </button>
          </p>
        )}
        {data && (
          <div aria-busy={pending}>
            {data.rows.length > 0 ? (
              <section
                className="table-wrap"
                // biome-ignore lint/a11y/noNoninteractiveTabindex: The scrollable data table must support keyboard scrolling.
                tabIndex={0}
                aria-label="Scrollable usage readings"
              >
                <table aria-label="Daily usage readings">
                  <thead>
                    <tr>
                      {[
                        "Date",
                        "Service",
                        "Region",
                        "Requests",
                        "Errors",
                        "p95 (ms)",
                        "Cost (USD)",
                      ].map((label) => (
                        <th key={label} scope="col">
                          {label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {data.rows.map((row) => (
                      <tr key={`${row.date}/${row.service}/${row.region}`}>
                        <td>{row.date}</td>
                        <th scope="row">{row.service}</th>
                        <td>{row.region}</td>
                        <td>{number.format(row.requests)}</td>
                        <td>{number.format(row.errors)}</td>
                        <td>{row.p95_ms ?? "—"}</td>
                        <td>{usd.format(row.cost_usd)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            ) : (
              <p className="request-status">
                {data.pagination.total
                  ? "This page is past the last record."
                  : "No records match these filters."}{" "}
                <button
                  type="button"
                  onClick={
                    data.pagination.total
                      ? () => updateQuery({ page: "" })
                      : reset
                  }
                >
                  {data.pagination.total ? "Go to first page" : "Clear filters"}
                </button>
              </p>
            )}
            {pagination && (
              <div className="pager">
                <output>
                  {pagination.total}{" "}
                  {pagination.total === 1 ? "record" : "records"}
                  {pagination.totalPages > 0 &&
                    pagination.page <= pagination.totalPages &&
                    ` · Page ${pagination.page} of ${pagination.totalPages}`}
                </output>
                <div>
                  <button
                    type="button"
                    disabled={
                      pending ||
                      Boolean(error) ||
                      pagination.page <= 1 ||
                      pagination.page > pagination.totalPages
                    }
                    onClick={() =>
                      updateQuery({
                        page:
                          pagination.page === 2
                            ? ""
                            : String(pagination.page - 1),
                      })
                    }
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={
                      pending ||
                      Boolean(error) ||
                      pagination.page >= pagination.totalPages
                    }
                    onClick={() =>
                      updateQuery({ page: String(pagination.page + 1) })
                    }
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </section>
    </Workspace>
  );
}
