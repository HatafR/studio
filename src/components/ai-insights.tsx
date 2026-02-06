
"use client";

import React, { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Sparkles, RefreshCw, Lightbulb, Volume2, VolumeX, BrainCircuit } from "lucide-react";
import { getFinancialInsights, FinancialInsightsOutput } from "@/ai/flows/financial-insights";
import { textToSpeech } from "@/ai/flows/tts-flow";
import { Transaction } from "./transaction-list";

interface AIInsightsProps {
  transactions: Transaction[];
}

export function AIInsights({ transactions }: AIInsightsProps) {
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
        }))
      });
      setInsights(result);
    } catch (error) {
      console.error("Failed to fetch AI insights", error);
    } finally {
      setLoading(false);
    }
  };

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
      const { media } = await textToSpeech(textToRead);
      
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
            <CardTitle className="text-base font-bold">AI Smart Advisor</CardTitle>
          </div>
          <div className="flex gap-1">
            {insights && (
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={playTTS} 
                disabled={loading}
                className={`h-8 w-8 rounded-full ${isSpeaking ? "text-primary bg-primary/10 animate-pulse" : ""}`}
              >
                {isSpeaking ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </Button>
            )}
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={generateInsights} 
              disabled={loading}
              className="h-8 w-8 rounded-full hover:bg-primary/10 hover:text-primary transition-colors"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="pt-6 flex-1">
        {insights ? (
          <div className="space-y-6">
            <div className="relative">
              <div className="absolute -left-2 top-0 bottom-0 w-1 bg-primary/20 rounded-full" />
              <p className="text-xs font-medium text-foreground/70 leading-relaxed italic pl-3">
                "{insights.summary}"
              </p>
            </div>
            
            <div className="space-y-3">
              <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Saran Finansial:</p>
              <ul className="space-y-3">
                {insights.advice.map((item, i) => (
                  <li key={i} className="flex gap-3 text-[11px] leading-snug text-muted-foreground bg-muted/20 p-2.5 rounded-xl border border-border/50 transition-all hover:border-primary/30">
                    <div className="h-5 w-5 rounded-full bg-yellow-100 dark:bg-yellow-900/30 flex items-center justify-center shrink-0">
                      <Lightbulb className="h-3 w-3 text-yellow-600 dark:text-yellow-400" />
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
              <p className="text-sm font-bold">Dapatkan Insight Cerdas</p>
              <p className="text-[11px] text-muted-foreground max-w-[200px]">AI akan menganalisis pola belanja Anda dan memberikan tips penghematan.</p>
            </div>
            <Button size="sm" className="rounded-full px-8 shadow-lg shadow-primary/20" onClick={generateInsights} disabled={loading}>
              Analisis Transaksi
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
