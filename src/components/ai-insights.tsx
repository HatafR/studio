
"use client";

import React, { useState, useRef, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RefreshCw, Lightbulb, Volume2, VolumeX, BrainCircuit, Sparkles, Activity } from "lucide-react";
import { getFinancialInsights, FinancialInsightsOutput } from "@/ai/flows/financial-insights";
import { textToSpeech } from "@/ai/flows/tts-flow";
import { Transaction } from "./transaction-list";
import { useLanguage } from "./language-context";

interface AIInsightsProps {
  transactions: Transaction[];
}

export function AIInsights({ transactions }: AIInsightsProps) {
  const { t, language } = useLanguage();
  const [loading, setLoading] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [insights, setInsights] = useState<FinancialInsightsOutput | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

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
        })),
        language: language === 'id' ? 'Indonesian' : 'English'
      });
      setInsights(result);
    } catch (error) {
      console.error("Failed to fetch AI insights", error);
    } finally {
      setLoading(false);
    }
  };

  const healthScore = useMemo(() => {
    if (transactions.length === 0) return null;
    const totals = transactions.reduce((acc, tx) => {
      if (tx.type === "income") acc.income += tx.amount;
      else acc.expense += tx.amount;
      return acc;
    }, { income: 0, expense: 0 });

    if (totals.income === 0) return totals.expense > 0 ? 30 : 50;
    const ratio = (totals.expense / totals.income) * 100;
    return Math.max(0, Math.min(100, 100 - (ratio * 0.8)));
  }, [transactions]);

  const playTTS = async () => {
    if (!insights) return;
    
    if (isSpeaking) {
      audioRef.current?.pause();
      setIsSpeaking(false);
      return;
    }

    setIsSpeaking(true);
    try {
      const textToRead = `${insights.summary}. ${insights.advice.join(". ")}`;
      const { media } = await textToSpeech({ 
        text: textToRead,
        language: language === 'id' ? 'Indonesian' : 'English'
      });
      
      if (audioRef.current) {
        audioRef.current.src = media;
        audioRef.current.play();
        audioRef.current.onended = () => setIsSpeaking(false);
      } else {
        const audio = new Audio(media);
        audioRef.current = audio;
        audio.play();
        audio.onended = () => setIsSpeaking(false);
      }
    } catch (error) {
      console.error("TTS failed", error);
      setIsSpeaking(false);
    }
  };

  if (transactions.length < 3) return null;

  return (
    <Card className="border-none bg-gradient-to-br from-primary/5 via-background to-accent/10 shadow-sm overflow-hidden h-full flex flex-col">
      <CardHeader className="pb-3 border-b bg-muted/10">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-primary/10 text-primary">
              <BrainCircuit className="h-5 w-5" />
            </div>
            <CardTitle className="text-base font-bold">{t.aiSmartAdvisor}</CardTitle>
          </div>
          <div className="flex gap-1">
            {insights && (
              <Button variant="ghost" size="icon" onClick={playTTS} disabled={loading} className={`h-8 w-8 rounded-full ${isSpeaking ? "text-primary animate-pulse" : ""}`}>
                {isSpeaking ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </Button>
            )}
            <Button variant="ghost" size="icon" onClick={generateInsights} disabled={loading} className="h-8 w-8 rounded-full">
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="pt-6 flex-1">
        <div className="space-y-6">
          {healthScore !== null && (
            <div className="flex items-center justify-between p-3 rounded-2xl bg-background/50 border border-border/40">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-xl ${healthScore > 70 ? 'bg-green-100 text-green-600' : healthScore > 40 ? 'bg-yellow-100 text-yellow-600' : 'bg-red-100 text-red-600'}`}>
                  <Activity className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">{language === 'id' ? 'Skor Kesehatan' : 'Health Score'}</p>
                  <p className="text-sm font-black">{healthScore.toFixed(0)}/100</p>
                </div>
              </div>
              <div className="text-right">
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${healthScore > 70 ? 'bg-green-100 text-green-700' : healthScore > 40 ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700'}`}>
                  {healthScore > 70 ? (language === 'id' ? 'Sangat Baik' : 'Excellent') : healthScore > 40 ? (language === 'id' ? 'Cukup' : 'Fair') : (language === 'id' ? 'Berisiko' : 'At Risk')}
                </span>
              </div>
            </div>
          )}

          {insights ? (
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-500">
              <div className="relative">
                <div className="absolute -left-2 top-0 bottom-0 w-1 bg-primary/20 rounded-full" />
                <p className="text-xs font-medium text-foreground/70 leading-relaxed italic pl-3">
                  "{insights.summary}"
                </p>
              </div>
              
              <div className="space-y-3">
                <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">{t.aiAdvice}:</p>
                <ul className="space-y-3">
                  {insights.advice.map((item, i) => (
                    <li key={i} className="flex gap-3 text-[11px] leading-snug text-muted-foreground bg-muted/20 p-2.5 rounded-xl border border-border/50 transition-all hover:bg-muted/40">
                      <div className="h-5 w-5 rounded-full bg-yellow-100 flex items-center justify-center shrink-0">
                        <Lightbulb className="h-3 w-3 text-yellow-600" />
                      </div>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-center space-y-4">
              <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center">
                <Sparkles className="h-8 w-8 text-primary animate-pulse" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-bold">{language === 'id' ? 'Dapatkan Insight Cerdas' : 'Get Smart Insights'}</p>
              </div>
              <Button size="sm" className="rounded-full px-8 shadow-lg shadow-primary/20" onClick={generateInsights} disabled={loading}>
                {loading ? t.aiLoading : t.aiAnalysis}
              </Button>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
