import type { Transaction, User } from "../types";

const DAY_MS = 1000 * 60 * 60 * 24;
const CHURN_WINDOW_DAYS = 60;
const HIGH_VALUE_SEGMENTS = ["Enterprise", "SME"];

/** True if `date` falls within `days` of *today* (the reference uses the live clock here). */
function isWithinDays(date: string, days: number): boolean {
  const diff = Math.abs(new Date().getTime() - new Date(date).getTime());
  return Math.ceil(diff / DAY_MS) <= days;
}

const completedFor = (userId: string, transactions: Transaction[]) =>
  transactions.filter((t) => t.userId === userId && t.status === "completed");

const newestFirst = (a: Transaction, b: Transaction) =>
  new Date(b.date).getTime() - new Date(a.date).getTime();

export interface UserStats {
  totalSpent: number;
  txCount: number;
  lastTxDate: string; // display string
  lastTxDateISO: string;
}

/**
 * Per-client figures shown in the table and on the detail page.
 * Saved overrides win; otherwise values are derived from *completed* transactions.
 */
export function getUserStats(user: User, transactions: Transaction[]): UserStats {
  const completed = completedFor(user.id, transactions);
  const totalSpent =
    user.lifetimeValueOverride !== undefined
      ? user.lifetimeValueOverride
      : completed.reduce((sum, t) => sum + t.amount, 0);
  const txCount =
    user.transactionCountOverride !== undefined ? user.transactionCountOverride : completed.length;
  const sorted = [...completed].sort(newestFirst);

  let lastTxDate = "Never";
  if (user.lastActivityOverride) {
    lastTxDate = new Date(user.lastActivityOverride).toLocaleDateString();
  } else if (sorted.length > 0) {
    lastTxDate = new Date(sorted[0].date).toLocaleDateString();
  }

  return {
    totalSpent,
    txCount,
    lastTxDate,
    lastTxDateISO: user.lastActivityOverride || (sorted.length > 0 ? sorted[0].date : ""),
  };
}

export interface DashboardMetrics {
  avgCustomerLTV: number;
  enterpriseShare: string;
  atRiskCount: number;
}

/**
 * Sidebar KPIs.
 *
 * - Avg Customer LTV: mean of each client's LTV (override if saved, else completed spend), rounded.
 * - Enterprise Revenue: completed transaction volume from clients *currently* segmented Enterprise,
 *   divided by all completed volume. Uses raw transactions only, so LTV overrides do NOT move it,
 *   but a segment change does.
 * - Churn Risk: active Enterprise/SME clients whose last activity (override, else newest completed
 *   transaction) is more than 60 days before today. Clients with no activity count as at risk.
 */
export function getDashboardMetrics(users: User[], transactions: Transaction[]): DashboardMetrics {
  let totalLTV = 0;
  users.forEach((user) => {
    if (user.lifetimeValueOverride !== undefined) {
      totalLTV += user.lifetimeValueOverride;
    } else {
      totalLTV += completedFor(user.id, transactions).reduce((sum, t) => sum + t.amount, 0);
    }
  });
  const avgLTV = users.length > 0 ? totalLTV / users.length : 0;

  const enterpriseIds = new Set(users.filter((u) => u.segment === "Enterprise").map((u) => u.id));
  const completed = transactions.filter((t) => t.status === "completed");
  const totalVolume = completed.reduce((sum, t) => sum + t.amount, 0);
  const enterpriseVolume = completed
    .filter((t) => enterpriseIds.has(t.userId))
    .reduce((sum, t) => sum + t.amount, 0);
  const share = totalVolume > 0 ? (enterpriseVolume / totalVolume) * 100 : 0;

  const atRisk = users.filter((user) => {
    if (user.status !== "active" || !HIGH_VALUE_SEGMENTS.includes(user.segment)) return false;
    let lastActivity: string | null = null;
    if (user.lastActivityOverride) {
      lastActivity = user.lastActivityOverride;
    } else {
      const sorted = completedFor(user.id, transactions).sort(newestFirst);
      if (sorted.length > 0) lastActivity = sorted[0].date;
    }
    return lastActivity ? !isWithinDays(lastActivity, CHURN_WINDOW_DAYS) : true;
  });

  return {
    avgCustomerLTV: Math.round(avgLTV),
    enterpriseShare: share.toFixed(1),
    atRiskCount: atRisk.length,
  };
}
