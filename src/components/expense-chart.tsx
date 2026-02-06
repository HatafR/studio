
"use client";

import React from "react";
import { Pie, PieChart, Cell } from "recharts";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Transaction } from "./transaction-list";
import { CATEGORIES } from "./add-transaction-dialog";

interface ExpenseChartProps {
  transactions: Transaction[];
}

export function ExpenseChart({ transactions }: ExpenseChartProps) {
  const expenseTransactions = transactions.filter(tx => tx.type === "expense");

  const categoryTotals = expenseTransactions.reduce((acc, tx) => {
    acc[tx.category] = (acc[tx.category] || 0) + tx.amount;
    return acc;
  }, {} as Record<string, number>);

  const totalExpense = Object.values(categoryTotals).reduce((a, b) => a + b, 0);

  const chartData = Object.entries(categoryTotals).map(([categoryId, total]) => {
    const category = CATEGORIES.find(c => c.id === categoryId);
    return {
      category: category?.name || categoryId,
      amount: total,
      fill: category?.color || `var(--color-${categoryId})`,
      percent: ((total / totalExpense) * 100).toFixed(0) + "%"
    };
  }).sort((a, b) => b.amount - a.amount);

  const chartConfig = CATEGORIES.reduce((acc, cat) => {
    acc[cat.id] = {
      label: cat.name,
      color: cat.color,
    };
    return acc;
  }, {} as ChartConfig);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(value);
  };

  if (expenseTransactions.length === 0) {
    return (
      <Card className="h-full border-none bg-secondary/10">
        <CardHeader>
          <CardTitle className="text-lg">Distribusi Pengeluaran</CardTitle>
          <CardDescription>Belum ada data pengeluaran untuk ditampilkan.</CardDescription>
        </CardHeader>
        <CardContent className="flex h-[300px] items-center justify-center">
          <p className="text-sm text-muted-foreground">Tambahkan transaksi pengeluaran untuk melihat grafik.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="h-full border-none bg-secondary/10">
      <CardHeader>
        <CardTitle className="text-lg font-bold">Distribusi Pengeluaran</CardTitle>
        <CardDescription>Detail pengeluaran berdasarkan kategori.</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="mx-auto aspect-square max-h-[200px]">
          <PieChart>
            <ChartTooltip cursor={false} content={<ChartTooltipContent hideLabel />} />
            <Pie
              data={chartData}
              dataKey="amount"
              nameKey="category"
              innerRadius={50}
              outerRadius={80}
              strokeWidth={4}
            >
              {chartData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.fill} />
              ))}
            </Pie>
          </PieChart>
        </ChartContainer>
        
        <div className="mt-6 space-y-3">
          {chartData.slice(0, 4).map((item, idx) => (
            <div key={idx} className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full" style={{ backgroundColor: item.fill }} />
                <span className="font-medium text-muted-foreground">{item.category}</span>
              </div>
              <div className="text-right">
                <div className="font-bold">{formatCurrency(item.amount)}</div>
                <div className="text-[10px] text-muted-foreground/60">{item.percent}</div>
              </div>
            </div>
          ))}
          {chartData.length > 4 && (
            <p className="text-[10px] text-center text-muted-foreground pt-2">+{chartData.length - 4} kategori lainnya</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
