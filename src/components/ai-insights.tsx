"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Sparkles, RefreshCw, Lightbulb } from "lucide-react";
import { getFinancialInsights, FinancialInsightsOutput } from "@/ai/flows/financial-insights";
import { Transaction } from "./transaction-list";

interface AIInsightsProps {
  transactions: Transaction[];
}

export function AIInsights({ transactions }: AIInsightsProps) {
  const [loading, setLoading] = useState(false);
  const [insights, setInsights] = useState<FinancialInsightsOutput | null>(null);

  const generateInsights = async () => {
    if (transactions.length === 0) return;
    setLoading(true);
    try {
      const result = await getFinancialInsights({
        transactions: transactions.map(tx => ({
          type: tx.type,
          amount: tx.amount,
          category: tx.category,
          description: tx.description
        }))
      });
      setInsights(result);
    } catch (error) {
      console.error("Failed to fetch AI insights", error);
    } finally {
      setLoading(false);
    }
  };

  if (transactions.length < 3) return null;

  return (
    <Card className="border-none bg-gradient-to-br from-primary/10 to-accent/20 shadow-none overflow-hidden">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            <CardTitle className="text-lg">AI Financial Insights</CardTitle>
          </div>
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={generateInsights} 
            disabled={loading}
            className="h-8 gap-2"
          >
            {loading ? <RefreshCw className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
            {insights ? "Update" : "Dapatkan Tips"}
          </Button>
        </div>
        <CardDescription>
          Analisis cerdas berdasarkan riwayat pengeluaran Anda.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {insights ? (
          <div className="space-y-4">
            <p className="text-sm font-medium text-foreground/80 italic">
              "{insights.summary}"
            </p>
            <ul className="space-y-2">
              {insights.advice.map((item, i) => (
                <li key={i} className="flex gap-2 text-sm text-muted-foreground">
                  <Lightbulb className="h-4 w-4 text-yellow-500 shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-6 text-center">
            <p className="text-sm text-muted-foreground mb-4">
              Klik tombol di atas untuk melihat bagaimana AI bisa membantu keuangan Anda.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
