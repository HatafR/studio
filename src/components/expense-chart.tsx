"use client";

import React from "react";
import { Pie, PieChart, Cell, ResponsiveContainer, Legend, Tooltip } from "recharts";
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

  const chartData = Object.entries(categoryTotals).map(([categoryId, total]) => {
    const category = CATEGORIES.find(c => c.id === categoryId);
    return {
      category: category?.name || categoryId,
      amount: total,
      fill: `var(--color-${categoryId})`,
    };
  });

  const chartConfig = CATEGORIES.reduce((acc, cat, index) => {
    acc[cat.id] = {
      label: cat.name,
      color: `hsl(var(--chart-${(index % 5) + 1}))`,
    };
    return acc;
  }, {} as ChartConfig);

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
        <CardTitle className="text-lg">Distribusi Pengeluaran</CardTitle>
        <CardDescription>Berdasarkan kategori transaksi bulan ini.</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="mx-auto aspect-square max-h-[300px]">
          <PieChart>
            <ChartTooltip cursor={false} content={<ChartTooltipContent hideLabel />} />
            <Pie
              data={chartData}
              dataKey="amount"
              nameKey="category"
              innerRadius={60}
              strokeWidth={5}
            >
              {chartData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.fill} />
              ))}
            </Pie>
          </PieChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
