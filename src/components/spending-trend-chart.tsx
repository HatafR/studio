
"use client";

import React, { useMemo } from "react";
import { Line, LineChart, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Tooltip } from "recharts";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Transaction } from "./transaction-list";
import { format, parseISO, startOfMonth, endOfMonth, eachDayOfInterval } from "date-fns";
import { id, enUS } from "date-fns/locale";
import { useLanguage } from "./language-context";

interface SpendingTrendChartProps {
  transactions: Transaction[];
  selectedMonth: string; // Format: "yyyy-MM"
}

export function SpendingTrendChart({ transactions, selectedMonth }: SpendingTrendChartProps) {
  const { t, language } = useLanguage();
  const dateLocale = language === 'id' ? id : enUS;

  const chartData = useMemo(() => {
    if (!selectedMonth) return [];

    const [year, month] = selectedMonth.split("-").map(Number);
    const startDate = startOfMonth(new Date(year, month - 1));
    const endDate = endOfMonth(new Date(year, month - 1));

    const days = eachDayOfInterval({ start: startDate, end: endDate });

    // Initialize data for each day
    const dataMap = new Map(days.map(day => [format(day, "yyyy-MM-dd"), 0]));

    // Fill with actual spending
    transactions
      .filter(tx => tx.type === "expense")
      .forEach(tx => {
        const dateKey = tx.date;
        if (dataMap.has(dateKey)) {
          dataMap.set(dateKey, (dataMap.get(dateKey) || 0) + tx.amount);
        }
      });

    return Array.from(dataMap.entries()).map(([date, amount]) => ({
      date: format(parseISO(date), "dd"),
      fullDate: format(parseISO(date), "dd MMM", { locale: dateLocale }),
      amount: amount,
    }));
  }, [transactions, selectedMonth, dateLocale]);

  const chartConfig = {
    amount: {
      label: t.expense,
      color: "hsl(var(--primary))",
    },
  } satisfies ChartConfig;

  return (
    <Card className="border-none bg-secondary/10 h-full">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg font-bold">{t.spendingTrend}</CardTitle>
        <CardDescription>{t.dailyFluctuation}</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="h-[250px] w-full">
          <LineChart data={chartData} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
            <CartesianGrid vertical={false} strokeDasharray="3 3" opacity={0.3} />
            <XAxis 
              dataKey="date" 
              axisLine={false} 
              tickLine={false} 
              tickMargin={10} 
              fontSize={11}
              interval={4}
            />
            <YAxis 
              hide 
            />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Line
              type="monotone"
              dataKey="amount"
              stroke="var(--color-amount)"
              strokeWidth={3}
              dot={false}
              activeDot={{ r: 4, strokeWidth: 0 }}
            />
          </LineChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
