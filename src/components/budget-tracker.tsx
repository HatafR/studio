
"use client";

import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { PiggyBank, Edit3, AlertCircle, Info, TrendingDown } from "lucide-react";
import { useAuth } from "./auth-context";
import { db } from "@/lib/firebase";
import { doc, onSnapshot, setDoc } from "firebase/firestore";
import { useToast } from "@/hooks/use-toast";
import { errorEmitter } from "@/firebase/error-emitter";
import { FirestorePermissionError } from "@/firebase/errors";
import { differenceInDays, endOfMonth } from "date-fns";

interface BudgetTrackerProps {
  currentExpenses: number;
}

export function BudgetTracker({ currentExpenses }: BudgetTrackerProps) {
  const { user } = useAuth();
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
    if (isNaN(amount) || amount < 0) {
      toast({
        title: "Input Tidak Valid",
        description: "Harap masukkan angka yang valid untuk anggaran.",
        variant: "destructive",
      });
      return;
    }

    setIsSaving(true);
    const docRef = doc(db, "users", user.uid);
    const updateData = { 
      monthlyBudget: amount,
      id: user.uid 
    };

    setDoc(docRef, updateData, { merge: true })
      .then(() => {
        setOpen(false);
        toast({
          title: "Anggaran Diperbarui",
          description: `Batas pengeluaran bulanan Anda kini Rp ${amount.toLocaleString('id-ID')}`,
        });
      })
      .catch(async (error) => {
        const permissionError = new FirestorePermissionError({
          path: docRef.path,
          operation: 'update',
          requestResourceData: updateData,
        });
        errorEmitter.emit('permission-error', permissionError);
      })
      .finally(() => {
        setIsSaving(false);
      });
  };

  const percentage = budget > 0 ? Math.min((currentExpenses / budget) * 100, 100) : 0;
  const isOverBudget = currentExpenses > budget && budget > 0;
  
  const daysLeftInMonth = differenceInDays(endOfMonth(new Date()), new Date()) + 1;
  const remainingBudget = Math.max(0, budget - currentExpenses);
  const dailyAllowance = budget > 0 ? remainingBudget / daysLeftInMonth : 0;

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(value);
  };

  return (
    <Card className="border border-border bg-card shadow-sm h-full flex flex-col overflow-hidden">
      <CardHeader className="pb-4 border-b bg-muted/20">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <PiggyBank className="h-5 w-5 text-primary" />
            <CardTitle className="text-base font-bold">Anggaran Bulanan</CardTitle>
          </div>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm" className="h-8 gap-2 text-xs">
                <Edit3 className="h-3 w-3" /> Atur
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>Atur Anggaran Bulanan</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="budget">Batas Pengeluaran Bulanan (Rp)</Label>
                  <Input
                    id="budget"
                    type="number"
                    placeholder="Contoh: 5000000"
                    value={newBudget}
                    onChange={(e) => setNewBudget(e.target.value)}
                    className="text-lg font-bold"
                  />
                  <p className="text-[10px] text-muted-foreground italic flex items-center gap-1">
                    <Info className="h-3 w-3" /> Anggaran ini akan membantu Anda memantau pengeluaran agar tidak berlebih.
                  </p>
                </div>
              </div>
              <DialogFooter>
                <Button onClick={handleUpdateBudget} disabled={isSaving} className="w-full">
                  {isSaving ? "Menyimpan..." : "Simpan Anggaran"}
                </Button>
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
                  <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Total Anggaran</p>
                  <h4 className="text-xl font-black">{formatCurrency(budget)}</h4>
                </div>
                <div className="text-right">
                  <span className={`text-[10px] font-black px-2 py-1 rounded-full ${isOverBudget ? "bg-destructive/10 text-destructive" : "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"}`}>
                    {percentage.toFixed(0)}% TERPAKAI
                  </span>
                </div>
              </div>
              
              <div className="space-y-2">
                <Progress 
                  value={percentage} 
                  className={`h-3 ${isOverBudget ? "bg-destructive/10" : "bg-muted"}`}
                />
                <div className="flex justify-between items-center text-[10px]">
                  <span className="text-muted-foreground font-medium">Terpakai: {formatCurrency(currentExpenses)}</span>
                  <span className={`font-bold ${isOverBudget ? "text-destructive" : "text-primary"}`}>
                    Sisa: {formatCurrency(remainingBudget)}
                  </span>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-primary/5 border border-primary/10 space-y-2">
              <div className="flex items-center gap-2 text-primary">
                <TrendingDown className="h-4 w-4" />
                <span className="text-[10px] font-bold uppercase tracking-tight">Jatah Harian (Sisa Bulan)</span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-lg font-black text-foreground">{formatCurrency(dailyAllowance)}</span>
                <span className="text-[10px] text-muted-foreground font-medium">/ hari</span>
              </div>
              <p className="text-[9px] text-muted-foreground leading-tight">
                Habiskan maksimal nominal di atas setiap hari agar anggaran Rp {budget.toLocaleString('id-ID')} Anda cukup sampai akhir bulan ({daysLeftInMonth} hari lagi).
              </p>
            </div>

            {isOverBudget && (
              <div className="flex items-center gap-2 p-3 bg-destructive/5 border border-destructive/20 rounded-xl animate-in fade-in slide-in-from-top-1">
                <AlertCircle className="h-4 w-4 text-destructive shrink-0" />
                <p className="text-[10px] font-bold text-destructive leading-tight">Waspada! Anda telah melebihi batas anggaran bulan ini.</p>
              </div>
            )}
          </>
        ) : (
          <div className="flex flex-col items-center justify-center py-10 text-center space-y-4">
            <div className="bg-muted p-5 rounded-full">
              <PiggyBank className="h-10 w-10 text-muted-foreground/30" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-bold">Belum Ada Anggaran</p>
              <p className="text-[11px] text-muted-foreground max-w-[200px] leading-relaxed">Tetapkan batas pengeluaran bulanan untuk kontrol keuangan yang lebih cerdas.</p>
            </div>
            <Button variant="outline" size="sm" className="rounded-full px-6" onClick={() => setOpen(true)}>Mulai Atur Sekarang</Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
