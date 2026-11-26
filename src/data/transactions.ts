import type { Transaction, User } from "../types";
import { initialUsers } from "./users";

/**
 * Seeded linear congruential generator (Numerical Recipes constants).
 * The bitwise AND mirrors the reference exactly (including its int32 coercion),
 * so the generated sequence — and therefore every KPI — is identical.
 */
function createRandom(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) & 4294967295;
    return (state >>> 0) / 4294967295;
  };
}

// Transactions are generated backwards from this anchor date.
const ANCHOR_DATE = "2026-03-04T12:00:00Z";
// These clients get activity 75–104 days before the anchor (i.e. they look dormant).
const DORMANT_USER_IDS = ["u5", "u13", "u17"];

export function generateTransactions(users: User[]): Transaction[] {
  const random = createRandom(42);
  const anchor = new Date(ANCHOR_DATE);
  const transactions: Transaction[] = [];

  // The order of random() calls below matters: date → amount → status → category.
  users.forEach((user) => {
    const count = user.segment === "Enterprise" ? 15 : user.segment === "SME" ? 8 : 3;
    for (let i = 0; i < count; i++) {
      const date = new Date(anchor);
      if (DORMANT_USER_IDS.includes(user.id)) {
        date.setDate(date.getDate() - (75 + Math.floor(random() * 30)));
      } else {
        date.setDate(date.getDate() - Math.floor(random() * 90));
      }
      transactions.push({
        id: `tx_${user.id}_${i}`,
        userId: user.id,
        amount:
          user.segment === "Enterprise"
            ? Math.floor(random() * 5000) + 1000
            : Math.floor(random() * 500) + 50,
        date: date.toISOString(),
        status: random() > 0.1 ? "completed" : "failed",
        category: random() > 0.7 ? "Add-on" : "Subscription",
      });
    }
  });

  return transactions;
}

export const initialTransactions = generateTransactions(initialUsers);
