
"use client";

import React, { useState } from "react";
import { CATEGORIES, AddTransactionDialog } from "./add-transaction-dialog";
import { MoreHorizontal, Trash2, Edit2, SearchX } from "lucide-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { deleteDocumentNonBlocking } from "@/firebase/non-blocking-updates";
import { doc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "./auth-context";

export interface Transaction {
  id: string;
  type: string;
  amount: number;
  category: string;
  description: string;
  date: string;
  userId: string;
}

interface TransactionListProps {
  transactions: Transaction[];
}

export function TransactionList({ transactions }: TransactionListProps) {
  const { user } = useAuth();
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(value);
  };

  const handleDelete = (txId: string) => {
    if (!user) return;
    const docRef = doc(db, "users", user.uid, "transactions", txId);
    deleteDocumentNonBlocking(docRef);
  };

  if (transactions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center text-muted-foreground animate-in fade-in zoom-in duration-300">
        <div className="bg-secondary/20 p-6 rounded-full mb-4">
          <SearchX className="h-12 w-12 text-muted-foreground/50" />
        </div>
        <h3 className="text-lg font-semibold text-foreground">Tidak Ada Transaksi</h3>
        <p className="text-sm max-w-[250px] mx-auto mt-1">Belum ada transaksi ditemukan untuk pencarian atau periode ini.</p>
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
            className="group flex items-center justify-between rounded-xl border bg-card p-4 transition-all hover:bg-secondary/20 hover:shadow-sm"
          >
            <div className="flex items-center gap-4">
              <div
                className={`flex h-12 w-12 items-center justify-center rounded-xl transition-colors ${
                  isIncome ? "bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400" : "bg-blue-100 text-primary dark:bg-blue-900/30 dark:text-blue-400"
                }`}
              >
                <Icon className="h-6 w-6" />
              </div>
              <div>
                <h4 className="font-semibold text-foreground line-clamp-1">{tx.description}</h4>
                <div className="flex items-center gap-2 text-xs sm:text-sm text-muted-foreground">
                  <span className="capitalize px-1.5 py-0.5 bg-secondary/30 rounded">{categoryInfo.name}</span>
                  <span>•</span>
                  <span>{format(new Date(tx.date), "dd MMM yyyy")}</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 sm:gap-4">
              <div className={`text-right font-bold text-sm sm:text-base ${isIncome ? "text-green-600 dark:text-green-400" : "text-destructive dark:text-red-400"}`}>
                {isIncome ? "+" : "-"}{formatCurrency(tx.amount)}
              </div>
              <div className="flex opacity-0 group-hover:opacity-100 transition-all">
                <Button variant="ghost" size="icon" onClick={() => setEditingTransaction(tx)} className="text-muted-foreground hover:text-primary h-8 w-8">
                  <Edit2 className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" onClick={() => handleDelete(tx.id)} className="text-muted-foreground hover:text-destructive h-8 w-8">
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        );
      })}

      <AddTransactionDialog 
        transaction={editingTransaction} 
        open={!!editingTransaction} 
        onOpenChange={(open) => { if(!open) setEditingTransaction(null); }}
        onClose={() => setEditingTransaction(null)} 
      />
    </div>
  );
}
