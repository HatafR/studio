
"use client";

import React, { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Sparkles, RefreshCw, Lightbulb, Volume2, VolumeX } from "lucide-react";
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
    <Card className="border-none bg-gradient-to-br from-primary/10 to-accent/20 shadow-none overflow-hidden h-full">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            <CardTitle className="text-lg">AI Financial Insights</CardTitle>
          </div>
          <div className="flex gap-1">
            {insights && (
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={playTTS} 
                disabled={loading}
                className={`h-8 w-8 ${isSpeaking ? "text-primary animate-pulse" : ""}`}
              >
                {isSpeaking ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </Button>
            )}
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={generateInsights} 
              disabled={loading}
              className="h-8 w-8"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            </Button>
          </div>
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
              Dapatkan tips pintar dari AI kami.
            </p>
            <Button size="sm" onClick={generateInsights} disabled={loading}>
              Analisis Sekarang
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
