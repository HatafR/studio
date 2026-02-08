
"use client";

import React, { useState, useMemo } from "react";
import { CATEGORIES, AddTransactionDialog } from "./add-transaction-dialog";
import { MoreHorizontal, Trash2, Edit2, SearchX, ArrowUpRight, Calendar } from "lucide-react";
import { format, isToday, isYesterday, parseISO } from "date-fns";
import { id, enUS } from "date-fns/locale";
import { Button } from "@/components/ui/button";
import { deleteDocumentNonBlocking } from "@/firebase/non-blocking-updates";
import { doc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "./auth-context";
import { Badge } from "@/components/ui/badge";
import { useLanguage } from "./language-context";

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
  const { t, language } = useLanguage();
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);

  const dateLocale = language === 'id' ? id : enUS;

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

  const groupedTransactions = useMemo(() => {
    const groups: { [key: string]: Transaction[] } = {};
    transactions.forEach((tx) => {
      const date = tx.date;
      if (!groups[date]) groups[date] = [];
      groups[date].push(tx);
    });
    return Object.entries(groups).sort((a, b) => b[0].localeCompare(a[0]));
  }, [transactions]);

  const getDateHeader = (dateStr: string) => {
    const date = parseISO(dateStr);
    if (isToday(date)) return t.today;
    if (isYesterday(date)) return t.yesterday;
    return format(date, "EEEE, dd MMMM yyyy", { locale: dateLocale });
  };

  if (transactions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 md:py-24 text-center animate-in fade-in zoom-in duration-500">
        <div className="bg-muted p-6 md:p-8 rounded-full mb-4 md:mb-6">
          <SearchX className="h-12 w-12 md:h-16 md:w-16 text-muted-foreground/30" />
        </div>
        <h3 className="text-lg md:text-xl font-bold">{t.noDataFound}</h3>
        <p className="text-sm text-muted-foreground max-w-[280px] md:max-w-[300px] mx-auto mt-2">{t.adjustSearch}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 md:space-y-8">
      {groupedTransactions.map(([date, txs]) => (
        <div key={date} className="space-y-2 md:space-y-3">
          <div className="flex items-center gap-2 px-1">
            <Calendar className="h-3 w-3 text-muted-foreground" />
            <h3 className="text-[10px] md:text-xs font-bold text-muted-foreground uppercase tracking-wider">
              {getDateHeader(date)}
            </h3>
          </div>
          <div className="divide-y divide-border border rounded-xl md:rounded-2xl overflow-hidden bg-card/50">
            {txs.map((tx) => {
              const categoryInfo = CATEGORIES.find((c) => c.id === tx.category) || {
                icon: MoreHorizontal,
                name_id: tx.category,
                name_en: tx.category,
                bg: "bg-muted",
                text: "text-muted-foreground"
              };
              const Icon = categoryInfo.icon;
              const isIncome = tx.type === "income";

              return (
                <div
                  key={tx.id}
                  className="group flex items-center justify-between p-3 md:p-4 transition-all hover:bg-muted/40"
                >
                  <div className="flex items-center gap-3 md:gap-4 min-w-0">
                    <div
                      className={`flex h-9 w-9 md:h-11 md:w-11 items-center justify-center rounded-lg md:rounded-xl shrink-0 ${
                        isIncome 
                          ? "bg-green-100 text-green-600" 
                          : "bg-primary/10 text-primary"
                      }`}
                    >
                      {isIncome ? <ArrowUpRight className="h-4 w-4 md:h-5 md:w-5" /> : <Icon className="h-4 w-4 md:h-5 md:w-5" />}
                    </div>
                    <div className="space-y-0.5 md:space-y-1 min-w-0">
                      <h4 className="font-bold text-foreground leading-tight text-xs md:text-base truncate pr-2">{tx.description}</h4>
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary" className={`${categoryInfo.bg} ${categoryInfo.text} border-none font-medium px-1.5 py-0 h-4 md:h-5 text-[9px] md:text-[10px]`}>
                          {language === 'id' ? categoryInfo.name_id : categoryInfo.name_en}
                        </Badge>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 md:gap-4 shrink-0">
                    <div className={`text-right font-black text-xs md:text-base tabular-nums ${isIncome ? "text-green-600" : "text-destructive"}`}>
                      {isIncome ? "+" : "-"}{formatCurrency(tx.amount)}
                    </div>
                    <div className="flex items-center gap-0.5 md:gap-1 md:opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button variant="ghost" size="icon" onClick={() => setEditingTransaction(tx)} className="h-7 w-7 md:h-8 md:w-8 rounded-full">
                        <Edit2 className="h-3.5 w-3.5 md:h-4 md:w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => handleDelete(tx.id)} className="h-7 w-7 md:h-8 md:w-8 rounded-full text-destructive">
                        <Trash2 className="h-3.5 w-3.5 md:h-4 md:w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}

      <AddTransactionDialog 
        transaction={editingTransaction} 
        open={!!editingTransaction} 
        onOpenChange={(open) => { if(!open) setEditingTransaction(null); }}
        onClose={() => setEditingTransaction(null)} 
      />
    </div>
  );
}
