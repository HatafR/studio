"use client";

import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { PiggyBank, Edit3, AlertCircle, Info } from "lucide-react";
import { useAuth } from "./auth-context";
import { db } from "@/lib/firebase";
import { doc, onSnapshot, setDoc } from "firebase/firestore";
import { useToast } from "@/hooks/use-toast";
import { errorEmitter } from "@/firebase/error-emitter";
import { FirestorePermissionError } from "@/firebase/errors";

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

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(value);
  };

  return (
    <Card className="border border-border bg-card shadow-sm h-full flex flex-col">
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
      <CardContent className="pt-6 flex-1 flex flex-col justify-center">
        {budget > 0 ? (
          <div className="space-y-5">
            <div className="flex items-end justify-between">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Total Anggaran</p>
                <h4 className="text-xl font-black">{formatCurrency(budget)}</h4>
              </div>
              <div className="text-right">
                <span className={`text-xs font-bold px-2 py-1 rounded-full ${isOverBudget ? "bg-destructive/10 text-destructive" : "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"}`}>
                  {percentage.toFixed(0)}% Terpakai
                </span>
              </div>
            </div>
            
            <div className="space-y-2">
              <Progress 
                value={percentage} 
                className={`h-3 ${isOverBudget ? "bg-destructive/10" : "bg-muted"}`}
              />
              <div className="flex justify-between items-center text-[11px]">
                <span className="text-muted-foreground">Terpakai: {formatCurrency(currentExpenses)}</span>
                <span className={`font-bold ${isOverBudget ? "text-destructive" : "text-primary"}`}>
                  Sisa: {formatCurrency(Math.max(0, budget - currentExpenses))}
                </span>
              </div>
            </div>

            {isOverBudget && (
              <div className="flex items-center gap-2 p-2 bg-destructive/5 border border-destructive/20 rounded-lg animate-pulse">
                <AlertCircle className="h-4 w-4 text-destructive shrink-0" />
                <p className="text-[11px] font-semibold text-destructive">Waspada! Anda telah melebihi batas anggaran bulan ini.</p>
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-6 text-center space-y-3">
            <div className="bg-muted p-4 rounded-full">
              <PiggyBank className="h-8 w-8 text-muted-foreground/40" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-bold">Belum Ada Anggaran</p>
              <p className="text-[11px] text-muted-foreground max-w-[180px]">Tetapkan batas pengeluaran untuk kendali keuangan yang lebih baik.</p>
            </div>
            <Button variant="link" size="sm" onClick={() => setOpen(true)}>Mulai Atur Anggaran</Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
