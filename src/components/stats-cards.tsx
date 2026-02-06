
"use client";

import { Card, CardContent } from "@/components/ui/card";
import { ArrowUpCircle, ArrowDownCircle, Wallet, TrendingUp } from "lucide-react";
import { useLanguage } from "./language-context";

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
    <div className="grid gap-6 md:grid-cols-3">
      <Card className="overflow-hidden border-none bg-primary shadow-xl shadow-primary/20 relative group">
        <div className="absolute top-0 right-0 p-8 opacity-10 transform scale-150 group-hover:scale-110 transition-transform">
          <TrendingUp className="h-24 w-24" />
        </div>
        <CardContent className="p-8 text-primary-foreground relative">
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2 opacity-80">
              <Wallet className="h-4 w-4" />
              <p className="text-sm font-medium uppercase tracking-wider">{t.availableBalance}</p>
            </div>
            <h3 className="text-4xl font-bold tracking-tight">
              {formatCurrency(balance)}
            </h3>
          </div>
        </CardContent>
      </Card>

      <Card className="border border-border bg-card shadow-sm hover:shadow-md transition-shadow">
        <CardContent className="p-8">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">{t.totalIncome}</p>
              <h3 className="text-3xl font-bold text-green-600 dark:text-green-400">
                +{formatCurrency(income)}
              </h3>
            </div>
            <div className="rounded-2xl bg-green-100 dark:bg-green-900/30 p-4 text-green-600 dark:text-green-400">
              <ArrowUpCircle className="h-8 w-8" />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border border-border bg-card shadow-sm hover:shadow-md transition-shadow">
        <CardContent className="p-8">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">{t.totalExpense}</p>
              <h3 className="text-3xl font-bold text-destructive">
                -{formatCurrency(expenses)}
              </h3>
            </div>
            <div className="rounded-2xl bg-red-100 dark:bg-red-900/30 p-4 text-destructive">
              <ArrowDownCircle className="h-8 w-8" />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
