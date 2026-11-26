export type Segment = "Enterprise" | "SME" | "Startup" | "Individual";

export interface User {
  id: string;
  name: string;
  email: string;
  segment: Segment;
  joinDate: string; // YYYY-MM-DD
  status: "active" | "inactive";
  // Set only when an analyst edits the Financial Overview and saves.
  lifetimeValueOverride?: number;
  transactionCountOverride?: number;
  lastActivityOverride?: string; // ISO timestamp
}

export interface Transaction {
  id: string;
  userId: string;
  amount: number;
  date: string; // ISO timestamp
  status: "completed" | "failed";
  category: "Add-on" | "Subscription";
}
