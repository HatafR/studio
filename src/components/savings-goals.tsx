
"use client";

import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Target, Plus, Trash2, Edit2, Wallet, ArrowUpRight } from "lucide-react";
import { useAuth } from "./auth-context";
import { db } from "@/lib/firebase";
import { collection, addDoc, doc, updateDoc, deleteDoc, increment } from "firebase/firestore";
import { useFirestore, useCollection, useMemoFirebase } from "@/firebase";
import { useToast } from "@/hooks/use-toast";

export interface SavingsGoal {
  id: string;
  userId: string;
  title: string;
  targetAmount: number;
  currentAmount: number;
  deadline?: string;
}

export function SavingsGoals() {
  const { user } = useAuth();
  const firestore = useFirestore();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [addFundsOpen, setAddFundsOpen] = useState(false);
  const [selectedGoal, setSelectedGoal] = useState<SavingsGoal | null>(null);
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null);
  
  const [formData, setFormData] = useState({
    title: "",
    targetAmount: "",
    currentAmount: "0",
  });

  const [addAmount, setAddAmount] = useState("");

  const goalsQuery = useMemoFirebase(() => {
    if (!user || !firestore) return null;
    return collection(firestore, "users", user.uid, "savings_goals");
  }, [user, firestore]);

  const { data: goals, isLoading } = useCollection<SavingsGoal>(goalsQuery);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    const goalData = {
      userId: user.uid,
      title: formData.title,
      targetAmount: parseFloat(formData.targetAmount),
      currentAmount: parseFloat(formData.currentAmount),
    };

    try {
      if (editingGoal) {
        await updateDoc(doc(db, "users", user.uid, "savings_goals", editingGoal.id), goalData);
        toast({ title: "Target Diperbarui", description: "Target tabungan Anda telah berhasil diubah." });
      } else {
        await addDoc(collection(db, "users", user.uid, "savings_goals"), goalData);
        toast({ title: "Target Ditambahkan", description: "Target tabungan baru telah dibuat." });
      }
      setOpen(false);
      resetForm();
    } catch (error) {
      console.error(error);
    }
  };

  const handleAddFunds = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !selectedGoal || !addAmount) return;

    const amount = parseFloat(addAmount);
    if (isNaN(amount) || amount <= 0) return;

    try {
      const goalRef = doc(db, "users", user.uid, "savings_goals", selectedGoal.id);
      await updateDoc(goalRef, {
        currentAmount: increment(amount)
      });
      
      toast({ 
        title: "Tabungan Ditambahkan", 
        description: `Rp ${amount.toLocaleString('id-ID')} telah ditambahkan ke ${selectedGoal.title}.` 
      });
      
      setAddFundsOpen(false);
      setAddAmount("");
      setSelectedGoal(null);
    } catch (error) {
      console.error(error);
    }
  };

  const resetForm = () => {
    setFormData({ title: "", targetAmount: "", currentAmount: "0" });
    setEditingGoal(null);
  };

  const handleDelete = async (goalId: string) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, "users", user.uid, "savings_goals", goalId));
      toast({ title: "Target Dihapus", description: "Target tabungan telah dihapus." });
    } catch (error) {
      console.error(error);
    }
  };

  const handleEdit = (goal: SavingsGoal) => {
    setEditingGoal(goal);
    setFormData({
      title: goal.title,
      targetAmount: goal.targetAmount.toString(),
      currentAmount: goal.currentAmount.toString(),
    });
    setOpen(true);
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(value);
  };

  return (
    <Card className="border-none bg-secondary/10 h-full flex flex-col">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Target className="h-5 w-5 text-primary" />
            <CardTitle className="text-lg font-bold">Target Tabungan</CardTitle>
          </div>
          <Dialog open={open} onOpenChange={(val) => { setOpen(val); if(!val) resetForm(); }}>
            <DialogTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-primary/20 hover:text-primary rounded-full transition-colors">
                <Plus className="h-5 w-5" />
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{editingGoal ? "Edit Target" : "Target Baru"}</DialogTitle>
                <DialogDescription>Tentukan apa yang ingin Anda capai.</DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="title">Nama Target</Label>
                  <Input 
                    id="title" 
                    placeholder="Contoh: Beli Laptop Baru" 
                    value={formData.title}
                    onChange={(e) => setFormData({...formData, title: e.target.value})}
                    required 
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="target">Jumlah Target (Rp)</Label>
                  <Input 
                    id="target" 
                    type="number" 
                    placeholder="0" 
                    value={formData.targetAmount}
                    onChange={(e) => setFormData({...formData, targetAmount: e.target.value})}
                    required 
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="current">Tabungan Saat Ini (Rp)</Label>
                  <Input 
                    id="current" 
                    type="number" 
                    placeholder="0" 
                    value={formData.currentAmount}
                    onChange={(e) => setFormData({...formData, currentAmount: e.target.value})}
                    required 
                  />
                </div>
                <DialogFooter className="pt-4">
                  <Button type="submit" className="w-full">{editingGoal ? "Simpan Perubahan" : "Buat Target Sekarang"}</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>
        <CardDescription>Simpan uang secara konsisten untuk masa depan.</CardDescription>
      </CardHeader>
      <CardContent className="flex-1 overflow-auto max-h-[400px]">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-10 gap-2">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent"></div>
            <p className="text-xs text-muted-foreground">Memuat target...</p>
          </div>
        ) : goals && goals.length > 0 ? (
          <div className="space-y-8">
            {goals.map((goal) => {
              const percentage = Math.min((goal.currentAmount / goal.targetAmount) * 100, 100);
              return (
                <div key={goal.id} className="space-y-3 group bg-background/50 p-4 rounded-2xl border border-transparent hover:border-primary/20 hover:bg-background transition-all">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <span className="text-sm font-bold block">{goal.title}</span>
                      <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-tighter">
                        {percentage.toFixed(0)}% Selesai
                      </span>
                    </div>
                    <div className="flex gap-1">
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-8 w-8 text-primary hover:bg-primary/10 rounded-full" 
                        onClick={() => { setSelectedGoal(goal); setAddFundsOpen(true); }}
                        title="Tambah Dana"
                      >
                        <ArrowUpRight className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-muted rounded-full" onClick={() => handleEdit(goal)}>
                        <Edit2 className="h-3.5 w-3.5" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/10 rounded-full" onClick={() => handleDelete(goal.id)}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <div className="flex justify-between text-[11px] font-medium tabular-nums">
                      <span className="text-primary">{formatCurrency(goal.currentAmount)}</span>
                      <span className="text-muted-foreground">{formatCurrency(goal.targetAmount)}</span>
                    </div>
                    <Progress value={percentage} className="h-2 bg-muted shadow-inner" />
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-12 text-center space-y-3">
            <div className="bg-muted p-4 rounded-full">
              <Target className="h-8 w-8 text-muted-foreground/30" />
            </div>
            <p className="text-xs text-muted-foreground max-w-[150px]">Belum ada target tabungan yang dibuat.</p>
          </div>
        )}

        {/* Quick Add Funds Dialog */}
        <Dialog open={addFundsOpen} onOpenChange={(val) => { setAddFundsOpen(val); if(!val) { setSelectedGoal(null); setAddAmount(""); } }}>
          <DialogContent className="sm:max-w-[350px]">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Wallet className="h-5 w-5 text-primary" />
                Tambah Tabungan
              </DialogTitle>
              <DialogDescription>
                Masukkan nominal untuk target: <strong>{selectedGoal?.title}</strong>
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleAddFunds} className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="add-amount">Nominal (Rp)</Label>
                <Input 
                  id="add-amount" 
                  type="number" 
                  autoFocus
                  placeholder="0" 
                  value={addAmount}
                  onChange={(e) => setAddAmount(e.target.value)}
                  className="text-lg font-bold"
                  required 
                />
              </div>
              <DialogFooter>
                <Button type="submit" className="w-full">Simpan Tabungan</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}
