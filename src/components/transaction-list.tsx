
"use client";

import React, { useState } from "react";
import { CATEGORIES, AddTransactionDialog } from "./add-transaction-dialog";
import { MoreHorizontal, Trash2, Edit2, SearchX, ArrowUpRight, ArrowDownLeft } from "lucide-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { deleteDocumentNonBlocking } from "@/firebase/non-blocking-updates";
import { doc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "./auth-context";
import { Badge } from "@/components/ui/badge";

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
          bg: "bg-muted",
          text: "text-muted-foreground"
        };
        const Icon = categoryInfo.icon;
        const isIncome = tx.type === "income";

        return (
          <div
            key={tx.id}
            className="group flex items-center justify-between py-4 transition-all hover:bg-muted/40 px-3 rounded-xl mx-[-8px]"
          >
            <div className="flex items-center gap-4">
              <div
                className={`flex h-12 w-12 items-center justify-center rounded-xl transition-colors shrink-0 ${
                  isIncome 
                    ? "bg-green-100 text-green-600" 
                    : "bg-primary/10 text-primary"
                }`}
              >
                {isIncome ? <ArrowUpRight className="h-6 w-6" /> : <Icon className="h-6 w-6" />}
              </div>
              <div className="space-y-1 min-w-0">
                <h4 className="font-bold text-foreground leading-tight text-base truncate">{tx.description}</h4>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Badge variant="secondary" className={`${categoryInfo.bg} ${categoryInfo.text} border-none font-medium px-2 py-0 h-5`}>
                    {categoryInfo.name}
                  </Badge>
                  <span className="opacity-50">•</span>
                  <span>{format(new Date(tx.date), "dd MMM yyyy")}</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-4 shrink-0">
              <div className={`text-right font-bold text-base tabular-nums ${isIncome ? "text-green-600" : "text-destructive"}`}>
                {isIncome ? "+" : "-"}{formatCurrency(tx.amount)}
              </div>
              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <Button variant="ghost" size="icon" onClick={() => setEditingTransaction(tx)} className="h-8 w-8 rounded-full">
                  <Edit2 className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" onClick={() => handleDelete(tx.id)} className="h-8 w-8 rounded-full text-destructive hover:text-destructive hover:bg-destructive/10">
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
