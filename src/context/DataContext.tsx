import { createContext, useContext, useState, type ReactNode } from "react";
import type { Transaction, User } from "../types";
import { initialUsers } from "../data/users";
import { initialTransactions } from "../data/transactions";

const SAVE_LATENCY_MS = 800; // simulated network round-trip, as in the reference

interface DataContextValue {
  users: User[];
  transactions: Transaction[];
  updateUser: (id: string, changes: Partial<User>) => Promise<void>;
}

const DataContext = createContext<DataContextValue | undefined>(undefined);

/** In-memory store shared by both pages. A full page reload resets it (same as the reference). */
export function DataProvider({ children }: { children: ReactNode }) {
  const [users, setUsers] = useState<User[]>(initialUsers);
  const [transactions] = useState<Transaction[]>(initialTransactions);

  const updateUser = (id: string, changes: Partial<User>) =>
    new Promise<void>((resolve) => {
      setTimeout(() => {
        setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, ...changes } : u)));
        resolve();
      }, SAVE_LATENCY_MS);
    });

  return (
    <DataContext.Provider value={{ users, transactions, updateUser }}>{children}</DataContext.Provider>
  );
}

export function useData() {
  const ctx = useContext(DataContext);
  if (ctx === undefined) throw new Error("useData must be used within a DataProvider");
  return ctx;
}
