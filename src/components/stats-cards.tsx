
"use client";

import { Card, CardContent } from "@/components/ui/card";
import { ArrowUpCircle, ArrowDownCircle, Wallet, TrendingUp, Sparkles } from "lucide-react";
import { useLanguage } from "./language-context";
import { cn } from "@/lib/utils";

interface StatsCardsProps {
  income: number;
  expenses: number;
}

export function StatsCards({ income, expenses }: StatsCardsProps) {
  const { t } = useLanguage();
  const balance = income - expenses;

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(value);
  };

  return (
    <div className="grid gap-4 md:gap-6 grid-cols-1 md:grid-cols-3">
      {/* Balance Card - Primary Accent */}
      <Card className="overflow-hidden border-none bg-primary shadow-xl shadow-primary/20 relative group transition-all duration-300 hover:scale-[1.01] md:hover:scale-[1.02]">
        <div className="absolute -top-4 -right-4 p-8 opacity-10 transform rotate-12 group-hover:rotate-0 transition-transform duration-500 pointer-events-none">
          <Wallet className="h-24 w-24 md:h-32 md:w-32" />
        </div>
        <CardContent className="p-5 md:p-8 text-primary-foreground relative">
          <div className="flex flex-col gap-1 md:gap-3">
            <div className="flex items-center gap-2 opacity-80">
              <div className="h-4 w-4 rounded-full bg-white/20 flex items-center justify-center">
                <Sparkles className="h-2.5 w-2.5" />
              </div>
              <p className="text-[9px] md:text-xs font-bold uppercase tracking-[0.15em] whitespace-nowrap">{t.availableBalance}</p>
            </div>
            <h3 className="text-xl sm:text-2xl md:text-4xl font-black tracking-tight drop-shadow-sm whitespace-nowrap truncate tabular-nums">
              {formatCurrency(balance)}
            </h3>
          </div>
        </CardContent>
      </Card>

      {/* Income Card */}
      <Card className="border border-border/50 bg-card shadow-sm hover:shadow-md transition-all duration-300 hover:border-green-500/30 overflow-hidden">
        <CardContent className="p-4 md:p-8 h-full flex items-center">
          <div className="flex items-center justify-between gap-2 w-full">
            <div className="space-y-0.5 md:space-y-2 min-w-0 flex-1">
              <p className="text-[9px] md:text-xs font-bold text-muted-foreground uppercase tracking-widest whitespace-nowrap">{t.totalIncome}</p>
              <h3 className="text-lg sm:text-xl md:text-3xl font-black text-green-600 dark:text-green-400 tabular-nums whitespace-nowrap truncate leading-tight">
                +{formatCurrency(income)}
              </h3>
            </div>
            <div className="rounded-xl bg-green-500/10 p-2 md:p-5 text-green-600 dark:text-green-400 shrink-0">
              <ArrowUpCircle className="h-5 w-5 md:h-8 md:w-8" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Expense Card */}
      <Card className="border border-border/50 bg-card shadow-sm hover:shadow-md transition-all duration-300 hover:border-destructive/30 overflow-hidden">
        <CardContent className="p-4 md:p-8 h-full flex items-center">
          <div className="flex items-center justify-between gap-2 w-full">
            <div className="space-y-0.5 md:space-y-2 min-w-0 flex-1">
              <p className="text-[9px] md:text-xs font-bold text-muted-foreground uppercase tracking-widest whitespace-nowrap">{t.totalExpense}</p>
              <h3 className="text-lg sm:text-xl md:text-3xl font-black text-destructive tabular-nums whitespace-nowrap truncate leading-tight">
                -{formatCurrency(expenses)}
              </h3>
            </div>
            <div className="rounded-xl bg-destructive/10 p-2 md:p-5 text-destructive shrink-0">
              <ArrowDownCircle className="h-5 w-5 md:h-8 md:w-8" />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
