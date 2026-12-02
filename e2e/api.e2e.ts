import { expect, test } from "@playwright/test";
import type { UsageResponse } from "../src/lib/dataset";

test("review returns weighted totals, coverage and weekly shares", async ({
  request,
}) => {
  const response = await request.get("/api/review?service=%20SEARCH%20");
  expect(response.status()).toBe(200);
  const { review, service, serviceNames, datasetQuality } =
    await response.json();
  expect(service).toBe("search");
  expect(serviceNames).toHaveLength(8);
  expect(review.current).toEqual({
    requests: 1564182,
    errors: 42156,
    errorRatePct: (100 * 42156) / 1564182,
  });
  expect(review.previousStart).toBe("2026-10-17");
  expect(review.end).toBe("2026-10-30");
  expect(review.daily).toHaveLength(30);
  expect(review.failureShares).toHaveLength(7);
  expect(review.finding.changePp).toBeCloseTo(1.85);
  expect(datasetQuality).toEqual({ duplicates: 1, conflicts: 2 });
  const fleet = (await (await request.get("/api/review")).json()).review;
  expect(fleet.failureShares).toHaveLength(8);
  expect(
    fleet.daily.find((day: { date: string }) => day.date === "2026-10-19"),
  ).toMatchObject({ partial: true, reportingServices: 6 });
  expect(
    fleet.services.find((row: { name: string }) => row.name === "web-gateway")
      .changePp,
  ).toBeNull();
});

test("review applies the same dates to the finding, totals and failure shares", async ({
  request,
}) => {
  const day = "2026-10-15";
  const response = await request.get("/api/review", {
    params: { service: "ledger", from: day, to: day },
  });
  expect(response.ok()).toBe(true);
  const { review } = await response.json();
  expect(review).toMatchObject({
    custom: true,
    start: day,
    end: day,
    previousStart: "2026-10-14",
    previousEnd: "2026-10-14",
    finding: { name: "ledger" },
  });
  expect(review.daily).toHaveLength(1);
  expect(review.failureShares).toEqual([
    { key: day, errors: review.current.errors, sharePct: 100 },
  ]);
  const incomplete = await request.get("/api/review", {
    params: { from: day },
  });
  expect((await incomplete.json()).review).toMatchObject({
    custom: false,
    start: "2026-10-24",
    end: "2026-10-30",
  });
});

test("usage search filters the complete snapshot before deterministic pagination", async ({
  request,
}) => {
  const full: UsageResponse = await (await request.get("/api/usage")).json();
  expect(full.rows).toHaveLength(238);
  const expected = full.rows
    .filter((r) => r.service === "search" && r.region.includes("southeast"))
    .toSorted((a, b) => b.date.localeCompare(a.date));
  const seen = [];
  for (const page of [1, 2, 3, 4]) {
    const res = await request.get("/api/usage", {
      params: { service: "SEARCH", q: "Southeast", page, pageSize: 11 },
    });
    expect(res.status()).toBe(200);
    const data: UsageResponse = await res.json();
    expect(data.pagination).toEqual({
      page,
      pageSize: 11,
      total: 30,
      totalPages: 3,
    });
    expect(data.rows.length).toBe([11, 11, 8, 0][page - 1]);
    seen.push(...data.rows);
  }
  expect(seen).toEqual(expected);
  const date = await (
    await request.get("/api/usage?q=2026-10-19&page=1")
  ).json();
  expect(date.pagination).toEqual({
    page: 1,
    pageSize: 25,
    total: 6,
    totalPages: 1,
  });
  expect(date.rows.map((r: { service: string }) => r.service)).toEqual(
    [...date.rows.map((r: { service: string }) => r.service)].sort(),
  );
  const empty = await (
    await request.get("/api/usage?q=missing-service&page=1")
  ).json();
  expect(empty.rows).toEqual([]);
  expect(empty.pagination.totalPages).toBe(0);
});

test("invalid queries fail explicitly on the HTTP boundary", async ({
  request,
}) => {
  for (const path of [
    "/api/usage?page=0",
    "/api/usage?page=2.5",
    "/api/usage?pageSize=101",
    "/api/usage?pageSize=",
    "/api/usage?page=1&page=2",
    `/api/usage?q=${"a".repeat(121)}`,
    "/api/review?page=2",
  ]) {
    const res = await request.get(path);
    expect(res.status(), path).toBe(400);
    expect(await res.json()).toHaveProperty("error");
  }
  for (const path of ["/api/review", "/api/usage"]) {
    expect((await request.get(`${path}?service=unknown`)).status()).toBe(404);
  }
});
