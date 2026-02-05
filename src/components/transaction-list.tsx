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
      <div className="flex flex-col items-center justify-center py-20 text-center animate-in fade-in zoom-in duration-500">
        <div className="bg-muted p-8 rounded-full mb-6">
          <SearchX className="h-16 w-16 text-muted-foreground/30" />
        </div>
        <h3 className="text-xl font-bold">Data Tidak Ditemukan</h3>
        <p className="text-muted-foreground max-w-[300px] mx-auto mt-2">Coba sesuaikan kata kunci pencarian atau pilih periode bulan yang berbeda.</p>
      </div>
    );
  }

  return (
    <div className="divide-y divide-border">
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
            className="group flex items-center justify-between py-5 transition-all hover:bg-muted/30 px-2 rounded-xl"
          >
            <div className="flex items-center gap-5">
              <div
                className={`flex h-14 w-14 items-center justify-center rounded-2xl transition-colors ${
                  isIncome 
                    ? "bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400" 
                    : "bg-primary/10 text-primary dark:bg-primary/20 dark:text-primary-foreground"
                }`}
              >
                <Icon className="h-7 w-7" />
              </div>
              <div className="space-y-1">
                <h4 className="font-bold text-foreground leading-tight text-lg">{tx.description}</h4>
                <div className="flex items-center gap-3 text-sm text-muted-foreground">
                  <span className="font-medium px-2 py-0.5 bg-secondary rounded-full text-[11px] uppercase tracking-wide">{categoryInfo.name}</span>
                  <span className="opacity-50">•</span>
                  <span>{format(new Date(tx.date), "dd MMMM yyyy")}</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-6">
              <div className={`text-right font-black text-xl tabular-nums ${isIncome ? "text-green-600 dark:text-green-400" : "text-destructive"}`}>
                {isIncome ? "+" : "-"}{formatCurrency(tx.amount)}
              </div>
              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity translate-x-2 group-hover:translate-x-0">
                <Button variant="ghost" size="icon" onClick={() => setEditingTransaction(tx)} className="text-muted-foreground hover:text-primary hover:bg-primary/10 h-10 w-10 rounded-full">
                  <Edit2 className="h-5 w-5" />
                </Button>
                <Button variant="ghost" size="icon" onClick={() => handleDelete(tx.id)} className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 h-10 w-10 rounded-full">
                  <Trash2 className="h-5 w-5" />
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
