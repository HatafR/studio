
"use client";

import { Card, CardContent } from "@/components/ui/card";
import { ArrowUpCircle, ArrowDownCircle, Wallet } from "lucide-react";

interface StatsCardsProps {
  income: number;
  expenses: number;
}

export function StatsCards({ income, expenses }: StatsCardsProps) {
  const balance = income - expenses;

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(value);
  };

  return (
    <div className="grid gap-4 md:grid-cols-3">
      <Card className="overflow-hidden border-none bg-primary shadow-lg shadow-primary/20">
        <CardContent className="p-6 text-primary-foreground">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium opacity-80">Total Saldo</p>
              <h3 className="text-3xl font-bold mt-1">
                {formatCurrency(balance)}
              </h3>
            </div>
            <div className="rounded-full bg-white/20 p-3">
              <Wallet className="h-6 w-6" />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-none bg-secondary/30">
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Total Pemasukan</p>
              <h3 className="text-2xl font-bold mt-1 text-green-600">
                +{formatCurrency(income)}
              </h3>
            </div>
            <div className="rounded-full bg-green-100 p-3 text-green-600">
              <ArrowUpCircle className="h-6 w-6" />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-none bg-secondary/30">
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Total Pengeluaran</p>
              <h3 className="text-2xl font-bold mt-1 text-destructive">
                -{formatCurrency(expenses)}
              </h3>
            </div>
            <div className="rounded-full bg-red-100 p-3 text-destructive">
              <ArrowDownCircle className="h-6 w-6" />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
