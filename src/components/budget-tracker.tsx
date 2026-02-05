
"use client";

import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { PiggyBank, Edit3, AlertCircle } from "lucide-react";
import { useAuth } from "./auth-context";
import { db } from "@/lib/firebase";
import { doc, onSnapshot, updateDoc } from "firebase/firestore";
import { useToast } from "@/hooks/use-toast";

interface BudgetTrackerProps {
  currentExpenses: number;
}

export function BudgetTracker({ currentExpenses }: BudgetTrackerProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [budget, setBudget] = useState<number>(0);
  const [newBudget, setNewBudget] = useState("");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!user) return;
    const unsubscribe = onSnapshot(doc(db, "users", user.uid), (doc) => {
      if (doc.exists()) {
        setBudget(doc.data().monthlyBudget || 0);
      }
    });
    return () => unsubscribe();
  }, [user]);

  const handleUpdateBudget = async () => {
    if (!user) return;
    const amount = parseFloat(newBudget);
    if (isNaN(amount) || amount < 0) return;

    try {
      await updateDoc(doc(db, "users", user.uid), {
        monthlyBudget: amount
      });
      setOpen(false);
      toast({
        title: "Anggaran Diperbarui",
        description: `Batas pengeluaran bulanan Anda kini Rp ${amount.toLocaleString('id-ID')}`,
      });
    } catch (error) {
      console.error("Failed to update budget", error);
    }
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
    <Card className="border-none bg-secondary/20">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <PiggyBank className="h-5 w-5 text-primary" />
            <CardTitle className="text-lg">Anggaran Bulanan</CardTitle>
          </div>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button variant="ghost" size="sm" className="h-8 gap-2">
                <Edit3 className="h-4 w-4" /> Atur
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>Atur Anggaran Bulanan</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="budget">Batas Pengeluaran (Rp)</Label>
                  <Input
                    id="budget"
                    type="number"
                    placeholder="Contoh: 5000000"
                    value={newBudget}
                    onChange={(e) => setNewBudget(e.target.value)}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button onClick={handleUpdateBudget}>Simpan Perubahan</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
        <CardDescription>
          {budget > 0 
            ? `Batas bulanan: ${formatCurrency(budget)}`
            : "Anda belum mengatur anggaran bulanan."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {budget > 0 ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className={isOverBudget ? "text-destructive font-bold" : "text-muted-foreground"}>
                {isOverBudget ? "Melebihi Anggaran!" : "Terpakai"}
              </span>
              <span className="font-medium">{percentage.toFixed(0)}%</span>
            </div>
            <Progress 
              value={percentage} 
              className={`h-2 ${isOverBudget ? "bg-destructive/20" : ""}`}
              // Custom coloring via inline style or logic if needed, but primary is default
            />
            <p className="text-xs text-muted-foreground text-right italic">
              Sisa: {formatCurrency(Math.max(0, budget - currentExpenses))}
            </p>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-4 text-center">
            <AlertCircle className="h-8 w-8 text-muted-foreground/30 mb-2" />
            <p className="text-xs text-muted-foreground">
              Atur anggaran untuk melacak kesehatan finansial Anda.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
