
"use client";

import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { PiggyBank, Edit3, AlertCircle, TrendingDown } from "lucide-react";
import { useAuth } from "./auth-context";
import { db } from "@/lib/firebase";
import { doc, onSnapshot, setDoc } from "firebase/firestore";
import { useToast } from "@/hooks/use-toast";
import { errorEmitter } from "@/firebase/error-emitter";
import { FirestorePermissionError } from "@/firebase/errors";
import { differenceInDays, endOfMonth } from "date-fns";
import { useLanguage } from "./language-context";

interface BudgetTrackerProps {
  currentExpenses: number;
}

export function BudgetTracker({ currentExpenses }: BudgetTrackerProps) {
  const { user } = useAuth();
  const { t } = useLanguage();
  const { toast } = useToast();
  const [budget, setBudget] = useState<number>(0);
  const [newBudget, setNewBudget] = useState("");
  const [open, setOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    const unsubscribe = onSnapshot(doc(db, "users", user.uid), (doc) => {
      if (doc.exists()) {
        const data = doc.data();
        setBudget(data.monthlyBudget || 0);
        setNewBudget(data.monthlyBudget?.toString() || "");
      }
    });
    return () => unsubscribe();
  }, [user]);

  const handleUpdateBudget = () => {
    if (!user) return;
    const amount = parseFloat(newBudget);
    if (isNaN(amount) || amount < 0) return;

    setIsSaving(true);
    const docRef = doc(db, "users", user.uid);
    const updateData = { monthlyBudget: amount, id: user.uid };

    setDoc(docRef, updateData, { merge: true })
      .then(() => {
        setOpen(false);
        toast({ title: t.monthlyBudget, description: t.monthlyBudget });
      })
      .catch(async (error) => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({ path: docRef.path, operation: 'update', requestResourceData: updateData }));
      })
      .finally(() => setIsSaving(false));
  };

  const percentage = budget > 0 ? Math.min((currentExpenses / budget) * 100, 100) : 0;
  const isOverBudget = currentExpenses > budget && budget > 0;
  const daysLeftInMonth = differenceInDays(endOfMonth(new Date()), new Date()) + 1;
  const remainingBudget = Math.max(0, budget - currentExpenses);
  const dailyAllowance = budget > 0 ? remainingBudget / daysLeftInMonth : 0;

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(value);
  };

  return (
    <Card className="border border-border bg-card shadow-sm h-full flex flex-col overflow-hidden">
      <CardHeader className="pb-4 border-b bg-muted/20">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <PiggyBank className="h-5 w-5 text-primary" />
            <CardTitle className="text-base font-bold">{t.monthlyBudget}</CardTitle>
          </div>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm" className="h-8 gap-2 text-xs">
                <Edit3 className="h-3 w-3" /> {t.setBudget}
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader><DialogTitle>{t.setBudget}</DialogTitle></DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="budget">{t.monthlyBudget} (Rp)</Label>
                  <Input id="budget" type="number" value={newBudget} onChange={(e) => setNewBudget(e.target.value)} />
                </div>
              </div>
              <DialogFooter>
                <Button onClick={handleUpdateBudget} disabled={isSaving} className="w-full">{t.processing}</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent className="pt-6 flex-1 flex flex-col gap-6">
        {budget > 0 ? (
          <>
            <div className="space-y-4">
              <div className="flex items-end justify-between">
                <div className="space-y-1">
                  <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">{t.totalBudget}</p>
                  <h4 className="text-xl font-black">{formatCurrency(budget)}</h4>
                </div>
                <div className="text-right">
                  <span className={`text-[10px] font-black px-2 py-1 rounded-full ${isOverBudget ? "bg-destructive/10 text-destructive" : "bg-green-100 text-green-700"}`}>
                    {percentage.toFixed(0)}% {t.used}
                  </span>
                </div>
              </div>
              <div className="space-y-2">
                <Progress value={percentage} className={`h-3 ${isOverBudget ? "bg-destructive/10" : "bg-muted"}`} />
                <div className="flex justify-between items-center text-[10px]">
                  <span className="text-muted-foreground">{formatCurrency(currentExpenses)}</span>
                  <span className={`font-bold ${isOverBudget ? "text-destructive" : "text-primary"}`}>
                    {formatCurrency(remainingBudget)}
                  </span>
                </div>
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-primary/5 border border-primary/10 space-y-2">
              <div className="flex items-center gap-2 text-primary">
                <TrendingDown className="h-4 w-4" />
                <span className="text-[10px] font-bold uppercase tracking-tight">{t.dailyAllowance}</span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-lg font-black text-foreground">{formatCurrency(dailyAllowance)}</span>
                <span className="text-[10px] text-muted-foreground">/ day</span>
              </div>
            </div>
            {isOverBudget && (
              <div className="flex items-center gap-2 p-3 bg-destructive/5 border border-destructive/20 rounded-xl">
                <AlertCircle className="h-4 w-4 text-destructive shrink-0" />
                <p className="text-[10px] font-bold text-destructive leading-tight">{t.budgetAlert}</p>
              </div>
            )}
          </>
        ) : (
          <div className="flex flex-col items-center justify-center py-10 text-center space-y-4">
            <PiggyBank className="h-10 w-10 text-muted-foreground/30" />
            <Button variant="outline" size="sm" onClick={() => setOpen(true)}>{t.setBudget}</Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
