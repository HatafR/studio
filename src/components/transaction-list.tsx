
"use client";

import { CATEGORIES } from "./add-transaction-dialog";
import { MoreHorizontal } from "lucide-react";
import { format } from "date-fns";

export interface Transaction {
  id: string;
  type: string;
  amount: number;
  category: string;
  description: string;
  date: string;
}

interface TransactionListProps {
  transactions: Transaction[];
}

export function TransactionList({ transactions }: TransactionListProps) {
  if (transactions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center text-muted-foreground">
        <p>No transactions yet.</p>
        <p className="text-sm">Start by adding your first income or expense.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {transactions.map((tx) => {
        const categoryInfo = CATEGORIES.find((c) => c.id === tx.category) || {
          icon: MoreHorizontal,
          name: tx.category,
        };
        const Icon = categoryInfo.icon;
        const isIncome = tx.type === "income";

        return (
          <div
            key={tx.id}
            className="group flex items-center justify-between rounded-xl border bg-card p-4 transition-all hover:bg-secondary/20"
          >
            <div className="flex items-center gap-4">
              <div
                className={`flex h-12 w-12 items-center justify-center rounded-xl transition-colors ${
                  isIncome ? "bg-green-100 text-green-600" : "bg-blue-100 text-primary"
                }`}
              >
                <Icon className="h-6 w-6" />
              </div>
              <div>
                <h4 className="font-semibold">{tx.description}</h4>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <span>{categoryInfo.name}</span>
                  <span>•</span>
                  <span>{format(new Date(tx.date), "MMM d, yyyy")}</span>
                </div>
              </div>
            </div>
            <div className={`text-right font-bold ${isIncome ? "text-green-600" : "text-destructive"}`}>
              {isIncome ? "+" : "-"}${tx.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
