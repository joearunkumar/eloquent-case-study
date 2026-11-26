import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { initialUsers } from "../src/data/users";
import { initialTransactions } from "../src/data/transactions";
import { getDashboardMetrics, getUserStats } from "../src/lib/metrics";
import type { User } from "../src/types";

// Values read off the live reference site on 26 Nov 2026 (en-US locale).
const EXPECTED: Record<string, [number, number, string]> = {
  u1: [45248, 13, "3/3/2026"],
  u2: [920, 3, "2/23/2026"],
  u3: [783, 3, "2/22/2026"],
  u4: [48693, 13, "2/15/2026"],
  u5: [1681, 7, "12/18/2025"],
  u6: [799, 3, "2/26/2026"],
  u7: [1097, 3, "2/19/2026"],
  u8: [55946, 15, "2/12/2026"],
  u10: [2193, 7, "2/23/2026"],
  u11: [842, 3, "2/9/2026"],
  u12: [689, 3, "2/17/2026"],
  u13: [60411, 14, "12/18/2025"],
  u14: [1850, 8, "2/22/2026"],
  u17: [43694, 13, "12/17/2025"],
  u23: [987, 3, "2/21/2026"],
};

const withEdit = (id: string, changes: Partial<User>) =>
  initialUsers.map((u) => (u.id === id ? { ...u, ...changes } : u));

describe("per-client stats", () => {
  it.each(Object.entries(EXPECTED))("%s matches the reference", (id, [spent, count, last]) => {
    const user = initialUsers.find((u) => u.id === id)!;
    const s = getUserStats(user, initialTransactions);
    expect(s.totalSpent).toBe(spent);
    expect(s.txCount).toBe(count);
    expect(s.lastTxDate).toBe(last);
  });
});

describe("dashboard KPIs", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-26T12:00:00Z"));
  });
  afterEach(() => vi.useRealTimers());

  it("initial values", () => {
    expect(getDashboardMetrics(initialUsers, initialTransactions)).toEqual({
      avgCustomerLTV: 17722,
      enterpriseShare: "95.5",
      atRiskCount: 7,
    });
  });

  it("LTV override moves Avg LTV but not Enterprise share (verified live: $24,389 / 95.5%)", () => {
    const m = getDashboardMetrics(withEdit("u1", { lifetimeValueOverride: 145248 }), initialTransactions);
    expect(m.avgCustomerLTV).toBe(24389);
    expect(m.enterpriseShare).toBe("95.5");
  });

  it("segment change moves Enterprise share", () => {
    const m = getDashboardMetrics(withEdit("u1", { segment: "SME" }), initialTransactions);
    expect(Number(m.enterpriseShare)).toBeLessThan(95.5);
  });

  it("recent last-activity override removes a client from churn risk", () => {
    const m = getDashboardMetrics(
      withEdit("u1", { lastActivityOverride: new Date("2026-11-20").toISOString() }),
      initialTransactions,
    );
    expect(m.atRiskCount).toBe(6);
  });

  it("churn uses today's date: in early March 2026 only the dormant clients are at risk", () => {
    vi.setSystemTime(new Date("2026-03-04T12:00:00Z"));
    expect(getDashboardMetrics(initialUsers, initialTransactions).atRiskCount).toBe(2); // u13, u17 (u5 is inactive)
  });
});
